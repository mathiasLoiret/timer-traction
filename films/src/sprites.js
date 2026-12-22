// Dessins de l'appli (game-art.js, demos.js) exportés en PNG transparent pour les films.
//   node films/src/sprites.js <dossier de sortie>      (variable CHROME si Chrome est ailleurs)
'use strict';
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '../..'), OUT = path.resolve(process.argv[2]);
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
fs.mkdirSync(OUT, { recursive: true });

// Les fonctions de dessin sont privées : on les expose dans une copie en mémoire
const window = {};
new Function('window', read('game-art.js').replace('window.TTGameArt = {', 'window.TTGameArt = { mine, centrale, labo, chantier, planetShape, shipAt,'))(window);
for (const f of ['figures.js', 'demos.js']) new Function('window', read(f))(window);
const A = window.TTGameArt;
const VARS = { bg: '#0a0d13', go: '#3dff8a', rest: '#ff9f1c', danger: '#ff4d5e', gold: '#ffc83d', blue: '#5b8cff', border: '#252d3d', faint: '#5b6377' };

const items = [];
for (const b of ['mine', 'centrale', 'labo', 'chantier']) items.push([b, '-110 90 220 180', A[b](0, 5)]);
for (const s of ['chasseur', 'corvette', 'croiseur', 'amiral', 'bombardier', 'porteur']) items.push([s, '-90 -73.6 180 147.3', A.shipAt(s, 0, 0)]);
for (let i = 0; i < 10; i++) items.push([`planete${i}`, '-80 -65.5 160 131', A.planetShape(i, 40)]);

const W = 660, H = 540, COLS = 5;
const cells = items.map(([, box, svg], i) => `<svg viewBox="${box}" style="position:absolute;left:${(i % COLS) * W}px;top:${Math.floor(i / COLS) * H}px" width="${W}" height="${H}">${svg}</svg>`).join('');
const css = `:root{${Object.entries(VARS).map(([k, v]) => `--${k}:${v}`).join(';')}}html,body{margin:0;background:transparent}.g-smoke,.g-spark,.g-ring{opacity:0}`;
const page = path.join(OUT, 'planche.html');
fs.writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>${css}</style>${cells}`);
execFileSync(CHROME, ['--headless', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', `--user-data-dir=${path.join(OUT, 'profil')}`,
  `--window-size=${W * COLS},${H * Math.ceil(items.length / COLS)}`, `--screenshot=${path.join(OUT, 'planche.png')}`, 'file:///' + page.replace(/\\/g, '/')], { stdio: 'ignore', timeout: 40000 });
fs.writeFileSync(path.join(OUT, 'planche.json'), JSON.stringify({
  w: W, h: H, cols: COLS, noms: items.map(i => i[0]), traction: window.TTDemos.tractions.steps.map(s => s.pose),
}));
