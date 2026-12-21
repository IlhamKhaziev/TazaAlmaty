/* =====================================================================
   TazaAlmaty — app.js  (ядро приложения)
   Порядок: утилиты → i18n → тема/уведомления/сеть → окна и шапка → Firebase →
   валидация → аккаунты и профиль → баллы и подтверждение сдачи → сканер →
   обучение/тест/награды → заявка партнёра → запуск.
   Страничные модули (карта, графики, отзывы, демо) — в extra.js через window.Taza.
   ===================================================================== */
(() => {
'use strict';
const CFG = window.TAZA_CONFIG, I18N = window.TAZA_I18N, DATA = window.TAZA_DATA;
const PAGE = document.body.dataset.page || 'home';

/* ---------------------------------------------------------------- утилиты */
const $ = id => document.getElementById(id);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* приватный режим */ } },
  getJSON(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  setJSON(k, v) { return store.set(k, JSON.stringify(v)); }
};
const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'timeout' })), ms);
  promise.then(v => { clearTimeout(timer); resolve(v); }, e => { clearTimeout(timer); reject(e); });
});

/* ------------------------------------------------------------------- i18n */
const LANGS = ['ru', 'kk', 'en'], LOCALES = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' };
let lang = (() => {
  const saved = store.get('tazaLang');
  if (LANGS.includes(saved)) return saved;
  // по умолчанию — русский (основная аудитория); казахский — только если так настроен браузер; английский — по выбору пользователя
  return ((navigator.language || '') + '').slice(0, 2).toLowerCase() === 'kk' ? 'kk' : 'ru';
})();
const langListeners = [];
function tl(key) { const d = I18N[lang]; return key in d ? d[key] : (key in I18N.ru ? I18N.ru[key] : key); }
function t(key, params) {
  let v = tl(key);
  if (typeof v !== 'string') return v;
  params = Object.assign({ year: new Date().getFullYear() }, params);
  return v.replace(/\{(\w+)\}/g, (m, k) => (k in params ? params[k] : m));
}
/** Назначить элементу ключ перевода и сразу применить. */
function setI18n(el, key) { if (!el) return; el.setAttribute('data-i18n', key); el.textContent = t(key); }
function applyI18n(root = document) {
  $$('[data-i18n]', root).forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  $$('[data-i18n-ph]', root).forEach(el => el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))));
  $$('[data-i18n-aria]', root).forEach(el => el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))));
  if (root === document) {
    document.documentElement.lang = lang;
    document.title = t('pageTitle_' + PAGE);
    const md = document.querySelector('meta[name=description]'); if (md) md.setAttribute('content', t('metaDesc'));
    const og = document.querySelector('meta[property="og:title"]'); if (og) og.setAttribute('content', document.title);
    $$('.langs button').forEach(b => { const on = b.dataset.lang === lang; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
  }
}
function setLang(l) {
  if (!LANGS.includes(l) || l === lang) return;
  lang = l; store.set('tazaLang', l);
  applyI18n(); renderAuth(); renderTheme(); updateNetBanner(); renderProfile(); syncDropBtn();
  langListeners.forEach(fn => { try { fn(lang); } catch (e) { console.error(e); } });
}

/* ------------------------------------------------------------------- тема */
const themeListeners = [];
const themeNow = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
function renderTheme() {
  const b = $('themeBtn'); if (!b) return;
  const dark = themeNow() === 'dark';
  b.textContent = dark ? '☀️' : '🌙';
  b.setAttribute('data-i18n-aria', dark ? 'themeToLight' : 'themeToDark');
  b.setAttribute('aria-label', t(dark ? 'themeToLight' : 'themeToDark'));
}
function setTheme(th, persist = true) {
  document.documentElement.dataset.theme = th;
  if (persist) store.set('tazaTheme', th);
  renderTheme();
  themeListeners.forEach(fn => { try { fn(th); } catch (e) { console.error(e); } });
}

/* ------------------------------------------------------------- уведомления */
function toast(msg, kind = '') {
  const box = $('toasts'); if (!box || !msg) return;
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : ''); el.textContent = msg;
  box.appendChild(el);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => el.classList.add('out'), 3800);
  setTimeout(() => el.remove(), 4300);
}

/* --------------------------------------------------------------- сеть */
let wasOffline = !navigator.onLine, netTimer = 0;
function updateNetBanner(restored) {
  const b = $('netBanner'); if (!b) return;
  clearTimeout(netTimer);
  if (!navigator.onLine) { b.className = 'net-banner'; b.textContent = t('offlineBanner'); }
  else if (restored) { b.className = 'net-banner ok'; b.textContent = t('backOnline'); netTimer = setTimeout(() => b.classList.add('hidden'), 3000); }
  else b.className = 'net-banner hidden';
}
window.addEventListener('offline', () => { wasOffline = true; updateNetBanner(); });
window.addEventListener('online', () => { const r = wasOffline; wasOffline = false; updateNetBanner(r); flushPartnerQueue(); });

/* --------------------------------------------- окна (фокус-ловушка, Esc) */
const modalStack = [];
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([tabindex="-1"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
function openModal(modal, opener) {
  if (!modal) return;
  modal.classList.remove('hidden');
  const op = opener || document.activeElement;
  modal.__opener = op;
  // если после смены языка кнопка-источник перерисована, вернём фокус на «такую же»
  modal.__openerSel = op && op.tagName ? op.tagName.toLowerCase() + (op.classList && op.classList[0] ? '.' + op.classList[0] : '') + (op.dataset && op.dataset.m ? '[data-m="' + op.dataset.m + '"]' : '') + (op.id ? '#' + op.id : '') : '';
  document.body.classList.add('modal-open');
  modalStack.push(modal);
  const card = modal.querySelector('.modal-card');
  setTimeout(() => { const f = card.querySelector('input,select,textarea') || card.querySelector('button:not(.close)') || card; f.focus(); }, 30);
}
function closeModal(modal) {
  if (!modal || modal.classList.contains('hidden')) return;
  modal.classList.add('hidden');
  const i = modalStack.indexOf(modal); if (i >= 0) modalStack.splice(i, 1);
  if (!modalStack.length) document.body.classList.remove('modal-open');
  let o = modal.__opener;
  if ((!o || !document.contains(o)) && modal.__openerSel) { try { o = document.querySelector(modal.__openerSel); } catch { o = null; } }
  if (o && o.focus && document.contains(o)) o.focus();
}
document.addEventListener('keydown', e => {
  const top = modalStack[modalStack.length - 1];
  if (e.key === 'Escape') {
    if (top) { e.preventDefault(); closeModal(top); }
    else { const nav = $('mainNav'); if (nav && nav.classList.contains('open')) { toggleNav(false); $('burger').focus(); } }
  } else if (e.key === 'Tab' && top) {
    const list = $$(FOCUSABLE, top.querySelector('.modal-card')).filter(n => n.offsetParent !== null || n === document.activeElement);
    if (!list.length) return;
    const first = list[0], last = list[list.length - 1];
    if (e.shiftKey && (document.activeElement === first || !top.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
function bindModal(modalId, closeId) {
  const m = $(modalId); if (!m) return;
  const c = $(closeId); if (c) c.addEventListener('click', () => closeModal(m));
  m.addEventListener('mousedown', e => { if (e.target === m) closeModal(m); });
}

/* ------------------------------------------------------------------ шапка */
function toggleNav(force) {
  const nav = $('mainNav'), b = $('burger'); if (!nav || !b) return;
  const open = typeof force === 'boolean' ? force : !nav.classList.contains('open');
  nav.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
}
function initHeader() {
  const b = $('burger');
  if (b) b.addEventListener('click', () => toggleNav());
  $$('#mainNav a').forEach(a => a.addEventListener('click', () => toggleNav(false)));
  document.addEventListener('click', e => { const nav = $('mainNav'); if (nav && nav.classList.contains('open') && !e.target.closest('.site-header')) toggleNav(false); });
  window.addEventListener('resize', () => { if (window.innerWidth >= 1360) toggleNav(false); });
  $$('.langs button').forEach(btn => btn.addEventListener('click', () => setLang(btn.dataset.lang)));
  const tb = $('themeBtn'); if (tb) tb.addEventListener('click', () => setTheme(themeNow() === 'dark' ? 'light' : 'dark'));
  try { matchMedia('(prefers-color-scheme:dark)').addEventListener('change', e => { if (!store.get('tazaTheme')) setTheme(e.matches ? 'dark' : 'light', false); }); } catch { /* старые браузеры */ }
}

/* --------------------------------------------------------------- Firebase */
let auth = null, db = null, fbReady = false, persistenceOn = false;
try {
  if (window.firebase && CFG.firebase) {
    firebase.initializeApp(CFG.firebase);
    auth = firebase.auth(); db = firebase.firestore(); fbReady = true;
    try { db.enablePersistence({ synchronizeTabs: true }).then(() => { persistenceOn = true; }).catch(() => { /* несколько вкладок/приватный режим — работаем без кеша */ }); } catch { /* ignore */ }
  }
} catch (e) { console.error('Firebase init failed', e); fbReady = false; }
const serverTs = () => firebase.firestore.FieldValue.serverTimestamp();
const tsMs = v => (v && typeof v.toMillis === 'function') ? v.toMillis() : (typeof v === 'number' ? v : 0);
const fmtDate = v => { const ms = tsMs(v); return ms ? new Date(ms).toLocaleString(LOCALES[lang], { dateStyle: 'medium', timeStyle: 'short' }) : '…'; };
function fbError(e) {
  const c = (e && e.code) || '';
  if (c === 'timeout') return t('errTimeout');
  if (/permission-denied/.test(c)) return t('errPermission');
  if (/unavailable|network/.test(c) || !navigator.onLine) return t('errNetwork');
  return t('errGeneric');
}

/* --------------------------------------------------------------- валидация */
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const NAME_CH = "A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі";
const NAME_RE = new RegExp('^[' + NAME_CH + '][' + NAME_CH + "' -]{1,59}$"), NAME_STRIP = new RegExp("[^" + NAME_CH + "' -]", 'g');
const PHONE_RE = /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/;
const validEmail = v => v.length <= 80 && EMAIL_RE.test(v) && !v.includes('..');
const validPhone = v => PHONE_RE.test(v);
const validName = v => NAME_RE.test(v);
function phoneNat(raw) {
  let d = String(raw).replace(/\D/g, '');
  if (/^\s*\+/.test(raw)) { if (d[0] === '7') d = d.slice(1); }
  else if (d.length > 10 && (d[0] === '7' || d[0] === '8')) d = d.slice(1);
  return d.slice(0, 10);
}
function phoneFmt(d) {
  let r = '+7';
  if (d.length) r += ' (' + d.slice(0, 3);
  if (d.length >= 3) r += ')';
  if (d.length > 3) r += ' ' + d.slice(3, 6);
  if (d.length > 6) r += '-' + d.slice(6, 8);
  if (d.length > 8) r += '-' + d.slice(8, 10);
  return r;
}
function bindPhone(el) {
  if (!el) return; let prev = 0;
  el.addEventListener('focus', () => { if (!el.value) el.value = '+7'; });
  el.addEventListener('blur', () => { if (el.value === '+7') el.value = ''; });
  el.addEventListener('input', e => {
    let d = phoneNat(el.value);
    if (e.inputType && e.inputType.startsWith('delete') && d.length === prev && d.length > 0) d = d.slice(0, -1);
    prev = d.length; el.value = phoneFmt(d);
  });
}
function bindEmail(el) {
  if (!el) return;
  el.addEventListener('input', () => {
    const v = el.value, c = v.replace(/[^\x21-\x7E]/g, '');
    if (v !== c) { el.value = c; setFieldError(el, t('emailLat')); }
  });
}
function bindName(el) { if (el) el.addEventListener('input', () => { const c = el.value.replace(NAME_STRIP, ''); if (c !== el.value) el.value = c; }); }
function setFieldError(el, msg) {
  if (!el) return;
  const err = $(el.id + '-err');
  if (err) err.textContent = msg || '';
  if (msg) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', el.id + '-err'); }
  else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
}
function clearFieldErrors(form) { $$('input', form).forEach(i => setFieldError(i, '')); }

/* -------------------------------------------------- уровни и профиль (UI) */
const state = { user: null, profile: null, scanCount: 0 };
const authListeners = [], profileListeners = [];
function levelFor(points) { let cur = DATA.levels[0]; for (const l of DATA.levels) if (points >= l.min) cur = l; return cur; }
function nextLevel(points) { return DATA.levels.find(l => l.min > points) || null; }
const points = () => Math.max(0, Math.floor(Number(state.profile && state.profile.ecoPoints) || 0));
function renderProfile() {
  const u = state.user, p = state.profile, pts = points();
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  set('pointsStat', String(pts)); set('scanStat', String(state.scanCount));
  const us = $('userStat');
  if (us) { if (u) { us.removeAttribute('data-i18n'); us.textContent = (p && p.fullName) || u.displayName || u.email || t('user'); } else setI18n(us, 'guest'); }
  const acc = $('account');
  if (acc) acc.classList.toggle('hidden', !u);
  if (u) {
    set('profileName', (p && p.fullName) || u.displayName || t('user'));
    set('profileEmail', u.email || ''); set('profilePoints', String(pts));
    set('profileScans', String(state.scanCount)); set('profileDrops', String((p && p.confirmedDrops) || 0));
    const lv = levelFor(pts), nx = nextLevel(pts);
    set('profileLevel', lv.icon + ' ' + t(lv.name));
    const fill = $('levelFill'), bar = $('levelBar'), hint = $('levelHint');
    const pct = nx ? Math.round((pts - lv.min) / (nx.min - lv.min) * 100) : 100;
    if (fill) fill.style.width = pct + '%';
    if (bar) bar.setAttribute('aria-valuenow', String(pct));
    if (hint) hint.textContent = nx ? t('nextLevel', { level: t(nx.name), n: nx.min - pts }) : t('maxLevel');
  }
  const open = $('authOpen'), out = $('logoutBtn');
  if (open) open.classList.toggle('hidden', !!u);
  if (out) out.classList.toggle('hidden', !u);
}

/* ------------------------------------------------------- аккаунты (Auth) */
let authMode = 'login', authBusy = false;
function renderAuth() {
  const reg = authMode === 'register';
  const set = (id, k) => setI18n($(id), k);
  set('authTitle', reg ? 'register' : 'authTitle'); set('authSubmit', reg ? 'create' : 'login'); set('authSwitch', reg ? 'switchLogin' : 'switchReg');
  const nw = $('nameWrap'), pw = $('phoneWrap'), fg = $('forgotBtn');
  if (nw) nw.classList.toggle('hidden', !reg); if (pw) pw.classList.toggle('hidden', !reg); if (fg) fg.classList.toggle('hidden', reg);
  const pass = $('password'); if (pass) pass.setAttribute('autocomplete', reg ? 'new-password' : 'current-password');
  const tg = $('pwToggle'); if (tg) { const shown = pass && pass.type === 'text'; tg.setAttribute('data-i18n-aria', shown ? 'hidePassword' : 'showPassword'); tg.setAttribute('aria-label', t(shown ? 'hidePassword' : 'showPassword')); }
}
function authMsg(text, ok) { const m = $('authMessage'); if (m) { m.textContent = text || ''; m.classList.toggle('success', !!ok); } }
function openAuth(register, opener) {
  authMode = register ? 'register' : 'login';
  renderAuth(); authMsg('');
  const f = $('authForm'); if (f) clearFieldErrors(f);
  openModal($('authModal'), opener);
}
function authError(e) {
  const c = (e && e.code) || '';
  if (c === 'auth/email-already-in-use') return t('errEmailInUse');
  if (/auth\/(invalid-credential|wrong-password|user-not-found|invalid-login-credentials)/.test(c)) return t('errBadCredentials');
  if (c === 'auth/invalid-email') return t('emailBad');
  if (c === 'auth/weak-password') return t('errWeakPassword');
  if (c === 'auth/too-many-requests') return t('errTooManyAttempts');
  if (c === 'auth/user-disabled') return t('errUserDisabled');
  if (c === 'auth/network-request-failed' || !navigator.onLine) return t('errNetwork');
  return t('errGeneric');
}
async function ensureProfile(user) {
  if (!db) return;
  const ref = db.collection('users').doc(user.uid);
  let snap;
  try { snap = await ref.get(); } catch { return; }       // офлайн/нет доступа — профиль подтянется позже
  if (snap.exists) return;
  const pkey = 'tazaPendingProfile:' + String(user.email || '').toLowerCase();
  const pending = store.getJSON(pkey, {});
  const data = { fullName: String(pending.fullName || user.displayName || '').slice(0, 60) || 'User', email: user.email, role: 'user', ecoPoints: 0, confirmedDrops: 0, level: 'beginner', createdAt: serverTs() };
  if (pending.phone && validPhone(pending.phone)) data.phone = pending.phone;
  try { await ref.set(data); store.del(pkey); } catch (e) { console.warn('profile create failed', e); }
}
let unsubProfile = null, unsubHistory = null, dropTimer = 0;
function startSession(user) {
  state.user = user;
  authListeners.forEach(fn => { try { fn(user); } catch (e) { console.error(e); } });
  renderProfile();
  ensureProfile(user).then(() => {
    if (state.user !== user) return;
    unsubProfile = db.collection('users').doc(user.uid).onSnapshot(snap => {
      state.profile = snap.exists ? snap.data() : null; renderProfile(); syncDropBtn();
      profileListeners.forEach(fn => { try { fn(state.profile); } catch (e) { console.error(e); } });
    }, err => { console.warn(err); toast(t('profileLoadFail'), 'warn'); });
  });
  startHistory(user);
  flushPartnerQueue();
}
function endSession() {
  if (unsubProfile) { unsubProfile(); unsubProfile = null; }
  if (unsubHistory) { unsubHistory(); unsubHistory = null; }
  state.user = null; state.profile = null; state.scanCount = 0;
  authListeners.forEach(fn => { try { fn(null); } catch (e) { console.error(e); } });
  renderProfile(); syncDropBtn(); renderHistory(null);
}
function initAuth() {
  bindModal('authModal', 'authClose');
  const form = $('authForm'); if (!form) return;
  bindEmail($('email')); bindPhone($('regPhone')); bindName($('fullName'));
  const open = $('authOpen'); if (open) open.addEventListener('click', e => openAuth(false, e.currentTarget));
  const sw = $('authSwitch'); if (sw) sw.addEventListener('click', () => { authMode = authMode === 'login' ? 'register' : 'login'; renderAuth(); authMsg(''); clearFieldErrors(form); });
  const pwT = $('pwToggle'); if (pwT) pwT.addEventListener('click', () => { const p = $('password'); const show = p.type === 'password'; p.type = show ? 'text' : 'password'; pwT.setAttribute('aria-pressed', String(show)); renderAuth(); });
  const fg = $('forgotBtn');
  if (fg) fg.addEventListener('click', async () => {
    const em = $('email'), v = em.value.trim(); clearFieldErrors(form);
    if (!validEmail(v)) { setFieldError(em, v ? t('emailBad') : t('resetNeedEmail')); em.focus(); return; }
    if (!fbReady) { authMsg(t('fbUnavailable')); return; }
    try { await auth.sendPasswordResetEmail(v); authMsg(t('resetSent', { email: v }), true); }
    catch (e) { authMsg(e && e.code === 'auth/user-not-found' ? t('resetSent', { email: v }) : authError(e)); } // не раскрываем, есть ли такой email
  });
  const lo = $('logoutBtn'); if (lo) lo.addEventListener('click', async () => { if (!fbReady) return; try { await auth.signOut(); toast(t('signedOut')); } catch (e) { toast(authError(e), 'error'); } });
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (authBusy) return;
    clearFieldErrors(form); authMsg('');
    const reg = authMode === 'register';
    const nameEl = $('fullName'), emailEl = $('email'), phoneEl = $('regPhone'), passEl = $('password');
    const name = nameEl.value.trim().replace(/\s+/g, ' '), email = emailEl.value.trim(), phone = phoneEl.value.trim(), pass = passEl.value;
    let first = null; const bad = (el, msg) => { setFieldError(el, msg); first = first || el; };
    if (reg && !validName(name)) bad(nameEl, t('nameBad'));
    if (!validEmail(email)) bad(emailEl, t('emailBad'));
    if (reg && !validPhone(phone)) bad(phoneEl, t('phoneBad'));
    if (!pass) bad(passEl, t('passEmpty')); else if (reg && pass.length < 6) bad(passEl, t('errWeakPassword'));
    if (first) { first.focus(); return; }
    if (!fbReady) { authMsg(t('fbUnavailable')); return; }
    authBusy = true; const sub = $('authSubmit'); sub.disabled = true;
    try {
      if (reg) {
        store.setJSON('tazaPendingProfile:' + email.toLowerCase(), { fullName: name, phone }); // профиль создаст ensureProfile сразу после входа
        const cred = await auth.createUserWithEmailAndPassword(email, pass);
        try { await cred.user.updateProfile({ displayName: name }); } catch { /* не критично */ }
      } else await auth.signInWithEmailAndPassword(email, pass);
      passEl.value = ''; closeModal($('authModal'));
      toast(t('welcome', { name: name || email }));
    } catch (err) { authMsg(authError(err)); }
    finally { authBusy = false; sub.disabled = false; }
  });
  if (!fbReady) { setTimeout(() => toast(t('fbUnavailable'), 'warn'), 800); return; }
  auth.onAuthStateChanged(u => { if (u) { if (unsubProfile || state.user) endSessionSilent(); startSession(u); } else if (state.user) endSession(); else renderProfile(); },
    err => { console.error(err); toast(t('fbUnavailable'), 'warn'); });
}
function endSessionSilent() { if (unsubProfile) { unsubProfile(); unsubProfile = null; } if (unsubHistory) { unsubHistory(); unsubHistory = null; } }

/* ------------------------------------- подтверждение сдачи (+EP, кулдаун) */
let dropBusy = false;
const dropKey = () => 'tazaDropAt:' + (state.user ? state.user.uid : '');
function dropLeftMs() {
  if (!state.user) return 0;
  const last = Math.max(tsMs(state.profile && state.profile.demoDropAt), Number(store.get(dropKey())) || 0);
  return Math.max(0, last + CFG.dropCooldownSec * 1000 - Date.now());
}
function fmtLeft(ms) { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function syncDropBtn() {
  const b = $('demoConfirm'); if (!b) return;
  clearTimeout(dropTimer);
  const left = dropLeftMs();
  b.disabled = dropBusy || left > 0;
  b.removeAttribute('data-i18n');
  b.textContent = dropBusy ? t('demoBusy') : left > 0 ? t('demoWait') + ' ' + fmtLeft(left) : t('demoConfirm');
  if (left > 0) dropTimer = setTimeout(syncDropBtn, 250);
}
function dropMsg(text, kind) { const m = $('dropMessage'); if (m) { m.textContent = text || ''; m.className = 'message' + (kind === 'ok' ? ' success' : ''); } }
async function confirmDrop() {
  if (!state.user) { dropMsg(t('demoLogin')); openAuth(false, $('demoConfirm')); return; }
  if (!fbReady) { dropMsg(t('fbUnavailable')); return; }
  if (!navigator.onLine) { dropMsg(t('demoOffline')); return; }
  if (dropBusy) return;
  if (dropLeftMs() > 0) { dropMsg(t('demoWaitMsg')); syncDropBtn(); return; }
  dropBusy = true; syncDropBtn(); dropMsg('');
  const uidv = state.user.uid, uRef = db.collection('users').doc(uidv), dRef = db.collection('drops').doc();
  try {
    await withTimeout(db.runTransaction(async tx => {
      const snap = await tx.get(uRef);
      if (!snap.exists) throw Object.assign(new Error('no profile'), { code: 'no-profile' });
      const d = snap.data(), last = tsMs(d.demoDropAt);
      if (last && Date.now() - last < CFG.dropCooldownSec * 1000) throw Object.assign(new Error('cooldown'), { code: 'cooldown' });
      const pts = (Number(d.ecoPoints) || 0) + CFG.dropPoints, drops = (Number(d.confirmedDrops) || 0) + 1;
      tx.update(uRef, { ecoPoints: pts, confirmedDrops: drops, level: levelFor(pts).key, demoDropAt: serverTs() });
      tx.set(dRef, { userId: uidv, points: CFG.dropPoints, source: 'demo', createdAt: serverTs() });
    }), 15000);
    store.set(dropKey(), String(Date.now()));
    dropMsg(t('demoSuccess'), 'ok'); toast(t('demoSuccess'));
  } catch (e) {
    const c = e && e.code || '';
    if (c === 'cooldown') { dropMsg(t('demoWaitMsg')); store.set(dropKey(), String(Date.now() - CFG.dropCooldownSec * 1000 + 5000)); }
    else if (c === 'no-profile') dropMsg(t('demoNeedProfile'));
    else if (/permission-denied/.test(c)) { dropMsg(t('demoDenied')); store.set(dropKey(), String(Date.now())); }
    else dropMsg(fbError(e));
  } finally { dropBusy = false; syncDropBtn(); }
}
function initDrop() { const b = $('demoConfirm'); if (!b) return; b.addEventListener('click', confirmDrop); syncDropBtn(); }

/* ------------------------------------------ ИИ-сканер и история сканирований */
let resultPreview = null;
const resultBox = () => $('result');
function setBusy(on) { const r = resultBox(); if (r) { r.setAttribute('aria-busy', String(on)); r.classList.toggle('scanning', on); } }
function showLoading(preview) {
  const r = resultBox(); if (!r) return;
  setBusy(true);
  r.innerHTML = (preview ? '<img alt="" src="' + esc(preview) + '">' : '') + '<div class="spinner" aria-hidden="true"></div><b>' + esc(t('analyzing')) + '</b>';
}
/** Единый рендер результата (ИИ и демо). d: {object, categoryKey, recyclable, recommendation, ecoPoints, confidence, tips?, co2?}; opts: {preview, demo} */
function showResult(d, opts = {}) {
  const r = resultBox(); if (!r) return;
  setBusy(false);
  const conf = Math.round(clamp(Number(d.confidence) || 0, 0, 1) * 100);
  const filter = DATA.categoryToFilter[d.categoryKey] || 'other';
  const chips = ['<em>' + esc(t('categoryLabel')) + ': ' + esc(t(DATA.categoryToFilter[d.categoryKey] ? d.categoryKey : 'other')) + '</em>', '<em>' + esc(t('conf')) + ': ' + conf + '%</em>'];
  if (d.co2) chips.push('<em>CO₂ −' + esc(d.co2) + ' ' + esc(t('kgUnit')) + '</em>');
  const tips = (d.tips || []).slice(0, 2).map(x => '<li>' + esc(x) + '</li>').join('');
  r.innerHTML = (opts.demo ? '<span class="demo-badge">' + esc(t('demoBadge')) + '</span>' : '')
    + (opts.preview ? '<img alt="' + esc(t('imageAlt')) + '" src="' + esc(opts.preview) + '">' : '')
    + '<b>' + esc(d.object) + '</b>'
    + '<span class="' + (d.recyclable ? 'ok' : 'warn') + '">' + esc(t(d.recyclable ? 'recyclable' : 'special')) + '</span>'
    + '<div class="chips">' + chips.join('') + '</div>'
    + '<div class="conf" aria-hidden="true"><i style="width:' + conf + '%"></i></div>'
    + (d.recommendation ? '<p class="rec">' + esc(d.recommendation) + '</p>' : '')
    + (tips ? '<ul class="steps" style="text-align:left">' + tips + '</ul>' : '')
    + (conf < 60 ? '<p class="warn">' + esc(t('lowConf')) + '</p>' : '')
    + '<strong>' + esc(String(d.ecoPoints || 0)) + ' ' + esc(t('pointsAfter')) + '</strong>'
    + '<a class="primary mini result-link" href="map.html?cat=' + encodeURIComponent(filter) + '">' + esc(t('findPoint')) + '</a>'
    + (!state.user && !opts.demo ? '<button class="secondary mini" type="button" id="saveLoginBtn">' + esc(t('saveLogin')) + '</button>' : '');
  const sl = $('saveLoginBtn'); if (sl) sl.addEventListener('click', e => openAuth(false, e.currentTarget));
  if (opts.focus !== false) { r.setAttribute('tabindex', '-1'); }
}
function showError(msg, retry) {
  const r = resultBox(); if (!r) return;
  setBusy(false);
  r.innerHTML = '<b class="err-title">' + esc(t('aiFailed')) + '</b><p role="alert">' + esc(msg) + '</p>' + (retry ? '<button class="secondary mini" type="button" id="retryScan">' + esc(t('retry')) + '</button>' : '');
  const b = $('retryScan'); if (b && retry) b.addEventListener('click', retry);
}
function readAsDataURL(file) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error || new Error('read')); fr.readAsDataURL(file); }); }
/** Уменьшаем фото до 1280 px по длинной стороне (JPEG 0.82): меньше трафика, быстрее ответ, нет 413. */
async function prepareImage(file) {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    URL.revokeObjectURL(url);
    const max = 1280, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const ctx = c.getContext('2d'); if (!ctx) throw new Error('no canvas');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
    const out = c.toDataURL('image/jpeg', 0.82);
    if (out.startsWith('data:image/jpeg')) return out;
  } catch { /* fallback ниже */ }
  return readAsDataURL(file);
}
class ApiError extends Error { constructor(message, status, code) { super(message); this.status = status; this.code = code; } }
async function analyze(image) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), CFG.requestTimeoutMs);
  try {
    const resp = await fetch(CFG.analyzeEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image, language: lang }), signal: ctl.signal });
    let json = null; try { json = await resp.json(); } catch { /* не JSON */ }
    if (!resp.ok) throw new ApiError((json && json.error) || 'HTTP ' + resp.status, resp.status, json && json.code);
    if (!json || typeof json.object !== 'string') throw new ApiError('bad response', 502, 'bad_response');
    return json;
  } catch (e) {
    if (e.name === 'AbortError') throw new ApiError('timeout', 504, 'timeout');
    if (e instanceof ApiError) throw e;
    throw new ApiError(e.message || 'network', 0, 'network');
  } finally { clearTimeout(timer); }
}
function scanErrorText(e) {
  if (e.status === 429 || e.status === 503) return t('errRate');
  if (e.status === 413) return t('tooLarge') + '. ' + t('choose6');
  if (e.status === 400 && e.code === 'bad_image') return t('badFormat');
  if (e.code === 'timeout' || e.status === 504) return t('errTimeout');
  if (e.status === 0 || e.code === 'network') return t('errNetwork');
  return t('errGeneric');
}
let scanBusy = false;
async function handleFile(file) {
  if (!file || scanBusy) return;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { showError(t('badFormat')); return; }
  if (file.size > CFG.maxImageMB * 1048576) { showError(t('tooLarge') + '. ' + t('choose6')); return; }
  scanBusy = true;
  if (resultPreview) URL.revokeObjectURL(resultPreview);
  resultPreview = URL.createObjectURL(file);
  showLoading(resultPreview);
  try {
    const image = await prepareImage(file);
    if (image.length > CFG.maxPayloadChars) throw new ApiError('too large', 413, 'image_too_large');
    const data = await analyze(image);
    showResult(data, { preview: resultPreview });
    saveScan(data);
  } catch (e) { console.warn(e); showError(scanErrorText(e), () => handleFile(file)); }
  finally { scanBusy = false; }
}
function saveScan(d) {
  if (!state.user || !db) return;
  const doc = { userId: state.user.uid, wasteType: String(d.object).slice(0, 120), category: String(d.categoryKey || 'other'), recyclable: !!d.recyclable,
    disposal: String(d.disposal || '').slice(0, 240), recommendation: String(d.recommendation || '').slice(0, 500),
    confidence: clamp(Number(d.confidence) || 0, 0, 1), ecoPointsPotential: Math.round(clamp(Number(d.ecoPoints) || 0, 0, 20)), status: 'recognized', createdAt: serverTs() };
  // при отсутствии сети запись попадает в офлайн-очередь Firestore и отправится сама
  db.collection('scans').add(doc).catch(e => { console.warn('scan not saved', e); toast(fbError(e), 'warn'); });
  toast(navigator.onLine ? t('scanSaved') : t('scanQueued'), navigator.onLine ? '' : 'warn');
}
let lastHistory = null;
function renderHistory(docs, errText) {
  const box = $('historyList'), sec = $('history'); if (!box) return;
  if (sec) sec.classList.toggle('hidden', !state.user);
  lastHistory = docs;
  if (errText) { box.innerHTML = '<p class="muted" role="alert">' + esc(errText) + '</p><button class="secondary mini" type="button" id="histRetry">' + esc(t('retry')) + '</button>'; const b = $('histRetry'); if (b) b.addEventListener('click', () => state.user && startHistory(state.user)); return; }
  if (!docs || !docs.length) { box.innerHTML = '<p class="muted">' + esc(t('emptyHistory')) + '</p>'; return; }
  box.innerHTML = docs.map(x => '<article><b>' + esc(x.wasteType) + '</b><span>' + esc(x.recommendation || '') + '</span><small>' + esc(fmtDate(x.createdAt)) + ' · ' + esc(t(DATA.categoryToFilter[x.category] ? x.category : 'other')) + '</small></article>').join('');
}
function startHistory(user) {
  if (unsubHistory) { unsubHistory(); unsubHistory = null; }
  if (!db) return;
  if (!$('historyList')) { // на других страницах считаем только количество
    unsubHistory = db.collection('scans').where('userId', '==', user.uid).orderBy('createdAt', 'desc').limit(50).onSnapshot(s => { state.scanCount = s.size; renderProfile(); }, () => {});
    return;
  }
  const box = $('historyList'); box.innerHTML = '<p class="muted">' + esc(t('loading')) + '</p>';
  unsubHistory = db.collection('scans').where('userId', '==', user.uid).orderBy('createdAt', 'desc').limit(50).onSnapshot(snap => {
    state.scanCount = snap.size; renderProfile();
    renderHistory(snap.docs.map(d => d.data()));
  }, err => { console.warn(err); renderHistory(null, /failed-precondition/.test(err.code || '') ? t('historyIndexHint') : t('historyErr')); });
}
function initScanner() {
  const drop = $('drop'); if (!drop) return;
  const file = $('file'), cam = $('cameraFile'), camBtn = $('cameraBtn');
  const pick = e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; handleFile(f); };
  file.addEventListener('change', pick); cam.addEventListener('change', pick);
  camBtn.addEventListener('click', () => cam.click());
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => handleFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]));
}

/* --------------------------------------------- обучение, тест, награды */
function renderLessons() {
  const box = $('lessonCards'); if (!box) return;
  box.innerHTML = t('lessons').map(l => '<article class="lesson-card"><span aria-hidden="true">' + esc(l.icon) + '</span><h3>' + esc(l.title) + '</h3><p>' + esc(l.text) + '</p></article>').join('');
}
let quizDone = false;
function renderQuiz() {
  const box = $('quiz'); if (!box) return;
  quizDone = false; $('quizResult').textContent = ''; $('quizResult').className = 'quiz-result'; $('quizReset').classList.add('hidden'); $('quizSubmit').classList.remove('hidden');
  box.innerHTML = t('quiz').map((q, i) => '<fieldset><legend>' + (i + 1) + '. ' + esc(q.q) + '</legend>' + q.o.map((o, j) => '<label><input type="radio" name="q' + i + '" value="' + j + '"> <span>' + esc(o) + '</span></label>').join('') + '</fieldset>').join('');
}
function checkQuiz(e) {
  e.preventDefault(); if (quizDone) return;
  const qs = t('quiz'), res = $('quizResult'); let score = 0, unanswered = false;
  qs.forEach((q, i) => { const sel = document.querySelector('input[name=q' + i + ']:checked'); if (!sel) unanswered = true; });
  if (unanswered) { res.textContent = t('quizAnswerAll'); res.className = 'quiz-result bad'; const first = document.querySelector('#quiz input:not(:checked)'); if (first) first.focus(); return; }
  qs.forEach((q, i) => {
    const sel = document.querySelector('input[name=q' + i + ']:checked'), ok = Number(sel.value) === q.a; if (ok) score++;
    $$('input[name=q' + i + ']').forEach(inp => { inp.disabled = true; const lab = inp.closest('label'); if (Number(inp.value) === q.a) lab.classList.add('right'); else if (inp.checked) lab.classList.add('wrong'); });
  });
  quizDone = true;
  res.textContent = score + '/' + qs.length + ' — ' + t(score === qs.length ? 'quizGood' : 'quizTry'); res.className = 'quiz-result' + (score === qs.length ? '' : ' bad');
  $('quizSubmit').classList.add('hidden'); $('quizReset').classList.remove('hidden'); $('quizReset').focus();
}
let remoteRaw = null;
function renderRewards() {
  const box = $('rewardCards'); if (!box) return;
  const list = remoteRaw ? remoteRaw.map(x => ({ icon: x.icon || '🎁', points: x.points, title: (x.title && (x.title[lang] || x.title.ru)) || '', note: (x.note && (x.note[lang] || x.note.ru)) || '' })) : t('rewards');
  box.innerHTML = list.map(r => '<article class="reward-card"><span aria-hidden="true">' + esc(r.icon) + '</span><b>' + esc(/EP/i.test(String(r.points)) ? r.points : r.points + ' EP') + '</b><h3>' + esc(r.title) + '</h3><p>' + esc(r.note) + '</p></article>').join('');
}
async function loadRemoteRewards() {
  if (!db || !$('rewardCards')) return;
  try { // необязательная коллекция rewards (читают все, пишет только админ через консоль Firebase)
    const snap = await withTimeout(db.collection('rewards').orderBy('points').limit(12).get(), 6000);
    const items = snap.docs.map(d => d.data()).filter(x => x && x.title && x.points != null);
    if (items.length) { remoteRaw = items; renderRewards(); }
  } catch { /* остаёмся на встроенном списке */ }
}
function initLearn() {
  if (!$('lessonCards')) return;
  renderLessons(); renderQuiz(); renderRewards();
  $('quizForm').addEventListener('submit', checkQuiz);
  $('quizReset').addEventListener('click', () => { renderQuiz(); const f = document.querySelector('#quiz input'); if (f) f.focus(); });
  loadRemoteRewards();
  langListeners.push(() => { renderLessons(); renderQuiz(); renderRewards(); });
}

/* ---------------------------------------------------------- заявка партнёра */
let partnerBusy = false;
const PQ = 'tazaPartnerQueue';
async function sendPartner(id, data) {
  await withTimeout(db.collection('partnerRequests').doc(id).set(Object.assign({}, data, { createdAt: serverTs() })), 10000);
}
async function flushPartnerQueue() {
  if (!fbReady || !navigator.onLine) return;
  const q = store.getJSON(PQ, []); if (!q.length) return;
  const rest = [];
  for (const item of q) {
    try { await sendPartner(item.id, item.data); }
    catch (e) { if (!/permission-denied|already-exists/.test((e && e.code) || '')) rest.push(item); /* отклонено правилами/уже есть — не повторяем */ }
  }
  store.setJSON(PQ, rest);
}
function initPartner() {
  const form = $('partnerForm'); if (!form) return;
  const modal = $('partnerModal');
  bindModal('partnerModal', 'partnerClose');
  bindEmail($('pEmail')); bindPhone($('pPhone'));
  const msg = (text, ok) => { const m = $('partnerMessage'); m.textContent = text || ''; m.classList.toggle('success', !!ok); };
  $('partnerBtn').addEventListener('click', e => { msg(''); clearFieldErrors(form); openModal(modal, e.currentTarget); });
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (partnerBusy) return;
    clearFieldErrors(form); msg('');
    const cEl = $('pCompany'), eEl = $('pEmail'), pEl = $('pPhone');
    const company = cEl.value.trim().replace(/\s+/g, ' '), email = eEl.value.trim(), phone = pEl.value.trim();
    let first = null; const bad = (el, m) => { setFieldError(el, m); first = first || el; };
    if (company.length < 2) bad(cEl, t('companyBad'));
    if (!validEmail(email)) bad(eEl, t('emailBad'));
    if (!validPhone(phone)) bad(pEl, t('phoneBad'));
    if (first) { first.focus(); return; }
    partnerBusy = true; $('partnerSubmit').disabled = true; msg(t('sending'));
    const data = { company, email, phone, lang, userId: state.user ? state.user.uid : null }, id = uid();
    let queued = false;
    try {
      if (!fbReady || !navigator.onLine) throw Object.assign(new Error('offline'), { code: 'unavailable' });
      await sendPartner(id, data);
    } catch (err) {
      if (/permission-denied/.test(err.code || '')) { msg(t('errPermission')); partnerBusy = false; $('partnerSubmit').disabled = false; return; }
      const q = store.getJSON(PQ, []); q.push({ id, data }); store.setJSON(PQ, q.slice(-20)); queued = true;
    }
    msg(queued ? t('partnerQueued') : t('partnerOk'), true);
    form.reset(); partnerBusy = false; $('partnerSubmit').disabled = false;
    setTimeout(() => { closeModal(modal); msg(''); }, 2600);
  });
}

/* ------------------------------------------------- появление при прокрутке */
function initReveal() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .08 });
  $$('.sectionHead,.how-card,.guide-card,.lesson-card,.reward-card,.about-card,.counters>div,.chart-card,.lb-box,.rev-form,.dashboard').forEach(el => {
    if (el.getBoundingClientRect().top < window.innerHeight) return;   // уже на экране — не прячем (без мерцания)
    el.classList.add('rv'); io.observe(el);
  });
}

/* ---------------------------------------------------------------- публичный API */
window.Taza = {
  CFG, DATA, PAGE, $, $$, esc, clamp, store, uid, withTimeout,
  t, tl, setI18n, applyI18n, setLang, getLang: () => lang, locale: () => LOCALES[lang], onLang: fn => langListeners.push(fn),
  setTheme, getTheme: themeNow, onTheme: fn => themeListeners.push(fn),
  toast, openModal, closeModal, bindModal,
  getUser: () => state.user, getProfile: () => state.profile, onAuth: fn => authListeners.push(fn), onProfile: fn => profileListeners.push(fn),
  fb: { get ready() { return fbReady; }, get db() { return db; }, get auth() { return auth; }, serverTs },
  fbError, openAuth, levelFor, fmtDate, tsMs,
  scan: { showLoading, showResult, showError },
  validators: { validEmail, validPhone, validName, phoneNat, phoneFmt },
  bind: { bindPhone, bindEmail, bindName, setFieldError, clearFieldErrors }
};

/* ---------------------------------------------------------------- запуск */
function init() {
  applyI18n(); renderTheme(); renderAuth(); updateNetBanner();
  initHeader(); initAuth(); initDrop(); initScanner(); initLearn(); initPartner();
  renderProfile(); initReveal();
}
init();
})();
