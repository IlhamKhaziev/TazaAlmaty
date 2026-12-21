/* Проверка проекта без зависимостей:  npm run check
   1) переводы ru/kk/en: одинаковые ключи, структура и плейсхолдеры;
   2) все ключи i18n, которые используются в HTML и JS, существуют;
   3) синтаксис JS, валидность JSON-конфигов, структура firestore.rules;
   4) отсутствие секретов в файлах проекта;
   5) логика API (валидация изображения, нормализация категорий и ответа). */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let failed = 0, passed = 0;
const ok = (cond, msg) => { if (cond) { passed++; } else { failed++; console.error('✗ ' + msg); } };

/* ---------- 1. переводы ---------- */
const ctx = { window: {} }; vm.runInNewContext(read('i18n.js'), ctx);
const I = ctx.window.TAZA_I18N, L = ['ru', 'kk', 'en'];
const shape = v => Array.isArray(v) ? '[' + v.length + ']' + (v.length && typeof v[0] === 'object' ? Object.keys(v[0]).join(',') : '') : typeof v === 'object' && v ? '{' + Object.keys(v).join(',') + '}' : typeof v;
const ph = v => typeof v === 'string' ? (v.match(/\{\w+\}/g) || []).sort().join('') : '';
for (const l of ['kk', 'en']) {
  const miss = Object.keys(I.ru).filter(k => !(k in I[l])), extra = Object.keys(I[l]).filter(k => !(k in I.ru));
  ok(!miss.length, `i18n ${l}: нет ключей ${miss.join(', ')}`); ok(!extra.length, `i18n ${l}: лишние ключи ${extra.join(', ')}`);
  for (const k of Object.keys(I.ru)) if (k in I[l]) {
    ok(shape(I.ru[k]) === shape(I[l][k]), `i18n ${l}.${k}: другая структура (${shape(I.ru[k])} ≠ ${shape(I[l][k])})`);
    ok(ph(I.ru[k]) === ph(I[l][k]), `i18n ${l}.${k}: не совпадают плейсхолдеры {…}`);
  }
}
for (const l of L) for (const [k, v] of Object.entries(I[l])) if (typeof v === 'string') ok(v.trim().length > 0, `i18n ${l}.${k}: пустая строка`);
/* контент: тест и уроки — корректные индексы ответов */
for (const l of L) I[l].quiz.forEach((q, i) => ok(Number.isInteger(q.a) && q.a >= 0 && q.a < q.o.length, `i18n ${l}.quiz[${i}]: неверный индекс ответа`));

/* ---------- 2. использование ключей ---------- */
const pages = ['index', 'scan', 'map', 'learn', 'impact', 'about'].map(n => n + '.html');
const used = new Set(), ids = new Set();
for (const p of pages) {
  const h = read(p);
  for (const m of h.matchAll(/data-i18n(?:-ph|-aria)?="([^"]+)"/g)) used.add(m[1]);
  for (const m of h.matchAll(/\sid="([^"]+)"/g)) ids.add(m[1]);
  ok(/<html lang="ru">/.test(h) && /<main id="main"/.test(h) && /class="skip-link"/.test(h), `${p}: нет lang / main / skip-link`);
}
const js = ['app.js', 'extra.js'].map(read).join('\n');
for (const m of js.matchAll(/\b(?:t|tl)\(\s*'([A-Za-z0-9_]+)'\s*[,)]/g)) used.add(m[1]);
for (const m of js.matchAll(/setI18n\([^,]+,\s*'([A-Za-z0-9_]+)'\)/g)) used.add(m[1]);
for (const m of js.matchAll(/set\('[A-Za-z]+',\s*reg \? '([A-Za-z]+)' : '([A-Za-z]+)'\)/g)) { used.add(m[1]); used.add(m[2]); }
['how1t', 'how1d', 'how2t', 'how2d', 'how3t', 'how3d', 'pageTitle_home', 'pageTitle_scan', 'pageTitle_map', 'pageTitle_learn', 'pageTitle_impact', 'pageTitle_about'].forEach(k => used.add(k));
for (const k of used) ok(k in I.ru, `ключ i18n «${k}» используется, но не определён`);
for (const m of js.matchAll(/\bid="([A-Za-z0-9_-]+)"/g)) ids.add(m[1]);   // элементы, которые создаёт сам JS
for (const m of js.matchAll(/\$\('([A-Za-z0-9_-]+)'\)/g)) ok(ids.has(m[1]) || ['burger'].includes(m[1]), `JS обращается к #${m[1]}, которого нет ни на одной странице`);

/* ---------- 3. синтаксис, JSON, правила ---------- */
for (const f of ['config.js', 'i18n.js', 'data.js', 'app.js', 'extra.js']) { try { new vm.Script(read(f), { filename: f }); ok(true); } catch (e) { ok(false, `${f}: синтаксис — ${e.message}`); } }
for (const f of ['package.json', 'vercel.json', 'firebase.json', '.firebaserc', 'firestore.indexes.json']) { try { JSON.parse(read(f)); ok(true); } catch (e) { ok(false, `${f}: невалидный JSON — ${e.message}`); } }
const rules = read('firestore.rules');
ok(/^rules_version = '2';/m.test(rules), 'firestore.rules: нет rules_version');
ok((rules.match(/{/g) || []).length === (rules.match(/}/g) || []).length, 'firestore.rules: несбалансированные скобки {}');
ok((rules.match(/\(/g) || []).length === (rules.match(/\)/g) || []).length, 'firestore.rules: несбалансированные скобки ()');
ok(!/allow[^;]*(write|create|update|delete)[^;]*:\s*if\s+true/.test(rules), 'firestore.rules: открытая запись (if true)');
for (const c of ['users', 'scans', 'drops', 'partnerRequests', 'reviews', 'rewards']) ok(new RegExp('match /' + c + '/').test(rules), `firestore.rules: нет блока ${c}`);
const idx = JSON.parse(read('firestore.indexes.json')).indexes.find(i => i.collectionGroup === 'scans');
ok(idx && idx.fields[0].fieldPath === 'userId' && idx.fields[0].order === 'ASCENDING' && idx.fields[1].fieldPath === 'createdAt' && idx.fields[1].order === 'DESCENDING', 'firestore.indexes.json: нет индекса scans (userId ASC, createdAt DESC)');
const cfg = (() => { const c = { window: {} }; vm.runInNewContext(read('config.js'), c); return c.window.TAZA_CONFIG; })();
ok(rules.includes('== resource.data.ecoPoints + ' + cfg.dropPoints), 'config.dropPoints не совпадает с firestore.rules');
ok(rules.includes("duration.value(" + cfg.dropCooldownSec + ", 's')"), 'config.dropCooldownSec не совпадает с firestore.rules');
ok(rules.includes('request.resource.data.points == ' + cfg.dropPoints), 'config.dropPoints не совпадает с правилом drops');
ok(!/\.\.\./.test(js.replace(/\{\s*\.\.\./g, '').replace(/,\s*\.\.\./g, '').replace(/\[\s*\.\.\./g, '').replace(/\(\s*\.\.\./g, '')), 'в JS остались заглушки «...»');

/* ---------- 4. секреты ---------- */
const scan = ['app.js', 'extra.js', 'config.js', 'data.js', 'api/analyze-waste.js', 'vercel.json', 'README.md', '.env.example', ...pages];
for (const f of scan) {
  const s = read(f);
  ok(!/sk-[A-Za-z0-9_-]{20,}/.test(s), `${f}: похоже на ключ OpenAI`);
  ok(!/OPENAI_API_KEY[ \t]*=[ \t]*\S+/.test(s) || f === 'README.md', `${f}: ключ в явном виде`);
  ok(!/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(s), `${f}: приватный ключ`);
}
ok(!fs.existsSync(path.join(root, '.env')), 'в проекте не должно быть файла .env');

/* ---------- 5. логика API ---------- */
const api = await import(pathToFileURL(path.join(root, 'api/analyze-waste.js')).href);
const cases = { 'PET бутылка': 'plastic', 'Пластик': 'plastic', 'стеклянная банка': 'glass', 'Шыны': 'glass', 'макулатура': 'paper', 'Cardboard box': 'paper', 'алюминиевая банка': 'metal', 'Metal': 'metal', 'Batteries/e-waste': 'battery', 'аккумулятор': 'battery', 'электроника': 'electronics', 'Textile': 'textile', 'одежда': 'textile', 'Organic': 'organic', 'опасные отходы': 'hazardous', 'что-то': 'other', '': 'other', 'plastic': 'plastic' };
for (const [raw, exp] of Object.entries(cases)) ok(api.normalizeCategory(raw) === exp, `normalizeCategory("${raw}") → ${api.normalizeCategory(raw)}, ожидалось ${exp}`);
const jpeg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1]).toString('base64');
const png = 'data:image/png;base64,' + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]).toString('base64');
const webp = 'data:image/webp;base64,' + Buffer.concat([Buffer.from('RIFF'), Buffer.from([1, 0, 0, 0]), Buffer.from('WEBPVP8 ')]).toString('base64');
ok(api.validateImage(jpeg).ok, 'validateImage: jpeg'); ok(api.validateImage(png).ok, 'validateImage: png'); ok(api.validateImage(webp).ok, 'validateImage: webp');
ok(!api.validateImage('data:image/jpeg;base64,' + Buffer.from('not an image at all!').toString('base64')).ok, 'validateImage: подделка jpeg');
ok(!api.validateImage('data:image/gif;base64,R0lGODlh').ok, 'validateImage: gif запрещён');
ok(!api.validateImage('data:text/html;base64,PGh0bWw+').ok, 'validateImage: html запрещён');
ok(!api.validateImage(null).ok && !api.validateImage('').ok && !api.validateImage({}).ok, 'validateImage: не строка');
ok(api.validateImage('data:image/jpeg;base64,' + 'A'.repeat(4_300_000)).status === 413, 'validateImage: слишком большой → 413');
const n1 = api.normalizeResult({ object: '  Бутылка <b>PET</b> ', categoryKey: 'PET plastic', recyclable: 'true', disposal: 'x', recommendation: 'y', ecoPoints: 99, confidence: 87 }, 'ru');
ok(n1.object === 'Бутылка b PET /b' || n1.object.length > 0, 'normalizeResult: object'); ok(!/[<>]/.test(n1.object), 'normalizeResult: теги вырезаны');
ok(n1.ecoPoints === 20 && n1.confidence === 0.87 && n1.recyclable === true && n1.categoryKey === 'plastic' && n1.category === 'Пластик', 'normalizeResult: ecoPoints≤20, confidence 87→0.87, категория');
const n2 = api.normalizeResult({ object: '', category: 'Шыны', ecoPoints: -5, confidence: -3, recyclable: 'нет' }, 'kk');
ok(n2.ecoPoints === 0 && n2.confidence === 0 && n2.recyclable === false && n2.categoryKey === 'glass' && n2.category === 'Шыны' && n2.object.length > 0 && n2.recommendation.length > 0, 'normalizeResult: нижние границы и fallback');
const n3 = api.normalizeResult({ object: 'Can', category: 'Metal', ecoPoints: 'abc', confidence: 'x' }, 'zz');
ok(n3.ecoPoints === 0 && n3.confidence === 0.5 && n3.category === 'Металл', 'normalizeResult: мусорные числа и неизвестный язык → ru');
ok(api.parseModelJson('```json\n{"a":1}\n```').a === 1 && api.parseModelJson('текст {"a":2} ещё').a === 2 && api.parseModelJson('нет json') === null, 'parseModelJson');
/* обработчик: методы, лимиты, ошибки конфигурации (без обращения к сети) */
const realErr = console.error; console.error = () => {};   // ожидаемые ошибки логируются функцией — в отчёте проверок они не нужны
const mkRes = () => { const r = { code: 0, body: null, headers: {}, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; }, setHeader(k, v) { r.headers[k] = v; } }; return r; };
let r = mkRes(); await api.default({ method: 'GET', headers: {} }, r); ok(r.code === 405 && r.headers.Allow === 'POST', 'handler: GET → 405');
delete process.env.OPENAI_API_KEY; r = mkRes(); await api.default({ method: 'POST', headers: { 'x-forwarded-for': '10.0.0.1' }, body: { image: jpeg } }, r); ok(r.code === 500 && r.body.code === 'server_not_configured', 'handler: без ключа → 500');
process.env.OPENAI_API_KEY = 'test'; r = mkRes(); await api.default({ method: 'POST', headers: { 'x-forwarded-for': '10.0.0.2' }, body: 'не json' }, r); ok(r.code === 400 && r.body.code === 'bad_json', 'handler: плохой JSON → 400');
r = mkRes(); await api.default({ method: 'POST', headers: { 'x-forwarded-for': '10.0.0.3' }, body: { image: 'data:image/jpeg;base64,AAAA' } }, r); ok(r.code === 400 && r.body.code === 'bad_image', 'handler: подделка → 400');
let last; for (let i = 0; i < 14; i++) { last = mkRes(); await api.default({ method: 'POST', headers: { 'x-forwarded-for': '10.0.0.9' }, body: { image: 'bad' } }, last); }
ok(last.code === 429 && last.body.code === 'rate_limited' && last.headers['Retry-After'], 'handler: лимит запросов → 429');
/* успешный путь с подменой fetch */
const realFetch = globalThis.fetch;
globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ output_text: '```json\n{"object":"PET бутылка","categoryKey":"plastic","recyclable":true,"disposal":"сдать","recommendation":"сполосните","ecoPoints":7,"confidence":0.93}\n```' }) });
r = mkRes(); await api.default({ method: 'POST', headers: { 'x-forwarded-for': '10.0.0.4' }, body: { image: jpeg, language: 'ru' } }, r);
ok(r.code === 200 && r.body.categoryKey === 'plastic' && r.body.ecoPoints === 7 && r.body.confidence === 0.93, 'handler: успешный ответ');
globalThis.fetch = async () => ({ ok: false, status: 429, json: async () => ({ error: { message: 'rate' } }) });
r = mkRes(); await api.default({ method: 'POST', headers: { 'x-forwarded-for': '10.0.0.5' }, body: { image: jpeg } }, r); ok(r.code === 503 && r.body.code === 'ai_busy', 'handler: 429 OpenAI → 503');
globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ output_text: '   ' }) });
r = mkRes(); await api.default({ method: 'POST', headers: { 'x-forwarded-for': '10.0.0.6' }, body: { image: jpeg } }, r); ok(r.code === 502 && r.body.code === 'ai_empty', 'handler: пустой ответ → 502');
globalThis.fetch = async () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; };
r = mkRes(); await api.default({ method: 'POST', headers: { 'x-forwarded-for': '10.0.0.7' }, body: { image: jpeg } }, r); ok(r.code === 504 && r.body.code === 'ai_timeout', 'handler: таймаут → 504');
globalThis.fetch = realFetch; console.error = realErr; delete process.env.OPENAI_API_KEY;

console.log(failed ? `\n✗ Проверок не пройдено: ${failed} (пройдено ${passed})` : `✓ Все проверки пройдены (${passed})`);
process.exit(failed ? 1 : 0);
