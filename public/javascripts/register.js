(function () {
  var menu = [];

  if (window.kounterUser) window.kounterUser.then(function(user) {
    var greeting = document.getElementById('cashierGreeting');
    if (user && greeting) {
      greeting.textContent =
        'HELLO, ' + (user.name || user.username);
    }
  });

  function updateClock() {
    var clock = document.getElementById('registerClock');
    if (!clock) return;
    clock.textContent =
      new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  }
  updateClock();
  setInterval(updateClock, 1000);

  var activeCategory = 'food';
  var menuPhotos = {};

  var photoPages = {
    'meal-001': 'Hamburger',
    'meal-002': 'Chicken sandwich',
    'meal-003': 'Wrap (food)',
    'meal-004': 'French fries',
    'meal-005': 'Salad',
    'meal-006': 'Tomato soup',
    'meal-007': 'Chicken fingers',
    'meal-008': 'Macaroni and cheese',
    'meal-009': 'Chocolate brownie',
    'meal-010': 'Lemonade',
    'meal-011': 'Bottled water',
    'meal-012': 'Iced tea',
    'meal-013': 'Soft drink',
    'meal-014': 'Pepperoni pizza',
    'meal-015': 'Onion ring',
    'meal-016': 'Hot dog',
    'meal-017': 'Milkshake',
    'meal-018': 'Orange juice',
    'meal-019': 'Coffee',
    'meal-020': 'Root beer',
    'meal-021': 'Cheesecake',
    'meal-022': 'Chocolate chip cookie',
    'meal-023': 'Sundae',
    'meal-024': 'Apple pie'
  };

  document.getElementById('menuTabs').addEventListener('click', function (event) {
    var button = event.target.closest('[data-category]');
    if (!button) return;
    activeCategory = button.dataset.category;
    this.querySelectorAll('button').forEach(function (tab) {
      tab.setAttribute('aria-pressed', tab === button ? 'true' : 'false');
    });
    drawMenu();
  });

  async function loadMenuPhotos() {
    var matchingPages = Object.entries(photoPages).filter(function ([id]) {
      return menu.some(function (item) { return item.id === id; });
    });
    if (!matchingPages.length) return;
    var params = new URLSearchParams({
      action: 'query',
      prop: 'pageimages',
      piprop: 'thumbnail|name',
      pilicense: 'free',
      pithumbsize: '360',
      pilimit: String(matchingPages.length),
      redirects: '1',
      format: 'json',
      formatversion: '2',
      origin: '*',
      titles: matchingPages.map(function (entry) { return entry[1]; }).join('|')
    });

    try {
      var response = await fetch('https://en.wikipedia.org/w/api.php?' + params);
      if (!response.ok) throw new Error('Wikipedia HTTP ' + response.status);
      var data = await response.json();
      if (data.error) throw new Error(data.error.info || data.error.code);
      var query = data.query || {};
      var aliases = [
        ...(query.normalized || []),
        ...(query.redirects || [])
      ];
      var credits = document.getElementById('photoCreditList');

      if (credits) credits.textContent = '';
      matchingPages.forEach(function ([id, title]) {
        aliases.forEach(function (alias) {
          if (alias.from === title) title = alias.to;
        });
        var page = (query.pages || []).find(function (p) {
          return p.title === title;
        });
        if (!page?.thumbnail?.source || !page.pageimage) return;
        menuPhotos[id] = page.thumbnail.source;

        if (!credits) return;
        var li = document.createElement('li');
        var link = document.createElement('a');
        link.href = 'https://en.wikipedia.org/wiki/File:' +
          encodeURIComponent(page.pageimage);
        link.textContent = title + ' photo: source and license';
        li.appendChild(link);
        credits.appendChild(li);
      });

      var creditPanel = document.getElementById('photoCredits');
      if (creditPanel && credits) creditPanel.hidden = !credits.children.length;
      drawMenu();
    } catch (error) {
      console.warn('Kounter menu photos:', error.message);
    }
  }
  var cart = readCart();
  var storageKey = 'kounter-cart';
  var taxRate = 0.0625;

  function money(cents) {
    return '$' + (cents / 100).toFixed(2);
  }

  function readCart() {
    try {
      var saved = JSON.parse(sessionStorage.getItem('kounter-cart') || '[]');
      if (!Array.isArray(saved)) return [];
      return saved.filter(function (item) {
        return item && typeof item.id === 'string' &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0 && item.quantity <= 99;
      });
    } catch (error) {
      return [];
    }
  }

  function saveCart() {
    sessionStorage.setItem(storageKey, JSON.stringify(cart));
    drawCart();
  }

  function findProduct(id) {
    return menu.find(function (item) {
      return item.id === id;
    });
  }

  function drawMenu() {
    var query = document.getElementById('menuSearch').value
      .trim().toLowerCase();
    var products = document.getElementById('products');
    products.textContent = '';

    var visible = menu.filter(function (item) { return item.name.toLowerCase().includes(query); });
    [activeCategory].forEach(function (category) {
      var items = visible.filter(function (item) {
        var group = item.id === 'meal-009' ? 'dessert' : item.category;
        return group === category;
      });
      if (!items.length) return;
      var grid = document.createElement('div');
      grid.className = 'product-grid';
      products.appendChild(grid);
      items.forEach(function (item) {
        var button = document.createElement('button');
        var name = document.createElement('strong');
        var price = document.createElement('span');

        button.type = 'button';
        button.className = 'product-card';
        button.dataset.itemId = item.id;
        name.textContent = item.name;
        price.className = 'product-price';
        price.textContent = money(item.price);
        if (menuPhotos[item.id]) {
          var photo = document.createElement('img');
          photo.className = 'product-photo';
          photo.src = menuPhotos[item.id];
          photo.alt = '';
          photo.loading = 'lazy';
          button.appendChild(photo);
        }
        button.appendChild(name);
        button.appendChild(price);
        grid.appendChild(button);
      });
    });

    if (!products.children.length) {
      products.textContent = 'No menu items match that search.';
    }
  }

  function drawCart() {
    var container = document.getElementById('cartItems');
    var subtotal = 0;
    container.textContent = '';

    cart.forEach(function (cartItem) {
      var product = findProduct(cartItem.id);
      if (!product) return;

      subtotal += product.price * cartItem.quantity;

      var line = document.createElement('div');
      var details = document.createElement('div');
      var title = document.createElement('strong');
      var lineTotal = document.createElement('div');
      var controls = document.createElement('div');

      line.className = 'cart-line';
      title.textContent = product.name;
      lineTotal.textContent = money(product.price * cartItem.quantity);
      details.appendChild(title);
      details.appendChild(lineTotal);
      controls.className = 'quantity-controls';

      [-1, 1].forEach(function (change) {
        var button = document.createElement('button');
        button.type = 'button';
        button.dataset.itemId = product.id;
        button.dataset.change = String(change);
        button.setAttribute(
          'aria-label',
          (change < 0 ? 'Remove one ' : 'Add one ') + product.name
        );
        button.textContent = change < 0 ? '-' : '+';
        controls.appendChild(button);
      });

      var quantity = document.createElement('span');
      quantity.textContent = String(cartItem.quantity);
      controls.insertBefore(quantity, controls.lastChild);
      line.appendChild(details);
      line.appendChild(controls);
      container.appendChild(line);
    });

    if (!container.children.length) {
      container.textContent = 'Your basket is empty.';
    }

    var tax = Math.round(subtotal * taxRate);
    document.getElementById('subtotal').textContent = money(subtotal);
    document.getElementById('tax').textContent = money(tax);
    document.getElementById('total').textContent = money(subtotal + tax);

    var checkout = document.getElementById('checkoutLink');
    checkout.setAttribute('aria-disabled', cart.length ? 'false' : 'true');
  }

  document.getElementById('products').addEventListener('click', function (event) {
    var button = event.target.closest('[data-item-id]');
    if (!button) return;

    var item = cart.find(function (cartItem) {
      return cartItem.id === button.dataset.itemId;
    });

    if (item) {
      item.quantity = Math.min(99, item.quantity + 1);
    } else {
      cart.push({ id: button.dataset.itemId, quantity: 1 });
    }
    saveCart();
  });

  document.getElementById('cartItems').addEventListener('click', function (event) {
    var button = event.target.closest('[data-change]');
    if (!button) return;

    var item = cart.find(function (cartItem) {
      return cartItem.id === button.dataset.itemId;
    });
    if (!item) return;

    item.quantity += Number(button.dataset.change);
    cart = cart.filter(function (cartItem) {
      return cartItem.quantity > 0;
    });
    saveCart();
  });

  document.getElementById('checkoutLink').addEventListener('click', function (event) {
    if (!cart.length) {
      event.preventDefault();
      document.getElementById('cartStatus').textContent =
        'Add a menu item before checkout.';
    }
  });

  document.getElementById('menuSearch').addEventListener('input', drawMenu);

  KounterSocket.request('menu:list')
    .then(function (items) {
      menu = items;
      var availableIds = new Set(menu.map(function (item) {
        return item.id;
      }));
      var savedCount = cart.length;
      cart = cart.filter(function (item, index) {
        return availableIds.has(item.id) &&
          cart.findIndex(function (other) {
            return other.id === item.id;
          }) === index;
      });
      if (cart.length !== savedCount) {
        sessionStorage.setItem(storageKey, JSON.stringify(cart));
        document.getElementById('cartStatus').textContent =
          'Unavailable or duplicate basket items were removed.';
      }
      drawMenu();
      drawCart();
      document.getElementById('menuStatus').textContent =
        'V1.0';
      loadMenuPhotos();
    })
    .catch(function (error) {
      document.getElementById('menuStatus').textContent = error.message;
      document.getElementById('products').textContent =
        'The menu could not be loaded. Refresh to try again.';
    });
})();
