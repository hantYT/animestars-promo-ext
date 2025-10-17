/**
 * Background Service Worker
 * Обрабатывает запросы между popup и content script
 */

// Обработка установки расширения
chrome.runtime.onInstalled.addListener(() => {
  console.log('🎯 PromoCode Distributor installed');
});

// Проксируем сообщения между popup и content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Пока просто логируем
  console.log('Background received message:', request);
  return true;
});

console.log('🎯 Background service worker loaded');
