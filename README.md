# Counter POS - progress demo

A restaurant register project for COMP 335. Built with HTML, CSS, JavaScript and Node/Express. Alieu and partner can change the store name, menu and design.

## Run it in VS Code

1. Extract the ZIP (do not run from inside the compressed folder).
2. Open the extracted `counter-pos` folder in VS Code.
3. Open Terminal > New Terminal.
4. Run `npm install` once.
5. Run `npm start`.
6. Open http://localhost:3000 in Chrome or Edge. Keep the terminal running.

Windows shortcut: double-click START-WINDOWS.cmd. It installs packages if needed and starts the server. Then open http://localhost:3000 yourself.

Node 20 or newer is required. You already used Node for the previous assignments. If port 3000 is occupied, stop your other class app with Ctrl+C first.

## Quick preview without installing anything

Open `public/index.html` directly in your browser. The sample menu, checkout and printing work there too. Receipts use that browser's localStorage instead of the Node server. Use the Node version for your presentation; the browser demo has separate receipt history.

## What works

- Restaurant POS layout, responsive for smaller screens.
- Menu categories, search, adding items, quantity controls and removal.
- Takeaway / dine in and optional customer name.
- Calculations use integer cents; the demo tax setting is 6.25%.
- Cash checkout, exact amount buttons and change calculation.
- Simulated card checkout (no real payment processing or card collection).
- Receipt generated from the order, with a narrow paper design inspired by the reference.
- Print the receipt or use the browser's Save as PDF destination.
- Download an individual standalone HTML receipt, reopen it later, and print.
- Saved receipt history, demo sales totals and JSON export.
- Express saves receipts in `data/receipts.json`. Restarting the local server preserves them.
- The Load API menu button imports recipe names/photos from DummyJSON.
- A Project progress screen explains completed work and next steps honestly.

## Free API

Docs: https://dummyjson.com/docs/recipes
Endpoint: https://dummyjson.com/recipes?limit=12

No key is needed for this endpoint. It provides sample data for prototyping. It does NOT provide menu prices, receipt storage, printing or payment processing. We assign sample prices ($12.95 for imported mains, $6.50 for desserts). Imported data/photos need internet. The built-in menu and SVG illustrations still work if the API is down. Menu imports are kept in server memory and can be loaded again after a restart.

The API saves menu data entry, but our app still handles ordering, calculations, checkout and receipt generation.

## Files

- server.js: Express routes, API import, server calculations and file storage.
- public/index.html: page structure, register, receipts, progress and checkout dialogs.
- public/style.css: screen design and receipt print rules.
- public/app.js: events, cart state, fetch calls and generated receipts.
- public/catalog.js: starter menu and demo tax setting (prices in cents).
- data/receipts.json: created automatically after the first server checkout.

## Next phase

- Passport/bcrypt login, cashier and admin permissions.
- PostgreSQL tables for users, products, orders and order_items.
- Admin menu editing and date-filtered sales reports.
- Deploy to Render with DATABASE_URL.

This skeleton does not yet have login, real payment processing, a PostgreSQL database, or access control. The barcode is decorative, not a scannable product/receipt code. Use sample orders only.

Local JSON storage is for this prototype. It is NOT reliable long-term storage on a free Render web service: files can disappear on restart/redeploy. Add PostgreSQL before promising persistent hosted receipts. No API key, account, database or .env is needed to run the local skeleton.
