var router = require('express').Router();
var passport = require('passport');
var database = require('../the-meal-deal-db');

function publicUser(user) {
  return {
    username: user.username,
    name: user.prefer || user.fullname || user.username,
    role: user.role
  };
}

router.get('/me', function(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(req.user ? publicUser(req.user) : null);
});

router.post('/login', function(req, res, next) {
  if (!req.is('application/json')) return res.status(415).json({ error: 'JSON request required.' });
  if (!req.body || typeof req.body.username !== 'string' ||
      typeof req.body.password !== 'string') {
    return res.status(400).json({ error: 'Enter your username and password.' });
  }
  req.body.username = req.body.username.trim().toLowerCase();
  passport.authenticate('local', function(error, user) {
    if (error) return next(error);
    if (!user) {
      return res.status(401).json({ error: 'Incorrect username or password.' });
    }
    req.logIn(user, function(error) {
      if (error) return next(error);
      // Save before opening a socket with this session cookie.
      req.session.save(function(error) {
        if (error) return next(error);
        res.json(publicUser(user));
      });
    });
  })(req, res, next);
});

router.post('/logout', function(req, res, next) {
  if (req.get('Origin')) {
    try { if (new URL(req.get('Origin')).host !== req.get('Host')) return res.sendStatus(403); }
    catch { return res.sendStatus(403); }
  }
  var sessionID = req.sessionID;
  req.logout(function(error) {
    if (error) return next(error);
    req.session.destroy(function(error) {
      if (error) return next(error);
      if (req.app.closeUserSockets) req.app.closeUserSockets(sessionID);
      res.clearCookie('connect.sid');
      res.json({ ok: true });
    });
  });
});

router.post('/admin/cashiers', async function(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in first.' });
  if (req.user.role !== 'manager') return res.status(403).json({ error: 'Manager access required.' });
  if (!req.is('application/json')) return res.status(415).json({ error: 'JSON request required.' });
  const { username, name, password } = req.body || {};
  const login = typeof username === 'string' ? username.trim().toLowerCase() : '';
  const display = typeof name === 'string' ? name.trim() : '';
  if (!/^[a-z0-9_.-]{3,40}$/.test(login) || !display || display.length > 60 ||
      typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Use a display name, a 3–40 character username, and a password of at least 8 characters (maximum 72 bytes).' });
  }
  try {
    const user = await database.createCashier(login, display, password);
    if (!user) return res.status(409).json({ error: 'That username already exists.' });
    res.status(201).json({ username: user.username, name: user.prefer });
  } catch (error) { next(error); }
});
module.exports = router;
