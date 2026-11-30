// Мобильное меню и перенос фокуса.
const menuToggle = document.querySelector('.site-header__menu-toggle');
const siteNavigation = document.querySelector('.site-nav');

if (menuToggle && siteNavigation) {
  const mobileNavigation = window.matchMedia('(max-width: 767px)');
  let menuExpanded = false;

  function updateNavigation() {
    menuToggle.hidden = !mobileNavigation.matches;
    menuToggle.setAttribute('aria-expanded', String(menuExpanded));
    siteNavigation.hidden = mobileNavigation.matches && !menuExpanded;
  }

  menuToggle.addEventListener('click', () => {
    menuExpanded = !menuExpanded;
    updateNavigation();
  });

  siteNavigation.addEventListener('click', (event) => {
    if (event.target.closest('a') && mobileNavigation.matches) {
      menuExpanded = false;
      updateNavigation();
      const link = event.target.closest('a');
      const destination = new URL(link.href);
      if (destination.pathname === location.pathname && destination.hash) {
        const target = document.getElementById(decodeURIComponent(destination.hash.slice(1)));
        if (target) {
          target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        }
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileNavigation.matches && menuExpanded) {
      menuExpanded = false;
      updateNavigation();
      menuToggle.focus();
    }
  });

  mobileNavigation.addEventListener('change', () => {
    const focusedElement = document.activeElement;
    menuExpanded = false;
    updateNavigation();
    if (mobileNavigation.matches && siteNavigation.contains(focusedElement)) {
      menuToggle.focus();
    } else if (!mobileNavigation.matches && focusedElement === menuToggle) {
      siteNavigation.querySelector('a').focus();
    }
  });

  updateNavigation();
}

// Переключатель темы для общей шапки.
if (menuToggle) {
  const themeToggle = document.createElement('button');
  themeToggle.classList.add('button', 'button--secondary', 'site-header__theme-toggle');
  themeToggle.type = 'button';
  themeToggle.setAttribute('aria-label', 'Тёмная тема');
  themeToggle.title = 'Переключить тему';

  let darkTheme = false;
  try {
    darkTheme = localStorage.getItem('shop-theme') === 'dark';
  } catch {
    // Если хранилище недоступно, начинаем со светлой темы.
  }

  function updateTheme() {
    document.documentElement.classList.toggle('theme-dark', darkTheme);
    themeToggle.setAttribute('aria-pressed', String(darkTheme));
    themeToggle.textContent = darkTheme ? '☀' : '☾';
  }

  themeToggle.addEventListener('click', () => {
    darkTheme = !darkTheme;
    updateTheme();
    try {
      localStorage.setItem('shop-theme', darkTheme ? 'dark' : 'light');
    } catch {
      // Тема переключается в текущей вкладке и без сохранения.
    }
  });

  updateTheme();
  menuToggle.before(themeToggle);
}

// Расчёты для учебного примера с товаром.
function formatPrice(price) {
  return `${price} руб.`;
}

function calculateDiscount(price, discountPercent) {
  return price * discountPercent / 100;
}

function calculateFinalPrice(price, discountPercent) {
  return price - calculateDiscount(price, discountPercent);
}

function getProductStatus(product) {
  if (product.isAvailable) {
    return 'В наличии';
  }

  return 'Нет в наличии';
}

function createProductSummary(product) {
  const finalPrice = calculateFinalPrice(product.price, product.discountPercent);
  const status = getProductStatus(product);

  return `${product.title} — ${formatPrice(finalPrice)} (${status})`;
}

// Обработка массива товаров.
function getProductTitles(products) {
  return products.map((product) => product.title);
}

function getAvailableProducts(products) {
  return products.filter((product) => product.isAvailable);
}

function searchProducts(products, query) {
  const normalizedQuery = query.trim().toLowerCase();

  if (normalizedQuery === '') {
    return products;
  }

  return products.filter((product) => product.title.toLowerCase().includes(normalizedQuery));
}

function filterProductsByCategory(products, category) {
  if (category === 'all') {
    return products;
  }

  return products.filter((product) => product.category === category);
}

function sortProductsByPrice(products, direction = 'asc') {
  // sort меняет массив, поэтому сортируем его копию.
  const productsCopy = [...products];

  if (direction === 'desc') {
    return productsCopy.sort((firstProduct, secondProduct) => secondProduct.price - firstProduct.price);
  }

  return productsCopy.sort((firstProduct, secondProduct) => firstProduct.price - secondProduct.price);
}

function findProductById(products, id) {
  return products.find((product) => product.id === id);
}

function calculateTotalPrice(products) {
  return products.reduce((total, product) => total + product.price, 0);
}

function countAvailableProducts(products) {
  return getAvailableProducts(products).length;
}

function calculateAveragePrice(products) {
  if (products.length === 0) {
    return 0;
  }

  return Math.round(calculateTotalPrice(products) / products.length);
}

function getPreparedProducts(products, query, category, sortDirection) {
  const matchingProducts = searchProducts(products, query);
  const categoryProducts = filterProductsByCategory(matchingProducts, category);

  return sortProductsByPrice(categoryProducts, sortDirection);
}

// Учебная статистика на главной странице.
const productOutputElement = document.querySelector('.js-check .product-output');

if (productOutputElement && typeof products !== 'undefined') {
  const query = 'ко';
  const messageElement = document.querySelector('.js-check .js-message');

  if (messageElement) {
    messageElement.textContent = 'Массив товаров и функции обработки данных подключены.';
  }

  productOutputElement.textContent = [
    `Всего товаров: ${products.length}`,
    `Товаров в наличии: ${countAvailableProducts(products)}`,
    `Средняя цена: ${formatPrice(calculateAveragePrice(products))}`,
    `Результатов поиска "${query}": ${searchProducts(products, query).length}`
  ].join('\n');
}
