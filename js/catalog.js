/* Элементы и состояние каталога */
const catalogFilters = document.querySelector('.catalog-filters');
const catalogSearch = document.querySelector('#catalog-search');
const categoryFilter = document.querySelector('#category-filter');
const catalogSort = document.querySelector('#sort-select');
const productsContainer = document.querySelector('[data-products-container]');
const catalogCount = document.querySelector('.catalog-count');
const catalogEmpty = document.querySelector('.catalog-empty');

const catalogImageSizes = '(min-width: 1280px) 254px, (min-width: 1232px) 406px, ' +
  '(min-width: 1024px) calc(50vw - 210px), (min-width: 640px) calc(50vw - 58px), calc(100vw - 66px)';

const catalogFavorites = document.querySelector('#catalog-favorites');
const catalogCartCount = document.querySelector('#catalog-cart-count');
const catalogPagination = document.querySelector('#catalog-pagination');
const catalogPrevious = document.querySelector('#catalog-previous');
const catalogNext = document.querySelector('#catalog-next');
const catalogPageLabel = document.querySelector('#catalog-page');
const catalogHeading = document.querySelector('#catalog-results-heading');
const productDialog = document.querySelector('#catalog-product-dialog');
const catalogFavoritesKey = 'shop-favorites';
const catalogPageSize = 4;
let catalogPage = 1;
let favoriteProductIds = readFavoriteProductIds();
let productDialogTrigger;

function readFavoriteProductIds() {
  const savedIds = readShopData(catalogFavoritesKey, []);
  return Array.isArray(savedIds)
    ? [...new Set(savedIds.filter(id => Number.isInteger(id) && findProductById(products, id)))]
    : [];
}

function createCatalogButton(product, label, action, style) {
  const button = document.createElement('button');
  button.type = 'button';
  button.classList.add('button', style);
  button.textContent = label;
  // Эти данные общий обработчик читает при клике по карточке.
  button.dataset.action = action;
  button.dataset.productId = product.id;
  button.setAttribute('aria-label', label + ' «' + product.title + '»');
  return button;
}

function updateFavoriteButton(button, id) {
  const isFavorite = favoriteProductIds.includes(id);
  button.textContent = isFavorite ? '★ В избранном' : '☆ В избранное';
  button.setAttribute('aria-pressed', String(isFavorite));
}

function updateCatalogCartCount() {
  catalogCartCount.textContent = 'В корзине: ' + getCartQuantity();
}

function showProductDialog(product, trigger) {
  const image = productDialog.querySelector('img');
  image.src = product.image;
  image.alt = product.imageAlt;
  image.width = product.imageWidth;
  image.height = product.imageHeight;
  productDialog.querySelector('#catalog-dialog-title').textContent = product.title;
  productDialog.querySelector('#catalog-dialog-description').textContent = product.description;
  productDialog.querySelector('#catalog-dialog-rating').textContent = 'Рейтинг: ' + product.rating.toLocaleString('ru-RU') + ' из 5';
  productDialog.querySelector('#catalog-dialog-price').textContent = 'Цена: ' + formatShopPrice(getProductPriceInKopecks(product));
  productDialog.querySelector('#catalog-dialog-status').textContent = product.statusLabel || getProductStatus(product);
  productDialogTrigger = trigger;
  productDialog.showModal();
}

/* Карточки товаров */
function createProductCard(product) {
  const card = document.createElement('article');
  card.classList.add('product-card');

  const image = document.createElement('img');
  image.classList.add('product-card__image');
  image.alt = product.imageAlt;
  image.width = product.imageWidth;
  image.height = product.imageHeight;
  image.loading = 'lazy';

  if (product.imageSrcset) {
    image.sizes = catalogImageSizes;
    image.srcset = product.imageSrcset;
  }

  image.src = product.image;

  const title = document.createElement('h3');
  title.classList.add('product-card__title');

  if (product.detailsUrl) {
    const detailsLink = document.createElement('a');
    detailsLink.classList.add('product-card__link');
    detailsLink.href = product.detailsUrl;
    detailsLink.textContent = product.title;
    title.append(detailsLink);
  } else {
    title.textContent = product.title;
  }

  const description = document.createElement('p');
  description.classList.add('product-card__description');
  description.textContent = product.description;

  const price = document.createElement('p');
  price.classList.add('product-card__price');
  price.textContent = formatShopPrice(getProductPriceInKopecks(product));

  const status = document.createElement('p');
  status.classList.add('product-card__status');
  status.textContent = product.statusLabel || getProductStatus(product);

  const actions = document.createElement('div');
  actions.classList.add('product-card__actions');

  const rating = document.createElement('p');
  rating.classList.add('product-card__rating');
  rating.textContent = 'Рейтинг: ' + product.rating.toLocaleString('ru-RU') + ' из 5';

  if (product.discountPercent > 0) {
    const originalPrice = document.createElement('del');
    originalPrice.textContent = formatShopPrice(Math.round(product.price * 100));
    price.prepend(originalPrice, ' ');
    const badge = document.createElement('span');
    badge.classList.add('product-card__badge');
    badge.textContent = '−' + product.discountPercent + '%';
    card.append(badge);
  }

  const detailsButton = createCatalogButton(product, 'Подробнее', 'details', 'button--secondary');
  const favoriteButton = createCatalogButton(product, 'Избранное', 'favorite', 'button--secondary');
  updateFavoriteButton(favoriteButton, product.id);

  const addButton = createCatalogButton(product, 'В корзину', 'add-to-cart', 'button--primary');
  addButton.disabled = !product.isAvailable;

  const confirmation = document.createElement('p');
  confirmation.classList.add('product-card__confirmation');
  confirmation.setAttribute('role', 'status');

  actions.append(detailsButton, favoriteButton, addButton, confirmation);
  card.append(image, title, description, price, rating, status, actions);
  return card;
}

/* Пагинация, фильтры и сортировка */
function renderProducts(items) {
  const pageCount = Math.max(1, Math.ceil(items.length / catalogPageSize));
  catalogPage = Math.min(catalogPage, pageCount);
  const start = (catalogPage - 1) * catalogPageSize;
  const visibleProducts = items.slice(start, start + catalogPageSize);

  productsContainer.replaceChildren(...visibleProducts.map(createProductCard));
  catalogCount.textContent = 'Найдено товаров: ' + items.length;
  catalogEmpty.hidden = items.length > 0;
  catalogPagination.hidden = pageCount < 2;
  catalogPageLabel.textContent = 'Страница ' + catalogPage + ' из ' + pageCount;
  catalogPrevious.disabled = catalogPage === 1;
  catalogNext.disabled = catalogPage === pageCount;
}

function sortCatalogProducts(items, sort) {
  if (sort === 'price-asc' || sort === 'price-desc') {
    const direction = sort === 'price-asc' ? 'asc' : 'desc';
    return sortProductsByPrice(items, direction, getProductPriceInKopecks);
  }

  if (sort === 'title-asc') {
    return [...items].sort((firstProduct, secondProduct) =>
      firstProduct.title.localeCompare(secondProduct.title, 'ru')
    );
  }

  return items;
}

function updateCatalog() {
  const matchingProducts = searchProducts(products, catalogSearch.value);
  const categoryProducts = filterProductsByCategory(matchingProducts, categoryFilter.value);
  const visibleProducts = catalogFavorites.checked
    ? categoryProducts.filter(product => favoriteProductIds.includes(product.id))
    : categoryProducts;
  const preparedProducts = sortCatalogProducts(visibleProducts, catalogSort.value);
  renderProducts(preparedProducts);
}

/* Запуск каталога и обработчики */
if (catalogFilters && catalogSearch && categoryFilter && catalogSort && catalogFavorites &&
    productsContainer && catalogCount && catalogEmpty && catalogCartCount && catalogPagination &&
    catalogPrevious && catalogNext && catalogPageLabel && catalogHeading && productDialog) {
  function showFirstCatalogPage() {
    catalogPage = 1;
    updateCatalog();
  }

  updateCatalog();
  updateCatalogCartCount();
  catalogFilters.hidden = false;
  catalogCount.hidden = false;
  catalogCartCount.hidden = false;

  catalogSearch.addEventListener('input', showFirstCatalogPage);
  categoryFilter.addEventListener('change', showFirstCatalogPage);
  catalogSort.addEventListener('change', showFirstCatalogPage);
  catalogFavorites.addEventListener('change', showFirstCatalogPage);
  watchCart(updateCatalogCartCount);
  watchShopData(catalogFavoritesKey, () => {
    favoriteProductIds = readFavoriteProductIds();

    if (catalogFavorites.checked) {
      if (productsContainer.contains(document.activeElement)) catalogFavorites.focus();
      updateCatalog();
    } else {
      for (const button of productsContainer.querySelectorAll('[data-action="favorite"]')) {
        updateFavoriteButton(button, Number(button.dataset.productId));
      }
    }
  });

  const resetFiltersButton = document.querySelector('#catalog-reset');
  if (resetFiltersButton) {
    resetFiltersButton.addEventListener('click', () => {
      catalogSearch.value = '';
      categoryFilter.value = 'all';
      catalogSort.value = 'default';
      catalogFavorites.checked = false;
      catalogSearch.focus();
      showFirstCatalogPage();
    });
  }

  function changePage(step) {
    catalogPage += step;
    catalogHeading.focus();
    updateCatalog();
  }

  catalogPrevious.addEventListener('click', () => changePage(-1));
  catalogNext.addEventListener('click', () => changePage(1));

  productDialog.querySelector('#catalog-dialog-close').addEventListener('click', () => productDialog.close());
  productDialog.addEventListener('close', () => {
    if (productDialogTrigger && productDialogTrigger.isConnected) productDialogTrigger.focus();
  });

  // Обработчик карточки
  productsContainer.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action][data-product-id]');
    if (!button || !productsContainer.contains(button) || button.disabled) {
      return;
    }

    const product = findProductById(products, Number(button.dataset.productId));
    if (!product) {
      return;
    }

    if (button.dataset.action === 'details') {
      showProductDialog(product, button);
    } else if (button.dataset.action === 'favorite') {
      if (favoriteProductIds.includes(product.id)) {
        favoriteProductIds = favoriteProductIds.filter(id => id !== product.id);
      } else {
        favoriteProductIds.push(product.id);
      }
      saveShopData(catalogFavoritesKey, favoriteProductIds);
      if (catalogFavorites.checked) {
        catalogFavorites.focus();
        updateCatalog();
      } else {
        updateFavoriteButton(button, product.id);
      }
    } else if (button.dataset.action === 'add-to-cart') {
      // cart.js меняет корзину и сохраняет её. Здесь обновляем карточку и счётчик.
      const confirmation = button.parentElement.querySelector('.product-card__confirmation');
      if (addProductToCart(product.id)) {
        updateCatalogCartCount();
        confirmation.textContent = 'Товар добавлен в корзину.';
        console.log('Товар добавлен в корзину: ' + product.title);
      } else {
        confirmation.textContent = 'Этот товар пока нельзя добавить.';
      }
    }
  });
}
