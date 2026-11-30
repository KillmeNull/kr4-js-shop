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

// Диалог: выбранный товар, открытие, закрытие и обход клавишей Tab.
const orderDialog = document.getElementById('order-dialog');
const orderButtons = document.querySelectorAll('.product-card__button');
const closeDialogButton = document.getElementById('close-order-dialog');
const selectedProductInput = document.getElementById('selected-product');
const selectedProductDescription = document.getElementById('order-dialog-product');

if (orderDialog) {
  orderDialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const controls = Array.from(orderDialog.querySelectorAll(
      'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]'
    )).filter(element => !element.disabled && element.tabIndex >= 0 && element.getClientRects().length);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  orderButtons.forEach((button) => {
    button.addEventListener('click', () => {
      successMessage.hidden = true;
      const productName = button.dataset.product;
      selectedProductInput.value = productName;
      selectedProductDescription.textContent = `Выбранный товар: ${productName}.`;
      orderDialog.showModal();
    });
  });
  closeDialogButton.addEventListener('click', () => {
    orderDialog.close();
  });
}

// Форма: связанные текстовые ошибки и учебная отправка без сервера.
const orderForm = document.getElementById('order-form');
const successMessage = document.getElementById('success-message');

if (orderForm) {
  orderForm.noValidate = true;
  const formSummary = document.getElementById('order-form-summary');
  const fields = Array.from(orderForm.elements).filter(element => element.willValidate);

  const getErrorMessage = (field) => {
    const validity = field.validity;
    if (validity.valueMissing) {
      const messages = {
        name: 'Введите имя (не менее двух символов).',
        email: 'Введите e-mail.',
        phone: 'Введите телефон в формате +7 (900) 000-00-00.',
        topic: 'Выберите тему заявки.',
        agreement: 'Для отправки заявки подтвердите согласие на обработку данных.'
      };
      return messages[field.name] || 'Заполните это поле.';
    }
    if (validity.typeMismatch && field.type === 'email') return 'Введите корректный e-mail, например ivan@example.com.';
    if (validity.tooShort) return `Введите не менее ${field.minLength} символов.`;
    if (validity.patternMismatch && field.type === 'tel') return 'Введите телефон в формате +7 (900) 000-00-00.';
    if (validity.badInput && field.type === 'date') return 'Введите полную корректную дату или оставьте поле пустым.';
    return field.validationMessage;
  };

  const updateFieldError = (field) => {
    const invalid = !field.validity.valid;
    const error = document.getElementById(`${field.id}-error`);
    if (invalid) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    if (error) {
      error.textContent = invalid ? getErrorMessage(field) : '';
      error.hidden = !invalid;
    }
    return invalid;
  };

  const updateSummary = () => {
    const count = fields.filter(field => field.getAttribute('aria-invalid') === 'true').length;
    const text = count ? `Проверьте поля с ошибками: ${count}. Подробности указаны рядом с полями.` : '';
    if (formSummary.textContent !== text) formSummary.textContent = text;
    formSummary.hidden = count === 0;
  };

  fields.forEach(field => {
    const onEdit = () => {
      successMessage.hidden = true;
      if (field.hasAttribute('aria-invalid')) {
        updateFieldError(field);
        updateSummary();
      }
    };
    field.addEventListener('input', onEdit);
    field.addEventListener('change', onEdit);
  });

  orderForm.addEventListener('reset', () => {
    fields.forEach(field => {
      field.removeAttribute('aria-invalid');
      const error = document.getElementById(`${field.id}-error`);
      if (error) { error.hidden = true; error.textContent = ''; }
    });
    updateSummary();
  });
  orderForm.addEventListener('submit', (event) => {
    event.preventDefault();
    successMessage.hidden = true;
    const invalidFields = fields.filter(updateFieldError);
    updateSummary();
    if (invalidFields.length) {
      invalidFields[0].focus();
      return;
    }
    successMessage.hidden = false;
    orderForm.reset();
    if (orderDialog) {
      orderDialog.close();
    }
    successMessage.focus({ preventScroll: true });
    successMessage.scrollIntoView({ block: 'center' });
  });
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

// Данные товара подключены на главной и в каталоге.
if (typeof product !== 'undefined') {
  const productSummary = createProductSummary(product);
  const canBuy = product.price > 0 && product.isAvailable;

  console.log('Файл main.js подключён');
  console.log(product);
  console.table(product);
  console.log('Цена:', formatPrice(product.price));
  console.log('Скидка в рублях:', calculateDiscount(product.price, product.discountPercent));
  console.log('Итоговая цена в рублях:', calculateFinalPrice(product.price, product.discountPercent));
  console.log('Статус:', getProductStatus(product));
  console.log('Можно заказать:', canBuy);
  console.log(productSummary);

  const messageElement = document.querySelector('.js-message');
  const productOutputElement = document.querySelector('.product-output');

  if (messageElement) {
    messageElement.textContent = 'JavaScript подключён корректно.';
  }

  if (productOutputElement) {
    productOutputElement.textContent = productSummary;
  }
}
