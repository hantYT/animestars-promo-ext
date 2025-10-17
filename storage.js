/**
 * Модуль для работы с localStorage
 */

const Storage = {
  // Ключи для хранения
  KEYS: {
    PROMOS: 'promos_data',
    PATTERNS: 'patterns_data',
    TOTAL_PLACES: 'total_places',
    DISTRIBUTION: 'distribution_result',
    LEADERBOARD: 'leaderboard_data',
    LEADERBOARD_URL: 'leaderboard_url'
  },

  /**
   * Сохранить промокоды
   */
  savePromos(promos) {
    localStorage.setItem(this.KEYS.PROMOS, JSON.stringify(promos));
  },

  /**
   * Загрузить промокоды
   */
  loadPromos() {
    const data = localStorage.getItem(this.KEYS.PROMOS);
    return data ? JSON.parse(data) : null;
  },

  /**
   * Сохранить паттерны
   */
  savePatterns(patterns) {
    localStorage.setItem(this.KEYS.PATTERNS, JSON.stringify(patterns));
  },

  /**
   * Загрузить паттерны
   */
  loadPatterns() {
    const data = localStorage.getItem(this.KEYS.PATTERNS);
    return data ? JSON.parse(data) : null;
  },

  /**
   * Сохранить общее количество мест
   */
  saveTotalPlaces(places) {
    localStorage.setItem(this.KEYS.TOTAL_PLACES, places.toString());
  },

  /**
   * Загрузить общее количество мест
   */
  loadTotalPlaces() {
    const data = localStorage.getItem(this.KEYS.TOTAL_PLACES);
    return data ? parseInt(data) : null;
  },

  /**
   * Сохранить результат распределения
   */
  saveDistribution(distribution) {
    localStorage.setItem(this.KEYS.DISTRIBUTION, JSON.stringify(distribution));
  },

  /**
   * Загрузить результат распределения
   */
  loadDistribution() {
    const data = localStorage.getItem(this.KEYS.DISTRIBUTION);
    return data ? JSON.parse(data) : null;
  },

  /**
   * Сохранить таблицу лидеров
   */
  saveLeaderboard(leaderboard) {
    localStorage.setItem(this.KEYS.LEADERBOARD, JSON.stringify(leaderboard));
  },

  /**
   * Загрузить таблицу лидеров
   */
  loadLeaderboard() {
    const data = localStorage.getItem(this.KEYS.LEADERBOARD);
    return data ? JSON.parse(data) : null;
  },

  /**
   * Сохранить URL таблицы лидеров
   */
  saveLeaderboardUrl(url) {
    localStorage.setItem(this.KEYS.LEADERBOARD_URL, url);
  },

  /**
   * Загрузить URL таблицы лидеров
   */
  loadLeaderboardUrl() {
    return localStorage.getItem(this.KEYS.LEADERBOARD_URL) || '';
  },

  /**
   * Очистить все данные
   */
  clearAll() {
    Object.values(this.KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  }
};
