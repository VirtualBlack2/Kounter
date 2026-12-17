const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

const TAX_RATE = 0.0625;

function requestError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

async function initialize() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Set DATABASE_URL in .env (or Render Environment) before starting Kounter.');
  }
  // The username/password structure from the class authentication example.
  await pool.query(`CREATE TABLE IF NOT EXISTS users (
    id serial PRIMARY KEY,
    username text NOT NULL UNIQUE,
    password text NOT NULL,
    fullname text NOT NULL,
    prefer text NOT NULL
  )`);
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'cashier'");
  const managerName = String(process.env.KOUNTER_ADMIN_USERNAME || 'alieu').trim().toLowerCase();
  if (process.env.KOUNTER_ADMIN_PASSWORD) {
    await seedUser(managerName, 'Manager', process.env.KOUNTER_ADMIN_PASSWORD);
  }
  if (process.env.NODE_ENV !== 'production' && process.env.KOUNTER_DEMO_ACCOUNTS === 'true') {
    await seedUser('alieu', 'Alieu', 'hello');
    await seedUser('joel', 'Joel', 'hello');
  }
  await pool.query("UPDATE users SET role = 'manager' WHERE username = $1 AND role <> 'manager'", [managerName]);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS the_meal_deal_menu (
      id text PRIMARY KEY,
      name text NOT NULL,
      image_url text NOT NULL DEFAULT '',
      price_cents integer NOT NULL CHECK (price_cents >= 0),
      active boolean NOT NULL DEFAULT true
    );

    CREATE TABLE IF NOT EXISTS the_meal_deal_orders (
      id text PRIMARY KEY,
      created_at timestamptz NOT NULL DEFAULT now(),
      cashier text NOT NULL,
      subtotal_cents integer NOT NULL,
      tax_cents integer NOT NULL,
      total_cents integer NOT NULL,
      payment_method text NOT NULL CHECK (payment_method IN ('cash', 'card')),
      cash_received_cents integer NOT NULL,
      change_cents integer NOT NULL
    );

    CREATE TABLE IF NOT EXISTS the_meal_deal_order_items (
      line_id bigserial PRIMARY KEY,
      order_id text NOT NULL REFERENCES the_meal_deal_orders(id) ON DELETE CASCADE,
      menu_id text NOT NULL,
      item_name text NOT NULL,
      unit_price_cents integer NOT NULL,
      quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 99)
    );
  `);

  await pool.query("ALTER TABLE the_meal_deal_menu ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'legacy'");
  const seedPath = path.join(__dirname, 'data', 'the-meal-deal-menu.json');
  const seedMenu = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    for (const item of seedMenu) {
      await client.query(
        `INSERT INTO the_meal_deal_menu (id, name, image_url, price_cents, category)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET category = EXCLUDED.category WHERE the_meal_deal_menu.category = 'legacy'`,
        [String(item.id), item.name, item.image || '', item.price, item.category]
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function getMenu() {
  const { rows } = await pool.query(
    `SELECT id, name, image_url AS image, price_cents AS price, category
     FROM the_meal_deal_menu
     WHERE active = true AND category IN ('food', 'drinks', 'dessert') AND id = ANY($1::text[])
     ORDER BY name`
  );

  return rows;
}

async function getReceipts(id = null) {
  const { rows: orders } = await pool.query(
    `SELECT id, created_at, cashier, subtotal_cents, tax_cents,
            total_cents, payment_method, cash_received_cents, change_cents
     FROM the_meal_deal_orders
     WHERE ($1::text IS NULL OR id = $1)
     ORDER BY created_at DESC
     LIMIT 50`, [id]
  );

  if (!orders.length) return [];

  const { rows: lines } = await pool.query(
    `SELECT order_id, item_name, unit_price_cents, quantity
     FROM the_meal_deal_order_items
     WHERE order_id = ANY($1::text[])
     ORDER BY line_id`,
    [orders.map(order => order.id)]
  );
  const linesByOrder = new Map();

  for (const line of lines) {
    const items = linesByOrder.get(line.order_id) || [];
    items.push({
      name: line.item_name,
      price: line.unit_price_cents,
      quantity: line.quantity
    });
    linesByOrder.set(line.order_id, items);
  }

  return orders.map(order => ({
    id: order.id,
    date: order.created_at.toISOString(),
    cashier: order.cashier,
    items: linesByOrder.get(order.id) || [],
    subtotal: order.subtotal_cents,
    tax: order.tax_cents,
    total: order.total_cents,
    payment: order.payment_method,
    cash: order.cash_received_cents,
    change: order.change_cents
  }));
}

async function createReceipt(payload) {
  if (!payload || !Array.isArray(payload.items) ||
    payload.items.length < 1 || payload.items.length > 25) {
    throw requestError('Add between 1 and 25 menu items.');
  }

  const cashier = typeof payload.cashier === 'string'
    ? payload.cashier.trim()
    : '';
  if (!cashier || cashier.length > 60) {
    throw requestError('Enter a cashier name of 1 to 60 characters.');
  }

  if (!['cash', 'card'].includes(payload.payment)) {
    throw requestError('Choose cash or card.');
  }

  const seen = new Set();
  for (const item of payload.items) {
    if (!item || typeof item.id !== 'string' ||
      seen.has(item.id) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 || item.quantity > 99) {
      throw requestError('One or more order items are invalid.');
    }
    seen.add(item.id);
  }

  const { rows: products } = await pool.query(
    `SELECT id, name, price_cents
     FROM the_meal_deal_menu
     WHERE active = true AND category IN ('food', 'drinks') AND id = ANY($1::text[])`,
    [[...seen]]
  );
  const productsById = new Map(products.map(product => [product.id, product]));
  const items = payload.items.map(item => {
    const product = productsById.get(item.id);
    if (!product) throw requestError('A selected menu item is unavailable.');

    return {
      id: product.id,
      name: product.name,
      price: product.price_cents,
      quantity: item.quantity
    };
  });
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const tax = Math.round(subtotal * TAX_RATE);
  const total = subtotal + tax;
  const cash = payload.payment === 'cash'
    ? payload.cashReceivedCents
    : total;

  if (!Number.isSafeInteger(cash) || cash < total ||
    cash > 10000000) {
    throw requestError('Cash received must cover the total.');
  }

  const receipt = {
    id: 'K-' + randomUUID().slice(0, 8).toUpperCase(),
    cashier,
    items,
    subtotal,
    tax,
    total,
    payment: payload.payment,
    cash,
    change: cash - total
  };
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO the_meal_deal_orders
       (id, cashier, subtotal_cents, tax_cents, total_cents,
        payment_method, cash_received_cents, change_cents)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING created_at`,
      [
        receipt.id, cashier, subtotal, tax, total,
        receipt.payment, cash, receipt.change
      ]
    );

    for (const item of items) {
      await client.query(
        `INSERT INTO the_meal_deal_order_items
         (order_id, menu_id, item_name, unit_price_cents, quantity)
         VALUES ($1, $2, $3, $4, $5)`,
        [receipt.id, item.id, item.name, item.price, item.quantity]
      );
    }

    await client.query('COMMIT');
    receipt.date = rows[0].created_at.toISOString();
    return receipt;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function close() {
  await pool.end();
}

async function findUserByUsername(username) {
  const { rows } = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
  return rows[0];
}

async function findUserById(id) {
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0];
}

async function seedUser(username, name, password) {
  if (await findUserByUsername(username)) return;
  await pool.query(
    'INSERT INTO users (username, password, fullname, prefer) VALUES ($1, $2, $3, $4) ON CONFLICT (username) DO NOTHING',
    [username, await bcrypt.hash(password, 10), name, name]);
}

async function createCashier(username, name, password) {
  const { rows } = await pool.query(
    'INSERT INTO users (username, password, fullname, prefer) VALUES ($1, $2, $3, $4) ON CONFLICT (username) DO NOTHING RETURNING username, prefer',
    [username, await bcrypt.hash(password, 10), name, name]);
  return rows[0];
}

module.exports = {
  createCashier,
  close,
  createReceipt,
  findUserByUsername,
  findUserById,
  getMenu,
  getReceipts,
  initialize
};
