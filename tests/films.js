// Vraie lecture des films dans Chrome, en temps réel (les scénarios d'e2e.js utilisent une fausse vidéo).
//   node tests/films.js [dossier de captures]
// Vérifie que chaque vidéo se charge, a la bonne durée, avance, et se ferme seule à la fin.
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn } = require('node:child_process');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PAGE = 'file:///' + encodeURI(path.join(__dirname, '../index.html').replace(/\\/g, '/'));
const OUT = process.argv[2];
const P = i => `TTGameArt.planet(${i})`;
const CASES = {
  arrivee: [`{ planet: ${P(4)}, title: 'Brasier', sub: 'Braise · puissance 400' }`, [0.5, 2.1, 3.6]],
  victoire: [`{ planet: ${P(9)}, kicker: 'Planète conquise', title: 'Nexus, la planète-mère', sub: 'Victoire en 7 manches' }`, [1, 1.6, 3.6]],
  ouverture: ['{}', [2, 5.6, 14.2]],
  seances: ["{ title: '100', sub: 'Séances' }", [1, 2.1, 3.5]],
  flamme: ["{ title: '30', sub: 'Séances d\\'affilée' }", [1, 1.9, 3.5]],
  etoiles: ["{ title: 'Tractions australiennes', sub: '5 étoiles · 3 000 tractions' }", [1, 1.9, 3.5]],
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run(id, [data, times]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-films-'));
  const proc = spawn(CHROME, ['--headless', '--mute-audio', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
  let ws;
  try {
    const file = path.join(dir, 'DevToolsActivePort');
    for (let n = 0; n < 100 && !fs.existsSync(file); n++) await sleep(100);
    await sleep(100);
    const port = fs.readFileSync(file, 'utf8').split('\n')[0];
    const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
    ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
    let n = 0;
    const wait = new Map();
    ws.onmessage = e => { const m = JSON.parse(e.data); wait.get(m.id)?.(m.result); };
    const send = (method, params = {}) => new Promise(r => { wait.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
    const js = async expression => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    await send('Page.enable');
    await send('Page.navigate', { url: PAGE });
    for (let k = 0; k < 50 && !(await js('!!window.TTFilms && document.readyState === "complete"')); k++) await sleep(100);
    await js(`window.__done = null; TTFilms.play('${id}', ${data}).then(v => { window.__done = v; }); 0`);
    let v = null;
    for (let k = 0; k < 40 && !v; k++) { await sleep(50); v = await js('(v => v && ({ d: v.duration, w: v.videoWidth, muted: v.muted }))(document.querySelector("dialog.film video"))'); }
    if (!v) throw new Error('vidéo non affichée');
    const end = await js(`TTFilms.FILMS.${id}.end`);
    if (Math.abs(v.d - end) > .1 || v.w !== 1920) throw new Error(`durée ${v.d} s (attendu ${end}), largeur ${v.w}`);
    for (const t of OUT ? times : []) {
      await js(`new Promise(r => { const v = document.querySelector('dialog.film video'); v.pause(); v.onseeked = () => setTimeout(r, 700); v.currentTime = ${t}; })`);
      const { data: png } = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(OUT, `${id}-${t}.png`), Buffer.from(png, 'base64'));
    }
    await js("document.querySelector('dialog.film video').currentTime = Math.max(0, TTFilms.FILMS." + id + ".end - 2); document.querySelector('dialog.film video').play(); 0");
    for (let k = 0; k < 80 && (await js('window.__done')) === null; k++) await sleep(100);
    if ((await js('window.__done')) !== true || await js('!!document.querySelector("dialog.film")')) throw new Error('le film ne se ferme pas seul');
    console.log(`✔ ${id} (${v.d.toFixed(1)} s${v.muted ? ', muet' : ''})`);
    return true;
  } catch (e) { console.log(`✖ ${id} : ${e.message}`); return false; } finally {
    ws?.close();
    proc.kill();
    await sleep(500);
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  }
}

(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const todo = Object.entries(CASES), results = [];
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) results.push(await run(...todo.shift())); }));
  process.exit(results.every(Boolean) ? 0 : 1);
})();
