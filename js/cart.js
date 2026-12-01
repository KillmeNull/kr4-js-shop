/* Состояние корзины и localStorage */
const cartStorageKey = 'shop-cart';
const cartPromoCode = '1C10';
const cartMaxQuantity = 99;
// В items храним только ID и количество. Данные товаров берём из products.
let cartState = readCartState();

function readCartState() {
  const saved = readShopData(cartStorageKey, null);
  if (!saved || !Array.isArray(saved.items)) {
    return { items: [], promo: '' };
  }

  // Проверяем сохранённые позиции по текущему списку товаров.
  const items = [];
  for (const item of saved.items) {
    if (!item || !Number.isInteger(item.productId) || !Number.isInteger(item.quantity) ||
        item.quantity < 1 || item.quantity > cartMaxQuantity) {
      continue;
    }

    const product = findProductById(products, item.productId);
    if (product && product.isAvailable && !items.some(row => row.productId === item.productId)) {
      items.push({ productId: item.productId, quantity: item.quantity });
    }
  }

  const promo = items.length > 0 && saved.promo === cartPromoCode ? cartPromoCode : '';
  return { items, promo };
}

function saveCart() {
  saveShopData(cartStorageKey, cartState);
}

// При изменении хранилища каждая страница обновляет свою часть интерфейса.
function watchCart(updateView) {
  watchShopData(cartStorageKey, () => {
    cartState = readCartState();
    updateView();
  });
}

/* Добавление товара из каталога */
function addProductToCart(productId) {
  const product = findProductById(products, productId);
  if (!product || !product.isAvailable) {
    return false;
  }

  // У одного товара одна строка. Повторный клик увеличивает её количество.
  const item = cartState.items.find(row => row.productId === productId);
  if (item && item.quantity === cartMaxQuantity) {
    return false;
  }

  if (item) {
    item.quantity += 1;
  } else {
    cartState.items.push({ productId, quantity: 1 });
  }
  saveCart();
  return true;
}

/* Количество, цены и скидки */
// Складываем штуки по всем позициям.
function getCartQuantity() {
  return cartState.items.reduce((quantity, item) => quantity + item.quantity, 0);
}

// Храним результаты расчётов в копейках, чтобы округление было предсказуемым.
function getProductPriceInKopecks(product) {
  return Math.round(calculateFinalPrice(product.price, product.discountPercent) * 100);
}

function formatShopPrice(kopecks) {
  return formatPrice((kopecks / 100).toLocaleString('ru-RU', { maximumFractionDigits: 2 }));
}

function getCartTotals() {
  // За один проход считаем исходную сумму и сумму после скидок на товары.
  const totals = cartState.items.reduce((sum, item) => {
    const product = findProductById(products, item.productId);
    sum.basePrice += Math.round(product.price * 100) * item.quantity;
    sum.discountedPrice += getProductPriceInKopecks(product) * item.quantity;
    return sum;
  }, { basePrice: 0, discountedPrice: 0 });

  // Промокод применяется к сумме после скидок на товары.
  const promoDiscount = cartState.promo ? Math.round(totals.discountedPrice * 0.1) : 0;
  return {
    basePrice: totals.basePrice,
    productDiscount: totals.basePrice - totals.discountedPrice,
    promoDiscount,
    total: totals.discountedPrice - promoDiscount
  };
}

/* Строки товаров на странице корзины */
function createCartButton(text, name, action, id, disabled = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.classList.add('button', 'button--secondary');
  button.textContent = text;
  button.setAttribute('aria-label', name);
  button.dataset.cartAction = action;
  button.dataset.productId = id;
  button.disabled = disabled;
  return button;
}

function createCartRow(item) {
  const product = findProductById(products, item.productId);
  const price = getProductPriceInKopecks(product);
  const row = document.createElement('li');
  row.classList.add('cart-item');

  const details = document.createElement('div');
  const title = document.createElement('h3');
  title.textContent = product.title;
  const unitPrice = document.createElement('p');
  unitPrice.textContent = formatShopPrice(price) + ' за шт.';
  details.append(title, unitPrice);

  const controls = document.createElement('div');
  controls.classList.add('cart-item__controls');
  const quantity = document.createElement('span');
  quantity.textContent = item.quantity + ' шт.';
  controls.append(
    createCartButton('−', 'Уменьшить количество: ' + product.title, 'decrease', item.productId, item.quantity === 1),
    quantity,
    createCartButton('+', 'Увеличить количество: ' + product.title, 'increase', item.productId, item.quantity === cartMaxQuantity),
    createCartButton('Удалить', 'Удалить: ' + product.title, 'remove', item.productId)
  );

  const lineTotal = document.createElement('strong');
  lineTotal.textContent = formatShopPrice(price * item.quantity);
  row.append(details, controls, lineTotal);
  return row;
}

/* Отрисовка и события на cart.html */
const cartPage = document.querySelector('[data-cart-page]');

if (cartPage) {
  const cartItems = cartPage.querySelector('#cart-items');
  const cartEmpty = cartPage.querySelector('#cart-empty');
  const cartContents = cartPage.querySelector('#cart-contents');
  const cartQuantity = cartPage.querySelector('#cart-quantity');
  const promoForm = cartPage.querySelector('#cart-promo-form');
  const promoInput = cartPage.querySelector('#cart-promo');
  const promoMessage = cartPage.querySelector('#cart-promo-message');
  const removePromo = cartPage.querySelector('#cart-remove-promo');
  const promoAppliedMessage = 'Промокод ' + cartPromoCode + ' применён.';

  function renderCart() {
    const hasItems = cartState.items.length > 0;
    cartItems.replaceChildren(...cartState.items.map(createCartRow));
    cartQuantity.textContent = 'Товаров в корзине: ' + getCartQuantity();
    cartEmpty.hidden = hasItems;
    cartContents.hidden = !hasItems;
    removePromo.hidden = !cartState.promo;

    const totals = getCartTotals();
    cartPage.querySelector('#cart-subtotal').textContent = formatShopPrice(totals.basePrice);
    cartPage.querySelector('#cart-discount').textContent = formatShopPrice(totals.productDiscount);
    cartPage.querySelector('#cart-promo-discount').textContent = formatShopPrice(totals.promoDiscount);
    cartPage.querySelector('#cart-total').textContent = formatShopPrice(totals.total);
  }

  function restorePromo() {
    promoInput.value = cartState.promo;
    promoMessage.textContent = cartState.promo ? promoAppliedMessage : '';
  }

  // Один обработчик на списке работает и после замены строк в renderCart().
  function handleCartItemClick(event) {
    const button = event.target.closest('button[data-cart-action]');
    if (!button || button.disabled) {
      return;
    }

    const id = Number(button.dataset.productId);
    const action = button.dataset.cartAction;
    const item = cartState.items.find(row => row.productId === id);
    if (!item) {
      return;
    }

    if (action === 'remove') {
      cartState.items = cartState.items.filter(row => row.productId !== id);
      if (cartState.items.length === 0) {
        cartState.promo = '';
        promoInput.value = '';
        promoMessage.textContent = '';
      }
    } else if (action === 'decrease' && item.quantity > 1) {
      item.quantity -= 1;
    } else if (action === 'increase' && item.quantity < cartMaxQuantity) {
      item.quantity += 1;
    }

    saveCart();
    renderCart();

    // После перерисовки возвращаем фокус доступной кнопке или ссылке.
    const currentButton = cartItems.querySelector('[data-product-id="' + id + '"][data-cart-action="' + action + '"]:enabled');
    const nextButton = currentButton || cartItems.querySelector('button:enabled') || cartEmpty.querySelector('a');
    nextButton.focus();
  }

  function handlePromoSubmit(event) {
    event.preventDefault();
    if (promoInput.value.trim().toUpperCase() !== cartPromoCode) {
      promoMessage.textContent = 'Промокод не найден.';
      return;
    }

    cartState.promo = cartPromoCode;
    promoInput.value = cartPromoCode;
    promoMessage.textContent = promoAppliedMessage + ' Скидка 10%.';
    saveCart();
    renderCart();
  }

  function handlePromoRemoval() {
    cartState.promo = '';
    promoInput.value = '';
    promoMessage.textContent = 'Промокод удалён.';
    saveCart();
    promoInput.focus();
    renderCart();
  }

  // Подключаем обработчики и показываем сохранённую корзину при загрузке.
  cartItems.addEventListener('click', handleCartItemClick);
  promoForm.addEventListener('submit', handlePromoSubmit);
  removePromo.addEventListener('click', handlePromoRemoval);

  restorePromo();
  watchCart(() => {
    restorePromo();
    renderCart();
  });
  renderCart();
  document.querySelector('#cart-fallback').hidden = true;
  cartPage.hidden = false;
}

/* Состав заявки на order.html */
// from=cart включает блок состава. Позиции и итог берём из корзины.
const orderCartSummary = document.querySelector('#order-cart-summary');

if (orderCartSummary && new URLSearchParams(location.search).get('from') === 'cart') {
  const orderCartItems = orderCartSummary.querySelector('ul');
  const orderCartTotal = orderCartSummary.querySelector('#order-cart-total');

  function renderOrderCartSummary() {
    const lines = cartState.items.map((item) => {
      const product = findProductById(products, item.productId);
      const line = document.createElement('li');
      line.textContent = product.title + ' — ' + item.quantity + ' шт.';
      return line;
    });
    orderCartItems.replaceChildren(...lines);
    orderCartTotal.textContent = formatShopPrice(getCartTotals().total);
    orderCartSummary.hidden = lines.length === 0;
  }

  renderOrderCartSummary();
  watchCart(renderOrderCartSummary);
}
