/**
 * Content Script - выполняется на страницах animestars.org и asstars.tv
 * Парсит таблицу лидеров и отправляет данные в popup
 */

// Слушаем запросы от popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'parseLeaderboard') {
    try {
      const leaderboard = parseLeaderboardFromPage();
      sendResponse({ success: true, data: leaderboard });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
    return true; // Асинхронный ответ
  }

  if (request.action === 'getHash') {
    try {
      const hash = getHashFromPage();
      sendResponse({ success: true, hash: hash });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
    return true;
  }

  if (request.action === 'sendMessage') {
    sendMessageToServer(request.endpoint, request.data)
      .then(result => sendResponse({ success: true, result: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Асинхронный ответ
  }
});

/**
 * Парсит таблицу лидеров с текущей страницы
 */
function parseLeaderboardFromPage() {
  // Ищем все элементы с классом club-boost__top-item
  const items = document.querySelectorAll('.club-boost__top-item');
  
  if (items.length === 0) {
    throw new Error('Не найдена таблица лидеров на странице. Убедитесь что вы на странице /clubs/boost/');
  }
  
  const leaderboard = [];
  
  items.forEach(item => {
    // Позиция
    const positionEl = item.querySelector('.club-boost__top-position');
    const position = positionEl ? parseInt(positionEl.textContent.trim()) : null;
    
    // Имя пользователя
    const nameEl = item.querySelector('.club-boost__top-name');
    const username = nameEl ? nameEl.textContent.trim() : null;
    
    // Вклад
    const contributionEl = item.querySelector('.club-boost__top-contribution');
    const contribution = contributionEl ? parseInt(contributionEl.textContent.trim()) : null;
    
    // Проверяем что все данные есть
    if (position && username && contribution !== null) {
      leaderboard.push({
        place: position,
        username: username,
        contribution: contribution,
        promos: [] // Промокоды будут добавлены позже
      });
    }
  });
  
  // Сортируем по месту (на всякий случай)
  leaderboard.sort((a, b) => a.place - b.place);
  
  if (leaderboard.length === 0) {
    throw new Error('Не удалось извлечь данные из таблицы лидеров');
  }
  
  return leaderboard;
}

/**
 * Получает hash со страницы (для отправки сообщений)
 */
function getHashFromPage() {
  // Ищем переменную dle_login_hash
  if (typeof dle_login_hash !== 'undefined' && dle_login_hash) {
    console.log('✅ Found dle_login_hash:', dle_login_hash);
    return dle_login_hash;
  }

  // Альтернативно ищем в window
  if (window.dle_login_hash) {
    console.log('✅ Found window.dle_login_hash:', window.dle_login_hash);
    return window.dle_login_hash;
  }

  // Ищем input с name="hash"
  const hashInput = document.querySelector('input[name="hash"]');
  if (hashInput && hashInput.value) {
    console.log('✅ Found hash in input:', hashInput.value);
    return hashInput.value;
  }

  // Ищем в скриптах на странице
  const scripts = document.querySelectorAll('script');
  for (const script of scripts) {
    const match = script.textContent.match(/dle_login_hash\s*=\s*['"]([^'"]+)['"]/);
    if (match && match[1]) {
      console.log('✅ Found hash in script:', match[1]);
      return match[1];
    }
  }

  console.error('❌ Hash не найден на странице');
  throw new Error('Hash не найден на странице. Убедитесь что вы авторизованы.');
}

/**
 * Отправляет POST запрос на сервер (используя fetch с credentials)
 */
async function sendMessageToServer(endpoint, data) {
  try {
    console.log('📤 Отправка на:', endpoint);
    console.log('📦 Данные:', data);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: data,
      credentials: 'include' // Важно для отправки cookies
    });

    console.log('📡 Статус ответа:', response.status);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const result = await response.text();
    console.log('📥 Ответ сервера:', result);
    
    // Проверяем ответ на ошибки
    if (result.toLowerCase().includes('error')) {
      throw new Error(result);
    }

    return result;
  } catch (error) {
    console.error('❌ Ошибка отправки на сервер:', error);
    throw error;
  }
}

console.log('🎯 PromoCode Distributor: Content script loaded');
