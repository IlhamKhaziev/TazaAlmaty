/* Генератор HTML-страниц TazaAlmaty.
   Все 6 страниц собираются из общих блоков (шапка, подвал, окна), а тексты по умолчанию (RU)
   берутся из i18n.js — так разметка не расходится с переводами.
   Запуск:  npm run build:pages   (перезаписывает index/scan/map/learn/impact/about.html в корне проекта) */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'i18n.js'), 'utf8'), ctx);
const RU = ctx.window.TAZA_I18N.ru;
const YEAR = new Date().getFullYear();

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ru = k => { if (!(k in RU)) throw new Error('Нет ключа i18n: ' + k); return String(RU[k]).replace('{year}', YEAR); };
/** <tag data-i18n="key" ...>RU</tag> */
const I = (tag, key, attrs = '') => `<${tag} data-i18n="${key}"${attrs ? ' ' + attrs : ''}>${esc(ru(key))}</${tag}>`;
const aria = (key, extra = '') => `data-i18n-aria="${key}" aria-label="${esc(ru(key))}"${extra ? ' ' + extra : ''}`;
const ph = key => `data-i18n-ph="${key}" placeholder="${esc(ru(key))}"`;

/* первый заголовок страницы (кроме главной, где свой h1 в hero) — h1: на каждой странице ровно один <h1> */
const head = (num, key, id, tag = 'h2') => `<div class="sectionHead"><span class="num" aria-hidden="true">${String(num).padStart(2, '0')}</span>${I(tag, key, `id="${id}"`)}</div>`;

/* ---------- общие блоки ---------- */
const NAV = [
  ['scan.html', 'navScan', 'scan'], ['map.html', 'navMap', 'map'], ['learn.html', null, 'learn', 'EcoLearn'],
  ['learn.html#rewards', null, '', 'EcoRewards'], ['impact.html', 'navImpact', 'impact'], ['impact.html#community', 'navCom', ''],
  ['about.html', 'navAbout', 'about'], ['about.html#business', 'navBusiness', '']
];
const header = page => `<a class="skip-link" href="#main" data-i18n="skip">${esc(ru('skip'))}</a>
<header class="site-header">
  <a class="brand" href="index.html" aria-label="TazaAlmaty"><img src="assets/logo.png" alt="" width="38" height="38"><b>TazaAlmaty</b></a>
  <nav id="mainNav" ${aria('mainNavLabel')}>
${NAV.map(([href, key, p, label]) => `    <a href="${href}"${p && p === page ? ' aria-current="page"' : ''}${key ? ` data-i18n="${key}"` : ''}>${esc(key ? ru(key) : label)}</a>`).join('\n')}
  </nav>
  <div class="header-actions">
    <button id="themeBtn" class="icon-btn" type="button" ${aria('themeToDark')}>🌙</button>
    <div class="langs" role="group" ${aria('langLabel')}>
      <button type="button" data-lang="kk" lang="kk" aria-pressed="false">ҚАЗ</button>
      <button type="button" data-lang="ru" lang="ru" aria-pressed="true" class="active">РУС</button>
      <button type="button" data-lang="en" lang="en" aria-pressed="false">ENG</button>
    </div>
    ${I('button', 'login', 'id="authOpen" class="secondary small" type="button"')}
    ${I('button', 'logout', 'id="logoutBtn" class="secondary small hidden" type="button"')}
    <button id="burger" class="icon-btn" type="button" aria-expanded="false" aria-controls="mainNav" ${aria('menu')}>☰</button>
  </div>
</header>
<div id="netBanner" class="net-banner hidden" role="status" aria-live="polite"></div>`;

const footer = () => `<footer>
  <b>TazaAlmaty</b>
  ${I('span', 'footerText')}
</footer>
<div id="toasts" role="status" aria-live="polite"></div>`;

const field = (id, labelHtml, input, extra = '') => `<div class="field${extra ? ' ' + extra : ''}"><label for="${id}">${labelHtml}</label>${input}<small class="field-error" id="${id}-err" role="alert"></small></div>`;

const authModal = () => `<div id="authModal" class="modal hidden">
  <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="authTitle" tabindex="-1">
    <button id="authClose" class="close" type="button" ${aria('close')}>×</button>
    <span class="pill">TAZAALMATY ID</span>
    ${I('h2', 'authTitle', 'id="authTitle"')}
    <form id="authForm" novalidate>
      <div id="nameWrap" class="hidden">${field('fullName', I('span', 'fullName'), '<input id="fullName" name="name" autocomplete="name" maxlength="60" required>')}</div>
      ${field('email', I('span', 'emailLabel'), '<input id="email" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="80" placeholder="name@mail.com" required>')}
      <div id="phoneWrap" class="hidden">${field('regPhone', I('span', 'phone'), '<input id="regPhone" name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (7XX) XXX-XX-XX" maxlength="18" required>')}</div>
      ${field('password', I('span', 'password'), `<div class="pw"><input id="password" name="password" type="password" autocomplete="current-password" minlength="6" maxlength="128" required><button id="pwToggle" class="pw-toggle" type="button" aria-pressed="false" ${aria('showPassword')}>👁</button></div>`)}
      ${I('button', 'forgot', 'id="forgotBtn" class="link-btn" type="button"')}
      ${I('button', 'login', 'id="authSubmit" class="primary full" type="submit"')}
    </form>
    ${I('button', 'switchReg', 'id="authSwitch" class="link-btn" type="button"')}
    <p id="authMessage" class="message" role="alert"></p>
  </div>
</div>`;

const partnerModal = () => `<div id="partnerModal" class="modal hidden">
  <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="partnerTitle" tabindex="-1">
    <button id="partnerClose" class="close" type="button" ${aria('close')}>×</button>
    <span class="pill">TAZAALMATY BUSINESS</span>
    ${I('h2', 'partnerTitle', 'id="partnerTitle"')}
    <form id="partnerForm" novalidate>
      ${field('pCompany', I('span', 'company'), '<input id="pCompany" name="organization" maxlength="80" autocomplete="organization" required>')}
      ${field('pEmail', I('span', 'emailLabel'), '<input id="pEmail" name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="80" placeholder="name@company.com" required>')}
      ${field('pPhone', I('span', 'phone'), '<input id="pPhone" name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (7XX) XXX-XX-XX" maxlength="18" required>')}
      ${I('button', 'partnerSend', 'id="partnerSubmit" class="primary full" type="submit"')}
    </form>
    <p id="partnerMessage" class="message" role="status" aria-live="polite"></p>
  </div>
</div>`;

const infoModal = () => `<div id="infoModal" class="modal hidden">
  <div class="modal-card" role="dialog" aria-modal="true" tabindex="-1">
    <button id="infoClose" class="close" type="button" ${aria('close')}>×</button>
    <div id="infoBody"></div>
  </div>
</div>`;

/* ---------- страницы ---------- */
const PAGES = {};

PAGES.home = { file: 'index.html', hero: true, body: () => `
<section class="hero" aria-labelledby="hero-title">
  <div class="hero-copy">
    <span class="pill">AI × ECO × ALMATY</span>
    ${I('h1', 'heroTitle', 'id="hero-title"')}
    ${I('p', 'heroText')}
    <div class="actions">
      ${I('a', 'scanCta', 'class="primary" href="scan.html"')}
      ${I('a', 'mapCta', 'class="secondary" href="map.html"')}
    </div>
    <div class="stats">
      <div><b id="pointsStat">0</b><span>EcoPoints</span></div>
      <div><b id="scanStat">0</b>${I('span', 'myScans')}</div>
      <div><b id="userStat" data-i18n="guest">${esc(ru('guest'))}</b>${I('span', 'accountLabel')}</div>
    </div>
  </div>
  <figure class="heroCard">
    <img src="assets/plastic_bottle.png" alt="" width="400" height="220">
    <span class="ai" aria-hidden="true">AI</span>
    ${I('h3', 'heroItem')}
    ${I('p', 'heroRecycle')}
    ${I('small', 'heroPrep')}
    ${I('strong', 'heroPoints')}
  </figure>
</section>
<section id="how" aria-labelledby="how-title">
  ${head(1, 'howT', 'how-title')}
  <div id="howCards" class="how-grid"></div>
  <div class="sectionHead guide-head">${I('h2', 'guideT', 'id="guide-title"')}</div>
  ${I('p', 'guideHint', 'class="sectionIntro"')}
  <div id="guideCards" class="guide-grid"></div>
</section>`, modals: () => infoModal() };

PAGES.scan = { file: 'scan.html', body: () => `
<section id="account" class="account-card hidden" aria-labelledby="profileName">
  <div>
    ${I('span', 'cabinet', 'class="pill"')}
    <h2 id="profileName">${esc(ru('user'))}</h2>
    <p id="profileEmail"></p>
    <span id="profileLevel" class="level-badge"></span>
    <div class="level-progress"><div class="bar" id="levelBar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-i18n-aria="cabinet" aria-label="${esc(ru('cabinet'))}"><i id="levelFill"></i></div><small id="levelHint" class="muted"></small></div>
  </div>
  <div class="account-metrics">
    <div><b id="profilePoints">0</b><span>EcoPoints</span></div>
    <div><b id="profileScans">0</b>${I('span', 'scans')}</div>
    <div><b id="profileDrops">0</b>${I('span', 'confirmedDrops')}</div>
  </div>
</section>
<section id="scan" aria-labelledby="scan-title">
  ${head(1, 'scanTitle', 'scan-title', 'h1')}
  <div class="scanner">
    <div id="drop" class="drop">
      <input id="file" class="sr-only" type="file" accept="image/jpeg,image/png,image/webp">
      <label for="file" class="drop-label">
        <span class="camera" aria-hidden="true">📷</span>
        ${I('b', 'uploadTitle')}
        ${I('small', 'uploadHint')}
        ${I('small', 'dropHere')}
      </label>
      ${I('button', 'takePhoto', 'id="cameraBtn" class="secondary small" type="button"')}
      <input id="cameraFile" class="sr-only" type="file" accept="image/*" capture="environment" tabindex="-1" aria-hidden="true">
    </div>
    <div id="result" class="result" role="region" aria-live="polite" aria-busy="false" ${aria('scanTitle')}>${I('span', 'scanPlaceholder', 'class="muted"')}</div>
  </div>
  <div class="demo-row" id="demoRow"></div>
  ${I('p', 'scanNote', 'class="note"')}
</section>
<section id="history" class="hidden" aria-labelledby="history-title">
  ${head(2, 'historyTitle', 'history-title')}
  <div id="historyList" class="history-list" aria-live="polite">${I('p', 'emptyHistory', 'class="muted"')}</div>
</section>` };

PAGES.map = { file: 'map.html', body: () => `
<section id="map" aria-labelledby="map-title">
  ${head(1, 'mapTitle', 'map-title', 'h1')}
  ${I('p', 'mapIntro', 'class="sectionIntro"')}
  <div class="map-tools">
    ${I('label', 'searchLabel', 'class="sr-only" for="mapSearch"')}
    <input id="mapSearch" type="search" autocomplete="off" ${ph('search')}>
    <span id="mapCount" class="muted" role="status" aria-live="polite"></span>
  </div>
  <div id="mapFilters" class="filter-row" role="group" ${aria('filtersLabel')}></div>
  <div class="map-layout">
    <div id="pointsList" class="eco-grid" tabindex="-1"></div>
    <div id="mapView" class="map-view"></div>
  </div>
  ${I('p', 'mapNote', 'class="note" id="mapNote"')}
  <p class="source-note">${I('span', 'mapSource')} <a href="https://ecoalm.com/map" target="_blank" rel="noopener noreferrer">ECO.ALM</a></p>
</section>` };

PAGES.learn = { file: 'learn.html', body: () => `
<section id="learn" aria-labelledby="learn-title">
  ${head(1, 'navLearn', 'learn-title', 'h1')}
  ${I('p', 'learnIntro', 'class="sectionIntro"')}
  <div id="lessonCards" class="lesson-grid"></div>
  <form id="quizForm" class="quiz-box" novalidate aria-labelledby="quiz-title">
    ${I('h3', 'quizTitle', 'id="quiz-title"')}
    <div id="quiz"></div>
    <div class="quiz-actions">
      ${I('button', 'checkAnswers', 'id="quizSubmit" class="primary" type="submit"')}
      ${I('button', 'quizAgain', 'id="quizReset" class="secondary hidden" type="button"')}
    </div>
    <p id="quizResult" class="quiz-result" role="status" aria-live="polite"></p>
  </form>
</section>
<section id="dropoff" aria-labelledby="drop-title">
  ${head(2, 'dropTitle', 'drop-title')}
  <div class="dropoff-grid">
    <div class="qr-demo">
      <div class="qr-pattern" aria-hidden="true">▦</div>
      <b>TazaAlmaty Demo EcoPoint</b>
      ${I('small', 'qrCaption')}
    </div>
    <div>
      ${I('h3', 'dropHowTitle')}
      <ol>
        ${I('li', 'dropStep1')}
        ${I('li', 'dropStep2')}
        ${I('li', 'dropStep3')}
        ${I('li', 'dropStep4')}
      </ol>
      ${I('button', 'demoConfirm', 'id="demoConfirm" class="primary" type="button"')}
      <p id="dropMessage" class="message" role="status" aria-live="polite"></p>
      ${I('small', 'demoNote', 'class="muted"')}
    </div>
  </div>
</section>
<section id="rewards" aria-labelledby="rewards-title">
  ${head(3, 'navRewards', 'rewards-title')}
  ${I('p', 'rewardsIntro', 'class="sectionIntro"')}
  <div id="rewardCards" class="reward-grid"></div>
</section>` };

const counters = [['c1'], ['c2'], ['c3'], ['c4']];
PAGES.impact = { file: 'impact.html', body: () => `
<section id="impact" aria-labelledby="impact-title">
  ${head(1, 'impactT', 'impact-title', 'h1')}
  <div class="counters">
${counters.map(([k], i) => `    <div><b class="counter" data-i="${i}">0</b>${I('small', k)}</div>`).join('\n')}
  </div>
  <div class="charts">
    <figure class="chart-card wide"><figcaption>${I('h3', 'ch1')}</figcaption><canvas id="chLine" role="img"></canvas></figure>
    <figure class="chart-card"><figcaption>${I('h3', 'ch2')}</figcaption><canvas id="chDon" role="img"></canvas></figure>
    <figure class="chart-card"><figcaption>${I('h3', 'ch3')}</figcaption><canvas id="chBar" role="img"></canvas></figure>
  </div>
  <p id="chartFail" class="note hidden" role="status"></p>
  ${I('p', 'statsDemoNote', 'class="note"')}
</section>
<section id="community" aria-labelledby="com-title">
  ${head(2, 'comT', 'com-title')}
  <div class="com-grid">
    <div class="lb-box">${I('h3', 'lbT')}<ol id="lbList" class="lb"></ol></div>
    <div>
      ${I('h3', 'revT')}
      <div id="revList" class="rev-list"></div>
      <form id="revForm" class="rev-form" novalidate>
        ${I('label', 'revLabelName', 'class="sr-only" for="rvName"')}
        <input id="rvName" maxlength="40" autocomplete="nickname" ${ph('nm')}>
        ${I('label', 'revLabelStars', 'class="sr-only" for="rvStars"')}
        <select id="rvStars"><option value="5">★★★★★</option><option value="4">★★★★☆</option><option value="3">★★★☆☆</option><option value="2">★★☆☆☆</option><option value="1">★☆☆☆☆</option></select>
        ${I('label', 'revLabelText', 'class="sr-only" for="rvText"')}
        <textarea id="rvText" maxlength="300" ${ph('tx')}></textarea>
        ${I('small', 'revLoginHint', 'id="revHint" class="muted"')}
        ${I('button', 'send', 'id="rvSend" class="primary" type="submit"')}
      </form>
    </div>
  </div>
</section>` };

PAGES.about = { file: 'about.html', modals: () => partnerModal(), body: () => `
<section id="about" aria-labelledby="about-title">
  ${head(1, 'aboutT', 'about-title', 'h1')}
  <div class="about-grid">
    <article class="about-card"><h3>🌍 ${I('span', 'a1t')}</h3>${I('p', 'a1d')}</article>
    <article class="about-card"><h3>🧩 ${I('span', 'a2t')}</h3>
      <div class="arch"><span>🌐 Frontend<br><small>HTML · CSS · JS</small></span><b aria-hidden="true">→</b><span>⚡ Vercel<br><small>/api/analyze-waste</small></span><b aria-hidden="true">→</b><span>🧠 AI Vision<br><small>OpenAI</small></span></div>
      <div class="arch"><span>🔐 Firebase Auth</span><b aria-hidden="true">+</b><span>🗄 Firestore</span><b aria-hidden="true">+</b><span>🗺 Google Maps · 📊 Chart.js</span></div>
    </article>
    <article class="about-card"><h3>🚀 ${I('span', 'a3t')}</h3><ul id="roadList" class="road">${RU.road.map(r => `<li>${esc(r)}</li>`).join('')}</ul></article>
  </div>
</section>
<section id="business" class="business" aria-labelledby="business-title">
  <div>
    <span class="pill">TAZAALMATY BUSINESS</span>
    ${I('h2', 'businessTitle', 'id="business-title"')}
    ${I('p', 'businessText')}
    ${I('button', 'partnerBtn', 'id="partnerBtn" class="primary" type="button" aria-haspopup="dialog"')}
  </div>
  <div class="dashboard">
    <div>${I('span', 'campaignConcept')}<b data-i18n="campaignName">${esc(ru('campaignName'))}</b></div>
    <div class="metrics">
      <p><b>1 284</b>${I('small', 'participants')}</p>
      <p><b data-i18n="metricKg">${esc(ru('metricKg'))}</b>${I('small', 'collected')}</p>
      <p><b>312</b>${I('small', 'newClients')}</p>
    </div>
    ${I('em', 'demoMetrics')}
  </div>
</section>
<section class="mobile" aria-labelledby="mobile-title">
  <div>
    <span class="pill">TAZAALMATY MOBILE</span>
    ${I('h2', 'mobileTitle', 'id="mobile-title"')}
    ${I('p', 'mobileText')}
  </div>
  <div class="phone" aria-hidden="true"><div>🌿<b>TazaAlmaty</b><span class="phone-btn">📷 AI Scan</span><span class="phone-btn">⌖ EcoMap</span><span class="phone-btn">🏆 EcoPoints</span></div></div>
</section>` };

/* ---------- сборка ---------- */
const SCRIPTS_FB = ['app', 'auth', 'firestore'].map(n => `<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-${n}-compat.js" defer></script>`).join('\n');
// SRI-хэш файла chart.js@4.4.1/dist/chart.umd.js (совпадает с содержимым npm-пакета). При смене версии пересчитайте:
//   npm pack chart.js@X.Y.Z && tar xzf chart.js-X.Y.Z.tgz package/dist/chart.umd.js && openssl dgst -sha384 -binary package/dist/chart.umd.js | openssl base64 -A
const CHART = `<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.js" integrity="sha384-dug+JxfBvklEQdJ4AYuBBAIScUz0bVN73xpy273gcAwHjb3qI0fXmuYNaNfdyYJG" crossorigin="anonymous" defer></script>`;

function page(name, p) {
  const title = ru('pageTitle_' + name), desc = ru('metaDesc');
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title data-i18n="pageTitle_${name}">${esc(title)}</title>
<meta name="description" content="${esc(desc)}" data-i18n-meta="metaDesc">
<meta name="theme-color" content="#059669">
<meta name="color-scheme" content="light dark">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<link rel="icon" type="image/png" href="assets/logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
<link rel="stylesheet" href="modern.css">
<link rel="stylesheet" href="extra.css">
<script>(function(){document.documentElement.classList.add('js');try{var t=localStorage.getItem('tazaTheme');if(!t)t=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}})()</script>
</head>
<body data-page="${name}">
${header(name)}
<main id="main" tabindex="-1">${p.body()}
</main>
<noscript><p class="noscript">${esc(ru('noscript'))}</p></noscript>
${footer()}
${authModal()}
${p.modals ? p.modals() : ''}
${SCRIPTS_FB}
${name === 'impact' ? CHART : ''}
<script src="config.js" defer></script>
<script src="i18n.js" defer></script>
<script src="data.js" defer></script>
<script src="app.js" defer></script>
<script src="extra.js" defer></script>
</body>
</html>
`;
}

for (const [name, p] of Object.entries(PAGES)) {
  fs.writeFileSync(path.join(root, p.file), page(name, p));
  console.log('✓', p.file);
}
