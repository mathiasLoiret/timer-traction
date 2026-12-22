'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load, plain } = require('./load');

const H = 3600e3;
const T0 = new Date(2026, 10, 1, 12).getTime();

// Un navigateur factice : stockage partagé entre « onglets », horloge réglable
function world({ game = null, history = [], engine = true } = {}) {
  const clock = { t: T0 };
  const data = new Map();
  if (game) data.set('tt.game', JSON.stringify(game));
  const w = { clock, data, history, checks: 0 };
  w.open = () => {
    class FakeDate extends Date {
      constructor(...a) { super(...(a.length ? a : [clock.t])); }
      static now() { return clock.t; }
    }
    const box = load(engine ? ['combat.js', 'game.js'] : ['game.js'], { Date: FakeDate, confirm: () => true });
    const TT = {
      get history() { return w.history; },
      store: {
        get: (k, fb) => (data.has(k) ? JSON.parse(data.get(k)) ?? fb : fb),
        set: (k, v) => { data.set(k, JSON.stringify(v)); return true; },
      },
      // Même découpage que le cœur : écart de moins d'une heure ; entries en ordre chronologique
      buildWorkouts() {
        const groups = [];
        for (const h of [...w.history].sort((a, b) => a.date - b.date)) {
          const g = groups[groups.length - 1];
          if (g && h.date - h.dur * 1000 - g[g.length - 1].date < H) g.push(h); else groups.push([h]);
        }
        return groups.reverse().map(entries => ({ entries }));
      },
      dayStart: ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); },
      streakInfo: () => ({ count: 0 }),
      checkBadges: () => { w.checks++; return []; },
      toast() {}, confetti() {}, view: () => 'home', escapeHtml: String, plural: (n, s) => `${n} ${s}`,
    };
    box.TTGame.init(TT);
    return box.TTGame;
  };
  // Avance l'horloge et ajoute une séance terminée à l'instant
  w.train = (exId = 'tractions', { gap = 2 * H, sets = 20 } = {}) => {
    clock.t += gap;
    w.history.push({ id: 'h' + w.history.length, date: clock.t, exId, sets, dur: 60 });
  };
  w.saved = () => JSON.parse(data.get('tt.game'));
  return w;
}

const state = (o = {}) => ({
  v: 2, on: true, startedAt: T0 - 100 * H, spent: { metal: 0, energy: 0, science: 0 },
  buildings: { mine: [], centrale: [], labo: [], chantier: [] }, ships: { chasseur: 3 },
  planets: {}, battles: { won: 0, lost: 0 }, assaults: { n: 3, at: T0 }, scores: {}, tier: 0, tierScore: 0, ...o,
});
const IDS = ['caillou', 'rouille', 'ondine', 'verdalia', 'braise', 'amethys', 'solaris', 'cryon', 'ecarlate', 'nexus'];
const planets = n => Object.fromEntries(IDS.slice(0, n).map(id => [id, T0 - H]));
// De quoi payer du carburant : la prime de départ vient des séances antérieures à l'activation
const oldWork = () => Array.from({ length: 40 }, (_, i) => ({ id: 'old' + i, date: T0 - (200 + 24 * i) * H, exId: 'lsit', sets: 20, dur: 60 }));
const rich = o => world({ game: state(o), history: oldWork() });

// Joue le combat en cours jusqu'au bout avec la tactique gagnante contre le premier boss
function playOut(G, dodge = true) {
  let f = G.pendingFight();
  while (f && f.status === 'on') {
    const threat = ['salve', 'barrage', 'nova'].includes(f.intent.kind);
    f = G.submitRound([{ type: 'chasseur', action: dodge && threat ? 'esquive' : 'tir' }], f.round);
  }
  return f;
}

test('ancienne base v1 : tout est conservé, déblocages des planètes déjà conquises actifs', () => {
  const v1 = { v: 1, on: true, startedAt: T0 - H, spent: { metal: 50, energy: 5, science: 0 },
    buildings: { mine: [T0 - H], centrale: [], labo: [], chantier: [T0 - H, T0 - H] },
    ships: { chasseur: 4, corvette: 2, croiseur: 0, amiral: 0 }, planets: planets(3), battles: { won: 3, lost: 1 } };
  const w = world({ game: v1 });
  const G = w.open();
  const s = G.snapshot();
  assert.deepStrictEqual(plain(s.planets), planets(3));
  assert.strictEqual(s.ships.chasseur, 4);
  assert.deepStrictEqual(plain(s.spent), v1.spent);
  assert.strictEqual(Object.keys(s.ships).length, 7);
  assert.deepStrictEqual(plain(G.unlocked()), { ships: ['porteur'], combos: ['escorte', 'essaim', 'marteau', 'forteresse'] });
  assert.deepStrictEqual(plain(G.scoreLines(s)), []);
});

test('un assaut offert à l’arrivée ; les entraînements antérieurs n’en donnent pas', () => {
  const w = world({ game: state({ assaults: undefined }), history: oldWork() });
  assert.strictEqual(w.open().assaults(), 1);
});

test('mode jamais activé : pas d’assaut ; l’activer en offre un', () => {
  const w = world();
  const G = w.open();
  assert.strictEqual(G.assaults(), 0);
  assert.strictEqual(G.visible(), false);
  G.toggle();
  assert.strictEqual(G.assaults(), 1);
  assert.strictEqual(G.visible(), true);
});

test('un assaut par entraînement avec exercice, 3 en réserve', () => {
  const w = world({ game: state({ assaults: { n: 0, at: T0 } }) });
  const G = w.open();
  w.train('tractions');
  w.train('dips', { gap: 5 * 60e3 });
  assert.strictEqual(G.assaults(), 1);
  w.train('echauffement');
  assert.strictEqual(G.assaults(), 1);
  w.train('echauffement');
  w.train('pompes', { gap: 5 * 60e3 });
  assert.strictEqual(G.assaults(), 2);
  for (let i = 0; i < 5; i++) w.train();
  assert.strictEqual(G.assaults(), 3);
});

test('dépenser réserve pleine laisse 2 ; compléter l’entraînement en cours ne rend rien', () => {
  const w = rich({ assaults: { n: 0, at: T0 } });
  const G = w.open();
  for (let i = 0; i < 5; i++) w.train();
  w.clock.t += 60e3;
  assert.strictEqual(G.startFight(), true);
  assert.strictEqual(G.assaults(), 2);
  w.train('dips', { gap: 5 * 60e3 });
  assert.strictEqual(G.assaults(), 2);
});

test('RF4 : vieil historique importé ou séance datée de demain : aucun assaut en plus', () => {
  const w = world({ game: state({ assaults: { n: 0, at: T0 } }) });
  const G = w.open();
  w.history.push(...oldWork());
  assert.strictEqual(G.assaults(), 0);
  w.history.push({ id: 'futur', date: T0 + 24 * H, exId: 'dips', sets: 3, dur: 60 });
  assert.strictEqual(G.assaults(), 0);
});

test('lancer un combat coûte un assaut et le carburant', () => {
  const w = rich();
  const G = w.open();
  assert.strictEqual(G.blockReason(), null);
  assert.strictEqual(G.startFight(), true);
  assert.strictEqual(G.assaults(), 2);
  assert.strictEqual(w.saved().spent.energy, 10);
  assert.strictEqual(G.pendingFight().bossId, 'caillou');
  assert.strictEqual(G.pendingFight().maxHp, 120);
});

test('raisons de refus, sans rien débiter', () => {
  const cases = [
    ['assault', { assaults: { n: 0, at: T0 } }],
    ['ship', { ships: {} }],
    ['fuel', { spent: { metal: 0, energy: 1e6, science: 0 } }],
  ];
  for (const [reason, o] of cases) {
    const w = rich(o);
    const G = w.open();
    const before = JSON.stringify(G.snapshot());
    assert.strictEqual(G.blockReason(), reason);
    assert.strictEqual(G.startFight(), false);
    assert.strictEqual(JSON.stringify(G.snapshot()), before);
    assert.strictEqual(G.pendingFight(), null);
  }
  const w = rich();
  const G = w.open();
  G.startFight();
  assert.strictEqual(G.blockReason(), 'pending');
  assert.strictEqual(G.startFight(), false);
  assert.strictEqual(G.assaults(), 2);
  const noEngine = world({ game: state(), history: oldWork(), engine: false }).open();
  assert.strictEqual(noEngine.blockReason(), 'engine');
  assert.strictEqual(noEngine.startFight(), false);
  assert.strictEqual(noEngine.pendingFight(), null);
});

test('un combat interrompu est repris à l’identique et reste hors de la sauvegarde publiée', () => {
  const w = rich();
  const G = w.open();
  G.startFight();
  G.submitRound([{ type: 'chasseur', action: 'tir' }], 1);
  const again = w.open();
  assert.deepStrictEqual(plain(again.pendingFight()), plain(G.pendingFight()));
  assert.strictEqual(again.pendingFight().round, 2);
  assert.ok(!JSON.stringify(again.snapshot()).includes('intent'));
});

test('RF1 : deux onglets, la manche déjà jouée n’est pas rejouée', () => {
  const w = rich();
  const a = w.open();
  a.startFight();
  const b = w.open();
  assert.ok(a.submitRound([{ type: 'chasseur', action: 'tir' }], 1));
  assert.strictEqual(b.submitRound([{ type: 'chasseur', action: 'tir' }], 1), null);
  assert.strictEqual(b.pendingFight().round, 2);
  assert.strictEqual(b.startFight(), false);
  assert.strictEqual(w.saved().spent.energy, 10);
});

test('onglet en retard : acheter ne réécrit pas un état périmé', () => {
  const w = rich();
  const a = w.open();
  const b = w.open();
  a.startFight();
  assert.strictEqual(b.startFight(), false);
  assert.strictEqual(w.saved().assaults.n, 2);
});

test('ordres illégaux : rien ne change', () => {
  const G = rich().open();
  G.startFight();
  assert.strictEqual(G.submitRound([{ type: 'amiral', action: 'tir' }], 1), null);
  assert.strictEqual(G.pendingFight().round, 1);
});

test('victoire : planète, score, déblocage, badges vérifiés', () => {
  const w = rich();
  const G = w.open();
  assert.strictEqual(G.canBuy('porteur'), false);
  G.startFight();
  const f = playOut(G);
  assert.strictEqual(f.status, 'won');
  const s = w.saved();
  assert.ok(s.planets.caillou);
  assert.strictEqual(s.scores.caillou, f.round);
  assert.strictEqual(s.battles.won, 1);
  assert.strictEqual(G.pendingFight(), null);
  assert.strictEqual(G.badgeStats()['boss-caillou'], 1);
  assert.strictEqual(G.badgeStats()['boss-rouille'], 0);
  assert.ok(w.checks > 0);
  assert.deepStrictEqual(plain(G.scoreLines(G.snapshot())), [{ name: 'Caillou-7', rounds: f.round }]);
});

test('un vaisseau se débloque avec son boss', () => {
  const G = rich({ planets: planets(2), buildings: { mine: [], centrale: [], labo: [], chantier: [1, 1, 1, 1, 1] } }).open();
  assert.strictEqual(G.canBuy('porteur'), true);
  assert.strictEqual(G.canBuy('bombardier'), false);
  assert.strictEqual(G.canBuy('amiral'), true);
});

test('défaite et abandon : planète non conquise, assaut non rendu', () => {
  const w = rich();
  const G = w.open();
  G.startFight();
  assert.strictEqual(playOut(G, false).status, 'lost');
  G.startFight();
  G.abandonFight();
  const s = w.saved();
  assert.deepStrictEqual(s.planets, {});
  assert.strictEqual(s.battles.lost, 2);
  assert.strictEqual(G.assaults(), 1);
  assert.strictEqual(G.pendingFight(), null);
});

test('après les 10 planètes : paliers de plus en plus forts', () => {
  const w = rich({ planets: planets(10), ships: { chasseur: 999 } });
  const G = w.open();
  assert.deepStrictEqual(plain(G.currentTarget()),
    { bossId: 'caillou', planetIndex: 0, name: 'Caillou-7 · palier 1', defense: 5750, fuel: 10, tier: 1 });
  G.startFight();
  const f = playOut(G);
  assert.strictEqual(f.status, 'won');
  assert.strictEqual(w.saved().tier, 1);
  assert.strictEqual(w.saved().tierScore, f.round);
  assert.deepStrictEqual(w.saved().planets, planets(10));
  assert.strictEqual(G.currentTarget().bossId, 'rouille');
  assert.strictEqual(G.currentTarget().defense, 6612);
  assert.deepStrictEqual(plain(G.scoreLines(G.snapshot())), [{ name: 'Palier 1', rounds: f.round }]);
});

test('RF2 : combat abîmé ou périmé ignoré, état nettoyé', () => {
  const w = rich();
  const G = w.open();
  for (const bad of ['{', '{"tier":0,"fight":{"v":1}}', '"x"', 'null']) {
    if (bad !== '{') {
      w.data.set('tt.fight', bad);
      assert.strictEqual(G.pendingFight(), null, bad);
    }
  }
  G.startFight();
  const stored = JSON.parse(w.data.get('tt.fight'));
  w.data.set('tt.game', JSON.stringify({ ...w.saved(), planets: planets(1) }));
  assert.strictEqual(w.open().pendingFight(), null);
  w.data.set('tt.game', JSON.stringify({ ...w.saved(), planets: {} }));
  w.data.set('tt.fight', JSON.stringify({ ...stored, tier: 4 }));
  assert.strictEqual(w.open().pendingFight(), null);

  const dirty = world({ game: state({ scores: { caillou: 'x', inconnu: 3, rouille: 99, ondine: 7 }, tier: -2, tierScore: 1.5,
    assaults: { n: 50, at: 'hier' }, ships: { chasseur: NaN, xwing: 4 } }) }).open();
  const s = dirty.snapshot();
  assert.deepStrictEqual(plain(s.scores), { ondine: 7 });
  assert.strictEqual(s.tier, 0);
  assert.strictEqual(s.tierScore, 0);
  assert.strictEqual(s.ships.chasseur, 0);
  assert.strictEqual(dirty.assaults(), 1);
});

test('reprendre une base sans assauts garde la réserve et abandonne le combat en cours', () => {
  const w = rich();
  const G = w.open();
  G.startFight();
  const file = state({ planets: planets(2), assaults: undefined });
  assert.strictEqual(G.restore(file, 'du fichier'), true);
  assert.strictEqual(G.assaults(), 2);
  assert.strictEqual(G.pendingFight(), null);
  assert.strictEqual(w.data.get('tt.fight'), 'null');
});

test('résumé publié : paliers et scores', () => {
  const G = world().open();
  const s = G.summary(state({ planets: planets(10), scores: { caillou: 6 }, tier: 3, tierScore: 8 }));
  assert.strictEqual(s.tier, 3);
  assert.strictEqual(s.tierScore, 8);
  assert.deepStrictEqual(plain(s.scores), { caillou: 6 });
});

test('scoreLines accepte des données incomplètes ou hostiles', () => {
  const G = world().open();
  for (const bad of [null, {}, { scores: null }, { scores: { caillou: '<img src=x>' }, tier: 'abc' }]) {
    assert.deepStrictEqual(plain(G.scoreLines(bad)), []);
  }
});

test('l’état publié maximal tient sous la limite de la base', () => {
  const d = [1, 2, 3, 4, 5].map(i => T0 + i);
  const max = state({ startedAt: T0, spent: { metal: 1e9, energy: 1e9, science: 1e9 },
    buildings: { mine: d, centrale: d, labo: d, chantier: d },
    ships: Object.fromEntries(['chasseur', 'corvette', 'croiseur', 'amiral', 'bombardier', 'porteur', 'ravitailleur'].map(t => [t, 999])),
    planets: planets(10), battles: { won: 1e6, lost: 1e6 }, scores: Object.fromEntries(IDS.map(id => [id, 10])), tier: 9999, tierScore: 10 });
  const G = world({ game: max }).open();
  assert.ok(JSON.stringify(G.snapshot()).length < 4000, String(JSON.stringify(G.snapshot()).length));
});

// Règle du 23 décembre 2026 : force doublée, HIIT partagé entre métal et énergie
const SWITCH = new Date(2026, 11, 23).getTime();
// Texte des gains du récap pour des séances [exId, date, séries] faites par une base vide
function recap(list, over = {}) {
  const w = world({ game: state({ startedAt: SWITCH - 48 * H, ...over }) });
  w.clock.t = SWITCH + 20 * H;
  list.forEach(([exId, date, sets], i) => w.history.push({ id: 's' + i, date, exId, sets, dur: 60 }));
  const G = w.open();
  return i => { const el = {}; G.renderRecap(el, 's' + i); return el.innerHTML.match(/<b>(.*?)<\/b>/)[1]; };
}

test('métal doublé et HIIT partagé, selon la date de la séance', () => {
  const r = recap([['tractions', SWITCH - 1, 3], ['hiit', SWITCH - 2, 10], ['tractions', SWITCH, 3], ['hiit', SWITCH + H, 10],
    ['lsit', SWITCH + 2 * H, 3], ['etir-dos', SWITCH + 3 * H, 1], ['echauffement', SWITCH + 4 * H, 17]]);
  assert.strictEqual(r(0), '+30 ⛏ Métal');
  assert.strictEqual(r(1), '+100 ⚡ Énergie');
  assert.strictEqual(r(2), '+60 ⛏ Métal');
  assert.strictEqual(r(3), '+50 ⛏ Métal · +50 ⚡ Énergie');
  assert.strictEqual(r(4), '+30 ⚡ Énergie');
  assert.strictEqual(r(5), '+10 🔬 Science');
  assert.strictEqual(r(6), '+30 🔬 Science');
});

test('plafonds du jour : métal 200 puis 400, énergie toujours 200', () => {
  const r = recap([['tractions', SWITCH - 5 * H, 30], ['tractions', SWITCH + H, 19], ['hiit', SWITCH + 2 * H, 10],
    ['lsit', SWITCH + 3 * H, 30], ['hiit', SWITCH + 4 * H, 10]]);
  assert.strictEqual(r(0), '+200 ⛏ Métal');
  assert.strictEqual(r(1), '+380 ⛏ Métal');
  assert.strictEqual(r(2), '+20 ⛏ Métal · +50 ⚡ Énergie');
  assert.strictEqual(r(3), '+150 ⚡ Énergie');
  assert.strictEqual(r(4), '⛏ Plafond du jour atteint · ⚡ Plafond du jour atteint');
});

test('HIIT : chaque part reçoit les bonus de sa ressource', () => {
  const t = SWITCH - 40 * H;
  const r = recap([['hiit', SWITCH + H, 10]], { buildings: { mine: [t, t], centrale: [t], labo: [], chantier: [] } });
  assert.strictEqual(r(0), '+60 ⛏ Métal · +55 ⚡ Énergie');
});

test('textes des ressources à partir du 23 décembre', () => {
  const w = rich();
  w.clock.t = SWITCH;
  const G = w.open();
  assert.strictEqual(G.resourceHint('tractions'), '⛏ Rapporte du métal · 20 par série');
  assert.strictEqual(G.resourceHint('lsit'), '⚡ Rapporte de l\'énergie · 10 par série');
  assert.strictEqual(G.resourceHint('hiit'), '⛏ 5 métal + ⚡ 5 énergie par exercice mené au bout');
  assert.strictEqual(G.resourceHint('echauffement'), '🔬 30 science par échauffement');
});

test('ressource rapportée par chaque exercice, seulement mode activé', () => {
  const G = rich().open();
  assert.strictEqual(G.resourceHint('tractions'), '⛏ Rapporte du métal · 10 par série');
  assert.strictEqual(G.resourceHint('lsit'), '⚡ Rapporte de l\'énergie · 10 par série');
  assert.strictEqual(G.resourceHint('etir-hanches'), '🔬 Rapporte de la science · 10 par série');
  assert.strictEqual(G.resourceHint('echauffement'), '🔬 30 science par échauffement');
  assert.strictEqual(G.resourceHint('hiit'), '⚡ Rapporte de l\'énergie · 10 par exercice mené au bout');
  assert.strictEqual(rich({ on: false }).open().resourceHint('tractions'), '');
});

test('onglet en retard : interrupteur, export et reprise n’effacent pas une victoire', () => {
  const w = rich();
  const stale = w.open();
  const G = w.open();
  G.startFight();
  playOut(G);
  assert.ok(stale.snapshot().planets.caillou, 'export à jour');
  stale.toggle();
  assert.ok(w.saved().planets.caillou, 'planète conservée');
  assert.strictEqual(w.saved().on, false);
  assert.strictEqual(w.saved().assaults.n, 2);
});

test('onglet en retard : une reprise part de l’état à jour', () => {
  const w = rich();
  const stale = w.open();
  const G = w.open();
  G.startFight();
  stale.restore(state({ planets: planets(2), assaults: undefined }), 'du fichier');
  assert.strictEqual(w.saved().assaults.n, 2);
});

test('réimporter un export ne rend pas les assauts dépensés', () => {
  const w = rich();
  const G = w.open();
  const backup = G.snapshot();
  for (let i = 0; i < 3; i++) { w.clock.t += 60e3; G.startFight(); G.abandonFight(); }
  assert.strictEqual(G.assaults(), 0);
  assert.strictEqual(G.restore(backup, 'du fichier'), true);
  assert.strictEqual(G.assaults(), 0);
});

test('un navigateur sans progression reprend la réserve de la base importée', () => {
  const w = world({ game: state({ ships: {}, assaults: { n: 1, at: T0 } }) });
  const G = w.open();
  assert.strictEqual(G.restore(state({ planets: planets(1), assaults: { n: 3, at: T0 - H } }), 'du compte'), true);
  assert.strictEqual(G.assaults(), 3);
});
