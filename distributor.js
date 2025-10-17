/**
 * Умный распределитель промокодов
 * Поддерживает кастомизируемые паттерны и автоматическую корректировку
 */

function distributePromos({ promos, places, pattern }) {
  // Общее количество доступных активаций
  const totalAvailable = promos.reduce((a, p) => a + p.activations, 0);
  
  // Вычисляем фиксированные места (не 'rest')
  const fixedPlaces = pattern
    .filter(p => p.placesEnd !== 'rest')
    .reduce((a, p) => a + (p.placesEnd - p.placesStart + 1), 0);
  
  // Вычисляем сколько мест осталось для 'rest'
  const restPlaces = Math.max(places - fixedPlaces, 0);
  
  // Вычисляем сколько всего активаций нужно
  let totalNeeded = 0;
  const expandedPattern = [];
  
  for (const group of pattern) {
    let placesCount;
    if (group.placesEnd === 'rest') {
      placesCount = restPlaces;
    } else {
      placesCount = group.placesEnd - group.placesStart + 1;
    }
    
    if (placesCount > 0) {
      totalNeeded += group.count * placesCount;
      expandedPattern.push({
        ...group,
        actualPlaces: placesCount
      });
    }
  }
  
  // Проверяем, влезает ли запрошенное распределение
  if (totalNeeded > totalAvailable) {
    // Корректируем паттерн
    let remaining = totalAvailable;
    const corrected = [];
    
    for (const group of expandedPattern) {
      const needed = group.count * group.actualPlaces;
      const canHandle = Math.floor(remaining / group.count);
      
      if (canHandle < group.actualPlaces) {
        // Можем выполнить только частично
        if (canHandle > 0) {
          corrected.push({
            placesStart: group.placesStart,
            placesEnd: group.placesStart + canHandle - 1,
            count: group.count,
            actualPlaces: canHandle
          });
          remaining -= canHandle * group.count;
        }
      } else {
        // Можем выполнить полностью
        corrected.push(group);
        remaining -= needed;
      }
    }
    
    return {
      ok: false,
      message: 'Невозможно распределить с таким паттерном. Недостаточно активаций промокодов.',
      totalNeeded,
      totalAvailable,
      correctedPattern: corrected
    };
  }
  
  // Генерируем распределение
  const result = [];
  const promoUsage = Object.fromEntries(promos.map(p => [p.name, 0]));
  let currentPlace = 1;
  
  for (const group of expandedPattern) {
    for (let i = 0; i < group.actualPlaces; i++) {
      if (currentPlace > places) break;
      
      // Находим доступные промо (с оставшимися активациями)
      const availablePromos = promos.filter(p => promoUsage[p.name] < p.activations);
      
      if (availablePromos.length === 0) {
        // Не должно произойти, но на всякий случай
        break;
      }
      
      // Перемешиваем и выбираем нужное количество
      const shuffled = [...availablePromos].sort(() => Math.random() - 0.5);
      const selected = shuffled.slice(0, Math.min(group.count, shuffled.length));
      
      // Увеличиваем счётчики использования
      selected.forEach(p => promoUsage[p.name]++);
      
      result.push({
        place: currentPlace++,
        promos: selected.map(p => p.name)
      });
    }
  }
  
  return {
    ok: true,
    result,
    promoUsage,
    totalNeeded,
    totalAvailable
  };
}

// Экспорт для использования в popup.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { distributePromos };
}
