const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { User } = require('../models');
const google = new OAuth2Client();

// Google proves the email; only accounts created by an admin can sign in
exports.google = async (req, res) => {
  let p;
  try {
    p = (await google.verifyIdToken({ idToken: req.body.credential, audience: process.env.GOOGLE_CLIENT_ID })).getPayload();
  } catch { return res.status(401).json({ error: 'Google sign-in failed' }); }
  const user = p.email_verified && await User.findOne({ email: p.email.toLowerCase(), active: true });
  if (!user) return res.status(403).json({ error: 'No account for this email. Ask your admin.' });
  res.json({ token: jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '30d' }), role: user.role });
};
const mine = u => ({ _id: u._id, name: u.name, email: u.email, role: u.role, phone: u.phone || '' });
exports.me = (req, res) => res.json(mine(req.user));
exports.updateMe = async (req, res) => {
  const { name, phone } = req.body;
  if (typeof name === 'string') req.user.name = name;
  if (typeof phone === 'string') req.user.phone = phone;
  await req.user.save();
  res.json(mine(req.user));
};
