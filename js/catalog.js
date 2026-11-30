const catalogFilters = document.querySelector('.catalog-filters');
const catalogSearch = document.querySelector('#catalog-search');
const categoryFilter = document.querySelector('#category-filter');
const catalogSort = document.querySelector('#sort-select');
const productsContainer = document.querySelector('[data-products-container]');
const catalogCount = document.querySelector('.catalog-count');
const catalogEmpty = document.querySelector('.catalog-empty');

const catalogState = {
  query: '',
  category: 'all',
  sort: 'default'
};

const catalogImageSizes = '(min-width: 1280px) 254px, (min-width: 1232px) 406px, ' +
  '(min-width: 1024px) calc(50vw - 210px), (min-width: 640px) calc(50vw - 58px), calc(100vw - 66px)';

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
  price.textContent = 'Цена: ' + formatPrice(product.price.toLocaleString('ru-RU'));

  const status = document.createElement('p');
  status.classList.add('product-card__status');
  status.textContent = product.statusLabel || getProductStatus(product);

  const actions = document.createElement('div');
  actions.classList.add('product-card__actions');

  const selectButton = document.createElement('button');
  selectButton.classList.add('button', 'button--primary', 'product-card__button');
  selectButton.type = 'button';
  selectButton.dataset.action = 'select-product';
  selectButton.dataset.productId = product.id;
  selectButton.disabled = !product.isAvailable;
  selectButton.textContent = 'Выбрать товар';
  selectButton.setAttribute('aria-label', 'Выбрать товар «' + product.title + '»');

  const confirmation = document.createElement('p');
  confirmation.classList.add('product-card__confirmation');
  confirmation.setAttribute('role', 'status');

  actions.append(selectButton, confirmation);
  card.append(image, title, description, price, status, actions);
  return card;
}

function renderProducts(items) {
  productsContainer.replaceChildren(...items.map(createProductCard));
  catalogCount.textContent = 'Найдено товаров: ' + items.length;
  catalogEmpty.hidden = items.length > 0;
}

function sortCatalogProducts(items, sort) {
  if (sort === 'price-asc') {
    return sortProductsByPrice(items, 'asc');
  }

  if (sort === 'price-desc') {
    return sortProductsByPrice(items, 'desc');
  }

  if (sort === 'title-asc') {
    return [...items].sort((firstProduct, secondProduct) =>
      firstProduct.title.localeCompare(secondProduct.title, 'ru')
    );
  }

  return items;
}

function updateCatalog() {
  const matchingProducts = searchProducts(products, catalogState.query);
  const categoryProducts = filterProductsByCategory(matchingProducts, catalogState.category);
  const preparedProducts = sortCatalogProducts(categoryProducts, catalogState.sort);
  renderProducts(preparedProducts);
}

if (catalogFilters && catalogSearch && categoryFilter && catalogSort &&
    productsContainer && catalogCount && catalogEmpty &&
    typeof products !== 'undefined' && Array.isArray(products)) {
  catalogState.query = catalogSearch.value;
  catalogState.category = categoryFilter.value;
  catalogState.sort = catalogSort.value;

  updateCatalog();
  catalogFilters.hidden = false;
  catalogCount.hidden = false;

  catalogSearch.addEventListener('input', () => {
    catalogState.query = catalogSearch.value;
    updateCatalog();
  });

  categoryFilter.addEventListener('change', () => {
    catalogState.category = categoryFilter.value;
    updateCatalog();
  });

  catalogSort.addEventListener('change', () => {
    catalogState.sort = catalogSort.value;
    updateCatalog();
  });

  const resetFiltersButton = document.querySelector('#catalog-reset');

  if (resetFiltersButton) {
    resetFiltersButton.addEventListener('click', () => {
      catalogSearch.value = '';
      categoryFilter.value = 'all';
      catalogSort.value = 'default';
      catalogState.query = '';
      catalogState.category = 'all';
      catalogState.sort = 'default';

      catalogSearch.focus();
      updateCatalog();
    });
  }

  // Один обработчик работает с карточками после любого обновления каталога.
  productsContainer.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action="select-product"]');

    if (!button || !productsContainer.contains(button) || button.disabled) {
      return;
    }

    const selectedProduct = findProductById(products, Number(button.dataset.productId));

    if (selectedProduct && selectedProduct.isAvailable) {
      const confirmation = button.parentElement.querySelector('.product-card__confirmation');
      const message = 'Выбран товар «' + selectedProduct.title + '».';
      confirmation.textContent = message;
      console.log(message);
    }
  });
}
