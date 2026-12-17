/* TazaAlmaty — extra.js
   Дополнение к app.js (ничего в нём не меняет): демо-режим сканера, Leaflet-карта,
   Chart.js-графики, счётчики, отзывы, лидерборд, тема, мобильное меню, тосты. */
(() => {
const $ = id => document.getElementById(id);
const lg = () => localStorage.getItem('tazaLang') || 'ru';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick = o => o[lg()] || o.ru;

/* ---------- Тексты (RU / KZ / EN) ---------- */
const X = {
ru:{navImpact:'Статистика',navCom:'Сообщество',navAbout:'О проекте',howT:'Как это работает',how1t:'Сфотографируй',how1d:'Сфотографируйте отход или загрузите фото.',how2t:'ИИ определит тип',how2d:'Нейросеть назовёт категорию и подскажет, как подготовить отход.',how3t:'Сдай и получи баллы',how3d:'Сдайте в экопункте и получите EcoPoints после подтверждения.',guideT:'Справочник сортировки',guideHint:'Нажмите на карточку — как подготовить отход к сдаче',demoT:'Демо-режим (тестовые фото)',demoHint:'Один клик — и ИИ-результат без камеры и API:',conf:'уверенность ИИ',potential:'потенциальных EP после сдачи',findPoint:'Найти пункт',demoBadge:'ДЕМО',toastDemo:'Демо-распознавание выполнено',toastScan:'Сканирование запущено…',impactT:'Эффект и статистика',c1:'кг вторсырья собрано',c2:'кг CO₂ предотвращено',c3:'эко-волонтёров',c4:'точек приёма в Алматы',demoNote:'Показатели демонстрационные и показывают модель проекта, а не фактические результаты.',ch1:'Динамика сбора, кг по месяцам',ch2:'Доли фракций',ch3:'Активность районов',months:['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт'],comT:'Эко-сообщество',lbT:'Топ-5 эко-активистов',revT:'Отзывы',pts:'EP',nm:'Ваше имя',tx:'Ваш отзыв об экопроекте…',send:'Отправить отзыв',toastRev:'Спасибо! Отзыв добавлен',toastEmpty:'Введите имя и текст отзыва',search:'Поиск по названию или адресу',mapNote:'Карта показывает выбранный адрес. Перед поездкой проверьте режим работы на ecoalm.com.',routeBtn:'Построить маршрут',accepts:'Принимает',hours:'Часы',aboutT:'О проекте',a1t:'Социальная значимость',a1d:'Раздельный сбор в городе упирается в привычку и в информацию: люди не знают, что и как сдавать, и где принимают. TazaAlmaty снимает эти барьеры: подсказывает категорию по фото, показывает ближайший пункт и мотивирует баллами.',a2t:'Архитектура решения',a3t:'Дорожная карта',road:['2026 — MVP в Алматы: ИИ-сканер, карта, EcoPoints','2027 — партнёры-пункты приёма, серверное подтверждение сдачи','2027–28 — Астана, Шымкент и другие города РК','Далее — мобильное приложение и бизнес-кампании'],close:'Закрыть',prep:'Как подготовить'},
kk:{navImpact:'Статистика',navCom:'Қауымдастық',navAbout:'Жоба туралы',howT:'Бұл қалай жұмыс істейді',how1t:'Суретке түсір',how1d:'Қалдықты суретке түсіріңіз немесе фото жүктеңіз.',how2t:'ЖИ түрін анықтайды',how2d:'Нейрожелі санатын атап, қалай дайындау керегін айтады.',how3t:'Тапсыр да ұпай ал',how3d:'Экопунктке тапсырыңыз, расталғаннан кейін EcoPoints аласыз.',guideT:'Сұрыптау анықтамасы',guideHint:'Картаны басыңыз — қалдықты тапсыруға қалай дайындау керек',demoT:'Демо-режим (сынақ фотолары)',demoHint:'Бір басу — камерасыз және API-сіз ЖИ нәтижесі:',conf:'ЖИ сенімділігі',potential:'тапсырудан кейінгі ықтимал EP',findPoint:'Пункт табу',demoBadge:'ДЕМО',toastDemo:'Демо-тану орындалды',toastScan:'Сканерлеу басталды…',impactT:'Әсер және статистика',c1:'кг қайталама шикізат жиналды',c2:'кг CO₂ болдырылмады',c3:'эко-еріктілер',c4:'Алматыдағы қабылдау пункттері',demoNote:'Көрсеткіштер демонстрациялық, жоба моделін көрсетеді, нақты нәтиже емес.',ch1:'Айлар бойынша жинау, кг',ch2:'Фракциялар үлесі',ch3:'Аудандар белсенділігі',months:['Қаң','Ақп','Нау','Сәу','Мам','Мау','Шіл','Там','Қыр','Қаз'],comT:'Эко-қауымдастық',lbT:'Үздік 5 эко-белсенді',revT:'Пікірлер',pts:'EP',nm:'Атыңыз',tx:'Эко-жоба туралы пікіріңіз…',send:'Пікір жіберу',toastRev:'Рахмет! Пікір қосылды',toastEmpty:'Аты мен пікір мәтінін енгізіңіз',search:'Атауы немесе мекенжайы бойынша іздеу',mapNote:'Карта таңдалған мекенжайды көрсетеді. Барар алдында ecoalm.com сайтында жұмыс уақытын тексеріңіз.',routeBtn:'Маршрут салу',accepts:'Қабылдайды',hours:'Уақыты',aboutT:'Жоба туралы',a1t:'Әлеуметтік маңызы',a1d:'Қалада бөлек жинау әдет пен ақпаратқа тіреледі: адамдар нені, қалай және қайда тапсыруды білмейді. TazaAlmaty бұл кедергілерді алады: фото бойынша санатты айтады, жақын пунктті көрсетеді, ұпаймен ынталандырады.',a2t:'Шешім архитектурасы',a3t:'Жол картасы',road:['2026 — Алматыдағы MVP: ЖИ-сканер, карта, EcoPoints','2027 — серіктес пункттер, тапсыруды серверлік растау','2027–28 — Астана, Шымкент және ҚР басқа қалалары','Әрі қарай — мобильді қосымша және бизнес-науқандар'],close:'Жабу',prep:'Қалай дайындау'},
en:{navImpact:'Impact',navCom:'Community',navAbout:'About',howT:'How it works',how1t:'Take a photo',how1d:'Photograph the waste item or upload a picture.',how2t:'AI identifies it',how2d:'The model names the category and explains how to prepare it.',how3t:'Drop off & earn',how3d:'Hand it in at an eco point and get EcoPoints once confirmed.',guideT:'Sorting guide',guideHint:'Tap a card to see how to prepare the waste',demoT:'Demo mode (test photos)',demoHint:'One click — an AI result with no camera or API:',conf:'AI confidence',potential:'potential EP after drop-off',findPoint:'Find a point',demoBadge:'DEMO',toastDemo:'Demo recognition done',toastScan:'Scanning…',impactT:'Impact & stats',c1:'kg of recyclables collected',c2:'kg of CO₂ avoided',c3:'eco volunteers',c4:'drop-off points in Almaty',demoNote:'Figures are illustrative and show the project model, not actual results.',ch1:'Collection by month, kg',ch2:'Waste fractions',ch3:'District activity',months:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct'],comT:'Eco community',lbT:'Top-5 eco activists',revT:'Reviews',pts:'EP',nm:'Your name',tx:'Your review of the eco project…',send:'Send review',toastRev:'Thanks! Review added',toastEmpty:'Enter your name and review',search:'Search by name or address',mapNote:'The map shows the selected address. Check opening hours at ecoalm.com before you go.',routeBtn:'Get directions',accepts:'Accepts',hours:'Hours',aboutT:'About the project',a1t:'Social value',a1d:'Separate waste collection depends on habits and information: people do not know what to hand in, how, or where. TazaAlmaty removes those barriers: it names the category from a photo, shows the nearest point and motivates with points.',a2t:'Solution architecture',a3t:'Roadmap',road:['2026 — MVP in Almaty: AI scanner, map, EcoPoints','2027 — partner drop-off points, server-side confirmation','2027–28 — Astana, Shymkent and other cities of Kazakhstan','Next — mobile app and business campaigns'],close:'Close',prep:'How to prepare'}};
const t = k => (X[lg()] || X.ru)[k] ?? X.ru[k];

/* ---------- Материалы: справочник + демо ---------- */
const M = {
plastic:{img:'assets/plastic_bottle.png',ico:'🧴',conf:96,co2:.08,ep:5,
 name:{ru:'Пластик',kk:'Пластик',en:'Plastic'},obj:{ru:'PET-бутылка',kk:'PET бөтелке',en:'PET bottle'},
 steps:{ru:['Опорожните и ополосните, дайте высохнуть.','Сожмите бутылку и закрутите крышку.','Этикетку снимите, если она снимается легко.'],kk:['Босатып, шайып, кептіріңіз.','Бөтелкені қысып, қақпағын бұраңыз.','Жапсырма оңай алынса, алып тастаңыз.'],en:['Empty, rinse and let it dry.','Crush the bottle and screw the cap back on.','Remove the label if it peels off easily.']}},
glass:{img:'assets/glass_bottle.png',ico:'🍾',conf:94,co2:.3,ep:8,
 name:{ru:'Стекло',kk:'Шыны',en:'Glass'},obj:{ru:'Стеклянная бутылка',kk:'Шыны бөтелке',en:'Glass bottle'},
 steps:{ru:['Опорожните и ополосните тару.','Крышки и пробки снимите отдельно.','Не сдавайте битое стекло и зеркала вместе с тарой.'],kk:['Ыдысты босатып, шайыңыз.','Қақпақ пен тығынды бөлек алыңыз.','Сынған шыны мен айнаны ыдыспен бірге тапсырмаңыз.'],en:['Empty and rinse the container.','Remove lids and corks separately.','Do not mix broken glass or mirrors with bottles.']}},
metal:{img:'assets/metal_can.png',ico:'🥫',conf:95,co2:.17,ep:10,
 name:{ru:'Металл',kk:'Металл',en:'Metal'},obj:{ru:'Алюминиевая банка',kk:'Алюминий банка',en:'Aluminium can'},
 steps:{ru:['Допейте и ополосните банку.','Сомните, чтобы занимала меньше места.','Не сдавайте баллоны из-под аэрозолей с остатками.'],kk:['Банканы босатып, шайыңыз.','Аз орын алуы үшін жаншыңыз.','Қалдығы бар аэрозоль баллондарын тапсырмаңыз.'],en:['Finish and rinse the can.','Crush it to save space.','Do not hand in aerosol cans that are not empty.']}},
paper:{img:'assets/paper_newspaper.png',ico:'📰',conf:97,co2:.9,ep:6,
 name:{ru:'Бумага',kk:'Қағаз',en:'Paper'},obj:{ru:'Газета / макулатура',kk:'Газет / макулатура',en:'Newspaper / waste paper'},
 steps:{ru:['Держите бумагу сухой и чистой.','Свяжите или сложите в стопку.','Жирную и мокрую бумагу не сдавайте.'],kk:['Қағазды құрғақ әрі таза ұстаңыз.','Байлаңыз немесе үйіп қойыңыз.','Майлы және ылғал қағазды тапсырмаңыз.'],en:['Keep paper dry and clean.','Tie it or stack it neatly.','Do not hand in greasy or wet paper.']}}};

/* ---------- Тосты ---------- */
const box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box);
function toast(msg, ico = '✅') {
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = `<span>${ico}</span>${esc(msg)}`;
  box.appendChild(el); setTimeout(() => el.classList.add('out'), 2800); setTimeout(() => el.remove(), 3300);
}

/* ---------- Тема ---------- */
const root = document.documentElement;
function setTheme(th) { root.dataset.theme = th; localStorage.setItem('tazaTheme', th); const b = $('themeBtn'); if (b) b.textContent = th === 'dark' ? '☀️' : '🌙'; }
setTheme(localStorage.getItem('tazaTheme') || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'));
$('themeBtn').onclick = () => { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); renderCharts(); };

/* ---------- Мобильное меню + scroll-spy ---------- */
const nav = document.querySelector('header nav');
$('burger').onclick = () => nav.classList.toggle('open');
nav.addEventListener('click', e => { if (e.target.closest('a')) nav.classList.remove('open'); });

/* ---------- Как это работает + справочник ---------- */
function renderHow() {
  $('howCards').innerHTML = [['📷','how1t','how1d'],['🧠','how2t','how2d'],['🎁','how3t','how3d']]
    .map((c, i) => `<article class="how-card tilt"><i>${i + 1}</i><span>${c[0]}</span><h3>${t(c[1])}</h3><p>${t(c[2])}</p></article>`).join('');
  $('guideCards').innerHTML = Object.keys(M).map(k =>
    `<button class="guide-card tilt" data-k="${k}"><img src="${M[k].img}" alt=""><b>${pick(M[k].name)}</b><small>${t('prep')} →</small></button>`).join('');
  document.querySelectorAll('.guide-card').forEach(b => b.onclick = () => openGuide(b.dataset.k));
  bindTilt();
}
const modal = document.createElement('div'); modal.className = 'modal hidden'; modal.id = 'infoModal';
modal.innerHTML = '<div class="modal-card"><button class="close" id="infoClose">×</button><div id="infoBody"></div></div>';
document.body.appendChild(modal);
modal.onclick = e => { if (e.target === modal || e.target.id === 'infoClose') modal.classList.add('hidden'); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') modal.classList.add('hidden'); });
function openGuide(k) {
  const m = M[k];
  $('infoBody').innerHTML = `<img class="guide-img" src="${m.img}" alt=""><h2>${pick(m.name)}</h2><ol class="steps">${pick(m.steps).map(s => `<li>${esc(s)}</li>`).join('')}</ol>
  <button class="primary full" id="guideMap">${t('findPoint')}</button>`;
  $('guideMap').onclick = () => { location.href = 'map.html?cat=' + k; };
  modal.classList.remove('hidden');
}

/* ---------- Демо-режим сканера ---------- */
function renderDemo() {
  $('demoRow').innerHTML = `<div class="demo-head"><b>🎬 ${t('demoT')}</b><small>${t('demoHint')}</small></div><div class="demo-btns">` +
    Object.keys(M).map(k => `<button class="demo-btn" data-k="${k}"><img src="${M[k].img}" alt="">${pick(M[k].name)}</button>`).join('') + '</div>';
  document.querySelectorAll('.demo-btn').forEach(b => b.onclick = () => runDemo(b.dataset.k));
}
function runDemo(k) {
  const m = M[k], r = $('result');
  r.innerHTML = `<img src="${m.img}" alt=""><b>…</b><span class="muted">TazaAlmaty AI</span>`;
  r.classList.add('scanning'); toast(t('toastScan'), '🔍');
  setTimeout(() => {
    r.classList.remove('scanning');
    r.innerHTML = `<span class="demo-badge">${t('demoBadge')}</span><img src="${m.img}" alt=""><b>${pick(m.obj)}</b>
    <span class="ok">♻️ ${pick(m.name)}</span>
    <div class="conf"><i style="width:${m.conf}%"></i></div><small>${m.conf}% — ${t('conf')}</small>
    <div class="chips"><em>🌍 −${m.co2} kg CO₂</em><em>⭐ +${m.ep} ${t('potential')}</em></div>
    <small>${esc(pick(m.steps).slice(0, 2).join(' '))}</small>
    <a class="secondary result-link" href="map.html?cat=${k}" id="demoMapLink">${t('findPoint')}</a>`;
    
    toast(t('toastDemo'), '🤖');
  }, 1600);
}
$('file').addEventListener('change', () => { const r = $('result'); r.classList.add('scanning'); setTimeout(() => r.classList.remove('scanning'), 2600); });

/* ---------- Карта Google Maps ----------
   Единый список пунктов — ECO_POINTS из app.js (точные адреса). Клик по адресу (в списке слева или в карточке)
   показывает именно этот адрес на карте.
   Без ключа: встроенная карта Google (поиск по адресу). С ключом GMAPS_KEY: интерактивная карта с маркерами
   (адреса геокодируются через Geocoding API — включите его для ключа в Google Cloud). */
const GMAPS_KEY = '';
let gmap, gmarks = [], ginfo, gcoder, curCat = 'all', mode = '', drawTok = 0;
const gcache = {};
const CATQ = { all:'пункты приема вторсырья', plastic:'приём пластика', paper:'приём макулатуры', glass:'приём стекла', metal:'приём металлолома', battery:'пункты приема батареек', electronics:'приём электроники', textile:'приём одежды вторсырьё', other:'пункты приема вторсырья' };
const popup = p => `<div class="pop"><h4>${esc(p.name)}</h4><p>📍 ${esc(p.address)}</p><p>🕒 <b>${t('hours')}:</b> ${esc(p.hours)}</p>
  <p>♻️ <b>${t('accepts')}:</b> ${p.cats.map(c => tr(c)).join(', ')}</p>
  <a class="primary mini" target="_blank" rel="noopener" href="${p.route}">🧭 ${t('routeBtn')}</a></div>`;
const embedUrl = (q, z = 12) => 'https://www.google.com/maps?output=embed&hl=' + lg() + '&z=' + z + '&q=' + encodeURIComponent(q);
const setFrame = u => { const f = $('gmFrame'); if (f && f.getAttribute('src') !== u) f.src = u; };
function geocode(p) {
  if (!gcache[p.address]) gcache[p.address] = new Promise(res => {
    (gcoder = gcoder || new google.maps.Geocoder()).geocode({ address: ecoQuery(p), region: 'KZ' }, (r, st) => res(st === 'OK' && r[0] ? r[0].geometry.location : null)); });
  return gcache[p.address];
}

function initMap() {
  const mb = $('leafletMap'); if (!mb || !mb.offsetParent) return;      // только на странице «Экопункты»
  if (!GMAPS_KEY) return startEmbed();
  window.__gmInit = () => { mode = 'js'; mb.innerHTML = '';
    gmap = new google.maps.Map(mb, { center: { lat: 43.2565, lng: 76.9285 }, zoom: 11, mapTypeControl: false, streetViewControl: false, fullscreenControl: true });
    ginfo = new google.maps.InfoWindow(); drawMarkers(); };
  const s = document.createElement('script'); s.async = true; s.onerror = startEmbed;
  s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(GMAPS_KEY) + '&callback=__gmInit&language=' + lg();
  document.head.appendChild(s);
  window.gm_authFailure = startEmbed;                                    // неверный ключ -> запасной вариант
}
function startEmbed() {
  mode = 'embed'; const mb = $('leafletMap'); mb.classList.add('gm-on');
  mb.innerHTML = '<div class="gm-list" id="gmList"></div><iframe id="gmFrame" title="Google Maps — Алматы" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>';
  drawMarkers();
}
function drawMarkers() {
  const rows = ecoRows(curCat);
  if (ecoSel != null && !rows.some(r => r.i === ecoSel)) ecoSel = null;   // выбранный пункт отфильтрован — сбрасываем
  if (mode === 'js' && gmap) {
    const tok = ++drawTok;
    gmarks.forEach(m => m.setMap(null)); gmarks = [];
    Promise.all(rows.map(async ({ p, i }) => {
      const pos = await geocode(p); if (!pos || tok !== drawTok) return null;
      const m = new google.maps.Marker({ position: pos, map: gmap, title: p.name, label: { text: '♻', color: '#fff' } });
      m.__i = i; m.addListener('click', () => window.selectEcoPoint(i, false)); gmarks.push(m); return pos;
    })).then(ps => { if (tok !== drawTok) return; ps = ps.filter(Boolean); if (!ps.length || ecoSel != null) return;
      const bounds = new google.maps.LatLngBounds(); ps.forEach(x => bounds.extend(x)); gmap.fitBounds(bounds, 60); if (ps.length === 1) gmap.setZoom(15); });
  } else if (mode === 'embed') {
    $('gmList').innerHTML = rows.map(({ p, i }) => `<button class="gm-item${i === ecoSel ? ' on' : ''}" data-i="${i}"><b>${esc(p.name)}</b><small>📍 ${esc(p.address)}</small><small>🕒 ${esc(p.hours)}</small></button>`).join('') || '<p class="muted">—</p>';
    document.querySelectorAll('.gm-item').forEach(b => b.onclick = () => window.selectEcoPoint(+b.dataset.i, false));
    const q = ($('districtSearch').value || '').trim();
    setFrame(ecoSel != null ? embedUrl(ecoQuery(ECO_POINTS[ecoSel]), 16)
                            : embedUrl((CATQ[curCat] || CATQ.all) + (q ? ' ' + q : '') + ' Алматы'));
  }
}
/* Выбор пункта: подсветка в списке и карточках + показ именно этого адреса на карте */
window.selectEcoPoint = function (i, scroll) {
  const p = ECO_POINTS[i]; if (!p || !$('leafletMap').offsetParent) return;
  ecoSel = i;
  document.querySelectorAll('.eco-card[data-i]').forEach(c => c.classList.toggle('selected', +c.dataset.i === i));
  document.querySelectorAll('.gm-item').forEach(c => c.classList.toggle('on', +c.dataset.i === i));
  if (mode === 'embed') setFrame(embedUrl(ecoQuery(p), 16));
  else if (mode === 'js' && gmap) geocode(p).then(pos => { if (!pos) return; gmap.panTo(pos); gmap.setZoom(16);
    const m = gmarks.find(x => x.__i === i); if (m) { ginfo.setContent(popup(p)); ginfo.open(gmap, m); } });
  if (scroll !== false) $('leafletMap').scrollIntoView({ behavior: 'smooth', block: 'center' });
};
const _rm = window.renderMap;                       // синхронизация фильтров app.js с картой
window.renderMap = function (f = 'all') { _rm(f); curCat = f; drawMarkers(); };
$('districtSearch').addEventListener('input', () => window.renderMap(curCat));

/* ---------- Счётчики + графики ---------- */
const co = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; co.unobserve(e.target);
  const to = +e.target.dataset.to, t0 = performance.now();
  (function f(n) { const p = Math.min((n - t0) / 1800, 1), v = Math.round(to * (1 - Math.pow(1 - p, 3)));
    e.target.textContent = v.toLocaleString('ru-RU'); if (p < 1) requestAnimationFrame(f); })(t0);
}), { threshold: .4 });
document.querySelectorAll('.counter').forEach(c => co.observe(c));

let charts = [];
function renderCharts() {
  if (!window.Chart || !$('chLine') || !$('chLine').offsetParent) return; charts.forEach(c => c.destroy()); charts = [];
  const dark = root.dataset.theme === 'dark', tc = dark ? '#a9c5b8' : '#4d675c', gc = dark ? '#1f3a2d' : '#e3ece7';
  Chart.defaults.color = tc; Chart.defaults.font.family = 'Manrope,Inter,sans-serif';
  const mk = (id, cfg) => { const c = $(id); if (c) charts.push(new Chart(c, cfg)); };
  const base = { responsive: true, maintainAspectRatio: false };
  const sc = { x: { grid: { color: gc } }, y: { grid: { color: gc }, beginAtZero: true } };
  mk('chLine', { type: 'line', data: { labels: t('months'), datasets: [{ data: [620,740,890,1010,1180,1320,1490,1630,1790,1960], borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,.18)', fill: true, tension: .4, pointRadius: 4 }] }, options: { ...base, plugins: { legend: { display: false } }, scales: sc } });
  mk('chDon', { type: 'doughnut', data: { labels: Object.keys(M).map(k => pick(M[k].name)), datasets: [{ data: [38, 24, 18, 20], backgroundColor: ['#10b981', '#6ee7b7', '#a3e635', '#0f766e'], borderWidth: 0 }] }, options: { ...base, cutout: '62%', plugins: { legend: { position: 'bottom' } } } });
  mk('chBar', { type: 'bar', data: { labels: ['Бостандык.', 'Алмалин.', 'Медеуский', 'Ауэзовский', 'Турксиб.', 'Жетысуск.'], datasets: [{ data: [92, 81, 74, 66, 48, 41], backgroundColor: '#10b981', borderRadius: 8 }] }, options: { ...base, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { grid: { color: gc } }, y: { grid: { display: false } } } } });
}

/* ---------- Лидерборд + отзывы ---------- */
const LB = [['Айгерим С.',1840,'🏆'],['Данияр К.',1520,'🥈'],['Мадина Т.',1275,'🥉'],['Ерлан Б.',990,'🌿'],['Алина Ж.',860,'♻️']];
function renderLB() { $('lbList').innerHTML = LB.map((u, i) => `<li><i>${i + 1}</i><b>${esc(u[0])}</b><span>${u[2]}</span><em>${u[1]} ${t('pts')}</em></li>`).join(''); }
const SEED = [{n:'Айгерим С.',s:5,x:'Теперь точно знаю, что и как сдавать. Карта очень удобная!'},{n:'Руслан М.',s:5,x:'ИИ быстро определил бутылку и подсказал, как подготовить её.'},{n:'Сабина Н.',s:4,x:'Хорошая идея для города. Хочется больше пунктов в Наурызбайском районе.'}];
const getRev = () => { try { return JSON.parse(localStorage.getItem('tazaReviews')) || SEED; } catch (e) { return SEED; } };
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
function revHTML(r, fresh) { return `<article class="rev${fresh ? ' fresh' : ''}"><div><b>${esc(r.n)}</b><span class="stars">${stars(r.s)}</span></div><p>${esc(r.x)}</p></article>`; }
function renderRev() { $('revList').innerHTML = getRev().map(r => revHTML(r)).join(''); }
$('rvSend').onclick = () => {
  const n = $('rvName').value.trim(), x = $('rvText').value.trim(), s = +$('rvStars').value;
  if (!n || !x) return toast(t('toastEmpty'), '⚠️');
  const list = [{ n, s, x }, ...getRev()].slice(0, 20);
  localStorage.setItem('tazaReviews', JSON.stringify(list));
  $('revList').insertAdjacentHTML('afterbegin', revHTML(list[0], true));
  $('rvName').value = $('rvText').value = ''; toast(t('toastRev'), '💬');
};

/* ---------- О проекте ---------- */
function renderAbout() {
  $('aboutGrid').innerHTML = `<article class="about-card"><h3>🌍 ${t('a1t')}</h3><p>${t('a1d')}</p></article>
  <article class="about-card"><h3>🧩 ${t('a2t')}</h3><div class="arch"><span>🌐 Frontend<br><small>HTML · CSS · JS</small></span><b>→</b><span>⚡ Vercel<br><small>/api/analyze-waste</small></span><b>→</b><span>🧠 AI Vision<br><small>OpenAI</small></span></div>
  <div class="arch"><span>🔐 Firebase Auth</span><b>+</b><span>🗄 Firestore</span><b>+</b><span>🗺 Google Maps · 📊 Chart.js</span></div></article>
  <article class="about-card"><h3>🚀 ${t('a3t')}</h3><ul class="road">${t('road').map(r => `<li>${esc(r)}</li>`).join('')}</ul></article>`;
}

/* ---------- Анимации: появление, 3D-наклон, магнитные кнопки ---------- */
const rvo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rvo.unobserve(e.target); } }), { threshold: .12 });
function bindReveal() { document.querySelectorAll('.how-card,.guide-card,.chart-card,.counters>div,.lb-box,.rev-form,.about-card,.demo-row').forEach(el => { if (!el.dataset.rv) { el.dataset.rv = 1; el.classList.add('rv'); rvo.observe(el); } }); }
function bindTilt() {
  document.querySelectorAll('.tilt,.heroCard').forEach(el => {
    if (el.dataset.tl) return; el.dataset.tl = 1;
    el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.classList.add('tilting'); el.style.transform = `perspective(800px) rotateX(${-y * 9}deg) rotateY(${x * 11}deg) translateY(-4px)`; });
    el.addEventListener('mouseleave', () => { el.classList.remove('tilting'); el.style.transform = ''; });
  });
}
document.querySelectorAll('.primary,.secondary').forEach(b => {
  b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * .15}px ${(e.clientY - r.top - r.height / 2) * .25}px`; });
  b.addEventListener('mouseleave', () => { b.style.translate = ''; });
});

/* ---------- Язык ---------- */
function applyX() {
  document.querySelectorAll('[data-x]').forEach(el => { el.textContent = t(el.dataset.x); });
  $('districtSearch').placeholder = t('search'); $('rvName').placeholder = t('nm'); $('rvText').placeholder = t('tx'); $('rvSend').textContent = t('send');
  renderHow(); renderDemo(); renderLB(); renderRev(); renderAbout(); renderCharts(); drawMarkers(); bindReveal();
}
document.querySelectorAll('.langs button').forEach(b => b.addEventListener('click', () => setTimeout(applyX, 0)));

document.addEventListener('click', e => { if (e.target.closest('#resultMap')) { e.preventDefault(); e.stopImmediatePropagation(); location.href = 'map.html?cat=' + (typeof lastCategory !== 'undefined' ? lastCategory : 'all'); } }, true);
initMap(); applyX();
const qc = new URLSearchParams(location.search).get('cat'); if (qc && $('leafletMap').offsetParent) window.renderMap(qc);
})();
