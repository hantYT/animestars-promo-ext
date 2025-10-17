/**
 * Модуль для массовой отправки сообщений
 * Лимит: 40 запросов в минуту (таймаут 3 сек между сообщениями)
 */

const Sender = {
  // Настройки
  MESSAGE_DELAY: 3000, // 3 секунды между сообщениями
  MAX_PER_MINUTE: 40,
  
  // Состояние отправки
  isSending: false,
  shouldStop: false,
  currentIndex: 0,
  stats: {
    total: 0,
    success: 0,
    error: 0,
    pending: 0
  },
  errors: [],

  /**
   * Получает hash для текущей сессии
   */
  async getHash() {
    try {
      console.log('🔑 Получение hash...');
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab || !tab.id) {
        throw new Error('Не удалось определить активную вкладку');
      }
      
      // Получаем hash со страницы через content script
      return new Promise((resolve, reject) => {
        chrome.tabs.sendMessage(tab.id, { action: 'getHash' }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('❌ Ошибка chrome.runtime:', chrome.runtime.lastError);
            reject(new Error('Не удалось получить hash. Перезагрузите страницу.'));
            return;
          }
          
          if (response && response.success) {
            console.log('✅ Hash получен:', response.hash);
            resolve(response.hash);
          } else {
            console.error('❌ Ошибка получения hash:', response ? response.error : 'Нет ответа');
            reject(new Error(response ? response.error : 'Hash не найден на странице'));
          }
        });
      });
    } catch (error) {
      console.error('❌ Ошибка получения hash:', error);
      throw error;
    }
  },

  /**
   * Отправляет сообщение одному пользователю
   */
  async sendMessage(username, message, hash) {
    try {
      console.log(`📨 Отправка сообщения для: ${username}`);
      
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab || !tab.url) {
        throw new Error('Не удалось определить домен');
      }

      // Определяем базовый URL
      const url = new URL(tab.url);
      const baseUrl = `${url.protocol}//${url.hostname}`;
      const endpoint = `${baseUrl}/engine/mods/pm/ajax.php`;

      console.log('🌐 Endpoint:', endpoint);

      // Формируем данные для отправки
      const formData = new URLSearchParams();
      formData.append('message', message);
      formData.append('name', username);
      formData.append('hash', hash);
      formData.append('action', 'send');

      console.log('📦 Данные для отправки:', {
        name: username,
        hash: hash,
        action: 'send',
        message: message.substring(0, 50) + '...'
      });

      // Отправляем через content script (чтобы использовать cookies)
      return new Promise((resolve, reject) => {
        chrome.tabs.sendMessage(tab.id, {
          action: 'sendMessage',
          endpoint: endpoint,
          data: formData.toString()
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('❌ Chrome runtime error:', chrome.runtime.lastError);
            reject(new Error('Не удалось отправить сообщение'));
            return;
          }
          
          if (!response) {
            console.error('❌ Нет ответа от content script');
            reject(new Error('Нет ответа от страницы'));
            return;
          }
          
          if (response.success) {
            console.log('✅ Сообщение отправлено:', username);
            resolve(response);
          } else {
            console.error('❌ Ошибка от сервера:', response.error);
            reject(new Error(response.error || 'Ошибка отправки'));
          }
        });
      });

    } catch (error) {
      console.error('❌ Ошибка отправки сообщения:', error);
      throw error;
    }
  },

  /**
   * Запускает массовую отправку
   */
  async startSending(users, promosData, patterns, onProgress, onComplete) {
    console.log('🚀 Начало массовой отправки');
    console.log('👥 Пользователей:', users.length);
    console.log('📋 Паттернов:', patterns);
    
    this.isSending = true;
    this.shouldStop = false;
    this.currentIndex = 0;
    this.stats = {
      total: users.length,
      success: 0,
      error: 0,
      pending: users.length
    };
    this.errors = [];

    try {
      // Получаем hash один раз в начале
      const hash = await this.getHash();
      console.log('✅ Hash получен, начинаем отправку');

      // Отправляем сообщения по очереди с задержкой
      for (let i = 0; i < users.length; i++) {
        if (this.shouldStop) {
          console.log('⏹️ Отправка остановлена');
          break;
        }

        this.currentIndex = i;
        const user = users[i];

        console.log(`\n--- Отправка ${i + 1}/${users.length} ---`);
        console.log('👤 Пользователь:', user.username);
        console.log('📍 Место:', user.place);

        try {
          // Находим паттерн для этого пользователя по его месту
          let patternForUser = null;
          for (const pattern of patterns) {
            const start = pattern.placesStart;
            const end = pattern.placesEnd === 'rest' ? Infinity : pattern.placesEnd;
            
            if (user.place >= start && user.place <= end) {
              patternForUser = pattern;
              console.log('✅ Найден паттерн:', pattern);
              break;
            }
          }

          // Формируем сообщение для пользователя
          let message = '';
          const userPromos = user.promos || [];
          console.log('🎁 Промокоды пользователя:', userPromos);
          
          if (patternForUser && patternForUser.message) {
            // Используем сообщение из паттерна
            console.log('✅ Используем сообщение из паттерна:', patternForUser.message);
            message = Parser.formatMessage(
              patternForUser.message,
              user,
              userPromos,
              promosData
            );
          } else if (userPromos.length > 0) {
            // Fallback: простое сообщение с промокодами
            console.log('⚠️ Паттерн без сообщения, используем стандартное');
            message = `Привет, ${user.username}! Поздравляем с ${user.place} местом! Ваши промокоды: ${userPromos.join(', ')}`;
          } else {
            console.warn('⚠️ У пользователя нет промокодов');
            message = `Привет, ${user.username}!`;
          }

          console.log('💬 Итоговое сообщение:', message.substring(0, 100) + '...');

          // Оборачиваем в HTML параграфы
          message = `<p>${message.replace(/\n/g, '</p><p>')}</p>`;

          // Отправляем сообщение
          await this.sendMessage(user.username, message, hash);

          // Успех
          this.stats.success++;
          this.stats.pending--;

          console.log('✅ Отправлено успешно');

          // Вызываем callback прогресса
          if (onProgress) {
            onProgress({
              user: user,
              success: true,
              stats: { ...this.stats }
            });
          }

        } catch (error) {
          // Ошибка отправки
          console.error('❌ Ошибка отправки:', error);
          
          this.stats.error++;
          this.stats.pending--;
          this.errors.push({
            username: user.username,
            place: user.place,
            error: error.message
          });

          // Вызываем callback прогресса
          if (onProgress) {
            onProgress({
              user: user,
              success: false,
              error: error.message,
              stats: { ...this.stats }
            });
          }
        }

        // Задержка перед следующей отправкой (кроме последнего)
        if (i < users.length - 1 && !this.shouldStop) {
          console.log(`⏳ Задержка ${this.MESSAGE_DELAY / 1000} сек...`);
          await this.delay(this.MESSAGE_DELAY);
        }
      }

      this.isSending = false;
      console.log('🎉 Отправка завершена!');
      console.log('📊 Статистика:', this.stats);

      // Вызываем callback завершения
      if (onComplete) {
        onComplete({
          stats: { ...this.stats },
          errors: this.errors
        });
      }

    } catch (error) {
      console.error('❌ Критическая ошибка:', error);
      this.isSending = false;
      throw error;
    }
  },

  /**
   * Останавливает отправку
   */
  stopSending() {
    this.shouldStop = true;
  },

  /**
   * Задержка
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
};
