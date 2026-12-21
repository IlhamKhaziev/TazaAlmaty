/* =====================================================================
   TazaAlmaty — extra.js  (страничные модули поверх ядра app.js)
   Главная (как это работает, справочник) · демо-режим сканера · карта экопунктов ·
   статистика (счётчики, Chart.js) · сообщество (рейтинг, отзывы) · «О проекте».
   Данные — data.js, тексты — i18n.js, общие функции — window.Taza.
   ===================================================================== */
(() => {
'use strict';
const T = window.Taza;
if (!T) { console.error('app.js не загрузился'); return; }
const { $, $$, esc, t, DATA, PAGE, store } = T;
const reduceMotion = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ======================= Главная: «Как это работает» и справочник ======================= */
const GUIDE_ORDER = ['plastic', 'glass', 'metal', 'paper'];
let openGuideKey = null;
function renderHow() {
  const box = $('howCards'); if (!box) return;
  const icons = ['📷', '🧠', '🎁'];
  box.innerHTML = [1, 2, 3].map(i => '<article class="how-card"><i aria-hidden="true">0' + i + '</i><span aria-hidden="true">' + icons[i - 1] + '</span><h3>' + esc(t('how' + i + 't')) + '</h3><p>' + esc(t('how' + i + 'd')) + '</p></article>').join('');
}
function renderGuide() {
  const box = $('guideCards'); if (!box) return;
  const mats = t('materials');
  box.innerHTML = GUIDE_ORDER.map(k => '<button type="button" class="guide-card" data-m="' + k + '" aria-haspopup="dialog"><img src="' + esc(DATA.materials[k].img) + '" alt="" loading="lazy" width="200" height="130"><b>' + esc(mats[k].name) + '</b><small>' + esc(mats[k].obj) + '</small></button>').join('');
  $$('.guide-card', box).forEach(b => b.addEventListener('click', () => openGuide(b.dataset.m, b)));
}
function fillGuide(k) {
  const m = t('materials')[k], body = $('infoBody'); if (!body || !m) return;
  body.closest('.modal-card').setAttribute('aria-labelledby', 'infoTitle');
  body.innerHTML = '<img class="guide-img" src="' + esc(DATA.materials[k].img) + '" alt="">'
    + '<h2 id="infoTitle">' + esc(m.name) + '</h2><p class="muted">' + esc(m.obj) + '</p>'
    + '<h3>' + esc(t('prep')) + '</h3><ol class="steps">' + m.steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>'
    + '<a class="primary mini" href="map.html?cat=' + encodeURIComponent(DATA.categoryToFilter[k] || 'other') + '">' + esc(t('findPointShort')) + '</a>';
}
function openGuide(k, opener) { openGuideKey = k; fillGuide(k); T.openModal($('infoModal'), opener); }
function initHome() {
  if (PAGE !== 'home') return;
  T.bindModal('infoModal', 'infoClose');
  renderHow(); renderGuide();
  T.onLang(() => { renderHow(); renderGuide(); if (openGuideKey && !$('infoModal').classList.contains('hidden')) fillGuide(openGuideKey); });
}

/* ======================= Демо-режим сканера (без камеры и API) ======================= */
let demoBusy = false, lastDemo = null;
function renderDemoRow() {
  const row = $('demoRow'); if (!row) return;
  const mats = t('materials');
  row.innerHTML = '<div class="demo-head"><b>' + esc(t('demoT')) + '</b><small>' + esc(t('demoHint')) + '</small></div><div class="demo-btns">'
    + GUIDE_ORDER.map(k => '<button type="button" class="demo-btn" data-m="' + k + '"><img src="' + esc(DATA.materials[k].img) + '" alt="" width="44" height="44"><span>' + esc(mats[k].name) + '</span></button>').join('') + '</div>';
  $$('.demo-btn', row).forEach(b => b.addEventListener('click', () => runDemo(b.dataset.m)));
}
function demoData(k) {
  const m = t('materials')[k], d = DATA.materials[k];
  return { object: m.obj, categoryKey: k, recyclable: true, recommendation: '', tips: m.steps, ecoPoints: d.ep, confidence: d.conf / 100, co2: d.co2 };
}
function runDemo(k) {
  if (demoBusy) return;
  demoBusy = true; $$('.demo-btn').forEach(b => { b.disabled = true; });
  const img = DATA.materials[k].img;
  T.scan.showLoading(img); T.toast(t('toastScan'));
  setTimeout(() => {
    lastDemo = k; T.scan.showResult(demoData(k), { demo: true, preview: img }); T.toast(t('toastDemo'));
    demoBusy = false; $$('.demo-btn').forEach(b => { b.disabled = false; });
  }, reduceMotion() ? 200 : 1500);
}
function initDemo() {
  if (!$('demoRow')) return;
  renderDemoRow();
  T.onLang(() => { renderDemoRow(); if (lastDemo && !demoBusy && document.querySelector('#result .demo-badge')) T.scan.showResult(demoData(lastDemo), { demo: true, preview: DATA.materials[lastDemo].img }); });
}

/* ======================= Карта экопунктов ======================= */
const M = { cat: 'all', q: '', sel: null, mode: '', gmap: null, markers: [], info: null, tok: 0, geo: store.getJSON('tazaGeo', {}) };
const hoursText = h => h.type === 'monSat' ? t('hoursMonSat', h) : h.type === 'daily' ? t('hoursDaily', h) : h.type === 'h24' ? t('hours24') : t('hoursRequest');
const queryOf = p => p.address + ', Алматы, Казахстан';
const embedUrl = (q, z) => 'https://www.google.com/maps?output=embed&hl=' + T.getLang() + '&z=' + z + '&q=' + encodeURIComponent(q);
const mapRows = () => { const q = M.q.trim().toLowerCase(); return DATA.ecoPoints.filter(p => (M.cat === 'all' || p.cats.includes(M.cat)) && (!q || (p.name + ' ' + p.address).toLowerCase().includes(q))); };
function renderFilters() {
  const box = $('mapFilters'); if (!box) return;
  box.innerHTML = DATA.mapFilters.map(c => '<button type="button" class="filter-btn" data-cat="' + c + '" aria-pressed="' + (c === M.cat) + '">' + esc(t(c)) + '</button>').join('');
  $$('.filter-btn', box).forEach(b => b.addEventListener('click', () => setCategory(b.dataset.cat)));
}
function renderList() {
  const box = $('pointsList'), rows = mapRows(); if (!box) return;
  if (M.sel && !rows.some(p => p.id === M.sel)) M.sel = null;
  box.innerHTML = rows.length ? rows.map(p => '<article class="eco-card' + (p.id === M.sel ? ' selected' : '') + '" data-id="' + p.id + '">'
    + '<h3><button type="button" class="eco-select" aria-pressed="' + (p.id === M.sel) + '">' + esc(p.name) + '</button></h3>'
    + '<p>📍 ' + esc(p.address) + '</p>'
    + '<small><b>' + esc(t('accepts')) + ':</b> ' + p.cats.map(c => esc(t(c))).join(', ') + '</small>'
    + '<small><b>' + esc(t('hours')) + ':</b> ' + esc(hoursText(p.hours)) + '</small>'
    + '<a class="primary mini" target="_blank" rel="noopener noreferrer" href="' + esc(p.route) + '" aria-label="' + esc(t('routeAria', { name: p.name })) + '">🧭 ' + esc(t('route')) + '</a></article>').join('')
    : '<p class="map-empty">' + esc(t('mapNone')) + '</p>';
  $$('.eco-card', box).forEach(c => {
    c.addEventListener('click', e => { if (e.target.closest('a')) return; selectPoint(c.dataset.id, { scroll: false }); });
    c.querySelector('.eco-select').addEventListener('click', e => { e.stopPropagation(); selectPoint(c.dataset.id, { scroll: true }); });
  });
  const cnt = $('mapCount'); if (cnt) cnt.textContent = t('mapFound', { n: rows.length });
}
function setFrame(url) {
  const view = $('mapView'); if (!view) return;
  let f = view.querySelector('iframe');
  if (!f) { f = document.createElement('iframe'); f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade'; f.allowFullscreen = true; view.appendChild(f); }
  f.title = t('mapFrameTitle');
  if (f.getAttribute('src') !== url) f.setAttribute('src', url);
}
function refreshMap() {
  const rows = mapRows();
  if (M.mode === 'js' && M.gmap) return drawMarkers(rows);
  const p = M.sel && DATA.ecoPoints.find(x => x.id === M.sel);
  const qCat = { all: 'пункты приема вторсырья', plastic: 'приём пластика', paper: 'приём макулатуры', glass: 'приём стекла', metal: 'приём металлолома', battery: 'пункты приема батареек', electronics: 'приём электроники', textile: 'приём одежды вторсырьё', other: 'пункты приема вторсырья' }[M.cat];
  setFrame(p ? embedUrl(queryOf(p), 16) : embedUrl(qCat + ' Алматы', 11));
}
function selectPoint(id, { scroll } = {}) {
  const p = DATA.ecoPoints.find(x => x.id === id); if (!p) return;
  M.sel = id;
  $$('#pointsList .eco-card').forEach(c => { const on = c.dataset.id === id; c.classList.toggle('selected', on); c.querySelector('.eco-select').setAttribute('aria-pressed', String(on)); });
  const cnt = $('mapCount'); if (cnt) cnt.textContent = t('selectedPoint', { name: p.name });
  if (M.mode === 'js' && M.gmap) {
    geocode(p).then(pos => { if (!pos) return; M.gmap.panTo(pos); M.gmap.setZoom(16); const m = M.markers.find(x => x.__id === id); if (m) { M.info.setContent(popupNode(p)); M.info.open(M.gmap, m); } });
  } else setFrame(embedUrl(queryOf(p), 16));
  if (scroll) { const v = $('mapView'); if (v && window.innerWidth <= 1000) v.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' }); }
}
function setCategory(c) {
  if (!DATA.mapFilters.includes(c)) c = 'all';
  M.cat = c; M.sel = null; renderFilters(); renderList(); refreshMap();
  try { const u = new URL(location.href); if (c === 'all') u.searchParams.delete('cat'); else u.searchParams.set('cat', c); history.replaceState(null, '', u); } catch { /* file:// */ }
}
/* --- режим с ключом Google Maps (интерактивные маркеры) --- */
function popupNode(p) {
  const d = document.createElement('div'); d.className = 'pop';
  d.innerHTML = '<h4>' + esc(p.name) + '</h4><p>📍 ' + esc(p.address) + '</p><p>🕒 <b>' + esc(t('hours')) + ':</b> ' + esc(hoursText(p.hours)) + '</p><p>♻️ <b>' + esc(t('accepts')) + ':</b> ' + p.cats.map(c => esc(t(c))).join(', ') + '</p><a class="primary mini" target="_blank" rel="noopener noreferrer" href="' + esc(p.route) + '">🧭 ' + esc(t('route')) + '</a>';
  return d;
}
function geocode(p) {
  const cached = M.geo[p.id]; if (cached) return Promise.resolve(cached);
  return new Promise(res => {
    (M.coder = M.coder || new google.maps.Geocoder()).geocode({ address: queryOf(p), region: 'KZ' }, (r, st) => {
      if (st === 'OK' && r[0]) { const loc = { lat: r[0].geometry.location.lat(), lng: r[0].geometry.location.lng() }; M.geo[p.id] = loc; store.setJSON('tazaGeo', M.geo); res(loc); } else res(null);
    });
  });
}
function drawMarkers(rows) {
  const tok = ++M.tok; M.markers.forEach(m => m.setMap(null)); M.markers = [];
  Promise.all(rows.map(async p => {
    const pos = await geocode(p); if (!pos || tok !== M.tok) return null;
    const m = new google.maps.Marker({ position: pos, map: M.gmap, title: p.name }); m.__id = p.id;
    m.addListener('click', () => selectPoint(p.id, { scroll: false })); M.markers.push(m); return pos;
  })).then(ps => {
    if (tok !== M.tok) return; ps = ps.filter(Boolean); if (!ps.length || M.sel) return;
    const b = new google.maps.LatLngBounds(); ps.forEach(x => b.extend(x)); M.gmap.fitBounds(b, 60); if (ps.length === 1) M.gmap.setZoom(15);
  });
}
function mapFallback(notice) {
  M.mode = 'embed'; const view = $('mapView'); if (!view) return;
  view.innerHTML = ''; M.gmap = null;
  if (notice) { const n = document.createElement('div'); n.className = 'map-fail'; n.setAttribute('role', 'status'); n.textContent = t('mapLoadFail'); view.appendChild(n); }
  refreshMap();
}
function initMapKey(key) {
  M.mode = 'js'; let done = false;
  const fail = () => { if (!done) { done = true; mapFallback(true); } };
  window.gm_authFailure = fail;
  window.__tazaMapInit = () => {
    if (done) return; done = true;
    const view = $('mapView'); view.innerHTML = '';
    M.gmap = new google.maps.Map(view, { center: { lat: 43.2565, lng: 76.9285 }, zoom: 11, mapTypeControl: false, streetViewControl: false, fullscreenControl: true });
    M.info = new google.maps.InfoWindow(); drawMarkers(mapRows());
  };
  const s = document.createElement('script'); s.async = true; s.onerror = fail;
  s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) + '&callback=__tazaMapInit&language=' + T.getLang();
  document.head.appendChild(s);
  setTimeout(fail, 10000);
}
function initMap() {
  if (!$('mapView')) return;
  const urlCat = new URLSearchParams(location.search).get('cat');
  M.cat = DATA.mapFilters.includes(urlCat) ? urlCat : 'all';
  renderFilters(); renderList();
  const inp = $('mapSearch'); let timer = 0;
  inp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { M.q = inp.value; M.sel = null; renderList(); refreshMap(); }, 150); });
  if (T.CFG.gmapsKey) initMapKey(T.CFG.gmapsKey); else { M.mode = 'embed'; refreshMap(); }
  T.onLang(() => { renderFilters(); renderList(); if (M.mode === 'embed') refreshMap(); else if (M.gmap) { M.info && M.info.close(); } });
}

/* ======================= Статистика: счётчики и графики ======================= */
const charts = [];
function initCounters() {
  const els = $$('.counter'); if (!els.length) return;
  const fmt = n => new Intl.NumberFormat(T.locale()).format(Math.round(n));
  const paint = () => els.forEach(el => { el.textContent = fmt(el.__v != null ? el.__v : 0); });
  const run = el => {
    const to = DATA.stats.counters[+el.dataset.i], t0 = performance.now(), dur = 1400;
    if (reduceMotion()) { el.__v = to; paint(); return; }
    const step = now => { const k = Math.min(1, (now - t0) / dur); el.__v = to * (1 - Math.pow(1 - k, 3)); el.textContent = fmt(el.__v); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), { threshold: .4 });
    els.forEach(el => io.observe(el));
  } else els.forEach(el => { el.__v = DATA.stats.counters[+el.dataset.i]; });
  paint(); T.onLang(paint);
}
function cssVar(name, fb) { const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fb; }
function drawCharts() {
  const fail = $('chartFail');
  if (!window.Chart) { if (fail) { fail.textContent = t('chartFail'); fail.classList.remove('hidden'); } return; }
  if (fail) fail.classList.add('hidden');
  charts.splice(0).forEach(c => c.destroy());
  const ink = cssVar('--muted', '#52695d'), line = cssVar('--line', '#e1eae5'), green = '#10b981';
  const S = DATA.stats, months = t('months');
  Chart.defaults.font.family = "'Manrope',system-ui,sans-serif"; Chart.defaults.color = ink;
  const anim = reduceMotion() ? false : { duration: 900 };
  const common = { responsive: true, maintainAspectRatio: false, animation: anim };
  const fr = S.fractions.map(([k, v]) => [t(k), v]), dist = S.districts.map(([k, v]) => [t(k), v]);
  const aria = (id, key, params) => { const c = $(id); if (c) c.setAttribute('aria-label', t(key, params)); };
  aria('chLine', 'chartLineAria', { a: S.months[0], b: S.months[S.months.length - 1] });
  aria('chDon', 'chartDonutAria', { list: fr.map(([n, v]) => n + ' ' + v + '%').join(', ') });
  aria('chBar', 'chartBarAria', { list: dist.map(([n, v]) => n + ' ' + v).join(', ') });
  const mk = (id, cfg) => { const el = $(id); if (el) charts.push(new Chart(el, cfg)); };
  mk('chLine', { type: 'line', data: { labels: months, datasets: [{ data: S.months, borderColor: green, backgroundColor: 'rgba(16,185,129,.18)', fill: true, tension: .4, pointRadius: 4, pointBackgroundColor: '#fff', pointBorderColor: green, pointBorderWidth: 2 }] }, options: { ...common, plugins: { legend: { display: false } }, scales: { y: { grid: { color: line }, beginAtZero: true }, x: { grid: { display: false } } } } });
  mk('chDon', { type: 'doughnut', data: { labels: fr.map(x => x[0]), datasets: [{ data: fr.map(x => x[1]), backgroundColor: ['#10b981', '#38bdf8', '#f59e0b', '#a78bfa'], borderWidth: 0 }] }, options: { ...common, cutout: '64%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, usePointStyle: true } } } } });
  mk('chBar', { type: 'bar', data: { labels: dist.map(x => x[0]), datasets: [{ data: dist.map(x => x[1]), backgroundColor: green, borderRadius: 8 }] }, options: { ...common, indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { grid: { color: line }, beginAtZero: true }, y: { grid: { display: false } } } } });
}
function initImpact() {
  if (!$('chLine')) return;
  initCounters(); drawCharts();
  T.onLang(drawCharts); T.onTheme(drawCharts);
  if (!window.Chart) window.addEventListener('load', () => { if (window.Chart) drawCharts(); });   // Chart.js (defer) мог догрузиться позже
}

/* ======================= Сообщество: рейтинг и отзывы ======================= */
const REV_KEY = 'tazaReviews';
let remoteRevs = [], freshId = null, unsubRevs = null;
const starsHtml = n => '<span class="stars" role="img" aria-label="' + n + '/5">' + '★'.repeat(n) + '☆'.repeat(5 - n) + '</span>';
function renderLeaderboard() {
  const box = $('lbList'); if (!box) return;
  const names = t('leaderboardNames'), fmt = new Intl.NumberFormat(T.locale());
  box.innerHTML = DATA.stats.leaderboard.map((p, i) => '<li><i aria-hidden="true">' + (i + 1) + '</i><span>' + esc(names[i]) + '</span><em>' + fmt.format(p) + '</em><small>' + esc(t('pts')) + '</small></li>').join('');
}
function allReviews() {
  const local = store.getJSON(REV_KEY, []).map(r => ({ n: r.n, s: r.s, x: r.x, id: 'l' + r.id, ts: r.ts || 0 }));
  const seeds = t('seedReviews').map((r, i) => ({ n: r.n, s: r.s, x: r.x, id: 's' + i, ts: 0 }));
  return [...remoteRevs, ...local.sort((a, b) => b.ts - a.ts), ...seeds].slice(0, 12);
}
function renderReviews() {
  const box = $('revList'); if (!box) return;
  box.innerHTML = allReviews().map(r => '<article class="rev' + (r.id === freshId ? ' fresh' : '') + '"><div><b>' + esc(r.n) + '</b>' + starsHtml(r.s) + '</div><p>' + esc(r.x) + '</p></article>').join('');
}
function syncRevHint() { const h = $('revHint'); if (h) h.classList.toggle('hidden', !!T.getUser()); }
function listenReviews() {
  if (!T.fb.ready || !T.fb.db) return;
  try {
    unsubRevs = T.fb.db.collection('reviews').orderBy('createdAt', 'desc').limit(10).onSnapshot(s => {
      remoteRevs = s.docs.map(d => { const x = d.data(); return { n: String(x.name || ''), s: Math.round(Number(x.stars) || 5), x: String(x.text || ''), id: 'r' + d.id, ts: T.tsMs(x.createdAt) }; });
      renderReviews();
    }, () => { /* нет доступа/сети — показываем локальные и демонстрационные */ });
  } catch { /* ignore */ }
}
function initCommunity() {
  if (!$('revForm')) return;
  renderLeaderboard(); renderReviews(); syncRevHint(); listenReviews();
  T.onLang(() => { renderLeaderboard(); renderReviews(); });
  T.onAuth(syncRevHint);
  const form = $('revForm'); let busy = false;
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    const nameEl = $('rvName'), textEl = $('rvText'), name = nameEl.value.trim().replace(/\s+/g, ' ').slice(0, 40), text = textEl.value.trim().slice(0, 300), stars = Math.min(5, Math.max(1, parseInt($('rvStars').value, 10) || 5));
    if (name.length < 2 || text.length < 3) { T.toast(t('toastEmpty'), 'warn'); (name.length < 2 ? nameEl : textEl).focus(); return; }
    busy = true; $('rvSend').disabled = true;
    let published = false;
    const user = T.getUser();
    if (user && T.fb.ready && navigator.onLine) {
      try { const ref = await T.withTimeout(T.fb.db.collection('reviews').add({ userId: user.uid, name, stars, text, createdAt: T.fb.serverTs() }), 8000); freshId = 'r' + ref.id; published = true; } catch (err) { console.warn('review not published', err); }
    }
    if (!published) {
      const list = store.getJSON(REV_KEY, []), id = Date.now(); list.unshift({ id, n: name, s: stars, x: text, ts: id }); store.setJSON(REV_KEY, list.slice(0, 20)); freshId = 'l' + id;
    }
    renderReviews(); T.toast(published ? t('toastRev') : t('revSavedLocal'), published ? '' : 'warn');
    form.reset(); busy = false; $('rvSend').disabled = false;
  });
}

/* ======================= О проекте ======================= */
function initAbout() {
  const list = $('roadList'); if (!list) return;
  const paint = () => { list.innerHTML = t('road').map(r => '<li>' + esc(r) + '</li>').join(''); };
  paint(); T.onLang(paint);
}

/* ---------------------------------------------------------------- запуск */
[initHome, initDemo, initMap, initImpact, initCommunity, initAbout].forEach(fn => { try { fn(); } catch (e) { console.error(fn.name, e); } });
})();
