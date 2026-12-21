/* TazaAlmaty — data.js
   Статические данные сайта (не зависят от языка). Тексты — в i18n.js. */
window.TAZA_DATA = (() => {
  const route = a => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a + ', Алматы, Казахстан');
  const pt = (id, name, address, cats, hours) => ({ id, name, address, cats, hours, route: route(address) });
  return {
    /* Экопункты Алматы. Чтобы добавить пункт — допишите строку: он появится в списке, на карте, в фильтрах и поиске.
       hours.type: monSat | daily | h24 | request; from/to — "ЧЧ:ММ".
       Актуальность проверяйте на https://ecoalm.com/map */
    ecoPoints: [
      pt('alatau-baizakova', 'АлатауЭкоВтор — Байзакова', 'ул. Байзакова, 73/1', ['plastic', 'paper', 'glass', 'metal', 'battery', 'electronics', 'other'], { type: 'monSat', from: '10:00', to: '19:00' }),
      pt('alatau-nurkent', 'АлатауЭкоВтор — Нуркент', 'мкр. Нуркент, 7/1', ['plastic', 'paper', 'battery', 'electronics', 'other'], { type: 'monSat', from: '10:00', to: '19:00' }),
      pt('alatau-rozybakieva', 'АлатауЭкоВтор — Розыбакиева', 'ул. Розыбакиева, 247/3', ['plastic', 'paper', 'battery', 'electronics', 'other'], { type: 'monSat', from: '10:00', to: '19:00' }),
      pt('kazmactrade', 'КазМакТрейд', 'ул. Ырысты, 15а', ['paper', 'plastic'], { type: 'monSat', from: '09:00', to: '18:00' }),
      pt('voltman-abaya', 'Voltman — Абая', 'пр. Абая, 138/2', ['battery'], { type: 'daily', from: '08:00', to: '20:00' }),
      pt('fabriqa-dostyk', 'Fabriqa — Достык', 'пр. Достык, 42', ['textile'], { type: 'h24' }),
      pt('promtekhnoresurs', 'ПромТехноРесурсKZ', 'пр. Сейфуллина, 284', ['electronics', 'other'], { type: 'request' })
    ],
    mapFilters: ['all', 'plastic', 'paper', 'glass', 'metal', 'battery', 'electronics', 'textile', 'other'],
    /* Категория, которую вернул ИИ → фильтр карты */
    categoryToFilter: { plastic: 'plastic', glass: 'glass', paper: 'paper', metal: 'metal', battery: 'battery', electronics: 'electronics', textile: 'textile', organic: 'other', hazardous: 'other', other: 'other' },
    /* Материалы справочника и демо-режима сканера */
    materials: {
      plastic: { img: 'assets/plastic_bottle.png', conf: 96, co2: 0.08, ep: 5 },
      glass: { img: 'assets/glass_bottle.png', conf: 94, co2: 0.3, ep: 8 },
      metal: { img: 'assets/metal_can.png', conf: 95, co2: 0.17, ep: 10 },
      paper: { img: 'assets/paper_newspaper.png', conf: 97, co2: 0.9, ep: 6 }
    },
    levels: [ // по возрастанию порога; ключи совпадают с firestore.rules
      { key: 'beginner', min: 0, icon: '🌱', name: 'lvlBeginner' },
      { key: 'activist', min: 150, icon: '♻️', name: 'lvlActivist' },
      { key: 'hero', min: 500, icon: '🌿', name: 'lvlHero' },
      { key: 'ambassador', min: 1000, icon: '🏆', name: 'lvlAmbassador' }
    ],
    /* Демонстрационная статистика (подписана на сайте как демонстрационная) */
    stats: {
      counters: [12840, 38600, 2150, 14],
      months: [620, 740, 890, 1010, 1180, 1320, 1490, 1630, 1790, 1960],
      fractions: [['plastic', 38], ['glass', 24], ['metal', 18], ['paper', 20]],
      districts: [['dBostandyk', 92], ['dAlmaly', 81], ['dMedeu', 74], ['dAuezov', 66], ['dTurksib', 48], ['dZhetysu', 41]],
      leaderboard: [1840, 1520, 1275, 990, 860],
      leaderboardIcons: ['🏆', '🥈', '🥉', '🌿', '♻️']
    }
  };
})();
