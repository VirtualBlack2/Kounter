# Kounter
https://kounter-tjn7.onrender.com

Kounter is our COMP 335 point-of-sale project. A cashier can sign in, select items, check out a sale, and reopen or print a saved receipt. A manager can use the Admin page to create cashier accounts.

## What we used

- **Node.js and Express:** The server follows the in class structure with `app.js`, `routes/`, and `bin/www`.
- **PostgreSQL:** Stores users, menu items, orders, and the line items for each receipt.
- **bcryptjs:** Handle login, keep users signed in, and hash passwords.
- **WebSockets:** The browser requests the menu and submits sales through an authenticated WebSocket connection.
- **HTML, CSS, and JavaScript:** Build the register, basket, checkout, receipts, and admin pages.
- **Wikimedia PageImages API:** Looks up optional menu thumbnails. PostgreSQL still provides the actual menu and prices, so the register can work without photos.

## What we did

We made a register, checkout, and receipt pages. We put together a familiar Food, Drinks, and Dessert menu, with category buttons and search. The register shows the signed-in cashier's name and the current time. Checkout totals the order, applies tax, calculates change for cash sales, and saves a receipt. Receipts can be opened later. Card checkout is fake.

## How we used AI

We used ChatGPT to write and revise parts of the Express, authentication, and WebSocket integration. It created the skeleton and we just created more from what it already made. It suggested extra menu items; and we constructed a more elaborated the meal deal json file. The AI has implemented many fail safes in case of saving issues or menu recovery when loading or printing.

## WikiMedia API SITE
https://en.wikipedia.org/w/api.php?
