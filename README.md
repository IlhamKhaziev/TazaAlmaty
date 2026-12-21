# TazaAlmaty — AI-платформа раздельного сбора отходов для Алматы

> **Сортируй умнее. Делай Алматы чище.**
> Фото → ИИ → экопункт → подтверждённая сдача → EcoPoints → награды.

Статический сайт (HTML / CSS / JavaScript без сборки) + одна serverless-функция для ИИ-анализа + Firebase (вход и база данных).
Три языка (RU / KK / EN), светлая и тёмная темы, адаптив, работа с клавиатуры и скринридером.

---

## 1. Что внутри

| Файл / папка | Назначение |
|---|---|
| `index.html`, `scan.html`, `map.html`, `learn.html`, `impact.html`, `about.html` | 6 страниц. **Генерируются** командой `npm run build:pages` из `scripts/build-pages.mjs` |
| `config.js` | Публичная конфигурация клиента (Firebase web config, ключ Google Maps, лимиты). **Секретов нет** |
| `i18n.js` | **Единый** источник всех текстов и контента (уроки, тест, награды, справочник, отзывы) на ru / kk / en |
| `data.js` | Данные без перевода: экопункты (`ecoPoints`), уровни, статистика |
| `app.js` | Ядро: язык, тема, окна и фокус, Firebase, аккаунты, баллы, сканер, обучение, заявка партнёра |
| `extra.js` | Страничные модули: главная, демо-режим, карта, графики Chart.js, рейтинг и отзывы, «О проекте» |
| `style.css` → `modern.css` → `extra.css` | Стили: токены и база → компоненты → страницы, адаптив, `prefers-reduced-motion` |
| `api/analyze-waste.js` | Serverless-функция Vercel: валидация фото, запрос к OpenAI, нормализация ответа |
| `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `.firebaserc` | Правила и индексы Firestore |
| `vercel.json` | Лимит функции 30 с, заголовки безопасности |
| `.env.example`, `.gitignore` | Шаблон переменных окружения, исключения Git |
| `scripts/check.mjs` | Автопроверки: `npm run check` |
| `assets/` | Логотип и изображения отходов |

## 2. Быстрый запуск локально

```bash
npm install -g vercel          # один раз
cp .env.example .env           # впишите OPENAI_API_KEY
vercel dev                     # сайт + /api/analyze-waste на http://localhost:3000
```

Без ключа и без Vercel сайт тоже открывается (Live Server в VS Code, `npx serve .`): работают карта, обучение, демо-режим сканера;
не работает только реальный ИИ-анализ фото (`/api/analyze-waste` доступен лишь на Vercel / через `vercel dev`).
Страницы нужно открывать по `http://`, а не двойным кликом (`file://`) — иначе Firebase и карта не заработают.

Проверки перед публикацией:

```bash
npm run check        # переводы, ключи i18n, JS/JSON, правила Firestore, секреты, логика API
```

## 3. Публикация на GitHub

**Вариант А — через сайт (без установки Git):**
1. Распакуйте ZIP на компьютере.
2. На github.com: **New repository** → имя `tazaalmaty` → **Public** (или Private) → **Create repository**.
3. На странице нового репозитория нажмите **uploading an existing file**.
4. Перетащите **содержимое** распакованной папки (не сам ZIP — GitHub его не распаковывает), включая скрытые файлы `.gitignore`, `.env.example`, `.firebaserc`
   (macOS: в Finder нажмите `Cmd+Shift+.`, Windows: «Вид → Скрытые элементы»).
5. Внизу **Commit changes**.

**Вариант Б — через Git:**
```bash
cd tazaalmaty
git init && git add . && git commit -m "TazaAlmaty v4"
git branch -M main
git remote add origin https://github.com/<ваш-логин>/tazaalmaty.git
git push -u origin main
```
Убедитесь, что в репозиторий **не попал** файл `.env` (он в `.gitignore`).

## 4. Открытый доступ по ссылке — Vercel

1. vercel.com → **Add New… → Project** → **Import Git Repository** → выберите `tazaalmaty`.
2. **Framework Preset: Other**. Build Command, Output Directory, Install Command — **оставить пустыми**. Root Directory — корень репозитория.
3. Раздел **Environment Variables** (до первого деплоя):
   * `OPENAI_API_KEY` — ваш ключ с platform.openai.com (отметьте Production, Preview, Development);
   * `OPENAI_MODEL` — *необязательно*, модель с поддержкой изображений.
4. **Deploy**. Через минуту сайт будет доступен на `https://<проект>.vercel.app`.
5. Если добавляете переменные **после** деплоя — откройте Deployments → «…» у последнего → **Redeploy** (иначе функция их не увидит).
6. Если по ссылке просят войти в Vercel — **Settings → Deployment Protection** → отключите защиту для Production.
7. Свой домен: **Settings → Domains → Add** (и не забудьте добавить его в Firebase Authorized domains, п. 5.2).

## 5. Firebase (проект `tazaalmaty-8b2a8` или ваш)

Если используете **свой** проект Firebase — создайте Web-приложение (⚙ Project settings → Your apps → `</>`) и вставьте его конфиг в `config.js` → `firebase`
(и в `.firebaserc`).

### 5.1. Authentication
**Build → Authentication → Sign-in method → Email/Password → Enable → Save.**

### 5.2. Authorized domains (обязательно!)
**Authentication → Settings → Authorized domains → Add domain**: `<проект>.vercel.app` и ваш собственный домен (если есть).
`localhost` уже в списке. Без этого вход и регистрация на опубликованном сайте не работают.

### 5.3. Cloud Firestore и правила
1. **Build → Firestore Database → Create database** → Production mode → регион ближайший (например, `eur3` / `europe-west`).
2. Вкладка **Rules** → вставьте всё содержимое файла `firestore.rules` → **Publish**.

### 5.4. Индексы
Вкладка **Indexes → Composite → Add index**:
`Collection ID: scans` · `userId — Ascending` · `createdAt — Descending` · `Query scope: Collection` → **Create**.
(Построение занимает 1–5 минут. Пока индекса нет, на странице AI Scan вместо истории показывается подсказка.)

**Или одной командой через Firebase CLI:**
```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules,firestore:indexes
```

### 5.5. Ограничение веб-ключа Firebase
Ключ в `config.js` публичен по замыслу Firebase, но его нужно ограничить: Google Cloud Console → **APIs & Services → Credentials** →
«Browser key (auto created by Firebase)» → **Application restrictions: Websites** → добавьте `https://<проект>.vercel.app/*`, ваш домен и `http://localhost/*`.

### 5.6. Награды из базы (необязательно)
Коллекция `rewards` (документ: `icon`, `points` — число, `title: {ru,kk,en}`, `note: {ru,kk,en}`) создаётся вручную в консоли.
Если она пуста — используются награды из `i18n.js`.

## 6. Google Maps (необязательно)

Без ключа карта работает во встроенном режиме Google (клик по адресу показывает именно этот адрес). Ключ нужен для маркеров на интерактивной карте.
1. Cloud Console → **APIs & Services → Library** → включите **Maps JavaScript API** и **Geocoding API**.
2. **Credentials → Create credentials → API key**.
3. **Restrict key:** *Application restrictions* → Websites → `https://<проект>.vercel.app/*`, ваш домен, `http://localhost/*`;
   *API restrictions* → Restrict key → только Maps JavaScript API и Geocoding API.
4. Включите биллинг-аккаунт и поставьте **бюджет с оповещением**.
5. Вставьте ключ в `config.js` → `gmapsKey`. Координаты адресов кэшируются в браузере, поэтому Geocoding вызывается редко.
Если ключ неверный или API не включён, сайт сам вернётся к встроенной карте и покажет уведомление.

## 7. Чек-лист перед публикацией

- [ ] `npm run check` — «Все проверки пройдены»
- [ ] В репозитории нет `.env` и реальных ключей
- [ ] Vercel: задан `OPENAI_API_KEY`, деплой зелёный, Deployment Protection для Production выключена
- [ ] Firebase: Email/Password включён; `<проект>.vercel.app` в Authorized domains; правила опубликованы; индекс `scans` создан
- [ ] Регистрация → вход → выход работают на боевой ссылке (проверьте письмо «Забыли пароль?»)
- [ ] AI Scan: демо-кнопки работают; реальное фото распознаётся; результат попадает в историю
- [ ] Экопункты: фильтр, поиск, клик по адресу показывает его на карте, «Маршрут» открывает навигацию
- [ ] EcoLearn: тест; «Подтвердить демо-сдачу» → +25 EP, затем таймер 1:00; повторный клик раньше времени не начисляет
- [ ] «О проекте»: заявка партнёра отправляется; в Firebase → Firestore появляется документ в `partnerRequests`
- [ ] Переключение RU / KZ / EN и светлой / тёмной темы на всех страницах; мобильное меню; клавиатура (Tab, Esc в окнах)
- [ ] Ключ Google Maps (если используется) и веб-ключ Firebase ограничены по домену

## 8. Модель данных Firestore

| Коллекция | Поля | Кто пишет |
|---|---|---|
| `users/{uid}` | `fullName, email, phone?, role='user', ecoPoints, confirmedDrops, level (beginner/activist/hero/ambassador), createdAt, demoDropAt?` | Владелец: создание «с нуля»; профиль — имя/телефон; баллы — только «демо-сдача» (+25, пауза 60 с) |
| `scans/{id}` | `userId, wasteType, category, recyclable, disposal, recommendation, confidence (0–1), ecoPointsPotential (0–20), status, createdAt` | Владелец (создание, удаление) |
| `drops/{id}` | `userId, points=25, source='demo', createdAt` | Только вместе с обновлением профиля (одна транзакция) |
| `partnerRequests/{id}` | `company, email, phone, lang, userId|null, createdAt` | Любой посетитель — только создание; читает админ в консоли |
| `reviews/{id}` | `userId, name, stars (1–5), text, createdAt` | Вошедшие пользователи — создание; читают все |
| `rewards/{id}` | `icon, points, title{}, note{}` | Только админ (консоль); читают все |

## 9. Безопасность — что важно знать

* Клиент **не может** выдать себе баллы: правила разрешают только ровно +25 EP, +1 сдача, серверное время и паузу ≥ 60 с.
  Автоматизированный скрипт всё же может получать +25 EP раз в минуту — это свойство **демо-кнопки**. Для боевой версии перенесите начисление
  на сервер (Cloud Function / Admin SDK: проверка QR-кода или оператора экопункта) и удалите ветку «демо-подтверждение» в `firestore.rules`.
* `/api/analyze-waste`: проверка типа и «магических байтов» изображения, лимит размера, лимит 12 запросов в минуту на IP (в памяти инстанса —
  мера «best effort»), таймаут 25 с, ключ только в переменных окружения, подробности ошибок OpenAI — только в логах Vercel.
* Весь пользовательский текст экранируется перед выводом (защита от XSS). Заголовки безопасности — в `vercel.json`.
* При желании добавьте `Content-Security-Policy` (потребуется разрешить Firebase, Google Maps, Google Fonts и jsDelivr) — предварительно проверив в режиме `Report-Only`.

## 10. Как менять контент

* **Тексты, уроки, тест, награды, справочник** — `i18n.js` (одновременно для ru / kk / en; `npm run check` покажет рассинхрон).
* **Экопункты** — массив `ecoPoints` в `data.js` (поле `hours.type`: `monSat` | `daily` | `h24` | `request`). Актуальность — https://ecoalm.com/map
* **Структура страниц** — `scripts/build-pages.mjs`, затем `npm run build:pages`. Не правьте `*.html` руками — изменения затрутся при следующей генерации.
* **Баллы и пауза** — `config.js` (`dropPoints`, `dropCooldownSec`) **и** `firestore.rules` (25 и 60 с) — `npm run check` проверяет, что значения совпадают.

## 11. Решение проблем

| Симптом | Причина / решение |
|---|---|
| «Не удалось выполнить AI-анализ», код 500 `server_not_configured` | Не задан `OPENAI_API_KEY` (или не сделан Redeploy после его добавления) |
| При входе «auth/unauthorized-domain» | Домен не добавлен в Authorized domains (п. 5.2) |
| «Недостаточно прав для этого действия» | Не опубликованы правила Firestore (п. 5.3) |
| В истории подсказка про индекс | Не создан индекс `scans` (п. 5.4) или он ещё строится |
| Карта серая / «Интерактивная карта не загрузилась» | Ключ Maps не разрешён для домена или не включены API (п. 6) — сайт переключился на встроенную карту |
| Подтверждение сдачи: «Сервер отклонил» | Пауза ещё не прошла, либо старые правила Firestore |

## 12. Что изменено в версии 4.0

Полный рефакторинг: единый словарь переводов (ru / kk / en) с автопроверкой; страницы собираются генератором и содержат только свои разделы;
карта и список пунктов работают от одного источника данных, клик по адресу показывает именно этот адрес; тёмная тема на CSS-переменных;
доступность (skip-link, ARIA, фокус-ловушка и Esc в окнах, управление с клавиатуры); сканер сжимает фото, имеет состояния загрузки / ошибки / повтора;
правила Firestore запрещают клиенту менять баллы; офлайн-режим (кэш Firestore, очередь заявок); серверная валидация и нормализация ответа ИИ;
восстановление пароля; отзывы в Firestore; журнал сдач.
