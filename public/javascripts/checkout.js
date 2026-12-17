(function () {
  var cart;
  var menu = [];
  var selectedItems = [];

  function money(cents) {
    return '$' + (cents / 100).toFixed(2);
  }

  function showError(message) {
    document.getElementById('checkoutError').textContent = message;
  }

  function renderOrder() {
    var summary = document.getElementById('orderSummary');
    var subtotal = 0;
    summary.textContent = '';

    selectedItems.forEach(function (cartItem) {
      var row = document.createElement('div');
      var product = menu.find(function (item) {
        return item.id === cartItem.id;
      });
      if (!product) return;

      subtotal += product.price * cartItem.quantity;
      row.className = 'summary-line';

      var label = document.createElement('span');
      var amount = document.createElement('span');
      label.textContent = cartItem.quantity + ' x ' + product.name;
      amount.textContent = money(product.price * cartItem.quantity);
      row.appendChild(label);
      row.appendChild(amount);
      summary.appendChild(row);
    });

    var tax = Math.round(subtotal * 0.0625);
    var total = subtotal + tax;
    [
      ['Subtotal', subtotal],
      ['Tax', tax],
      ['Total', total]
    ].forEach(function (entry, index) {
      var row = document.createElement('div');
      var label = document.createElement('span');
      var amount = document.createElement('span');
      row.className = 'summary-line' + (index === 2 ? ' grand-total' : '');
      label.textContent = entry[0];
      amount.textContent = money(entry[1]);
      row.appendChild(label);
      row.appendChild(amount);
      summary.appendChild(row);
    });
    document.getElementById('cashReceived').value = (total / 100).toFixed(2);
    return total;
  }

  function updatePaymentFields() {
    var cashSelected = document.getElementById('paymentMethod').value === 'cash';
    document.getElementById('cashRow').hidden = !cashSelected;
    document.getElementById('cashReceived').required = cashSelected;
    document.getElementById('cardMessage').hidden = cashSelected;
  }

  try {
    cart = JSON.parse(sessionStorage.getItem('kounter-cart') || '[]');
    if (!Array.isArray(cart)) cart = [];
  } catch (error) {
    cart = [];
  }

  window.kounterUser.then(function (user) {
    if (user) document.getElementById('cashier').value = user.name;
  });
  document.getElementById('paymentMethod').addEventListener(
    'change',
    updatePaymentFields
  );

  KounterSocket.request('menu:list')
    .then(function (items) {
      menu = items;
      selectedItems = cart.filter(function (cartItem) {
        return cartItem && typeof cartItem.id === 'string' &&
          Number.isInteger(cartItem.quantity) &&
          cartItem.quantity > 0 && cartItem.quantity <= 99 &&
          menu.some(function (item) {
            return item.id === cartItem.id;
          });
      });

      if (!selectedItems.length) {
        document.getElementById('checkoutStatus').textContent =
          'Your basket is empty. Return to the register to add items.';
        document.getElementById('completeSale').disabled = true;
        return;
      }

      renderOrder();
      document.getElementById('completeSale').disabled = false;
      document.getElementById('checkoutStatus').textContent =
        'Order loaded. Choose a payment method to continue.';
    })
    .catch(function (error) {
      document.getElementById('checkoutStatus').textContent = error.message;
      document.getElementById('completeSale').disabled = true;
    });

  document.getElementById('checkoutForm').addEventListener('submit', function (event) {
    event.preventDefault();
    showError('');

    var payment = document.getElementById('paymentMethod').value;
    var payload = {
      payment: payment,
      items: selectedItems.map(function (item) {
        return { id: item.id, quantity: item.quantity };
      })
    };

    if (payment === 'cash') {
      payload.cashReceivedCents =
        Math.round(Number(document.getElementById('cashReceived').value) * 100);
    }

    var button = document.getElementById('completeSale');
    button.disabled = true;
    button.textContent = 'Saving sale...';

    KounterSocket.request('receipt:create', payload)
      .then(function (receipt) {
        sessionStorage.removeItem('kounter-cart');
        window.location.assign('/receipt/' + encodeURIComponent(receipt.id));
      })
      .catch(function (error) {
        showError(error.message);
        button.disabled = false;
        button.textContent = 'Complete sale';
      });
  });

  updatePaymentFields();
})();
