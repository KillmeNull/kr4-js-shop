// localStorage хранит строки. При чтении восстанавливаем объект из JSON.
function readShopData(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function saveShopData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Когда хранилище недоступно, состояние хранится только на открытой странице.
  }
}

// Событие storage сообщает об изменениях из другой вкладки сайта.
function watchShopData(key, update) {
  window.addEventListener('storage', (event) => {
    if (event.storageArea === localStorage && (event.key === key || event.key === null)) {
      update();
    }
  });

  // При возврате браузер может восстановить страницу со старым состоянием.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) update();
  });
}
