/**
 * Логика UI для расширения с вкладками
 */

document.addEventListener('DOMContentLoaded', () => {
  // Элементы DOM
  const promoCountInput = document.getElementById('promoCount');
  const updatePromoCountBtn = document.getElementById('updatePromoCount');
  const promosContainer = document.getElementById('promosContainer');
  const totalPlacesInput = document.getElementById('totalPlaces');
  const patternsContainer = document.getElementById('patternsContainer');
  const addPatternBtn = document.getElementById('addPattern');
  const generateBtn = document.getElementById('generate');
  const resultSection = document.getElementById('resultSection');
  const resultContent = document.getElementById('resultContent');

  // Элементы таблицы лидеров
  const loadLeaderboardBtn = document.getElementById('loadLeaderboard');
  const leaderboardSection = document.getElementById('leaderboardSection');
  const leaderboardContent = document.getElementById('leaderboardContent');

  // Элементы прогресса отправки
  const startSendingBtn = document.getElementById('startSending');
  const stopSendingBtn = document.getElementById('stopSending');
  const readyCount = document.getElementById('readyCount');
  const progressSection = document.getElementById('progressSection');
  const progressBarFill = document.getElementById('progressBarFill');
  const progressText = document.getElementById('progressText');
  const successCount = document.getElementById('successCount');
  const errorCount = document.getElementById('errorCount');
  const pendingCount = document.getElementById('pendingCount');
  const logsSection = document.getElementById('logsSection');
  const logsContent = document.getElementById('logsContent');
  const errorsSection = document.getElementById('errorsSection');
  const errorsContent = document.getElementById('errorsContent');

  let patternCount = 0;
  let lastCorrectedPattern = null;

  // === Инициализация ===
  initTabs();
  loadFromStorage();
  
  if (promosContainer.children.length === 0) {
    initializePromos(3);
  }
  
  if (patternsContainer.children.length === 0) {
    addPatternBlock();
  }

  // === Обработчики событий ===
  updatePromoCountBtn.addEventListener('click', () => {
    const count = parseInt(promoCountInput.value) || 1;
    initializePromos(count);
  });

  addPatternBtn.addEventListener('click', () => {
    addPatternBlock();
  });

  generateBtn.addEventListener('click', () => {
    generateDistribution();
  });

  loadLeaderboardBtn.addEventListener('click', () => {
    loadLeaderboard();
  });

  startSendingBtn.addEventListener('click', () => {
    startSendingMessages();
  });

  stopSendingBtn.addEventListener('click', () => {
    stopSendingMessages();
  });

  /**
   * Инициализация системы вкладок
   */
  function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTab = btn.dataset.tab;

        // Убираем активные классы
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));

        // Добавляем активные классы
        btn.classList.add('active');
        document.querySelector(`.tab-content[data-tab="${targetTab}"]`).classList.add('active');

        // Если переключились на таблицу лидеров - обновляем её
        if (targetTab === 'leaderboard') {
          updateLeaderboardDisplay();
        }

        // Если переключились на прогресс - обновляем статус
        if (targetTab === 'progress') {
          updateSendingStatus();
        }
      });
    });
  }

  /**
   * Загрузка данных из localStorage
   */
  function loadFromStorage() {
    // Загрузка общего количества мест
    const savedPlaces = Storage.loadTotalPlaces();
    if (savedPlaces) {
      totalPlacesInput.value = savedPlaces;
    }

    // Загрузка промокодов
    const savedPromos = Storage.loadPromos();
    if (savedPromos && savedPromos.length > 0) {
      promoCountInput.value = savedPromos.length;
      initializePromos(savedPromos.length, savedPromos);
    }

    // Загрузка паттернов
    const savedPatterns = Storage.loadPatterns();
    if (savedPatterns && savedPatterns.length > 0) {
      patternsContainer.innerHTML = '';
      patternCount = 0;
      savedPatterns.forEach(pattern => {
        const endValue = pattern.placesEnd === 'rest' ? 'rest' : pattern.placesEnd.toString();
        addPatternBlock(
          pattern.placesStart.toString(),
          endValue,
          pattern.count.toString(),
          pattern.message || '' // Добавляем сообщение при загрузке
        );
      });
    }
  }

  /**
   * Создаёт инпуты для промокодов
   */
  function initializePromos(count, savedData = null) {
    promosContainer.innerHTML = '';
    for (let i = 1; i <= count; i++) {
      const saved = savedData && savedData[i - 1];
      const promoItem = document.createElement('div');
      promoItem.className = 'promo-item';
      promoItem.innerHTML = `
        <div class="promo-item-header">Промокод ${i}</div>
        <div class="promo-item-row">
          <div class="form-group">
            <label>Промокод:</label>
            <input type="text" class="promo-name" placeholder="promo${i}" value="${saved ? saved.name : 'promo' + i}">
          </div>
          <div class="form-group">
            <label>Активации:</label>
            <input type="number" class="promo-activations" min="1" value="${saved ? saved.activations : 32}" placeholder="32">
          </div>
        </div>
      `;
      promosContainer.appendChild(promoItem);

      // Автосохранение при изменении
      const inputs = promoItem.querySelectorAll('input');
      inputs.forEach(input => {
        input.addEventListener('input', savePromosToStorage);
      });
    }
  }

  /**
   * Добавляет блок паттерна распределения
   */
  function addPatternBlock(startValue = '', endValue = '', countValue = '', messageValue = '') {
    patternCount++;
    const patternItem = document.createElement('div');
    patternItem.className = 'pattern-item';
    patternItem.dataset.patternId = patternCount;
    
    const defaultStart = startValue || (patternCount === 1 ? '1' : '');
    const defaultEnd = endValue || (patternCount === 1 ? '10' : '');
    const defaultCount = countValue || (patternCount === 1 ? '3' : '1');
    const defaultMessage = messageValue || '';
    
    patternItem.innerHTML = `
      <div class="pattern-header">
        <span class="pattern-number">Паттерн ${patternCount}</span>
        <button class="btn-remove" title="Удалить паттерн">✕</button>
      </div>
      <div class="form-group">
        <label>Места (С - ПО):</label>
        <div class="pattern-places">
          <input type="text" class="pattern-start" placeholder="1" value="${defaultStart}">
          <span>—</span>
          <input type="text" class="pattern-end" placeholder="10 или rest" value="${defaultEnd}">
        </div>
      </div>
      <div class="form-group">
        <label>Количество промокодов:</label>
        <input type="number" class="pattern-count" min="1" placeholder="3" value="${defaultCount}">
      </div>
      <div class="form-group">
        <label>Сообщение для этого паттерна (можно использовать: {user}, {place}, {contribution}, {promo1}, {promo2}, etc.):</label>
        <textarea class="pattern-message" placeholder="Поздравляем с {place} местом! Ваши промокоды: {promo1}, {promo2}" rows="3">${defaultMessage}</textarea>
      </div>
    `;

    // Обработчик удаления
    const removeBtn = patternItem.querySelector('.btn-remove');
    removeBtn.addEventListener('click', () => {
      patternItem.remove();
      updatePatternNumbers();
      savePatternsToStorage();
    });

    // Автосохранение при изменении
    const inputs = patternItem.querySelectorAll('input, textarea');
    inputs.forEach(input => {
      input.addEventListener('input', savePatternsToStorage);
    });

    patternsContainer.appendChild(patternItem);
  }

  /**
   * Обновляет нумерацию паттернов после удаления
   */
  function updatePatternNumbers() {
    const patterns = patternsContainer.querySelectorAll('.pattern-item');
    patterns.forEach((pattern, index) => {
      pattern.querySelector('.pattern-number').textContent = `Паттерн ${index + 1}`;
    });
  }

  /**
   * Собирает данные о промокодах
   */
  function collectPromos() {
    const promoItems = promosContainer.querySelectorAll('.promo-item');
    const promos = [];
    
    promoItems.forEach(item => {
      const name = item.querySelector('.promo-name').value.trim();
      const activations = parseInt(item.querySelector('.promo-activations').value) || 0;
      
      if (name && activations > 0) {
        promos.push({ name, activations });
      }
    });
    
    return promos;
  }

  /**
   * Собирает данные о паттернах
   */
  function collectPatterns() {
    const patternItems = patternsContainer.querySelectorAll('.pattern-item');
    const patterns = [];
    
    patternItems.forEach(item => {
      const startValue = item.querySelector('.pattern-start').value.trim();
      const endValue = item.querySelector('.pattern-end').value.trim();
      const count = parseInt(item.querySelector('.pattern-count').value) || 1;
      const message = item.querySelector('.pattern-message').value.trim();
      
      let placesStart, placesEnd;
      
      if (endValue.toLowerCase() === 'rest') {
        placesStart = parseInt(startValue) || 1;
        placesEnd = 'rest';
      } else {
        placesStart = parseInt(startValue) || 1;
        placesEnd = parseInt(endValue) || placesStart;
      }
      
      patterns.push({
        placesStart,
        placesEnd,
        count,
        message // Добавляем сообщение в паттерн
      });
    });
    
    return patterns;
  }

  /**
   * Сохраняет промокоды в localStorage
   */
  function savePromosToStorage() {
    const promos = collectPromos();
    Storage.savePromos(promos);
  }

  /**
   * Сохраняет паттерны в localStorage
   */
  function savePatternsToStorage() {
    const patterns = collectPatterns();
    Storage.savePatterns(patterns);
  }

  /**
   * Применяет скорректированный паттерн
   */
  function applyCorrectedPattern() {
    if (!lastCorrectedPattern || lastCorrectedPattern.length === 0) {
      return;
    }

    // Очищаем текущие паттерны
    patternsContainer.innerHTML = '';
    patternCount = 0;

    // Добавляем паттерны из скорректированного варианта
    lastCorrectedPattern.forEach(pattern => {
      const endValue = pattern.placesEnd === 'rest' ? 'rest' : pattern.placesEnd.toString();
      addPatternBlock(
        pattern.placesStart.toString(),
        endValue,
        pattern.count.toString()
      );
    });

    savePatternsToStorage();

    // Скроллим к паттернам
    patternsContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Показываем уведомление
    showSuccess('Скорректированный паттерн применён! Теперь можете сгенерировать распределение.');
  }

  /**
   * Генерирует распределение
   */
  function generateDistribution() {
    // Собираем данные
    const promos = collectPromos();
    const patterns = collectPatterns();
    const places = parseInt(totalPlacesInput.value) || 40;

    // Сохраняем в localStorage
    Storage.saveTotalPlaces(places);
    savePromosToStorage();
    savePatternsToStorage();

    // Валидация
    if (promos.length === 0) {
      showError('Добавьте хотя бы один промокод!');
      return;
    }

    if (patterns.length === 0) {
      showError('Добавьте хотя бы один паттерн распределения!');
      return;
    }

    // Запускаем алгоритм
    const result = distributePromos({
      promos,
      places,
      pattern: patterns
    });

    // Сохраняем результат
    if (result.ok) {
      Storage.saveDistribution(result);
      // Обновляем таблицу лидеров если она загружена
      updateLeaderboardDisplay();
    }

    // Показываем результат
    displayResult(result);
  }

  /**
   * Отображает результат генерации
   */
  function displayResult(result) {
    // Сохраняем скорректированный паттерн, если есть
    if (!result.ok && result.correctedPattern) {
      lastCorrectedPattern = result.correctedPattern;
    } else {
      lastCorrectedPattern = null;
    }

    resultSection.classList.remove('hidden');
    resultContent.innerHTML = '';

    if (!result.ok) {
      // Показываем предупреждение и предложение
      const statusDiv = document.createElement('div');
      statusDiv.className = 'result-status warning';
      statusDiv.innerHTML = `
        <strong>⚠️ ${result.message}</strong><br>
        <small>Запрошено активаций: ${result.totalNeeded}, доступно: ${result.totalAvailable}</small>
      `;
      resultContent.appendChild(statusDiv);

      // Показываем скорректированный паттерн
      if (result.correctedPattern && result.correctedPattern.length > 0) {
        const correctedTitle = document.createElement('h3');
        correctedTitle.textContent = 'Предлагаемый паттерн:';
        correctedTitle.style.marginTop = '12px';
        correctedTitle.style.fontSize = '14px';
        resultContent.appendChild(correctedTitle);

        const table = document.createElement('table');
        table.className = 'corrected-pattern-table';
        table.innerHTML = `
          <thead>
            <tr>
              <th>Места</th>
              <th>Промокодов</th>
              <th>Активаций</th>
            </tr>
          </thead>
          <tbody>
            ${result.correctedPattern.map(p => `
              <tr>
                <td>${p.placesStart} — ${p.placesEnd === 'rest' ? 'rest' : p.placesEnd}</td>
                <td>${p.count}</td>
                <td>${p.actualPlaces * p.count}</td>
              </tr>
            `).join('')}
          </tbody>
        `;
        resultContent.appendChild(table);

        // Добавляем кнопку "Использовать предложенный паттерн"
        const applyBtn = document.createElement('button');
        applyBtn.className = 'btn btn-apply';
        applyBtn.textContent = '✨ Использовать предложенный паттерн';
        applyBtn.addEventListener('click', applyCorrectedPattern);
        resultContent.appendChild(applyBtn);
      }
    } else {
      // Успешная генерация
      const statusDiv = document.createElement('div');
      statusDiv.className = 'result-status success';
      statusDiv.innerHTML = `
        <strong>✅ Распределение успешно сгенерировано!</strong><br>
        <small>Использовано активаций: ${result.totalNeeded} из ${result.totalAvailable}</small>
      `;
      resultContent.appendChild(statusDiv);

      // Статистика использования промокодов
      const usageTitle = document.createElement('h3');
      usageTitle.textContent = 'Использование промокодов:';
      usageTitle.style.marginTop = '12px';
      usageTitle.style.fontSize = '14px';
      resultContent.appendChild(usageTitle);

      const usageStats = document.createElement('div');
      usageStats.className = 'usage-stats';
      Object.entries(result.promoUsage).forEach(([name, count]) => {
        const usageItem = document.createElement('div');
        usageItem.className = 'usage-item';
        usageItem.innerHTML = `
          <div class="usage-item-name">${name}</div>
          <div class="usage-item-value">${count}</div>
        `;
        usageStats.appendChild(usageItem);
      });
      resultContent.appendChild(usageStats);

      // Таблица распределения (полностью, без обрезки)
      const tableTitle = document.createElement('h3');
      tableTitle.textContent = `Распределение (${result.result.length} мест):`;
      tableTitle.style.marginTop = '16px';
      tableTitle.style.fontSize = '14px';
      resultContent.appendChild(tableTitle);

      const scrollContainer = document.createElement('div');
      scrollContainer.className = 'result-table-scrollable';
      
      const table = document.createElement('table');
      table.className = 'result-table';
      table.innerHTML = `
        <thead>
          <tr>
            <th>Место</th>
            <th>Промокоды</th>
          </tr>
        </thead>
        <tbody>
          ${result.result.map(r => `
            <tr>
              <td><strong>${r.place}</strong></td>
              <td>${r.promos.join(', ')}</td>
            </tr>
          `).join('')}
        </tbody>
      `;
      scrollContainer.appendChild(table);
      resultContent.appendChild(scrollContainer);

      // Сохраняем результат для возможного экспорта
      window.lastDistributionResult = result;
    }

    // Скроллим к результату
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /**
   * Загрузка таблицы лидеров
   */
  async function loadLeaderboard() {
    try {
      loadLeaderboardBtn.disabled = true;
      loadLeaderboardBtn.textContent = '⏳ Загрузка...';

      // Получаем URL из input (если добавим поле)
      const leaderboardUrl = 'https://asstars.tv/clubs/boost/'; // Можно сделать настраиваемым
      
      // Парсим страницу через GET запрос
      const leaderboard = await Parser.fetchLeaderboard(leaderboardUrl);
      
      // Сохраняем в localStorage
      Storage.saveLeaderboard(leaderboard);
      
      // Обновляем отображение
      updateLeaderboardDisplay();
      
      loadLeaderboardBtn.disabled = false;
      loadLeaderboardBtn.textContent = '📥 Загрузить таблицу лидеров';
      
      // Показываем успех
      showSuccessTemp(`✅ Загружено ${leaderboard.length} участников!`);
      
    } catch (error) {
      loadLeaderboardBtn.disabled = false;
      loadLeaderboardBtn.textContent = '📥 Загрузить таблицу лидеров';
      showError(`Ошибка загрузки: ${error.message}`);
    }
  }

  /**
   * Обновление отображения таблицы лидеров
   */
  function updateLeaderboardDisplay() {
    let leaderboard = Storage.loadLeaderboard();
    
    if (!leaderboard || leaderboard.length === 0) {
      leaderboardSection.classList.add('hidden');
      return;
    }

    // Объединяем с распределением промокодов если оно есть
    const distribution = Storage.loadDistribution();
    if (distribution) {
      leaderboard = Parser.mergeWithDistribution(leaderboard, distribution);
    }

    // Загружаем промокоды и паттерны для форматирования сообщений
    const promosData = Storage.loadPromos() || [];
    const patterns = Storage.loadPatterns() || [];

    leaderboardSection.classList.remove('hidden');
    leaderboardContent.innerHTML = '';

    const scrollContainer = document.createElement('div');
    scrollContainer.className = 'leaderboard-scrollable';

    const table = document.createElement('table');
    table.className = 'leaderboard-table';
    table.innerHTML = `
      <thead>
        <tr>
          <th>Место</th>
          <th>Пользователь</th>
          <th>Вклад</th>
          <th>Промокоды</th>
          <th>Сообщение</th>
        </tr>
      </thead>
      <tbody>
        ${leaderboard.map(user => {
          // Находим паттерн для пользователя по его месту
          let messagePreview = '—';
          if (patterns.length > 0) {
            let patternForUser = null;
            for (const pattern of patterns) {
              const start = pattern.placesStart;
              const end = pattern.placesEnd === 'rest' ? Infinity : pattern.placesEnd;
              
              if (user.place >= start && user.place <= end) {
                patternForUser = pattern;
                break;
              }
            }

            // Формируем сообщение если паттерн найден
            if (patternForUser && patternForUser.message) {
              const formattedMessage = Parser.formatMessage(
                patternForUser.message,
                user,
                user.promos || [],
                promosData
              );
              messagePreview = formattedMessage;
            }
          }

          return `
            <tr>
              <td class="place-cell">${user.place}</td>
              <td class="username-cell">${user.username}</td>
              <td class="contribution-cell">${user.contribution}</td>
              <td class="promos-cell">
                ${user.promos && user.promos.length > 0 
                  ? user.promos.map(p => `<span class="promo-badge">${p}</span>`).join(' ')
                  : '<span style="color: #ccc;">—</span>'
                }
              </td>
              <td class="message-cell">
                <div class="message-preview">${messagePreview}</div>
              </td>
            </tr>
          `;
        }).join('')}
      </tbody>
    `;

    scrollContainer.appendChild(table);
    leaderboardContent.appendChild(scrollContainer);
  }

  /**
   * Показывает ошибку
   */
  function showError(message) {
    resultSection.classList.remove('hidden');
    resultContent.innerHTML = '';
    
    const statusDiv = document.createElement('div');
    statusDiv.className = 'result-status error';
    statusDiv.innerHTML = `<strong>❌ ${message}</strong>`;
    resultContent.appendChild(statusDiv);
    
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /**
   * Показывает успешное уведомление
   */
  function showSuccess(message) {
    resultSection.classList.remove('hidden');
    resultContent.innerHTML = '';
    
    const statusDiv = document.createElement('div');
    statusDiv.className = 'result-status success';
    statusDiv.innerHTML = `<strong>✅ ${message}</strong>`;
    resultContent.appendChild(statusDiv);
    
    resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /**
   * Показывает временное уведомление
   */
  function showSuccessTemp(message) {
    const tempDiv = document.createElement('div');
    tempDiv.className = 'result-status success';
    tempDiv.style.position = 'fixed';
    tempDiv.style.top = '20px';
    tempDiv.style.right = '20px';
    tempDiv.style.zIndex = '10000';
    tempDiv.style.animation = 'fadeIn 0.3s';
    tempDiv.innerHTML = `<strong>${message}</strong>`;
    
    document.body.appendChild(tempDiv);
    
    setTimeout(() => {
      tempDiv.style.animation = 'fadeOut 0.3s';
      setTimeout(() => tempDiv.remove(), 300);
    }, 2000);
  }

  /**
   * Обновляет статус готовности к отправке
   */
  function updateSendingStatus() {
    const leaderboard = Storage.loadLeaderboard();
    const distribution = Storage.loadDistribution();

    if (leaderboard && leaderboard.length > 0 && distribution && distribution.result) {
      // Объединяем данные
      const usersWithPromos = Parser.mergeWithDistribution(leaderboard, distribution);
      const readyUsers = usersWithPromos.filter(u => u.promos && u.promos.length > 0);

      readyCount.textContent = readyUsers.length;
      startSendingBtn.disabled = readyUsers.length === 0;
    } else {
      readyCount.textContent = '0';
      startSendingBtn.disabled = true;
    }
  }

  /**
   * Запускает массовую отправку сообщений
   */
  async function startSendingMessages() {
    try {
      // Получаем данные
      const leaderboard = Storage.loadLeaderboard();
      const distribution = Storage.loadDistribution();
      const promosData = Storage.loadPromos();
      const patterns = Storage.loadPatterns(); // Загружаем паттерны

      if (!leaderboard || !distribution) {
        showError('Сначала загрузите таблицу лидеров и сгенерируйте распределение!');
        return;
      }

      // Объединяем данные
      const usersWithPromos = Parser.mergeWithDistribution(leaderboard, distribution);
      const readyUsers = usersWithPromos.filter(u => u.promos && u.promos.length > 0);

      if (readyUsers.length === 0) {
        showError('Нет пользователей для отправки!');
        return;
      }

      // Показываем секции прогресса
      progressSection.classList.remove('hidden');
      logsSection.classList.remove('hidden');
      errorsSection.classList.add('hidden');
      
      // Очищаем логи
      logsContent.innerHTML = '';
      errorsContent.innerHTML = '';

      // Отключаем кнопку старта, включаем стоп
      startSendingBtn.disabled = true;
      startSendingBtn.classList.add('hidden');
      stopSendingBtn.classList.remove('hidden');

      // Инициализируем статистику
      successCount.textContent = '0';
      errorCount.textContent = '0';
      pendingCount.textContent = readyUsers.length;
      progressText.textContent = `0 / ${readyUsers.length}`;
      progressBarFill.style.width = '0%';

      // Запускаем отправку
      await Sender.startSending(
        readyUsers,
        promosData,
        patterns, // Передаем паттерны
        (progress) => {
          // Обновляем прогресс
          updateProgress(progress, readyUsers.length);
        },
        (result) => {
          // Завершение отправки
          onSendingComplete(result);
        }
      );

    } catch (error) {
      showError(`Ошибка отправки: ${error.message}`);
      resetSendingUI();
    }
  }

  /**
   * Останавливает отправку
   */
  function stopSendingMessages() {
    Sender.stopSending();
    addLog('⏹️ Отправка остановлена пользователем', 'warning');
    resetSendingUI();
  }

  /**
   * Обновляет прогресс отправки
   */
  function updateProgress(progress, total) {
    const { user, success, error, stats } = progress;

    // Обновляем статистику
    successCount.textContent = stats.success;
    errorCount.textContent = stats.error;
    pendingCount.textContent = stats.pending;

    const completed = stats.success + stats.error;
    const percentage = Math.round((completed / total) * 100);
    progressText.textContent = `${completed} / ${total}`;
    progressBarFill.style.width = `${percentage}%`;

    // Добавляем лог
    if (success) {
      addLog(`✅ ${user.username} (место ${user.place}) - отправлено`, 'success');
    } else {
      addLog(`❌ ${user.username} (место ${user.place}) - ошибка: ${error}`, 'error');
    }
  }

  /**
   * Завершение отправки
   */
  function onSendingComplete(result) {
    const { stats, errors } = result;

    addLog(`\n🎉 Отправка завершена!`, 'info');
    addLog(`✅ Успешно: ${stats.success}`, 'success');
    addLog(`❌ Ошибок: ${stats.error}`, 'error');

    // Показываем пользователей с ошибками
    if (errors.length > 0) {
      errorsSection.classList.remove('hidden');
      errorsContent.innerHTML = `
        <div class="errors-list">
          ${errors.map(e => `
            <div class="error-item">
              <strong>${e.username}</strong> (место ${e.place})<br>
              <span class="error-message">${e.error}</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    resetSendingUI();
    showSuccessTemp(`✅ Отправка завершена! Успешно: ${stats.success}, Ошибок: ${stats.error}`);
  }

  /**
   * Сбрасывает UI после отправки
   */
  function resetSendingUI() {
    startSendingBtn.disabled = false;
    startSendingBtn.classList.remove('hidden');
    stopSendingBtn.classList.add('hidden');
  }

  /**
   * Добавляет лог
   */
  function addLog(message, type = 'info') {
    const logItem = document.createElement('div');
    logItem.className = `log-item log-${type}`;
    logItem.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    logsContent.appendChild(logItem);
    
    // Автоскролл
    logsContent.scrollTop = logsContent.scrollHeight;
  }

  // Инициализация
  updateSendingStatus();
});
