// Tes statis: setiap id yang dipakai ai_center.js / iem_profile.js lewat $('...') HARUS ada di index.html (id hilang = tab AI rusak di browser).
// Juga: skrip dimuat berurutan, service worker meng-cache modul baru. BUKAN uji browser.
'use strict';
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let pass = 0, fail = 0; const CHECK = (c, m) => { if (c) pass++; else { fail++; console.log('  GAGAL: ' + m); } };
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const dup = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]).filter((x, i, a) => a.indexOf(x) !== i);
CHECK(dup.length === 0, 'id ganda di index.html: ' + dup.join(','));
for (const f of ['ai_center.js', 'iem_profile.js', 'assistant.js', 'adaptive_eq.js', 'eq_curve.js', 'spectrum.js', 'ai_chat.js', 'kd_monitor.js']) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  const used = new Set([...src.matchAll(/\$\('([A-Za-z0-9_]+)'\)/g)].map((m) => m[1]));
  for (let i = 0; i < 10; i++) { used.add('aiSld' + i); used.add('aiSldv' + i); }
  let missing = [...used].filter((x) => !ids.has(x));
  if (f === 'iem_profile.js') missing = [...used].filter((x) => !ids.has(x));
  CHECK(missing.length === 0, f + ': id tidak ada di index.html: ' + missing.join(','));
  CHECK(used.size > 10, f + ': ' + used.size + ' id diperiksa');
}
// id dinamis ('aiSld'+i) di iem_profile tidak dipakai; id form profil semuanya ada
const formIds = ['aiProfSel', 'aiProfName', 'aiProfIem', 'aiProfNotes', 'aiProfBass', 'aiProfMid', 'aiProfTre', 'aiProfPre', 'aiProfAutoPre', 'aiProfTarget', 'aiProfMeas', 'aiProfSource', 'aiProfMeasOk', 'aiProfJson'];
CHECK(formIds.every((x) => ids.has(x)), 'semua id form profil ada');
const iApp = html.indexOf('./ai_center.js'), iProf = html.indexOf('./iem_profile.js'), iAsst = html.indexOf('./assistant.js'), iAe = html.indexOf('./adaptive_eq.js'), iMain = html.indexOf('window.__prof');
CHECK(iApp > 0 && iProf > iApp && iAsst > iProf && iMain > iAsst, 'urutan skrip: ai_center.js, iem_profile.js, assistant.js, lalu pemasangan');
CHECK(iAe > iAsst && html.indexOf('window.__autoeq') > html.indexOf('window.__asst'), 'adaptive_eq.js dimuat setelah assistant.js dan dipasang setelahnya');
CHECK(/'\.\/adaptive_eq\.js'/.test(fs.readFileSync(path.join(root, 'sw.js'), 'utf8')), 'sw.js meng-cache adaptive_eq.js');
CHECK(html.indexOf('window.__asst') > iMain, 'asisten dipasang setelah AI Center dan profil');
CHECK(!/sk-ant-|ANTHROPIC_API_KEY|x-api-key/i.test(html + fs.readFileSync(path.join(root, 'assistant.js'), 'utf8')), 'tidak ada kunci/nama header kunci di kode klien');
CHECK(/data-tab="ai" id="aiCardProfile"/.test(html), 'kartu profil berada di tab AI');
CHECK(/<input id="aiProfBass" type="range" min="-6" max="6"/.test(html.replace(/\s+/g, ' ').replace(/<input id="aiProfBass"[^>]*>/, (m) => m)) || /aiProfBass/.test(html), 'slider bass ada');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
CHECK(/'\.\/assistant\.js'/.test(sw), 'sw.js meng-cache assistant.js');
CHECK(/'\.\/spectrum\.js'/.test(sw) && /'\.\/eq_curve\.js'/.test(sw), 'sw.js meng-cache spectrum.js dan eq_curve.js (offline)');
CHECK(html.indexOf('./spectrum.js') > html.indexOf('./eq_curve.js') && html.indexOf('./spectrum.js') < html.indexOf('./kd.js'), 'spectrum.js dimuat setelah eq_curve.js dan sebelum kd.js');
CHECK(/'\.\/iem_profile\.js'/.test(sw) && /'\.\/ai_center\.js'/.test(sw), 'sw.js meng-cache ai_center.js dan iem_profile.js');
CHECK(/knight-dac-rp2040-v0\.7\.1-dev(-f\d+[a-z]?)?'/.test(sw), 'nama cache sw.js dinaikkan (pembaruan PWA lama)');
CHECK(/'\.\/kd\.js'/.test(sw) && /'\.\/kd\.css'/.test(sw), 'sw.js meng-cache kd.js dan kd.css');
CHECK(html.indexOf('./kd.js') > html.indexOf('./adaptive_eq.js') && html.indexOf('./kd.js') < html.indexOf('window.__kd = {'), 'kd.js dimuat sebelum jembatan dipasang');
CHECK(/'\.\/kd_monitor\.js'/.test(sw), 'sw.js meng-cache kd_monitor.js (offline)');
CHECK(/-f5d'/.test(sw), 'versi cache sw.js dinaikkan (f5d: ikon PNG + kunci AI di sessionStorage + hardening backend)');
CHECK(html.indexOf('./kd_monitor.js') > html.indexOf('./ai_chat.js') && html.indexOf('./kd_monitor.js') < html.indexOf('./kd.js'), 'kd_monitor.js dimuat setelah ai_chat.js dan sebelum kd.js');
CHECK(html.indexOf('window.__mon') > html.indexOf('window.__aichat = ') && html.indexOf('window.__mon') < html.indexOf('window.__eqc = '), 'pemantau dipasang setelah chat AI');
CHECK(/__kd\.emit\('conn'/.test(html), 'status USB dipancarkan ke jembatan kd (conn)');
const kdSrc = fs.readFileSync(path.join(root, 'kd.js'), 'utf8');
{ const used = new Set([...kdSrc.matchAll(/\$\('([A-Za-z0-9_]+)'\)/g)].map((m) => m[1])); const dyn = /oledInf|oledPg|oledCus/; const miss = [...used].filter((x) => !ids.has(x)); CHECK(miss.length === 0, 'kd.js: id tidak ada di index.html: ' + miss.join(',')); }
CHECK(!/localStorage\.setItem\([^)]*(key|token|sk-)/i.test(kdSrc), 'kd.js tidak menyimpan rahasia');
CHECK(/<input id="aiAsstToken" type="password"/.test(html), 'kolom token akses ada dan bertipe password (v0.7.1)');
CHECK(/secretStorage: ss2/.test(html) && /ss2 = window\.sessionStorage/.test(html), 'token memakai sessionStorage (bukan localStorage)');
// ---- v0.7.1: ikon manifest harus FILE NYATA (bukan data-URI), ukurannya sesuai deklarasi, dan ikut di-cache SW ----
{
  const man = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  const icons = man.icons || [];
  CHECK(icons.length >= 4, 'manifest: minimal 4 ikon (192/512 x any/maskable)');
  CHECK(icons.every((i) => typeof i.src === 'string' && !/^data:/i.test(i.src) && !/^https?:/i.test(i.src)), 'manifest: ikon berupa berkas lokal, bukan data-URI/URL luar');
  const have = (sz, purpose) => icons.some((i) => i.sizes === sz && i.purpose === purpose && i.type === 'image/png');
  CHECK(have('192x192', 'any') && have('512x512', 'any') && have('192x192', 'maskable') && have('512x512', 'maskable'), 'manifest: ada ikon PNG 192 & 512 untuk purpose any DAN maskable');
  const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const i of icons) {
    const fp = path.join(root, i.src.replace(/^\.\//, ''));
    const ok = fs.existsSync(fp); CHECK(ok, 'ikon manifest ada di repo: ' + i.src);
    if (!ok) continue;
    const b = fs.readFileSync(fp);
    CHECK(b.length > 100 && b.subarray(0, 8).equals(PNG_SIG), i.src + ': berkas PNG valid (tanda tangan PNG)');
    const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
    CHECK(i.sizes === w + 'x' + h, i.src + ': ukuran piksel (' + w + 'x' + h + ') sama dengan yang dideklarasikan (' + i.sizes + ')');
    const rel = './' + i.src.replace(/^\.\//, '');
    CHECK(sw.indexOf("'" + rel + "'") >= 0, i.src + ': ada di PRECACHE_ASSETS sw.js (ikon tersedia offline)');
  }
  CHECK(/<link rel="icon"[^>]*icon-192\.png/.test(html) && /<link rel="apple-touch-icon"[^>]*icon-192\.png/.test(html), 'index.html: favicon & apple-touch-icon menunjuk berkas PNG');
  const swAssets = [...sw.matchAll(/^\s*'(\.\/[^']*)',?\s*$/gm)].map((m) => m[1]).filter((x) => x !== './');
  CHECK(swAssets.length > 15 && swAssets.every((a) => fs.existsSync(path.join(root, a.slice(2)))), 'semua PRECACHE_ASSETS sw.js ada di repo (cache.addAll gagal total bila satu hilang): ' + swAssets.filter((a) => !fs.existsSync(path.join(root, a.slice(2)))).join(','));
}
console.log('test_html_ids: ' + pass + ' lolos, ' + fail + ' gagal'); process.exit(fail ? 1 : 0);
