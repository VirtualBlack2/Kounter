(function () {
  function money(cents) {
    return '$' + (cents / 100).toFixed(2);
  }

  function addLine(container, label, value, className) {
    var line = document.createElement('div');
    var labelNode = document.createElement('span');
    var valueNode = document.createElement('span');
    line.className = 'receipt-line' + (className ? ' ' + className : '');
    labelNode.textContent = label;
    valueNode.textContent = value;
    line.appendChild(labelNode);
    line.appendChild(valueNode);
    container.appendChild(line);
  }

  function renderReceipt(receipt) {
    var paper = document.getElementById('receiptPaper');
    var heading = document.createElement('h2');
    var center = document.createElement('p');
    var rule = document.createElement('hr');

    heading.textContent = 'KOUNTER';
    center.className = 'receipt-center';
    center.textContent = 'REGISTER RECEIPT';
    paper.appendChild(heading);
    paper.appendChild(center);
    paper.appendChild(rule);
    addLine(paper, 'Receipt', receipt.id);
    addLine(paper, 'Date', new Date(receipt.date).toLocaleString());
    addLine(paper, 'Cashier', receipt.cashier);
    paper.appendChild(document.createElement('hr'));

    var itemTitle = document.createElement('h3');
    itemTitle.className = 'receipt-items-title';
    itemTitle.textContent = 'ITEMS';
    paper.appendChild(itemTitle);
    receipt.items.forEach(function (item) {
      addLine(
        paper,
        item.quantity + ' x ' + item.name,
        money(item.price * item.quantity)
      );
    });

    paper.appendChild(document.createElement('hr'));
    addLine(paper, 'Subtotal', money(receipt.subtotal));
    addLine(paper, 'Tax', money(receipt.tax));
    addLine(paper, 'Total', money(receipt.total), 'grand-total');
    addLine(
      paper,
      receipt.payment === 'cash' ? 'Cash received' : 'Platinum Monopoly Card',
      money(receipt.cash)
    );
    if (receipt.payment === 'cash') {
      addLine(paper, 'Change', money(receipt.change));
    }

    var thanks = document.createElement('p');
    thanks.className = 'receipt-center';
    thanks.textContent = 'Thank you!';
    paper.appendChild(document.createElement('hr'));
    paper.appendChild(thanks);
    document.getElementById('receiptStatus').textContent = '';
    paper.hidden = false;
    document.getElementById('printReceipt').disabled = false;
  }

  var receiptId = decodeURIComponent(
    window.location.pathname.slice('/receipt/'.length)
  );

  KounterSocket.request('receipt:get', { id: receiptId }).then(renderReceipt)
    .catch(function (error) {
      document.getElementById('receiptStatus').textContent = error.message;
    });

  document.getElementById('printReceipt').addEventListener('click', function () {
    window.print();
  });
})();
