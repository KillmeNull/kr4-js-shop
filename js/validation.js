// Диалог заказа и связанные с формой сообщения.
const orderDialog = document.getElementById('order-dialog');
const orderForm = document.getElementById('order-form');
const successMessage = document.getElementById('success-message');
const formSummary = document.getElementById('order-form-summary');

if (orderDialog) {
  const orderButtons = document.querySelectorAll('.product-card__button[data-product]');
  const closeDialogButton = document.getElementById('close-order-dialog');
  const selectedProductInput = document.getElementById('selected-product');
  const selectedProductDescription = document.getElementById('order-dialog-product');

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

  if (selectedProductInput && selectedProductDescription && successMessage) {
    orderButtons.forEach((button) => {
      button.addEventListener('click', () => {
        successMessage.hidden = true;
        const productName = button.dataset.product;
        selectedProductInput.value = productName;
        selectedProductDescription.textContent = 'Выбранный товар: ' + productName + '.';
        orderDialog.showModal();
      });
    });
  }

  if (closeDialogButton) {
    closeDialogButton.addEventListener('click', () => orderDialog.close());
  }
}

// Клиентская проверка для формы на странице и в диалоге.
if (orderForm && successMessage && formSummary) {
  const fields = Array.from(orderForm.elements).filter(element => element.willValidate);
  const requiredMessages = {
    name: 'Введите имя (не менее двух символов).',
    email: 'Введите e-mail.',
    phone: 'Введите телефон в формате +7 (900) 000-00-00.',
    topic: 'Выберите тему заявки.',
    agreement: 'Для отправки заявки подтвердите согласие на обработку данных.'
  };
  let hasSubmitted = false;

  orderForm.noValidate = true;

  function getPhoneDigits(value) {
    const digits = value.replace(/\D/g, '');
    if (!/^\+?[78][\d ()-]*$/.test(value) || digits.length !== 11) {
      return '';
    }
    return digits;
  }

  function formatCompletePhone(field) {
    const digits = getPhoneDigits(field.value.trim());
    if (digits) {
      // Меняем вид только после завершения ввода полного номера.
      field.value = '+7 (' + digits.slice(1, 4) + ') ' + digits.slice(4, 7) +
        '-' + digits.slice(7, 9) + '-' + digits.slice(9);
    }
  }

  function getErrorMessage(field) {
    const value = field.value.trim();
    const validity = field.validity;

    if (validity.valueMissing) {
      return requiredMessages[field.name] || 'Заполните это поле.';
    }
    if (field.name === 'name' && value.length < 2) {
      return 'Введите не менее 2 символов.';
    }
    if (field.name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return 'Введите корректный e-mail, например ivan@example.com.';
    }
    if (field.name === 'phone') {
      return getPhoneDigits(value) ? '' : requiredMessages.phone;
    }
    if (validity.badInput && field.type === 'date') {
      return 'Введите полную корректную дату или оставьте поле пустым.';
    }
    return field.validationMessage;
  }

  function setFieldError(field, message) {
    const error = document.getElementById(field.id + '-error');
    if (message) {
      field.setAttribute('aria-invalid', 'true');
    } else {
      field.removeAttribute('aria-invalid');
    }
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  }

  function updateFieldError(field) {
    const message = getErrorMessage(field);
    setFieldError(field, message);
    return Boolean(message);
  }

  function updateSummary() {
    const count = fields.filter(field => field.getAttribute('aria-invalid') === 'true').length;
    const text = count ? 'Проверьте поля с ошибками: ' + count + '. Подробности указаны рядом с полями.' : '';
    if (formSummary.textContent !== text) formSummary.textContent = text;
    formSummary.hidden = count === 0;
  }

  fields.forEach(field => {
    function onEdit(event) {
      successMessage.hidden = true;
      if (event.type === 'change' && field.name === 'phone') {
        formatCompletePhone(field);
      }
      if (hasSubmitted) {
        updateFieldError(field);
        updateSummary();
      }
    }
    field.addEventListener('input', onEdit);
    field.addEventListener('change', onEdit);
  });

  orderForm.addEventListener('reset', () => {
    hasSubmitted = false;
    fields.forEach(field => setFieldError(field, ''));
    updateSummary();
  });

  orderForm.addEventListener('submit', (event) => {
    event.preventDefault();
    hasSubmitted = true;
    successMessage.hidden = true;
    const invalidFields = fields.filter(updateFieldError);
    updateSummary();
    if (invalidFields.length) {
      invalidFields[0].focus();
      return;
    }
    orderForm.reset();
    if (orderDialog && orderDialog.open) {
      orderDialog.close();
    }
    successMessage.textContent = 'Учебная заявка принята. Данные не отправлялись на сервер.';
    successMessage.hidden = false;
    successMessage.focus({ preventScroll: true });
    successMessage.scrollIntoView({ block: 'center' });
    console.log('Форма прошла учебную проверку.');
  });
}
