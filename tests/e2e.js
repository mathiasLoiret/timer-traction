// Tests de bout en bout : une copie de l'app dans un dossier temporaire, pilotée par Chrome headless.
//   node tests/e2e.js [filtre]
//   node tests/e2e.js --shot <scénario> <image.png>
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const scenarios = require('./scenarios');

// Exécuté dans la page, avant l'app : données de départ (une seule fois), dialogues et erreurs
const prelude = sc => `<script>
window.__log = line => sessionStorage.setItem('e2e', (sessionStorage.getItem('e2e') || '') + line + '\\n');
window.onerror = m => __log('ECHEC erreur JS : ' + m);
window.confirm = () => true;
if (!sessionStorage.getItem('seeded')) {
  sessionStorage.setItem('seeded', '1');
  localStorage.clear();
  const data = (${sc.seed || (() => ({}))})();
  for (const k in data) localStorage.setItem(k, JSON.stringify(data[k]));
  ${sc.hash ? `location.hash = ${JSON.stringify(sc.hash)};` : ''}
}
${sc.before || ''}
</script>`;

const epilogue = sc => `<pre id="e2e"></pre><script>
(async () => {
  const log = __log;
  const check = (ok, what) => log((ok ? 'ok ' : 'ECHEC ') + what);
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const text = s => ($(s)?.textContent || '').replace(/\\s+/g, ' ').trim();
  const click = s => { const el = $(s); if (!el) throw new Error('introuvable : ' + s); el.click(); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const stored = k => JSON.parse(localStorage.getItem(k));
  // Recharge la page et reprend le scénario à l'étape suivante
  const step = Number(sessionStorage.getItem('step') || 0);
  const reload = () => { sessionStorage.setItem('step', step + 1); location.reload(); return new Promise(() => {}); };
  try {
    await sleep(50);
    await (${sc.run})({ log, check, $, $$, text, click, sleep, stored, step, reload });
    log('FIN');
  } catch (e) { log('ECHEC ' + e.message); log('FIN'); }
  document.getElementById('e2e').textContent = sessionStorage.getItem('e2e');
})();
</script>`;

function build(sc) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-e2e-'));
  for (const f of fs.readdirSync(ROOT)) {
    if (/\.js$/.test(f) && !(sc.without || []).includes(f)) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
  }
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  html = html.replace(/<body>/, () => '<body>' + prelude(sc));
  html = html.replace(/<\/body>(?![\s\S]*<\/body>)/, () => epilogue(sc) + '</body>');
  const page = path.join(dir, 'index.html');
  fs.writeFileSync(page, html);
  return { dir, page };
}

function chrome(dir, page, extra) {
  const r = spawnSync(CHROME, ['--headless', '--disable-gpu', '--no-first-run', `--user-data-dir=${path.join(dir, 'profile')}`,
    '--virtual-time-budget=20000', ...extra, 'file:///' + page.replace(/\\/g, '/')],
  { encoding: 'utf8', timeout: 40000, maxBuffer: 64e6 });
  if (r.error) throw r.error;
  return r.stdout;
}

const clean = dir => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch {} };
const decode = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

if (process.argv[2] === '--shot') {
  const sc = scenarios.find(s => s.name === process.argv[3]);
  if (!sc) throw new Error('scénario inconnu : ' + process.argv[3]);
  const { dir, page } = build(sc);
  chrome(dir, page, [`--window-size=1280,${sc.height || 900}`, '--hide-scrollbars', `--screenshot=${path.resolve(process.argv[4])}`]);
  clean(dir);
  process.exit(0);
}

let failed = 0;
const list = scenarios.filter(s => !s.shotOnly && (!process.argv[2] || s.name.includes(process.argv[2])));
for (const sc of list) {
  const { dir, page } = build(sc);
  const out = chrome(dir, page, ['--dump-dom']);
  clean(dir);
  const m = out.match(/<pre id="e2e">([\s\S]*?)<\/pre>/);
  const lines = m ? decode(m[1]).trim().split('\n') : [];
  const bad = lines.filter(l => l.startsWith('ECHEC'));
  if (!lines.includes('FIN')) bad.push('ECHEC scénario interrompu (pas de FIN)');
  if (bad.length) failed++;
  console.log(`${bad.length ? '✖' : '✔'} ${sc.name} (${lines.filter(l => l.startsWith('ok ')).length} vérifications)`);
  bad.forEach(l => console.log('    ' + l));
}
console.log(`${list.length - failed} / ${list.length} scénarios réussis`);
process.exit(failed ? 1 : 0);
