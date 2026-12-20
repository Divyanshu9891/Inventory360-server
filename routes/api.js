const router = require('express').Router();
const limit = require('express-rate-limit')({ windowMs: 15 * 60 * 1000, limit: 20 });
const { auth, allow } = require('../middleware/auth');
const a = require('../controllers/authController');
const m = require('../controllers/adminController');
const i = require('../controllers/inventoryController');
const managers = allow('superadmin','admin');
router.post('/auth/google', limit, a.google);
router.use(auth);
router.get('/me', a.me);
router.patch('/me', a.updateMe);
router.get('/users', managers, m.users.list);
router.post('/users', managers, m.users.create);
router.patch('/users/:id', managers, m.users.update);
for (const name of ['products','locations']) {
  router.get(`/${name}`, m[name].list);
  router.post(`/${name}`, managers, m[name].create);
  router.patch(`/${name}/:id`, managers, m[name].update);
  router.delete(`/${name}/:id`, managers, m[name].remove);
}
router.get('/dashboard', i.dashboard);
router.get('/units', i.search);
router.get('/picklist/:code', i.pickList);
router.post('/inbound', i.inbound);
router.post('/status', i.changeStatus);
router.patch('/units/:id', managers, i.edit);
router.delete('/units/:id', managers, i.remove);
module.exports = router;
