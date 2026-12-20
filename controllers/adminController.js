const { User, Product, Location, Unit } = require('../models');
const fail = (res, msg, code = 400) => res.status(code).json({ error: msg });
const canManage = (me, role) => me.role === 'superadmin' ? ['admin','supervisor'].includes(role) : role === 'supervisor';
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
const safe = u => pick(u, ['_id','name','email','role','active']);
exports.users = {
  list: async (req, res) => res.json(await User.find(req.user.role === 'admin' ? { role: 'supervisor' } : {}).select('name email role active')),
  create: async (req, res) => {
    const data = pick(req.body, ['name','email','role']);
    if (!canManage(req.user, data.role)) return fail(res, 'You cannot create this role', 403);
    res.status(201).json(safe(await User.create(data)));
  },
  update: async (req, res) => {
    const u = await User.findById(req.params.id);
    if (!u || !canManage(req.user, u.role)) return fail(res, 'Not allowed', 403);
    Object.assign(u, pick(req.body, ['name','active']));
    res.json(safe(await u.save()));
  }
};
const crud = (Model, fields, inUse) => ({
  list: async (req, res) => res.json(await Model.find().sort({ code: 1 })),
  create: async (req, res) => res.status(201).json(await Model.create(pick(req.body, fields))),
  update: async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) return fail(res, 'Not found', 404);
    Object.assign(doc, pick(req.body, fields.filter(f => f !== 'code')));
    res.json(await doc.save());
  },
  remove: async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) return fail(res, 'Not found', 404);
    if (await inUse(doc)) return fail(res, 'Cannot delete: stock still uses it', 409);
    await doc.deleteOne();
    res.json({ ok: true });
  }
});
exports.products = crud(Product, ['code','name','category','minStock','parts'],
  d => Unit.exists({ productCode: d.code, status: { $ne: 'dispatched' } }));
exports.locations = crud(Location, ['code','section','almirah','shelf','zone','category','capacity'], d => d.used > 0);
