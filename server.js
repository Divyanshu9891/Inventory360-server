require('dotenv').config();
const path = require('path');
const express = require('express');
if (!process.env.JWT_SECRET || !process.env.GOOGLE_CLIENT_ID) throw new Error('Set JWT_SECRET and GOOGLE_CLIENT_ID in .env');
const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use((req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});
app.get('/config', (req, res) => res.json({ clientId: process.env.GOOGLE_CLIENT_ID }));
app.use('/api', require('./routes/api'));

// Serve the built React app
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.use((err, req, res, next) => {
  const status = err.code === 11000 ? 409 : ['ValidationError','CastError'].includes(err.name) ? 400 : err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: err.code === 11000 ? 'Already exists (duplicate code or serial)' : status === 500 ? 'Server error' : err.message });
});
require('./config/db')().then(() => app.listen(process.env.PORT || 3000, () => console.log('Inventory 360 running')));



// require('dotenv').config();
// const path = require('path');
// const express = require('express');
// if (!process.env.JWT_SECRET || !process.env.GOOGLE_CLIENT_ID) throw new Error('Set JWT_SECRET and GOOGLE_CLIENT_ID in .env');
// const app = express();
// app.use(express.json());
// app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'views/index.html')));
// app.get('/config', (req, res) => res.json({ clientId: process.env.GOOGLE_CLIENT_ID }));
// app.use('/api', require('./routes/api'));

// // Serve the built React app
// const publicDir = path.join(__dirname, 'public');
// app.use(express.static(publicDir));
// app.use((req, res, next) => {
//   if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
//   res.sendFile(path.join(publicDir, 'index.html'));
// });


// app.use((err, req, res, next) => {
//   const status = err.code === 11000 ? 409 : ['ValidationError','CastError'].includes(err.name) ? 400 : err.status || 500;
//   if (status === 500) console.error(err);
//   res.status(status).json({ error: err.code === 11000 ? 'Already exists (duplicate code or serial)' : status === 500 ? 'Server error' : err.message });
// });
// require('./config/db')().then(() => app.listen(process.env.PORT || 3000, () => console.log('Inventory 360 running')));
