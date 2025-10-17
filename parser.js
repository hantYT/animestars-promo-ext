/**
 * Модуль для парсинга таблицы лидеров
 */

const Parser = {
  /**
   * Парсит таблицу лидеров из HTML
   */
  parseLeaderboard(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    // Ищем все элементы с классом club-boost__top-item
    const items = doc.querySelectorAll('.club-boost__top-item');
    
    if (items.length === 0) {
      throw new Error('Не найдена таблица лидеров на странице');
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
    
    return leaderboard;
  },

  /**
   * Загружает таблицу лидеров с сайта через GET запрос
   */
  async fetchLeaderboard(leaderboardUrl) {
    try {
      console.log('📥 Загрузка таблицы лидеров:', leaderboardUrl);

      // Делаем GET запрос на страницу
      const response = await fetch(leaderboardUrl, {
        method: 'GET',
        credentials: 'include', // Важно для авторизации
        headers: {
          'Accept': 'text/html',
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const html = await response.text();
      console.log('✅ HTML получен, размер:', html.length);

      // Парсим HTML
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');

      // Ищем элементы таблицы лидеров
      const leaderboardItems = doc.querySelectorAll('.club-boost__top-item');
      
      if (leaderboardItems.length === 0) {
        throw new Error('Таблица лидеров не найдена на странице. Проверьте URL.');
      }

      console.log(`📊 Найдено пользователей: ${leaderboardItems.length}`);

      const users = [];

      leaderboardItems.forEach((item, index) => {
        const place = index + 1;
        
        // Имя пользователя
        const nameElement = item.querySelector('.club-boost__top-name');
        const username = nameElement ? nameElement.textContent.trim() : null;
        
        // Вклад
        const contributionElement = item.querySelector('.club-boost__top-score');
        const contribution = contributionElement ? parseInt(contributionElement.textContent.trim()) : 0;

        if (username) {
          users.push({
            place: place,
            username: username,
            contribution: contribution,
            promos: [] // Будут заполнены при распределении
          });
          
          console.log(`  ${place}. ${username} - ${contribution}`);
        }
      });

      console.log('✅ Парсинг завершен, пользователей:', users.length);
      return users;

    } catch (error) {
      console.error('❌ Ошибка загрузки таблицы лидеров:', error);
      throw error;
    }
  },

  /**
   * Объединяет данные таблицы лидеров с распределением промокодов
   */
  mergeWithDistribution(leaderboard, distribution) {
    if (!distribution || !distribution.result) {
      return leaderboard;
    }
    
    // Создаём мапу промокодов по месту
    const promosMap = new Map();
    distribution.result.forEach(item => {
      promosMap.set(item.place, item.promos);
    });
    
    // Добавляем промокоды к каждому участнику
    return leaderboard.map(user => ({
      ...user,
      promos: promosMap.get(user.place) || []
    }));
  },

  /**
   * Форматирует сообщение с заменой переменных
   */
  formatMessage(template, user, promos, promosData) {
    if (!template) return '';
    
    let message = template;
    
    // Заменяем переменные пользователя
    message = message.replace(/\{user\}/g, user.username);
    message = message.replace(/\{place\}/g, user.place);
    message = message.replace(/\{contribution\}/g, user.contribution);
    
    // Отслеживаем какие промокоды уже использованы
    const usedPromos = new Set();
    
    // Заменяем конкретные промокоды {promo1}, {promo2}, etc.
    promosData.forEach((promoData, index) => {
      const placeholder = `{${promoData.name}}`;
      if (message.includes(placeholder)) {
        const promoCode = promos[index] || '';
        message = message.replace(new RegExp(placeholder, 'g'), promoCode);
        if (promoCode) usedPromos.add(index);
      }
    });
    
    // Заменяем общие плейсхолдеры {promo1}, {promo2}, {promoN}
    for (let i = 1; i <= promos.length; i++) {
      const placeholder = `{promo${i}}`;
      if (message.includes(placeholder)) {
        const promoCode = promos[i - 1] || '';
        message = message.replace(new RegExp(placeholder, 'g'), promoCode);
        if (promoCode) usedPromos.add(i - 1);
      }
    }
    
    // Добавляем неиспользованные промокоды в конец
    const unusedPromos = promos.filter((promo, index) => !usedPromos.has(index));
    if (unusedPromos.length > 0) {
      message += '\n\n' + unusedPromos.join('\n');
    }
    
    return message.trim();
  }
};
