/* TazaAlmaty — config.js
   Публичная конфигурация клиента. Здесь НЕТ секретов:
   • Firebase Web config по своей природе публичный — безопасность обеспечивают firestore.rules
     и список Authorized domains в Firebase Console;
   • ключ OpenAI хранится только на сервере (переменная OPENAI_API_KEY в Vercel);
   • ключ Google Maps (если используете) обязательно ограничьте по HTTP-referrer (домену сайта). */
window.TAZA_CONFIG = {
  firebase: {
    apiKey: 'AIzaSyBXbzSnktj9Fx5r_nFhWjEtJrYTUWSLpwo',
    authDomain: 'tazaalmaty-8b2a8.firebaseapp.com',
    projectId: 'tazaalmaty-8b2a8',
    storageBucket: 'tazaalmaty-8b2a8.firebasestorage.app',
    messagingSenderId: '276379315282',
    appId: '1:276379315282:web:16ba53c33bb16a76c6038b'
  },
  gmapsKey: '',                         // необязательно: ключ Maps JavaScript API (+ Geocoding API) для режима с маркерами
  analyzeEndpoint: '/api/analyze-waste',
  maxImageMB: 6,                        // лимит исходного файла в браузере
  maxPayloadChars: 4200000,             // лимит снимка после сжатия (у Vercel тело запроса ≤ 4,5 МБ); совпадает с api/analyze-waste.js
  requestTimeoutMs: 30000,              // таймаут запроса к ИИ
  dropPoints: 25,                       // баллов за подтверждение сдачи (должно совпадать с firestore.rules)
  dropCooldownSec: 60                   // пауза между подтверждениями (должна совпадать с firestore.rules)
};
