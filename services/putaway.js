const { Location, Unit } = require('../models');
// Reserves a bin: same part first, then same product, then category bin, then any.
exports.reserve = async ({ itemCode, productCode, category }, status) => {
  const zone = status === 'in_stock' ? 'storage' : status;
  const free = { zone, category: { $in: [category, 'any'] }, $expr: { $lt: ['$used', '$capacity'] } };
  const claim = f => Location.findOneAndUpdate(f, { $inc: { used: 1 } }, { new: true, sort: { code: 1 } });
  for (const match of [{ itemCode }, { productCode }]) {
    const ids = await Unit.distinct('location', { ...match, status });
    const bin = await claim({ ...free, _id: { $in: ids } });
    if (bin) return bin;
  }
  const bin = await claim({ ...free, category }) || await claim(free);
  if (!bin) throw Object.assign(new Error(`No free ${zone} space for ${category}`), { status: 409 });
  return bin;
};
exports.release = id => id && Location.updateOne({ _id: id }, { $inc: { used: -1 } });
