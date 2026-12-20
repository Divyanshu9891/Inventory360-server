const { Product, Location, Unit, Movement, STATUSES } = require('../models');
const { reserve, release } = require('../services/putaway');
const fail = (res, msg, code = 400) => res.status(code).json({ error: msg });
const log = (req, unit, action, from, to) =>
  Movement.create({ serialNo: unit.serialNo, action, from, to, note: req.body?.note, by: req.user._id });
exports.inbound = async (req, res) => {
  const { productCode, itemCode, orderNo, serialNo, status = 'in_stock' } = req.body;
  if (!['in_stock','pdi','replacement','scrap'].includes(status)) return fail(res, 'Bad status');
  const product = await Product.findOne({ code: String(productCode) });
  const part = product?.parts.find(p => p.itemCode === itemCode);
  if (!part) return fail(res, 'Unknown product or item code');
  const data = { serialNo, itemCode, orderNo, productCode, status, description: part.description, category: product.category };
  const bin = await reserve(data, status);
  let unit;
  try { unit = await Unit.create({ ...data, location: bin._id }); }
  catch (e) { await release(bin._id); throw e; }
  await log(req, unit, 'IN', undefined, bin.code);
  res.status(201).json({ serialNo: unit.serialNo, placeAt: bin.code });
};
exports.changeStatus = async (req, res) => {
  const { status } = req.body;
  const unit = await Unit.findOne({ serialNo: String(req.body.serialNo) });
  if (!unit) return fail(res, 'Serial number not found', 404);
  if (!STATUSES.includes(status) || status === unit.status || unit.status === 'dispatched') return fail(res, 'Move not allowed');
  if (status === 'dispatched' && unit.status !== 'in_stock') return fail(res, 'Only stored stock can go out');
  const old = unit.location, from = (await Location.findById(old))?.code;
  const bin = status === 'dispatched' ? null : await reserve(unit, status);
  // matching the old status stops two people moving the same unit
  const done = await Unit.updateOne({ _id: unit._id, status: unit.status, location: old }, { status, location: bin?._id || null });
  if (!done.modifiedCount) { await release(bin?._id); return fail(res, 'Unit changed, try again', 409); }
  await release(old);
  await log(req, unit, status === 'dispatched' ? 'OUT' : status.toUpperCase(), from, bin?.code);
  res.json({ serialNo: unit.serialNo, status, placeAt: bin?.code });
};
exports.edit = async (req, res) => {
  const unit = await Unit.findById(req.params.id);
  if (!unit) return fail(res, 'Not found', 404);
  if (req.body.orderNo) unit.orderNo = req.body.orderNo;
  await unit.save();
  await log(req, unit, 'EDIT');
  res.json(unit);
};
exports.remove = async (req, res) => {
  const unit = await Unit.findByIdAndDelete(req.params.id);
  if (!unit) return fail(res, 'Not found', 404);
  await release(unit.location);
  await log(req, unit, 'DELETE');
  res.json({ ok: true });
};
exports.search = async (req, res) => {
  const q = {};
  for (const k of ['serialNo','itemCode','orderNo','productCode','category','status'])
    if (req.query[k]) q[k] = String(req.query[k]);
  res.json(await Unit.find(q).populate('location', 'code section almirah shelf').sort({ createdAt: 1 }).limit(500));
};
exports.pickList = async (req, res) => {
  const product = await Product.findOne({ code: req.params.code });
  if (!product) return fail(res, 'Product not found', 404);
  const sets = Math.max(1, parseInt(req.query.sets) || 1);
  res.json(await Promise.all(product.parts.map(async p => {
    const need = p.qtyPerSet * sets;
    const units = await Unit.find({ productCode: product.code, itemCode: p.itemCode, status: 'in_stock' })
      .sort({ createdAt: 1 }).limit(need).populate('location', 'code');
    return { itemCode: p.itemCode, need, short: need - units.length, pick: units.map(u => ({ serialNo: u.serialNo, at: u.location?.code })) };
  })));
};
exports.dashboard = async (req, res) => {
  const [products, counts, byStatus, space, recent] = await Promise.all([
    Product.find(),
    Unit.aggregate([{ $match: { status: 'in_stock' } }, { $group: { _id: { p: '$productCode', i: '$itemCode' }, n: { $sum: 1 } } }]),
    Unit.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Location.aggregate([{ $group: { _id: '$zone', used: { $sum: '$used' }, capacity: { $sum: '$capacity' } } }]),
    Movement.find().sort({ createdAt: -1 }).limit(10).populate('by', 'name')
  ]);
  const finishedGoods = products.map(p => {
    const parts = p.parts.map(x => ({ itemCode: x.itemCode, per: x.qtyPerSet, qty: counts.find(c => c._id.p === p.code && c._id.i === x.itemCode)?.n || 0 }));
    const completeSets = parts.length ? Math.min(...parts.map(h => Math.floor(h.qty / h.per))) : 0;
    return { code: p.code, name: p.name, category: p.category, completeSets, low: completeSets < p.minStock, parts };
  });
  res.json({ finishedGoods, byStatus, space, recent });
};
