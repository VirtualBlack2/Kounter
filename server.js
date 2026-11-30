// Counter POS - progress demo. Express serves the app and saves receipts.
const express = require('express');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { menu: starterMenu, TAX_RATE } = require('./public/catalog');
const app = express();
const dataDirectory = path.join(__dirname, 'data');
let menu = [...starterMenu];
let receipts = [];
let saveQueue = Promise.resolve();

app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/menu', (req, res) => res.json({ menu, taxRate: TAX_RATE }));

// DummyJSON supplies sample recipe names/photos, not prices or payments.
app.post('/api/menu/import', async (req, res, next) => {
  try {
    const response = await fetch('https://dummyjson.com/recipes?limit=12', {
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error('Recipe API is unavailable.');
    const data = await response.json();
    if (!Array.isArray(data.recipes) || !data.recipes.length) throw new Error('No recipes returned.');
    const imported = data.recipes.map(recipe => {
      const dessert = recipe.mealType?.includes('Dessert');
      return {
        id: 'api-' + recipe.id,
        name: recipe.name,
        category: dessert ? 'Desserts' : 'API specials',
        description: recipe.cuisine + ' · imported recipe',
        price: dessert ? 650 : 1295,
        image: /^https:\/\/cdn\.dummyjson\.com\//.test(recipe.image) ? recipe.image : '',
        symbol: dessert ? 'cookie' : 'plate',
        source: 'DummyJSON'
      };
    });
    menu = [...starterMenu, ...imported];
    res.json({ menu, source: 'DummyJSON', count: imported.length });
  } catch (error) {
    res.status(502).json({ error: 'The recipe API could not be reached. The sample menu still works.' });
  }
});

app.get('/api/receipts', (req, res) => res.json(receipts));

app.post('/api/receipts', async (req, res, next) => {
  try {
    const input = req.body;
    if (!Array.isArray(input.items) || !input.items.length || input.items.length > 100) {
      return res.status(400).json({ error: 'Add at least one item to the order.' });
    }
    const seen = new Set();
    const items = input.items.map(item => {
      const product = menu.find(product => product.id === item.id);
      if (!product || seen.has(item.id) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
        throw new Error('One or more items are invalid. Refresh the menu and try again.');
      }
      seen.add(item.id);
      return { id: product.id, name: product.name, price: product.price, quantity: item.quantity };
    });
    if (!['cash', 'card'].includes(input.payment)) throw new Error('Choose cash or demo card.');
    if (!['Takeaway', 'Dine in'].includes(input.orderType)) throw new Error('Choose an order type.');
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = Math.round(subtotal * TAX_RATE);
    const total = subtotal + tax;
    const cash = input.payment === 'cash' ? input.cash : total;
    if (!Number.isSafeInteger(cash) || cash < total || cash > 10000000) throw new Error('Cash received must cover the total.');
    const receipt = {
      id: 'CTR-' + randomUUID().slice(0, 8).toUpperCase(),
      createdAt: new Date().toISOString(),
      customer: String(input.customer || 'Walk-in').trim().slice(0, 60) || 'Walk-in',
      orderType: input.orderType, payment: input.payment,
      items, subtotal, taxRate: TAX_RATE, tax, total, cash, change: cash - total,
      status: 'Demo sale'
    };
    // Serialize writes so two checkouts cannot overwrite each other.
    const save = saveQueue.then(async () => {
      const updated = [receipt, ...receipts];
      await fs.writeFile(path.join(dataDirectory, 'receipts.tmp'), JSON.stringify(updated, null, 2));
      await fs.rename(path.join(dataDirectory, 'receipts.tmp'), path.join(dataDirectory, 'receipts.json'));
      receipts = updated;
    });
    saveQueue = save.catch(() => {});
    await save;
    res.status(201).json(receipt);
  } catch (error) {
    if (/invalid|Choose|Cash/.test(error.message)) return res.status(400).json({ error: error.message });
    next(error);
  }
});

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: 'Unable to save this order. Please try again.' });
});

async function start() {
  await fs.mkdir(dataDirectory, { recursive: true });
  try {
    receipts = JSON.parse(await fs.readFile(path.join(dataDirectory, 'receipts.json'), 'utf8'));
    if (!Array.isArray(receipts)) throw new Error('Receipt file must contain an array.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const portFlag = process.argv.indexOf('--port');
  const port = process.env.PORT || (portFlag >= 0 ? process.argv[portFlag + 1] : 3000);
  return app.listen(port, '0.0.0.0', () => console.log('Counter POS running at http://localhost:' + port));
}

if (require.main === module) start().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { app, start };
