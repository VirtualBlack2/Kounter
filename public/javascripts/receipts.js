(function () {
  function money(cents) {
    return '$' + (cents / 100).toFixed(2);
  }

  function addReceipt(receipt) {
    var item = document.createElement('li');
    var link = document.createElement('a');
    var details = document.createElement('span');
    var amount = document.createElement('strong');

    link.href = '/receipt/' + encodeURIComponent(receipt.id);
    details.textContent = receipt.id + ' | ' +
      new Date(receipt.date).toLocaleString() + ' | ' +
      receipt.cashier + ' | ' + receipt.payment.toUpperCase();
    amount.textContent = money(receipt.total);
    link.appendChild(details);
    link.appendChild(amount);
    item.appendChild(link);
    document.getElementById('receiptList').appendChild(item);
  }

  function loadReceipts() {
    KounterSocket.request('receipts:list')
      .then(function (receipts) {
        var status = document.getElementById('receiptStatus');
        var list = document.getElementById('receiptList');
        list.textContent = '';

        if (!receipts.length) {
          status.textContent = 'There are no saved receipts yet.';
          return;
        }

        receipts.forEach(addReceipt);
        status.textContent = 'Showing the latest ' + receipts.length + ' receipts.';
      })
      .catch(function (error) {
        document.getElementById('receiptStatus').textContent = error.message;
      });
  }
  KounterSocket.on('receipt-created', loadReceipts);
  loadReceipts();
})();
