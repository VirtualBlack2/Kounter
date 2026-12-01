const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID, randomBytes } = require('node:crypto');

const app = express();
const TAX_RATE = 0.0625;

// Local storage for the skeleton.
const dataFolder = path.join(__dirname, 'data');
fs.mkdirSync(dataFolder, { recursive: true });

const menuFile = path.join(dataFolder, 'kounter-menu.json');
const receiptFile = path.join(dataFolder, 'kounter-receipts.json');

let menu = fs.existsSync(menuFile)
  ? JSON.parse(fs.readFileSync(menuFile, 'utf8'))
  : [];

let receipts = fs.existsSync(receiptFile)
  ? JSON.parse(fs.readFileSync(receiptFile, 'utf8'))
  : [];

// Temporary accounts. We can add database accounts later.
const password = bcrypt.hashSync('hello', 10);

const users = [
  { username: 'alieu', name: 'Alieu', password },
  { username: 'joel', name: 'Joel', password }
];

app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET ||
    randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 3600000
  }
}));

app.use(express.static(path.join(__dirname, 'public')));

// Check who is logged in.
app.get('/api/me', function(req, res) {
  res.json(req.session.user || null);
});

// Log in.
app.post('/api/login', function(req, res, next) {
  const username = String(req.body.username || '')
    .toLowerCase()
    .trim();

  const user = users.find(user => user.username === username);

  if (!user ||
      !bcrypt.compareSync(
        String(req.body.password || ''),
        user.password
      )) {
    return res.status(401).json({
      error: 'Incorrect username or password.'
    });
  }

  req.session.regenerate(function(error) {
    if (error) return next(error);

    req.session.user = {
      username: user.username,
      name: user.name
    };

    res.json(req.session.user);
  });
});

// Log out.
app.post('/api/logout', function(req, res, next) {
  req.session.destroy(function(error) {
    if (error) return next(error);

    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
});

// The routes below require login.
app.use('/api', function(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({
      error: 'Please log in.'
    });
  }

  next();
});

// Load 25 dishes from TheMealDB.
app.get('/api/menu', async function(req, res) {
  try {
    if (!menu.length) {
      const response = await fetch(
        'https://www.themealdb.com/api/json/v1/1/search.php?s=',
        { signal: AbortSignal.timeout(12000) }
      );

      if (!response.ok) {
        throw new Error('Menu API unavailable.');
      }

      const data = await response.json();

      if (!Array.isArray(data.meals) || !data.meals.length) {
        throw new Error('No meals returned.');
      }

      // Prices are in cents.
      const prices = [895, 1095, 1295, 1495, 995];

      menu = data.meals.slice(0, 25).map(function(meal, index) {
        return {
          id: meal.idMeal,
          name: meal.strMeal,
          image: /^https:\/\/www\.themealdb\.com\//
            .test(meal.strMealThumb)
              ? meal.strMealThumb
              : '',
          price: meal.strCategory === 'Dessert'
            ? 650
            : prices[index % prices.length]
        };
      });

      // Keep the menu so it survives a local server restart.
      fs.writeFileSync(
        menuFile,
        JSON.stringify(menu, null, 2)
      );
    }

    res.json(menu);
  } catch (error) {
    res.status(503).json({
      error: 'Could not load the menu. Check your internet and click Retry.'
    });
  }
});

// Get saved receipts.
app.get('/api/receipts', function(req, res) {
  res.json(receipts);
});

// Complete an order and save its receipt.
app.post('/api/receipts', function(req, res, next) {
  try {
    if (!Array.isArray(req.body.items) ||
        !req.body.items.length ||
        req.body.items.length > 25) {
      return res.status(400).json({
        error: 'Add an item first.'
      });
    }

    const seen = new Set();
    const items = [];

    for (const item of req.body.items) {
      const product = menu.find(
        product => product.id === item.id
      );

      if (!product ||
          seen.has(item.id) ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          item.quantity > 99) {
        return res.status(400).json({
          error: 'Invalid order item.'
        });
      }

      seen.add(item.id);

      items.push({
        name: product.name,
        price: product.price,
        quantity: item.quantity
      });
    }

    const payment = req.body.payment;

    if (!['cash', 'card'].includes(payment)) {
      return res.status(400).json({
        error: 'Choose a payment method.'
      });
    }

    const subtotal = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const tax = Math.round(subtotal * TAX_RATE);
    const total = subtotal + tax;

    const cash = payment === 'cash'
      ? req.body.cash
      : total;

    if (!Number.isSafeInteger(cash) ||
        cash < total ||
        cash > 10000000) {
      return res.status(400).json({
        error: 'Cash received must cover the total.'
      });
    }

    const receipt = {
      id: 'K-' + randomUUID().slice(0, 8).toUpperCase(),
      date: new Date().toISOString(),
      cashier: req.session.user.name,
      items,
      subtotal,
      tax,
      total,
      payment,
      cash,
      change: cash - total
    };

    const updated = [receipt, ...receipts];

    fs.writeFileSync(
      receiptFile + '.tmp',
      JSON.stringify(updated, null, 2)
    );

    fs.renameSync(receiptFile + '.tmp', receiptFile);

    receipts = updated;

    res.status(201).json(receipt);
  } catch (error) {
    next(error);
  }
});

app.use(function(error, req, res, next) {
  console.error(error.message);

  res.status(500).json({
    error: 'Something went wrong. Try again.'
  });
});

const port = process.env.PORT || 3000;

app.listen(port, '0.0.0.0', function() {
  console.log('Kounter: http://localhost:' + port);
});