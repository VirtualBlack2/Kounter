// Browser code: render menu/cart, call Express, and generate a receipt.
const $ = selector => document.querySelector(selector);
const money = cents => new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'}).format(cents / 100);
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icons = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  receipt:'<path d="M5 3h14v19l-3-2-4 2-4-2-3 2V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  layers:'<path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  refresh:'<path d="M20 8a8 8 0 0 0-14-3L3 8m0-5v5h5M4 16a8 8 0 0 0 14 3l3-3m0 5v-5h-5"/>',
  user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  card:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M2 9h20M6 15h4"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  printer:'<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v8H6zM17 11h1"/>',
  bag:'<path d="M5 7h14l2 14H3L5 7Z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.bag}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

// Simple original SVG food drawings keep the starter menu usable offline.
function food(symbol) {
  const shapes = {
    burger:'<path d="M14 39c0-31 68-31 68 0" fill="#eab665"/><path d="M16 36h64" stroke="#d79b46" stroke-width="3"/><path d="m14 43 10 6 10-5 12 5 14-5 12 5 11-6" fill="none" stroke="#80a96c" stroke-width="8"/><rect x="13" y="50" width="70" height="10" rx="5" fill="#79533f"/><path d="m20 60 15 9 13-9h27" fill="#f2cb64"/><path d="M15 65h67v7c0 12-67 12-67 0Z" fill="#eab665"/><path d="m33 26 2 2m12-8 2 2m14 4 2 2" stroke="#fff2c7" stroke-width="3"/>',
    pizza:'<path d="m16 77 31-65 34 65Z" fill="#e4ad62"/><path d="m24 70 24-48 26 48Z" fill="#f6ce73"/><path d="M16 77q32 10 65 0" fill="none" stroke="#cc9255" stroke-width="8"/><g fill="#c86c50"><circle cx="43" cy="44" r="5"/><circle cx="57" cy="62" r="6"/><circle cx="33" cy="66" r="5"/></g><path d="m49 55 5-8m-14 23 4-6" stroke="#5f9b60" stroke-width="4"/>',
    fries:'<g fill="#efc15e" stroke="#ddb04f" stroke-width="1"><path d="m22 55-5-38 9-2 5 42M35 55V10h9v48M49 57l3-44 9 1-3 44M62 58l9-41 9 2-9 41"/></g><path d="m17 48 9 34h43l10-34-16 5-15-7-15 7Z" fill="#cc7356"/><path d="M35 65q13 13 26 0" stroke="#f8e6cf" stroke-width="3" fill="none"/>',
    drink:'<path d="m31 25 5 58h28l5-58Z" fill="#a6cbd0"/><path d="m34 40 4 39h24l4-39Z" fill="#e3f0e9"/><path d="M28 25h44M48 50l9-39h16" stroke="#578d80" stroke-width="5" fill="none"/><path d="m41 46 9 1m3 17 8 1" stroke="#fff" stroke-width="6"/>',
    cookie:'<circle cx="48" cy="48" r="33" fill="#d8a16d"/><circle cx="48" cy="48" r="27" fill="#e6b580"/><g fill="#765746"><circle cx="35" cy="33" r="5"/><circle cx="62" cy="39" r="5"/><circle cx="48" cy="57" r="6"/><circle cx="29" cy="58" r="4"/><circle cx="61" cy="65" r="4"/></g>',
    salad:'<path d="M14 46a34 34 0 0 0 68 0Z" fill="#ebede2"/><path d="M17 46h62" stroke="#8ba890" stroke-width="4"/><g fill="#82ab73"><circle cx="29" cy="35" r="12"/><circle cx="47" cy="32" r="15"/><circle cx="66" cy="36" r="12"/></g><circle cx="36" cy="40" r="7" fill="#d68364"/><circle cx="59" cy="33" r="7" fill="#d68364"/><path d="m40 24 10 8m9 10 12-3" stroke="#e8ca6e" stroke-width="5"/>',
    rings:'<g fill="none" stroke="#dfb365" stroke-width="10"><ellipse cx="35" cy="40" rx="20" ry="16"/><ellipse cx="60" cy="55" rx="20" ry="16"/><ellipse cx="34" cy="68" rx="19" ry="12"/></g>',
    plate:'<ellipse cx="48" cy="55" rx="40" ry="26" fill="#e7eadd"/><ellipse cx="48" cy="52" rx="29" ry="18" fill="#f4cd81"/><path d="M27 48q12-14 20 0t22 0M27 57q10-12 21 0t20 0" stroke="#c67951" stroke-width="5" fill="none"/><path d="m41 37 7-7m6 11 7-8" stroke="#7da46c" stroke-width="4"/>'
  };
  return `<svg viewBox="0 0 96 96" aria-hidden="true">${shapes[symbol] || shapes.plate}</svg>`;
}

let menu = [...POS_CATALOG.menu];
let cart = new Map();
let receipts = [];
let category = 'All items';
let orderType = 'Takeaway';
let backend = false;
let taxRate = POS_CATALOG.TAX_RATE;
let selectedReceipt = null;
let toastTimer;
let currentView = 'register';
const STORAGE_KEY = 'counter-pos-receipts-v1';

function toast(message) {
  $('#toast').textContent = message;
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').hidden = true, 4500);
}
async function api(url, options) {
  const response = await fetch(url, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'The request could not be completed.');
  return body;
}
function totals() {
  const subtotal = [...cart.values()].reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = Math.round(subtotal * taxRate);
  return {subtotal, tax, total: subtotal + tax};
}
function renderMenu() {
  const categories = ['All items', ...new Set(menu.map(item => item.category))];
  $('#categories').innerHTML = categories.map(name => `<button class="${name === category ? 'active' : ''}" data-category="${escapeHTML(name)}" aria-pressed="${name === category}">${escapeHTML(name)}</button>`).join('');
  const query = $('#menu-search').value.trim().toLowerCase();
  const shown = menu.filter(item => (category === 'All items' || category === item.category) && (item.name + ' ' + item.description).toLowerCase().includes(query));
  $('#category-heading').textContent = category;
  $('#item-count').textContent = shown.length + ' items';
  $('#menu-grid').innerHTML = shown.length ? shown.map(item => `<button class="product" data-product="${escapeHTML(item.id)}" aria-label="Add ${escapeHTML(item.name)}, ${money(item.price)}"><div class="product-visual">${item.image ? `<img src="${escapeHTML(item.image)}" alt="" loading="lazy">` : food(item.symbol)}</div><div class="product-body"><h3>${escapeHTML(item.name)}</h3><p>${escapeHTML(item.description)}</p><div class="product-bottom"><span class="product-price">${money(item.price)}</span><span class="add-icon" aria-hidden="true">+</span></div></div></button>`).join('') : '<p class="no-items">No items found. Try a different search.</p>';
  $('#menu-grid').querySelectorAll('img').forEach(img => img.addEventListener('error', () => img.parentElement.innerHTML = food('plate'), {once:true}));
}
function renderCart() {
  const items = [...cart.values()];
  $('#cart-count').textContent = items.reduce((sum, item) => sum + item.quantity, 0);
  $('#cart').innerHTML = items.length ? items.map(item => `<div class="cart-item"><div class="cart-item-top"><span>${escapeHTML(item.name)}</span><strong>${money(item.price * item.quantity)}</strong></div><div class="cart-item-controls"><div class="quantity-control"><button data-adjust="${escapeHTML(item.id)}" data-delta="-1" aria-label="Decrease ${escapeHTML(item.name)}">−</button><span>${item.quantity}</span><button data-adjust="${escapeHTML(item.id)}" data-delta="1" aria-label="Increase ${escapeHTML(item.name)}">+</button></div><button class="remove-item" data-remove="${escapeHTML(item.id)}">Remove</button></div></div>`).join('') : `<div class="empty-cart"><div class="empty-icon">${icon('bag')}</div><h3>A fresh start.</h3><p>Add an item from the menu<br>to start this order.</p></div>`;
  const {subtotal, tax, total} = totals();
  $('#subtotal').textContent = money(subtotal);
  $('#tax').textContent = money(tax);
  $('#total').textContent = money(total);
  $('#checkout-total').textContent = money(total);
  $('#checkout').disabled = !items.length;
  $('#clear-order').disabled = !items.length;
}
function renderReceipts() {
  $('#receipt-count').textContent = receipts.length;
  $('#stat-orders').textContent = receipts.length;
  const sales = receipts.reduce((sum, receipt) => sum + receipt.total, 0);
  $('#stat-sales').textContent = money(sales);
  $('#stat-average').textContent = money(receipts.length ? Math.round(sales / receipts.length) : 0);
  $('#export-receipts').disabled = !receipts.length;
  $('#receipt-list').innerHTML = receipts.length ? receipts.map(receipt => `<div class="receipt-row"><div class="receipt-id">${escapeHTML(receipt.id)}<small>${escapeHTML(receipt.orderType)}</small></div><div>${escapeHTML(receipt.customer)}<small>${receipt.items.reduce((sum, item) => sum + item.quantity, 0)} items</small></div><div class="receipt-time">${new Date(receipt.createdAt).toLocaleDateString()}<small>${new Date(receipt.createdAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></div><div class="receipt-payment">${money(receipt.total)}<small>${receipt.payment === 'cash' ? 'Cash' : 'Demo card'}</small></div><button class="button secondary" data-receipt="${escapeHTML(receipt.id)}">View</button></div>`).join('') : `<div class="empty-cart"><div class="empty-icon">${icon('receipt')}</div><h3>No receipts yet.</h3><p>Complete your first demo sale<br>and it will be saved here.</p></div>`;
}
function switchView(view) {
  currentView = view;
  document.querySelectorAll('.view').forEach(el => el.hidden = el.id !== view + '-view');
  document.querySelectorAll('[data-view]').forEach(el => el.classList.toggle('active', el.dataset.view === view));
  $('#page-label').textContent = {register:'Register',receipts:'Receipts',project:'Project progress'}[view];
  if (view === 'receipts') renderReceipts();
}
function receiptMarkup(receipt) {
  const date = new Date(receipt.createdAt);
  return `<div class="receipt-center"><p>****************************</p><div class="receipt-shop">COUNTER</div><p>Kitchen & counter · Terminal 01</p><h3>SALES RECEIPT</h3><p>****************************</p></div><div class="receipt-meta"><div class="receipt-line"><span>${date.toLocaleDateString()}</span><span>${date.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span></div><p>Order ${escapeHTML(receipt.id)}</p><p>${escapeHTML(receipt.customer)} · ${escapeHTML(receipt.orderType)}</p></div><hr class="receipt-rule">${receipt.items.map(item => `<div class="receipt-line receipt-item"><span>${item.quantity} x ${escapeHTML(item.name)}<small>@ ${money(item.price)} each</small></span><span>${money(item.quantity * item.price)}</span></div>`).join('')}<hr class="receipt-rule"><div class="receipt-line"><span>SUBTOTAL</span><span>${money(receipt.subtotal)}</span></div><div class="receipt-line"><span>TAX (${(receipt.taxRate * 100).toFixed(2)}%)</span><span>${money(receipt.tax)}</span></div><div class="receipt-line receipt-grand"><span>TOTAL</span><span>${money(receipt.total)}</span></div><div class="receipt-line"><span>${receipt.payment === 'cash' ? 'CASH' : 'DEMO CARD'}</span><span>${money(receipt.cash)}</span></div>${receipt.payment === 'cash' ? `<div class="receipt-line"><span>CHANGE</span><span>${money(receipt.change)}</span></div>` : ''}<hr class="receipt-rule"><div class="receipt-center"><p class="receipt-thanks">*** THANK YOU FOR STOPPING BY ***</p><p>See you at the counter.</p><div class="barcode" aria-hidden="true"></div><div class="barcode-note">DECORATIVE BARCODE · ${escapeHTML(receipt.id)}</div><p style="font-size:9px;margin-top:16px">CLASS PROJECT · DEMO SALE<br>No actual payment was processed.</p></div>`;
}
function showReceipt(receipt) {
  selectedReceipt = receipt;
  $('#receipt-paper').innerHTML = receiptMarkup(receipt);
  $('#receipt-dialog').showModal();
}
function updateChange() {
  const cash = Math.round(Number($('#cash-received').value) * 100);
  $('#change-due').textContent = money(Math.max(0, cash - totals().total));
}
function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], {type}));
  const link = document.createElement('a');
  link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => switchView(button.dataset.view)));
$('#menu-search').addEventListener('input', renderMenu);
$('#categories').addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (button) {category = button.dataset.category; renderMenu();}
});
$('#menu-grid').addEventListener('click', event => {
  const button = event.target.closest('[data-product]');
  if (!button) return;
  const item = menu.find(item => item.id === button.dataset.product);
  const current = cart.get(item.id);
  if (current?.quantity >= 99) return toast('Maximum quantity is 99 per item.');
  cart.set(item.id, {...item, quantity:(current?.quantity || 0) + 1});
  renderCart();
});
$('#cart').addEventListener('click', event => {
  const adjust = event.target.closest('[data-adjust]');
  const remove = event.target.closest('[data-remove]');
  if (remove) cart.delete(remove.dataset.remove);
  if (adjust) {
    const item = cart.get(adjust.dataset.adjust);
    item.quantity += Number(adjust.dataset.delta);
    if (item.quantity <= 0) cart.delete(item.id);
    if (item.quantity > 99) item.quantity = 99;
  }
  renderCart();
});
$('#clear-order').addEventListener('click', () => {cart.clear(); renderCart();});
document.querySelectorAll('[data-type]').forEach(button => button.addEventListener('click', () => {
  orderType = button.dataset.type;
  document.querySelectorAll('[data-type]').forEach(el => el.classList.toggle('selected', el === button));
}));
$('#checkout').addEventListener('click', () => {
  $('#payment-error').textContent = '';
  $('#payment-total').textContent = money(totals().total);
  $('#cash-received').value = (totals().total / 100).toFixed(2);
  updateChange();
  $('#payment-dialog').showModal();
});
document.querySelectorAll('.close-dialog').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click', event => {if (event.target === dialog && event.offsetX >= dialog.clientWidth) dialog.close();}));
$('#payment-form').addEventListener('change', () => {
  const cash = $('#payment-form input[name="payment"]:checked').value === 'cash';
  $('#cash-fields').hidden = !cash;
  $('#card-note').hidden = cash;
});
$('#cash-received').addEventListener('input', updateChange);
$('#exact-cash').addEventListener('click', () => {$('#cash-received').value = (totals().total / 100).toFixed(2); updateChange();});
document.querySelectorAll('[data-cash]').forEach(button => button.addEventListener('click', () => {$('#cash-received').value = button.dataset.cash; updateChange();}));

$('#payment-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('#complete-sale');
  const payment = $('#payment-form input[name="payment"]:checked').value;
  const cash = Math.round(Number($('#cash-received').value) * 100);
  $('#payment-error').textContent = '';
  if (payment === 'cash' && (!$('#cash-received').value || !Number.isSafeInteger(cash) || cash < totals().total)) {
    $('#payment-error').textContent = 'Cash received must cover the total.'; return;
  }
  button.disabled = true; button.textContent = 'Saving order…';
  try {
    const customer = $('#customer').value.trim() || 'Walk-in';
    let receipt;
    if (backend) {
      receipt = await api('/api/receipts', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({items:[...cart.values()].map(item => ({id:item.id,quantity:item.quantity})), customer, orderType, payment, cash})});
    } else {
      const amounts = totals();
      receipt = {id:'CTR-' + crypto.randomUUID().slice(0,8).toUpperCase(),createdAt:new Date().toISOString(),customer,orderType,payment,items:[...cart.values()],...amounts,taxRate,cash:payment === 'cash' ? cash : amounts.total,change:payment === 'cash' ? cash - amounts.total : 0,status:'Demo sale'};
      // Write storage before updating the UI; a failed save must not claim success.
      localStorage.setItem(STORAGE_KEY, JSON.stringify([receipt,...receipts]));
    }
    receipts.unshift(receipt);
    cart.clear(); $('#customer').value = '';
    renderCart(); renderReceipts();
    $('#payment-dialog').close(); showReceipt(receipt);
  } catch (error) {
    $('#payment-error').textContent = error.message;
  } finally {button.disabled = false; button.textContent = 'Complete demo sale';}
});
$('#receipt-list').addEventListener('click', event => {
  const button = event.target.closest('[data-receipt]');
  if (button) showReceipt(receipts.find(receipt => receipt.id === button.dataset.receipt));
});
$('#print-receipt').addEventListener('click', () => window.print());
$('#download-receipt').addEventListener('click', () => {
  const markup = receiptMarkup(selectedReceipt);
  const css = '.receipt-paper{font:12px Courier New,monospace;max-width:310px;padding:25px;margin:20px auto;color:#222}.receipt-center{text-align:center}.receipt-shop{font-size:24px;letter-spacing:3px;font-weight:bold}.receipt-rule{border:0;border-top:1px dashed #222;margin:18px 0}.receipt-line{display:flex;justify-content:space-between;gap:15px;margin:10px 0}.receipt-line>span:last-child{white-space:nowrap}.receipt-item small{display:block;font-size:10px}.receipt-grand{font-size:16px;font-weight:bold}.receipt-meta{font-size:10px}.barcode{height:45px;margin:20px 0;background:repeating-linear-gradient(90deg,#111 0 2px,#fff 2px 5px,#111 5px 6px,#fff 6px 9px,#111 9px 13px,#fff 13px 16px);print-color-adjust:exact}.barcode-note{font-size:8px;overflow-wrap:anywhere}@media print{button{display:none}@page{margin:5mm}}';
  download(selectedReceipt.id + '.html', `<!DOCTYPE html><html lang="en"><meta charset="UTF-8"><title>${escapeHTML(selectedReceipt.id)}</title><style>${css}</style><body><article class="receipt-paper">${markup}</article></body></html>`, 'text/html');
});
$('#export-receipts').addEventListener('click', () => download('counter-receipts.json', JSON.stringify(receipts,null,2),'application/json'));
$('#import-menu').addEventListener('click', async () => {
  const button = $('#import-menu'); button.disabled = true;
  try {
    let data;
    if (backend) data = await api('/api/menu/import', {method:'POST'});
    else {
      const response = await fetch('https://dummyjson.com/recipes?limit=12', {signal:AbortSignal.timeout(8000)});
      if (!response.ok) throw new Error('The recipe API could not be reached. The sample menu still works.');
      const result = await response.json();
      if (!Array.isArray(result.recipes) || !result.recipes.length) throw new Error('No recipes returned.');
      data = {menu:[...POS_CATALOG.menu,...result.recipes.map(recipe => ({id:'api-'+recipe.id,name:recipe.name,category:recipe.mealType?.includes('Dessert') ? 'Desserts' : 'API specials',description:recipe.cuisine+' · imported recipe',price:recipe.mealType?.includes('Dessert')?650:1295,image:/^https:\/\/cdn\.dummyjson\.com\//.test(recipe.image) ? recipe.image : '',symbol:'plate'}))]};
    }
    menu = data.menu; category = 'API specials'; $('#menu-search').value = '';
    if (!menu.some(item => item.category === category)) category = 'All items';
    renderMenu();
    $('#menu-source').textContent = 'Recipe names & photos: DummyJSON · prices set by our app for this demo';
    toast('Imported 12 recipes. Demo prices applied.');
  } catch (error) {toast(error.message);} finally {button.disabled = false;}
});

async function init() {
  $('#today').textContent = new Date().toLocaleDateString('en-US', {weekday:'short',month:'short',day:'numeric'});
  renderMenu(); renderCart();
  if (location.protocol !== 'file:') {
    try {
      const data = await api('/api/menu');
      const saved = await api('/api/receipts');
      if (!Array.isArray(data.menu) || !Array.isArray(saved)) throw new Error('Unexpected server response');
      menu = data.menu; taxRate = data.taxRate; receipts = saved; backend = true;
    } catch (error) {backend = false;}
  }
  if (!backend) {
    try {const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); if (Array.isArray(stored)) receipts = stored;}
    catch (error) {toast('Browser receipt storage is unavailable. Start the Node server for saved orders.');}
  }
  $('#connection').textContent = backend ? 'Local server connected' : 'Browser demo';
  renderMenu(); renderCart(); renderReceipts();
}
init();
