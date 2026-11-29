// Scénarios de tests/e2e.js. `seed` et `run` sont exécutés DANS la page : pas de variables extérieures.
'use strict';

// Base active avec 3 chasseurs, de l'énergie en réserve et 3 assauts
const base = (over = {}) => `() => {
  const now = Date.now(), H = 3600e3;
  const history = Array.from({ length: 12 }, (_, i) => ({ date: now - (200 + 24 * i) * H, exId: 'lsit', name: 'L-sit hang', sets: 20, reps: 100, best: 5, list: [5], dur: 60 }));
  const game = Object.assign({ v: 2, on: true, startedAt: now - 100 * H, spent: { metal: 0, energy: 0, science: 0 },
    buildings: { mine: [], centrale: [], labo: [], chantier: [] }, ships: { chasseur: 3 }, planets: {},
    battles: { won: 0, lost: 0 }, assaults: { n: 3, at: now }, scores: {}, tier: 0, tierScore: 0 }, ${JSON.stringify(over)});
  return { 'tt.history': history, 'tt.game': game };
}`;

// Quatre escadrilles et la combinaison Marteau débloquée
const BIG = { ships: { chasseur: 4, corvette: 2, croiseur: 1, porteur: 1 }, planets: { caillou: 1, rouille: 1 },
  buildings: { mine: [], centrale: [], labo: [], chantier: [1, 1, 1] } };

module.exports = [
  {
    name: 'combat-victoire', hash: '#/base', seed: base(),
    run: async ({ check, $, $$, text, click, stored }) => {
      check(text('#gTarget').includes('Golem de Caillou-7'), 'boss annoncé');
      check(text('#gTarget').includes('Assauts 3 / 3'), 'réserve affichée');
      check(text('.g-grid:last-of-type, #baseRoot').includes('Boss de Rouille'), 'porte-bouclier verrouillé par son boss');
      click('button[data-g="fight"]');
      check(text('#gTarget').includes('Manche 1 / 10'), 'combat affiché');
      check(stored('tt.game').assaults.n === 2, 'assaut dépensé');
      let rounds = 0;
      while (window.TTGame.pendingFight() && rounds++ < 10) {
        const f = window.TTGame.pendingFight();
        const threat = ['salve', 'barrage', 'nova'].includes(f.intent.kind);
        const sel = `button[data-c="order"][data-type="chasseur"][data-action="${threat ? 'esquive' : 'tir'}"]`;
        click(sel);
        check($(sel).getAttribute('aria-pressed') === 'true', `ordre sélectionné, manche ${f.round}`);
        click('button[data-c="validate"]');
      }
      check(text('#gTarget').includes('Victoire en'), 'compte rendu de victoire');
      check(text('#gTarget').includes('Marteau'), 'déblocage annoncé');
      check(!!stored('tt.game').planets.caillou, 'planète conquise');
      check(text('#gTarget').includes('Ferrailleur'), 'boss suivant');
      check(!!stored('tt.badges')['boss-caillou'], 'badge du boss');
    },
  },
  {
    name: 'combat-ordres', hash: '#/base', seed: base(BIG),
    run: async ({ check, $, $$, text, click }) => {
      click('button[data-g="fight"]');
      check($$('.c-squad').length === 4, '4 escadrilles');
      check($$('.c-orders i').length === 3, '3 pastilles');
      click('[data-c="order"][data-type="chasseur"][data-action="tir"]');
      click('[data-c="order"][data-type="corvette"][data-action="tir"]');
      click('[data-c="order"][data-type="croiseur"][data-action="charger"]');
      check($$('.c-orders i.used').length === 3, '3 ordres utilisés');
      check($('[data-c="order"][data-type="porteur"][data-action="tir"]').disabled, '4e ordre impossible');
      window.TTGame.render($('#baseRoot'));
      check($('[data-c="order"][data-type="croiseur"][data-action="charger"]').getAttribute('aria-pressed') === 'true', 'sélection gardée au redessin');
      click('[data-c="order"][data-type="chasseur"][data-action="tir"]');
      click('[data-c="order"][data-type="croiseur"][data-action="charger"]');
      check($$('.c-orders i.used').length === 1, 'ordres retirés');
      click('[data-c="combo"][data-id="marteau"]');
      check($$('.c-orders i.used').length === 2, 'la combinaison prend 2 ordres et remplace ceux de la paire');
      check($('[data-c="order"][data-type="corvette"][data-action="tir"]').getAttribute('aria-pressed') === 'false', 'ordre de la paire retiré');
      click('[data-c="validate"]');
      check(text('#gTarget').includes('Manche 2 / 10'), 'manche suivante');
      check(!!text('.c-last'), 'résumé de la manche');
      check($('[data-c="combo"][data-id="marteau"]').disabled && text('[data-c="combo"][data-id="marteau"]').includes('dans 3'), 'recharge');
      click('[data-c="validate"]');
      check(text('#gTarget').includes('Manche 3 / 10'), 'manche sans ordre après confirmation');
    },
  },
  {
    name: 'combat-reprise', hash: '#/base', seed: base(),
    run: async ({ check, text, click, step, reload, stored, sleep }) => {
      if (step === 0) {
        click('button[data-g="fight"]');
        click('[data-c="order"][data-type="chasseur"][data-action="tir"]');
        click('[data-c="validate"]');
        await reload();
      }
      check(text('#gTarget').includes('Manche 2 / 10'), 'repris à la manche 2');
      check(stored('tt.game').assaults.n === 2, 'un seul assaut dépensé');
      location.hash = '#/'; await sleep(100);
      check(text('#gameBanner').includes('Combat en cours'), 'bandeau');
      location.hash = '#/base'; await sleep(100);
      click('button[data-c="abandon"]');
      check(text('#gTarget').includes('Repoussé'), 'abandon');
      check(stored('tt.game').battles.lost === 1, 'défaite comptée');
    },
  },
  {
    name: 'sans-moteur', hash: '#/base', seed: base(), without: ['combat.js'],
    run: async ({ check, $, text }) => {
      check(text('#gTarget').includes('Combat indisponible'), 'message');
      check($('button[data-g="fight"]').disabled, 'bouton inactif');
      check(!!$('button[data-g="build"]'), 'la base reste utilisable');
    },
  },
  {
    name: 'sans-ecran', hash: '#/base', seed: base(), without: ['combat-ui.js'],
    run: async ({ check, $, text }) => {
      check(text('#gTarget').includes('Combat indisponible'), 'message');
      check($('button[data-g="fight"]').disabled, 'bouton inactif');
    },
  },
  {
    name: 'mode-eteint', hash: '#/base', seed: base({ on: false }),
    run: async ({ check, $ }) => {
      check($('#gameBanner').hidden, 'pas de bandeau');
      check($('#baseView').hidden && !$('#homeView').hidden, 'la base renvoie à l’accueil');
    },
  },
  {
    name: 'ressource-exercice', hash: '#/ex/dips', seed: base({ assaults: { n: 0, at: 1 } }),
    run: async ({ check, $, text, click, sleep }) => {
      check(!$('#exResource').hidden && text('#exResource') === '⛏ Rapporte du métal · 10 par série', 'ressource sur la page exercice');
      location.hash = '#/ex/lsit'; await sleep(100);
      check(text('#exResource').includes('énergie'), 'mise à jour d’un exercice à l’autre');
      click('#mainBtn'); await sleep(7000); click('#mainBtn'); await sleep(100);
      click('#finishBtn'); await sleep(100);
      check(text('#recapGame').includes('Assaut disponible'), 'assaut signalé dans le récap');
      check(!!$('#recapGame a[href="#/base"]'), 'lien vers la base');
      location.hash = '#/echauffement'; await sleep(100);
      check(!$('#warmResource').hidden && text('#warmResource') === '🔬 30 science par échauffement', 'échauffement');
    },
  },
  {
    name: 'ressource-eteint', hash: '#/ex/dips', seed: base({ on: false }),
    run: async ({ check, $, sleep }) => {
      check($('#exResource').hidden, 'rien sur l’exercice');
      location.hash = '#/echauffement'; await sleep(100);
      check($('#warmResource').hidden, 'rien sur l’échauffement');
    },
  },
  {
    name: 'badges-jamais-active', hash: '#/',
    run: async ({ check, text, sleep }) => {
      check(text('#badgeCount').endsWith('/ 124'), 'accueil');
      location.hash = '#/badges'; await sleep(100);
      check(text('#bgTotal') === '/ 124 débloqués', 'total inchangé : ' + text('#bgTotal'));
      check(!text('#bgGroups').includes('Base stellaire'), 'pas de section');
      check(!text('#bgNext').includes('boss'), 'pas dans les prochains objectifs');
    },
  },
  {
    name: 'badges-ancienne-base', hash: '#/badges', seed: base({ planets: { caillou: 1, rouille: 1 }, assaults: null }),
    run: async ({ check, text, stored }) => {
      const b = stored('tt.badges');
      check(!!b['boss-caillou'] && !!b['boss-rouille'] && !b['boss-ondine'], 'badges des planètes déjà conquises');
      check(text('#bgTotal') === '/ 134 débloqués', 'total : ' + text('#bgTotal'));
      check(text('#bgGroups').includes('Base stellaire'), 'section');
    },
  },
  {
    name: 'badges-mode-eteint', hash: '#/badges', seed: base({ on: false }),
    run: async ({ check, text }) => {
      check(text('#bgGroups').includes('Base stellaire'), 'section visible après activation');
    },
  },
  {
    name: 'badges-sans-jeu', hash: '#/badges', seed: base(), without: ['game.js'],
    run: async ({ check, text }) => {
      check(text('#bgTotal') === '/ 124 débloqués', 'total : ' + text('#bgTotal'));
      check(!text('#bgGroups').includes('Base stellaire'), 'pas de section');
    },
  },
  {
    name: 'capture-combat', shotOnly: true, height: 2300, hash: '#/base', seed: base(BIG),
    run: async ({ $, click }) => {
      click('button[data-g="fight"]');
      click('[data-c="order"][data-type="corvette"][data-action="proteger"]');
      click('[data-c="validate"]');
      click('[data-c="order"][data-type="chasseur"][data-action="tir"]');
    },
  },
  {
    name: 'capture-conquete', shotOnly: true, height: 2300, hash: '#/base', seed: base(BIG),
    run: async () => {},
  },
];
