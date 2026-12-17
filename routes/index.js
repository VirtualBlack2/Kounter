const router = require('express').Router();
const path = require('node:path');
const page = name => (req, res) => {
  res.set('Cache-Control','no-store');
  res.sendFile(path.join(__dirname, '..', 'views', name + '.html'));
};
const loggedIn = (req, res, next) => req.user ? next() : res.redirect('/login');
router.get('/', (req, res) => res.redirect(req.user ? '/register' : '/login'));
router.get(['/login', '/users/login', '/index.html', '/login.html'],
  (req, res, next) => req.user ? res.redirect('/register') : next(), page('login'));
for (const name of ['register', 'checkout', 'receipts']) router.get('/' + name, loggedIn, page(name));
router.get('/receipt/:id', loggedIn, page('receipt'));
router.get('/admin', loggedIn, (req, res, next) =>
  req.user.role === 'manager' ? next() : res.status(403).send('Manager access required.'), page('admin'));
module.exports = router;
