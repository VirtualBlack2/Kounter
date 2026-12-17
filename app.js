var express = require('express');
var path = require('path');
var logger = require('morgan');
require('dotenv').config();

var session = require('express-session');
var passport = require('passport');
var LocalStrategy = require('passport-local').Strategy;
var bcrypt = require('bcryptjs');
var randomBytes = require('node:crypto').randomBytes;
var database = require('./the-meal-deal-db');
var app = express();


var sessionMiddleware = session({
  secret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 3600000 }
});
app.sessionMiddleware = sessionMiddleware;

passport.use(new LocalStrategy(async function(username, password, done) {
  try {
    var user = await database.findUserByUsername(username);
    if (!user || !await bcrypt.compare(password, user.password)) {
      return done(null, false);
    }
    done(null, user);
  } catch (error) {
    done(error);
  }
}));

passport.serializeUser(function(user, done) {
  done(null, user.id);
});

passport.deserializeUser(async function(id, done) {
  try {
    done(null, await database.findUserById(id) || false);
  } catch (error) {
    done(error);
  }
});

app.use(logger('dev'));
app.use(express.json({ limit: '20kb' }));
app.use(express.urlencoded({ extended: false }));
app.use(sessionMiddleware);
app.use(passport.initialize());
app.use(passport.session());
app.use('/api', require('./routes/users'));
app.use('/', require('./routes/index'));
app.use(express.static(path.join(__dirname, 'public')));

app.use(function(error, req, res, next) {
  console.error('Request failed:', error.message);
  res.status(500).json({ error: 'The server could not complete that request.' });
});

module.exports = app;
