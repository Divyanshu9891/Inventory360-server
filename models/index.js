const { Schema, model } = require('mongoose');
const CATEGORIES = ['electric','locker','furniture','interio','hardware'];
const STATUSES = ['in_stock','pdi','replacement','scrap','dispatched'];
const req = { type: String, required: true, trim: true };
const make = (name, def) => model(name, new Schema(def, { timestamps: true }));
exports.User = make('User', {
  name: req, email: { ...req, unique: true, lowercase: true },
  role: { type: String, enum: ['superadmin','admin','supervisor'], required: true },
  active: { type: Boolean, default: true }, phone: { type: String, trim: true, maxlength: 20 }
});
exports.Product = make('Product', {
  code: { ...req, unique: true }, name: req, category: { type: String, enum: CATEGORIES, required: true },
  minStock: { type: Number, default: 0 },
  parts: [{ itemCode: req, description: req, qtyPerSet: { type: Number, default: 1, min: 1 } }]
});
exports.Location = make('Location', {
  code: { ...req, unique: true }, section: req, almirah: req, shelf: req,
  zone: { type: String, enum: ['storage','pdi','replacement','scrap'], default: 'storage' },
  category: { type: String, enum: [...CATEGORIES, 'any'], default: 'any' },
  capacity: { type: Number, required: true, min: 1 }, used: { type: Number, default: 0 }
});
exports.Unit = make('Unit', {
  serialNo: { ...req, unique: true }, itemCode: req, description: String, productCode: req,
  category: String, orderNo: req, status: { type: String, enum: STATUSES },
  location: { type: Schema.Types.ObjectId, ref: 'Location' }
});
exports.Movement = make('Movement', { serialNo: String, action: String, from: String, to: String, note: String,
  by: { type: Schema.Types.ObjectId, ref: 'User' } });
exports.STATUSES = STATUSES;
