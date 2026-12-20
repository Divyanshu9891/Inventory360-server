const jwt = require('jsonwebtoken');
const { User } = require('../models');
exports.auth = async (req, res, next) => {
  try {
    const { id } = jwt.verify((req.headers.authorization || '').slice(7), process.env.JWT_SECRET);
    req.user = await User.findById(id);
  } catch {}
  if (!req.user?.active) return res.status(401).json({ error: 'Please sign in' });
  next();
};
exports.allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Not allowed for your role' });
