// Scénarios de tests/e2e.js. `seed` et `run` sont exécutés DANS la page : pas de variables extérieures.
'use strict';

// Base active avec 3 chasseurs, de l'énergie en réserve et 3 assauts
const base = (over = {}) => `() => {
  const now = Date.now(), H = 3600e3;
  const history = Array.from({ length: 12 }, (_, i) => ({ date: now - (200 + 24 * i) * H, exId: 'lsit', name: 'L-sit hang', sets: 20, reps: 100, best: 5, list: [5], dur: 60 }));
  const game = Object.assign({ v: 2, on: true, startedAt: now - 100 * H, spent: { metal: 0, energy: 0, science: 0 },
    buildings: { mine: [], centrale: [], labo: [], chantier: [] }, ships: { chasseur: 3 }, planets: {},
    battles: { won: 0, lost: 0 }, assaults: { n: 3, at: now }, scores: {}, tier: 0, tierScore: 0 }, ${JSON.stringify(over)});
  return { 'tt.history': history, 'tt.game': game, 'tt.ui': { modes: { lsit: 'incr' } } };
}`;

// Quatre escadrilles et la combinaison Marteau débloquée
const BIG = { ships: { chasseur: 4, corvette: 2, croiseur: 1, porteur: 1 }, planets: { caillou: 1, rouille: 1 },
  buildings: { mine: [], centrale: [], labo: [], chantier: [1, 1, 1] } };

// Faux client Supabase (voir CLAUDE.md) : moi, deux ami·es, dont un empire aux données hostiles
const fakeServer = `
  window.TT_CONFIG = { supabaseUrl: 'https://faux.invalid', supabaseKey: 'x', supabaseJs: '' };
  window.__writes = [];
  const game = JSON.parse(localStorage.getItem('tt.game'));
  const row = (user_id, pseudo) => ({ user_id, pseudo, avatar: '🙂', workouts: 1, sets: 3, points: 13 });
  const players = [row('me', 'Moi'), row('ami', 'Alex'), row('pirate', 'Zed'), row('vieux', 'Noa')];
  const db = {
    profiles: [{ id: 'me', pseudo: 'Moi', avatar: '🙂' }],
    workouts: [], user_badges: [], activity_feed: [], leaderboard_week: players, leaderboard_total: players,
    empires: [
      // Mon empire publié avant le score : tout est identique sauf les scores
      { user_id: 'me', state: { ...game, scores: {} }, base_level: 0, fleet_power: 30, planets: 1, hidden: false },
      { user_id: 'ami', base_level: 2, fleet_power: 90, planets: 10, hidden: false, tier: 3, tierScore: 8, scores: { caillou: 6, nexus: 9 } },
      { user_id: 'pirate', base_level: 1, fleet_power: 10, planets: 2, hidden: false, tier: 'abc', tierScore: '<img src=x>', scores: { caillou: '<img src=x onerror=alert(1)>' } },
      { user_id: 'vieux', base_level: 1, fleet_power: 10, planets: 1, hidden: false },
    ],
  };
  window.supabase = { createClient: () => ({
    auth: { onAuthStateChange: cb => cb('INITIAL_SESSION', { user: { id: 'me', email: 'a@b.invalid' } }), signOut: async () => ({}) },
    from(table) {
      let rows = db[table] || [], single = false;
      const q = {
        select: () => q, order: () => q, range: () => q, is: () => q, in: () => q,
        eq: (col, v) => { rows = rows.filter(r => !(col in r) || r[col] === v); return q; },
        maybeSingle: () => { single = true; return q; },
        upsert: data => { window.__writes.push({ table, op: 'upsert', data }); return q; },
        update: data => { window.__writes.push({ table, op: 'update', data }); return q; },
        then: (ok, ko) => Promise.resolve({ data: single ? rows[0] || null : rows, error: null }).then(ok, ko),
      };
      return q;
    },
  }) };
`;
const social = { seed: base({ planets: { caillou: 1 }, scores: { caillou: 5 } }), before: fakeServer, without: ['config.js'] };

// Séance du jour : exercices rapides (1 rep ou 1 s), avec un réglage perso de 5 séries
const guided = (over = {}) => `() => Object.assign({
  'tt.exercises': ['tractions', 'pompes', 'squats', 'planche', 'australiennes'].map(id => ({ id, start: 1, inc: 0, sets: 5, rest: 1, prep: 1 })),
}, ${JSON.stringify(over)})`;

// Fausse vidéo pilotée par le test : __films = films joués, __seek(t), __end()
const fakeVideo = `
  window.__films = [];
  { let now = 0, cur = null;
    const P = HTMLMediaElement.prototype, def = (k, d) => Object.defineProperty(P, k, { configurable: true, ...d });
    def('src', { set(v) { this._film = v.split('/').pop().replace('.mp4', ''); }, get() { return this._film || ''; } });
    def('readyState', { get: () => 4 });
    def('error', { get: () => null });
    def('currentTime', { get: () => (now += .0001) });
    P.play = function () { now = 0; cur = this; __films.push(this._film); return Promise.resolve(); };
    P.pause = P.load = () => {};
    window.__seek = t => { now = t; };
    window.__end = () => cur.dispatchEvent(new Event('ended')); }
`;

// HIIT accéléré : 1 s de pause et 1 s d'effort (posé avant le chargement de hiit.js)
const fastHiit = `
  let hiit;
  Object.defineProperty(window, 'TTHiit', { get: () => hiit, set: v => { hiit = { ...v, REST: 1, MOVES: v.MOVES.map(m => ({ ...m, sec: 1 })) }; } });
`;

module.exports = [
  {
    name: 'base-vivante', hash: '#/base',
    seed: base({ buildings: { mine: [1], centrale: [1, 1, 1], labo: [1], chantier: [1] } }).replace(/exId: 'lsit', name: 'L-sit hang'/, "exId: 'tractions', name: 'Tractions'"),
    run: async ({ check, $, $$, click }) => {
      check($$('.g-scene .g-twinkle').length === 3, 'étoiles qui scintillent');
      check(!!$('.g-scene .g-shoot') && !!$('.g-scene .g-drift'), 'étoile filante et planète lointaine');
      check($$('.g-scene .g-patrol').length === 3, 'chasseurs en patrouille');
      check(!!$('.g-scene .g-rotor') && !!$('.g-scene .g-smoke'), 'mine : rotor et fumée');
      check($$('.g-scene .g-smoke[fill="#c9d1e0"]').length === 4, 'centrale : vapeur sur les deux tours');
      check(!!$('.g-scene .g-dome') && !!$('.g-scene .g-weld') && !!$('.g-scene .g-rover'), 'dôme, soudure, navette');
      check(!$('.g-scene .g-pop'), 'pas de réaction sans action');
      const b = $$('button[data-g="build"]').find(x => !x.disabled);
      check(!!b, 'un bâtiment est achetable');
      click(`button[data-g="build"][data-id="${b.dataset.id}"]`);
      check(!!$('.g-scene .g-pop') && !!$('.g-scene .g-shock'), 'bâtiment amélioré : flash et onde');
      window.TTGame.render($('#baseRoot'));
      check(!$('.g-scene .g-pop'), 'la réaction ne rejoue pas');
    },
  },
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
      const perSet = Date.now() < new Date(2026, 11, 23).getTime() ? 10 : 20;
      check(!$('#exResource').hidden && text('#exResource') === `⛏ Rapporte du métal · ${perSet} par série`, 'ressource sur la page exercice');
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
    name: 'fin-saisie-libre', hash: '#/ex/pompes',
    seed: `() => ({ 'tt.exercises': [{ id: 'pompes', start: 6, inc: 0, sets: 0, rest: 1 }] })`,
    run: async ({ check, $, text, click, sleep, stored }) => {
      const set = v => { $('#endCount').value = v; };
      const submit = () => $('#endPanel').requestSubmit();
      // Aucune série validée : « Ne pas compter » n'enregistre rien
      click('#finishBtn'); await sleep(100);
      check(!$('#endPanel').hidden && $('#actions').hidden, 'la question remplace les boutons');
      check($('#endCount').value === '', 'rien de pré-rempli');
      click('#mainBtn'); await sleep(100);
      check($('#stairs').children.length === 0 || text('#liveTotal') === '0', 'bouton principal bloqué');
      click('#endSkipBtn'); await sleep(100);
      check($('#recap').hidden && !$('#actions').hidden, 'rien enregistré, on reste sur la séance');
      check(!(stored('tt.history') || []).length, 'historique vide');
      // Annuler puis une série validée, puis 4 saisies à la fin
      click('#finishBtn'); await sleep(100); click('#endCancelBtn'); await sleep(100);
      check($('#endPanel').hidden && !$('#actions').hidden, 'annuler revient à la séance');
      click('#mainBtn'); await sleep(1500);
      click('#finishBtn'); await sleep(100);
      set('4'); submit(); await sleep(200);
      check(!$('#recap').hidden, 'récap affiché');
      const h = stored('tt.history')[0];
      check(h.list.join() === '6,4' && h.reps === 10, 'séries enregistrées : ' + h.list);
      // Nouvelle séance : 1 série validée puis « 0 » à la fin → seule la série validée compte
      click('#newSession'); await sleep(100);
      click('#mainBtn'); await sleep(1500);
      click('#finishBtn'); await sleep(100);
      set('0'); submit(); await sleep(200);
      check(stored('tt.history')[0].list.join() === '6', '0 = série non comptée');
    },
  },
  {
    name: 'mode-serie-incremental', hash: '#/ex/tractions', seed: base(),
    run: async ({ check, $, text, click, sleep, stored }) => {
      check(!$('#modeCard').hidden && $('#sessionCard').hidden, 'la question est posée');
      check(text('#modeSerieEx').startsWith('1, 1, 1') && text('#modeIncrEx').startsWith('1, 2, 3'), 'exemples tirés des réglages');
      click('#mainBtn'); await sleep(100);
      check(!$('#modeCard').hidden, 'le bouton principal est bloqué');
      click('#modeCard [data-mode=serie]'); await sleep(100);
      check($('#modeCard').hidden && !$('#sessionCard').hidden, 'séance affichée après le choix');
      click('#mainBtn'); await sleep(100);
      check(text('#goNum') === '1', 'série 2 constante : ' + text('#goNum'));
      check(stored('tt.ui').modes.tractions === 'serie', 'mode mémorisé');
      location.hash = '#/'; await sleep(100); location.hash = '#/ex/tractions'; await sleep(100);
      check($('#modeCard').hidden, 'pas redemandé');
      location.hash = '#/ex/pompes'; await sleep(100);
      check($('#modeCard').hidden && $('#modeLine').hidden, 'inc = 0 : aucune question');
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
    name: 'historique-replie', hash: '#/', seed: base(),
    run: async ({ check, $, text, sleep, stored }) => {
      const det = $('#history details.hist-older');
      check(!!det && !det.open, 'sessions plus anciennes repliées');
      check(document.querySelectorAll('#history > .hist-sessions > .hist-session').length === 1, 'un seul entraînement visible');
      check(text('#history .hist-older summary') === '7 sessions plus anciennes', 'résumé : ' + text('#history .hist-older summary'));
      det.open = true; await sleep(100);
      check(stored('tt.ui').histOpen === true, 'ouverture mémorisée');
      location.hash = '#/badges'; await sleep(100); location.hash = '#/'; await sleep(100);
      check($('#history details.hist-older').open, 'reste ouvert après un nouveau rendu');
    },
  },
  {
    name: 'badges-jamais-active', hash: '#/',
    run: async ({ check, text, sleep }) => {
      check(text('#badgeCount').endsWith('/ 301'), 'accueil');
      location.hash = '#/badges'; await sleep(100);
      check(text('#bgTotal') === '/ 301 débloqués', 'total inchangé : ' + text('#bgTotal'));
      check(!text('#bgGroups').includes('Base stellaire'), 'pas de section');
      check(!text('#bgNext').includes('boss'), 'pas dans les prochains objectifs');
    },
  },
  {
    name: 'badges-ancienne-base', hash: '#/badges', seed: base({ planets: { caillou: 1, rouille: 1 }, assaults: null }),
    run: async ({ check, text, stored }) => {
      const b = stored('tt.badges');
      check(!!b['boss-caillou'] && !!b['boss-rouille'] && !b['boss-ondine'], 'badges des planètes déjà conquises');
      check(text('#bgTotal') === '/ 311 débloqués', 'total : ' + text('#bgTotal'));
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
      check(text('#bgTotal') === '/ 301 débloqués', 'total : ' + text('#bgTotal'));
      check(!text('#bgGroups').includes('Base stellaire'), 'pas de section');
    },
  },
  {
    name: 'amis-scores', hash: '#/amis', ...social,
    run: async ({ check, $, $$, text, click, sleep }) => {
      await sleep(500);
      check(text('#friendsRoot').includes('Palier'), 'colonne Palier');
      const line = id => $$('#friendsRoot table.empires tr[data-tt-user="' + id + '"] td').map(t => t.textContent);
      check(line('ami')[4] === '3', 'palier de l’ami : ' + line('ami'));
      check(line('pirate')[4] === '–' && line('vieux')[4] === '–', 'valeurs absentes ou invalides');
      check($$('#friendsRoot table.empires tr[data-tt-user]')[0].dataset.ttUser === 'ami', 'tri');
      click('table.empires tr[data-tt-user="ami"]'); await sleep(300);
      check(text('#friendDialog').includes('Caillou-7 · 6 manches') && text('#friendDialog').includes('Palier 3 · 8 manches'), 'scores dans la fiche');
      $('#friendDialog').close();
      click('table.empires tr[data-tt-user="pirate"]'); await sleep(300);
      check(!text('#friendDialog').includes('manches'), 'scores hostiles ignorés');
      check(!$('img'), 'aucune balise injectée');
      $('#friendDialog').close();
      click('table.empires tr[data-tt-user="vieux"]'); await sleep(300);
      check(text('#friendDialog').includes('Empire'), 'empire sans scores affiché');
    },
  },
  {
    name: 'amis-publication', hash: '#/base', ...social,
    run: async ({ check, text, click, sleep }) => {
      await sleep(500);
      check(text('[data-tt-act="empire-send"]').includes('Mettre à jour'), 'un nouveau score propose la mise à jour');
      click('[data-tt-act="empire-send"]'); await sleep(300);
      const w = window.__writes.find(x => x.table === 'empires' && x.op === 'upsert');
      check(w && w.data.state.scores.caillou === 5 && !JSON.stringify(w.data).includes('intent'), 'empire publié avec ses scores');
      check(window.__writes.some(x => x.table === 'user_badges' && x.data.some(b => b.badge_id === 'boss-caillou')), 'badges envoyés');
      check(text('#baseRoot').includes('Empire publié'), 'état à jour');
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
  {
    // Planche contact : la 3e position de chaque nouvelle démonstration (vérifier les poses à l'œil)
    name: 'capture-demos', shotOnly: true, height: 2200, hash: '#/', seed: () => ({}),
    run: async () => {
      const ids = ['australiennes', 'fentes', 'bulgare', 'climbers', 'superman', 'diamant', 'declinees', 'burpees', 'lateral', 'etir-cou', 'etir-pecs',
        'etir-triceps', 'etir-poignets', 'etir-dos', 'etir-torsion', 'etir-quads', 'etir-mollets', 'etir-pigeon', 'etir-papillon',
        'ours', 'crabe', 'flamant', 'chenille', 'grenouille', 'fusee', 'etoile'];
      const F = window.TTFigures, D = window.TTDemos;
      document.body.innerHTML = '<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;padding:6px;background:#111;color:#eee;font:11px sans-serif">' +
        ids.map(id => D[id].steps.map((st, i) => `<div style="text-align:center">${F.svg(st.pose, { props: D[id].props })}${id} ${i + 1}</div>`).join('')).join('') + '</div>';
    },
  },
  {
    name: 'capture-accueil', shotOnly: true, height: 1100, hash: '#/', seed: () => ({}),
    before: "localStorage.setItem('tt.ui', JSON.stringify({ groups: { force: false, stretch: false } }));",
    run: async () => {},
  },
  {
    name: 'capture-historique', shotOnly: true, height: 1500, hash: '#/', seed: base(),
    before: "localStorage.setItem('tt.ui', JSON.stringify({ groups: { force: true } }));",
    run: async () => {},
  },
  {
    name: 'badges-noms-uniques', hash: '#/badges', seed: () => ({}),
    run: async ({ check, $$ }) => {
      const names = $$('#bgGroups .badge b').map(b => b.textContent.trim());
      const dup = names.filter((n, i) => names.indexOf(n) !== i);
      check(names.length === 301, 'badges affichés : ' + names.length);
      check(!dup.length, 'noms en double : ' + dup.join(', '));
    },
  },
  {
    name: 'accueil-groupes', hash: '#/', seed: () => ({}),
    run: async ({ check, $, $$, text, click, sleep, stored }) => {
      check($$('details.ex-section').length === 4, '4 groupes');
      check($('details[data-group=force]').open && !$('details[data-group=floor]').open, 'Force ouvert, le reste replié');
      check($$('.ex-card').length === 40, '40 exercices : ' + $$('.ex-card').length);
      check(!$('.ex-card .mini') && !$('.ex-card .ex-badges'), 'cartes compactes');
      click('details[data-group=floor] summary'); await sleep(100);
      check($('details[data-group=floor]').open && stored('tt.ui').groups.floor === false, 'ouverture mémorisée');
      click('details[data-group=force] summary'); await sleep(100);
      check(stored('tt.ui').groups.force === true, 'repli mémorisé');
      location.hash = '#/ex/pompes'; await sleep(100);
      check(!!$('#exStats .mini') && text('#exStats').includes('meilleure série'), 'stats sur la page exercice');
    },
  },
  {
    name: 'exercices-enfant-textes', hash: '#/ex/ours', seed: () => ({}),
    run: async ({ check, text, sleep }) => {
      for (const id of ['ours', 'crabe', 'flamant']) {
        location.hash = '#/ex/' + id; await sleep(60);
        check(!/suspend|barre/i.test(text('#sessionCard')), 'ni barre ni suspension : ' + id);
      }
    },
  },
  {
    name: 'mode-enfant', hash: '#/',
    seed: () => ({ 'tt.ui': { groups: { floor: false }, modes: { tractions: 'serie' } } }),
    run: async ({ check, $, $$, click, sleep, stored }) => {
      const banners = () => ['#trainCard'].map(s => getComputedStyle($(s)).display !== 'none');
      check($('#kidToggle').getAttribute('aria-checked') === 'false' && $$('.ex-card').length === 40, 'éteint par défaut');
      click('#kidToggle'); await sleep(100);
      check($('#kidToggle').getAttribute('aria-checked') === 'true', 'allumé');
      check($$('.ex-card').length === 15 && !$$('details.ex-section').length, '15 cartes sans groupes : ' + $$('.ex-card').length);
      check(banners().every(v => !v), 'bandeaux guidés masqués');
      const ui = stored('tt.ui');
      check(ui.kids === true && ui.groups.floor === false && ui.modes.tractions === 'serie', 'choix mémorisé, le reste conservé');
      click('#kidToggle'); await sleep(100);
      check($$('.ex-card').length === 40 && $('details[data-group=floor]').open && stored('tt.ui').kids === false, 'éteint : accueil habituel');
      check(banners().every(v => v), 'bandeaux revenus');
    },
  },
  {
    name: 'mode-enfant-memorise', hash: '#/', seed: () => ({ 'tt.ui': { kids: true } }),
    run: async ({ check, $, $$ }) => {
      check($('#kidToggle').getAttribute('aria-checked') === 'true' && $$('.ex-card').length === 15, 'repris au chargement');
    },
  },
  {
    name: 'demos-nouveaux-exercices', hash: '#/', seed: () => ({}),
    run: async ({ check, $, sleep }) => {
      const ids = ['australiennes', 'fentes', 'bulgare', 'climbers', 'superman', 'diamant', 'declinees', 'burpees', 'lateral', 'etir-cou', 'etir-pecs',
        'etir-triceps', 'etir-poignets', 'etir-dos', 'etir-torsion', 'etir-quads', 'etir-mollets', 'etir-pigeon', 'etir-papillon',
        'ours', 'crabe', 'flamant', 'chenille', 'grenouille', 'fusee', 'etoile'];
      for (const id of ids) {
        location.hash = '#/ex/' + id; await sleep(60);
        check(!$('#exDemo').hidden && !!$('#exDemo svg'), 'démonstration : ' + id);
      }
    },
  },
  {
    name: 'etirement-tenue-unique', hash: '#/ex/etir-cou',
    seed: () => ({ 'tt.exercises': [{ id: 'etir-cou', start: 1, inc: 0, sets: 2, rest: 1, prep: 1 }] }),
    run: async ({ check, $, text, click, sleep, stored }) => {
      check(text('body').includes('Série 1 / 2'), 'deux séries prévues : un côté chacun');
      click('#mainBtn'); await sleep(3500);   // préparation, tenue, pause
      click('#mainBtn'); await sleep(3500);   // deuxième côté : la séance s'arrête seule
      const h = stored('tt.history') || [];
      check(h.length === 1 && h[0].exId === 'etir-cou' && h[0].sets === 2, 'une séance de 2 séries enregistrée');
      check(!$('#recap').hidden, 'récap affiché sans « Fin de l\'exercice »');
    },
  },
  {
    name: 'etirement-ancien-reglage-libre', hash: '#/ex/etir-epaules',
    seed: () => ({ 'tt.exercises': [{ id: 'etir-epaules', start: 30, inc: 0, sets: 0, rest: 15, prep: 5 }] }),
    run: async ({ check, text }) => {
      check(text('body').includes('Série 1 / 1'), 'un ancien « libre » (0) redevient une tenue unique');
    },
  },
  {
    name: 'routine-etirements', hash: '#/',
    seed: () => ({ 'tt.exercises': [{ id: 'etir-epaules', start: 1, inc: 0, sets: 1, rest: 15, prep: 5 }, { id: 'etir-hanches', start: 1, inc: 0, sets: 2, rest: 15, prep: 5 }] }),
    run: async ({ check, $, $$, text, click, sleep, stored }) => {
      check(!$('#stretchBanner').hidden && text('#stretchBannerInfo').startsWith('5 étirements'), 'bandeau d\'accueil : ' + text('#stretchBannerInfo'));
      click('#stretchBanner'); await sleep(100);
      check(location.hash === '#/etirements' && text('#warmTitle') === 'Étirements guidés', 'page de la routine');
      check($$('#warmList li b').map(b => b.textContent.replace(/^\d+\. (Étirement )?/, '')).join(' | ') === 'épaules | hanches · 1er côté | hanches · 2e côté | fessiers (pigeon) · 1er côté | fessiers (pigeon) · 2e côté | poignets | dos (posture de l\'enfant)', 'les 7 tenues dans l\'ordre : ' + text('#warmList'));
      click('#warmStart'); await sleep(14500);   // épaules (5 + 1 s), hanches 1er côté (5 + 1 s), 2e côté en préparation
      click('#warmStop'); await sleep(100);
      const h = stored('tt.history') || [];
      check(h.length === 2 && h[0].exId === 'etir-hanches' && h[1].exId === 'etir-epaules', 'une séance par étirement : ' + h.map(x => x.exId));
      check(h[0].sets === 1 && h[0].list[0] === 1, 'durée tenue enregistrée');
      check(!$('#warmRecap').hidden && text('#warmRecapKicker') === 'Étirements terminés', 'récap');
      check(text('#warmStreak').includes('🔥'), 'compte pour la série');
    },
  },
  {
    name: 'hiit-complet', hash: '#/', seed: () => ({}), before: fastHiit,
    run: async ({ check, $, $$, text, click, sleep, stored }) => {
      check(!$('#hiitBanner').hidden && !$('#hiitBanner').classList.contains('next'), 'ligne d\'accueil');
      click('#hiitBanner'); await sleep(100);
      check(location.hash === '#/hiit' && text('#warmTitle') === 'HIIT 10 min', 'page');
      check($$('#warmList li').length === 10, '10 exercices');
      click('#warmStart'); await sleep(300);
      check(text('#warmName') === 'Burpees' && text('#warmStep') === 'Exercice 1 / 10', 'premier exercice');
      check($('#warmStage').dataset.phase === 'prep' && text('#warmTip').includes('Plus facile'), 'préparation et version facile');
      await sleep(2200);
      check($('#warmStage').dataset.phase === 'rest' && text('#warmPhase') === 'Récupère', 'pause : ' + text('#warmPhase'));
      await sleep(8600);                         // 5 exercices au bout (2 s chacun)
      click('#warmStop'); await sleep(100);
      const h = stored('tt.history') || [];
      check(h.length === 1 && h[0].exId === 'hiit' && h[0].sets === 5 && h[0].reps === 0, 'une seule séance : ' + JSON.stringify(h));
      check(text('#warmRecapKicker') === 'HIIT terminé' && text('#warmSumLabel') === 'exercices faits', 'récap');
      check(text('#warmStreak').includes('🔥 1'), 'compte pour la flamme : ' + text('#warmStreak'));
      check(!$('#warmStretch').hidden, 'étirements proposés');
      const b = stored('tt.badges');
      check(b.hiit1 && !b.hiit10, 'premier badge');
      location.hash = '#/'; await sleep(100);
      check($('#planBanner').classList.contains('done') && $('#hiitBanner').classList.contains('done'), 'séance du jour cochée');
      check($('#stretchBanner').classList.contains('next'), 'étirements ensuite');
      check(text('#history').includes('⚡ HIIT 10 min') && text('#history').includes('5 séries'), 'historique');
      check($('#recents').hidden, 'pas dans les exercices récents');
      location.hash = '#/badges'; await sleep(100);
      check(text('#bgGroups').includes('HIIT 10 min') && text('#bgGroups').includes('Coup de jus'), 'section des badges');
    },
  },
  {
    name: 'hiit-trop-court', hash: '#/hiit', seed: () => ({}), before: fastHiit,
    run: async ({ check, $, text, click, sleep, stored }) => {
      click('#warmStart'); await sleep(8900);    // 4 exercices au bout
      click('#warmStop'); await sleep(100);
      check(text('#warmSumMoves') === '4 / 10', '4 exercices : ' + text('#warmSumMoves'));
      check(!(stored('tt.history') || []).length && text('#warmRecapMsg') === 'Pas enregistré', 'rien d\'enregistré');
      check($('#warmStretch').hidden && text('#warmStreak').includes('5 exercices'), 'explication');
    },
  },
  {
    // Un ancien historique et un HIIT déjà enregistré : lisibles même sans hiit.js, sans gonfler les exercices
    name: 'hiit-sans-fichier', hash: '#/', without: ['hiit.js'],
    seed: () => {
      const t = Date.now();
      return { 'tt.history': [{ date: t - 6e5, exId: 'hiit', name: 'HIIT 10 min', sets: 10, reps: 0, best: 0, list: [], dur: 600 },
        { date: t - 40 * 864e5, name: 'Tractions', sets: 3, reps: 6 }] };
    },
    run: async ({ check, $, text, sleep }) => {
      check($('#hiitBanner').hidden && !$('#warmBanner').hidden, 'ligne masquée');
      check(text('#history').includes('HIIT 10 min') && text('#history').includes('Tractions'), 'historique intact');
      location.hash = '#/hiit'; await sleep(100);
      check(!$('#homeView').hidden, 'adresse renvoyée à l\'accueil');
      location.hash = '#/ex/tractions'; await sleep(100);
      check(text('#exStats').includes('6'), 'total des tractions inchangé : ' + text('#exStats'));
    },
  },
  {
    name: 'capture-hiit', shotOnly: true, height: 2200, hash: '#/hiit', seed: () => ({}),
    run: async () => {},
  },
  {
    name: 'capture-etirements', shotOnly: true, height: 900, hash: '#/etirements', seed: () => ({}),
    run: async () => {},
  },
  {
    name: 'echauffement-unique', hash: '#/', seed: () => ({}),
    run: async ({ check, $, $$, text, click, sleep }) => {
      check(!$('#warmBanner').hidden && !$('#caliBanner') && !$('#warmSplit'), 'un seul bouton d’échauffement');
      check(text('#warmBannerInfo').includes('6:20'), 'durée sur l’accueil : ' + text('#warmBannerInfo'));
      click('#warmBanner'); await sleep(100);
      check(location.hash === '#/echauffement' && text('#warmTitle') === 'Échauffement', 'page');
      check($$('#warmList li').length === 17, '17 mouvements : ' + $$('#warmList li').length);
      check(text('#warmIntroText').includes('6:20') && text('#warmIntroText').includes('14 mouvements'), 'durée et minimum : ' + text('#warmIntroText'));
      click('#warmStart'); await sleep(1000);
      check(text('#warmName') === 'Ouvertures de mains' && text('#warmStep') === 'Mouvement 1 / 17', 'premier mouvement');
      location.hash = '#/'; await sleep(100); // confirm() est accepté par le harnais (tests/e2e.js)
      location.hash = '#/echauffement-calisthenie'; await sleep(200);
      check(location.hash === '#/echauffement' && $$('#warmList li').length === 17, 'ancienne adresse redirigée : ' + location.hash);
    },
  },
  {
    name: 'capture-echauffement', shotOnly: true, height: 3600, hash: '#/echauffement', seed: () => ({}),
    run: async () => {},
  },
  {
    name: 'accueil-parcours', hash: '#/', seed: () => ({}),
    run: async ({ check, $, $$, text, step, reload }) => {
      const nexts = () => $$('#trainCard .train-step.next').map(b => b.id);
      const today = (exId, min = 0) => ({ date: Date.now() - min * 60e3, exId, name: exId, sets: 1, reps: exId === 'echauffement' ? 0 : 5,
        best: exId === 'echauffement' ? 0 : 5, list: exId === 'echauffement' ? [] : [5], dur: 60 });
      const set = h => { localStorage.setItem('tt.history', JSON.stringify(h)); return reload(); };
      if (step === 0) {
        check(!$('#trainCard').hidden && $$('#trainCard .train-step').length === 4 && text('#hiitBanner .num') === 'ou', 'carte avec 3 étapes et le HIIT en alternative');
        check($('#recents').hidden, 'pas de récents sans historique');
        check(nexts().join() === 'warmBanner', 'rien fait : échauffement proposé : ' + nexts());
        check(text('#warmBannerInfo').includes('6:20') && text('#stretchBannerInfo').includes('4:05'), 'durées');
        check($('#warmBanner').getBoundingClientRect().top < $('#planBanner').getBoundingClientRect().top, 'échauffement au-dessus de la séance');
        return set([today('echauffement')]);
      }
      if (step === 1) {
        check(nexts().join() === 'planBanner' && $('#warmBanner').classList.contains('done'), 'échauffement fait : séance proposée : ' + nexts());
        return set([today('tractions')]);
      }
      if (step === 2) {
        check(nexts().join() === 'stretchBanner' && !$('#warmBanner').classList.contains('done'), 'séance sans échauffement : étirements proposés : ' + nexts());
        return set([today('etir-epaules')]);
      }
      if (step === 3) {
        check(nexts().join() === 'warmBanner', 'étirement seul (matin) : repli sur l’échauffement : ' + nexts());
        return set([today('etir-epaules'), today('tractions', 30), today('echauffement', 60)]);
      }
      check(!nexts().length && !$('#trainDone').hidden, 'tout fait : journée complète');
    },
  },
  {
    name: 'accueil-parcours-sans-echauffement', hash: '#/', seed: () => ({}), without: ['warmup.js'],
    run: async ({ check, $, $$ }) => {
      check($('#warmBanner').hidden && !$('#planBanner').hidden, 'ligne échauffement masquée');
      check($$('#trainCard .train-step.next').map(b => b.id).join() === 'planBanner', 'séance proposée');
    },
  },
  {
    name: 'accueil-recents', hash: '#/',
    seed: () => {
      const t = Date.now(), e = (exId, h) => ({ date: t - h * 3600e3, exId, name: exId, sets: 1, reps: 5, best: 5, list: [5], dur: 60 });
      return { 'tt.history': [e('pompes', 1), { ...e('echauffement', 2), reps: 0, best: 0, list: [] }, e('tractions', 3), e('pompes', 4), e('deadhang', 5), e('etir-cou', 6), e('squats', 7)] };
    },
    run: async ({ check, $, $$, click, sleep }) => {
      const chips = $$('#recents [data-ex]').map(b => b.dataset.ex);
      check(!$('#recents').hidden && chips.join() === 'pompes,tractions,deadhang,etir-cou', 'les 4 plus récents, distincts, sans échauffement : ' + chips);
      check($('#recents [data-ex]').textContent.includes('Pompes'), 'nom affiché');
      check($('#recents').getBoundingClientRect().top > $('#planBanner').getBoundingClientRect().top &&
        $('#recents').getBoundingClientRect().top < $('#stretchBanner').getBoundingClientRect().top, 'sous la séance du jour');
      click('#recents [data-ex="tractions"]'); await sleep(100);
      check(location.hash === '#/ex/tractions', 'un clic ouvre l’exercice');
    },
  },
  {
    name: 'recap-etirements', hash: '#/ex/tractions',
    seed: () => ({
      'tt.exercises': [{ id: 'tractions', start: 1, inc: 0, sets: 1, rest: 1 }, { id: 'etir-epaules', start: 1, inc: 0, sets: 1, rest: 15, prep: 1 }],
      'tt.ui': { modes: { tractions: 'serie' } },
    }),
    run: async ({ check, $, text, click, sleep }) => {
      click('#mainBtn'); await sleep(200); // 1 série prévue : la séance se termine seule
      check(!$('#recap').hidden, 'récap affiché');
      check(!$('#recapStretch').hidden && text('#recapStretch').includes('Étirements guidés'), 'étirements proposés');
      click('#recapStretch'); await sleep(100);
      check(location.hash === '#/etirements', 'ouvre la routine d’étirements');
      location.hash = '#/ex/etir-epaules'; await sleep(200);
      click('#mainBtn'); await sleep(3000); // préparation 1 s, tenue 1 s
      check(!$('#recap').hidden, 'récap de l’étirement');
      check($('#recapStretch').hidden, 'pas proposé après un étirement');
    },
  },
  {
    name: 'accueil-parcours-reprise', hash: '#/seance', seed: guided(),
    run: async ({ check, $$, text, click, sleep }) => {
      click('#planStart'); await sleep(100);
      click('#mainBtn'); await sleep(100);           // une série de la séance du jour, sans échauffement
      location.hash = '#/'; await sleep(200);        // on quitte en pleine séance (confirm accepté)
      check($$('#trainCard .train-step.next').map(b => b.id).join() === 'planBanner', 'séance en cours mise en avant : ' + $$('#trainCard .train-step.next').map(b => b.id));
      check(text('#planBannerState') === 'Reprendre ▶', 'bouton Reprendre : ' + text('#planBannerState'));
    },
  },
  {
    name: 'capture-accueil-echauffement', shotOnly: true, height: 900, hash: '#/', seed: () => ({}),
    run: async () => {},
  },
  {
    name: 'seance-depart', hash: '#/', seed: () => ({}),
    run: async ({ check, $, $$, text, click, sleep, stored }) => {
      check(!$('#planBanner').hidden && text('#planBanner').includes('Séance du jour'), 'bouton d\'accueil');
      click('#planBanner'); await sleep(100);
      check(location.hash === '#/seance' && $$('#planList li').length === 4, '4 exercices proposés');
      check(['Tractions', 'Pompes', 'Squats', 'Planche'].every((n, i) => $$('#planList li')[i].textContent.includes(n)), 'composition par défaut');
      click('#planList [data-swap="0"]'); await sleep(50);
      check($$('#planList li')[0].textContent.includes('Tractions australiennes'), 'autre exercice');
      click('#planStart'); await sleep(100);
      check(location.hash === '#/seance/go' && stored('tt.guided').ids[0] === 'australiennes', 'séance démarrée');
    },
  },
  {
    name: 'seance-enchainement', hash: '#/seance', seed: guided(),
    run: async ({ check, $, text, click, sleep, stored }) => {
      click('#planStart'); await sleep(100);
      check(text('#guideBar').includes('exercice 1 / 4') && text('#goKicker').includes('Série 1 / 3'), '3 séries malgré le réglage à 5');
      check($('#exStats').hidden && $('#exProgress').hidden, 'page allégée pendant la séance guidée');
      click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); await sleep(100);
      check(text('#exTitle') === 'Pompes' && !$('#restPanel').hidden, 'exercice suivant, en récup');
      check(stored('tt.history')[0].sets === 3, 'tractions enregistrées');
      check($('#guideSwap').hidden === false, 'autre exercice possible avant la 1re série');
      click('#guideSkip'); await sleep(100);
      check(text('#exTitle') === 'Squats' && stored('tt.history').length === 1, 'passer sans rien enregistrer');
      click('#mainBtn'); click('#mainBtn'); await sleep(50);
      click('#guideSkip'); await sleep(100);
      check(stored('tt.history').length === 2 && stored('tt.history')[0].sets === 1, 'passer garde la série faite');
      check(stored('tt.exercises').filter(x => ['tractions', 'pompes', 'squats'].includes(x.id)).every(x => x.sets === 5), 'réglages inchangés');
      location.hash = '#/ex/pompes'; await sleep(100);
      check($('#guideBar').hidden && text('#goKicker').includes('/ 5'), 'page normale : réglage perso');
      check(!$('#exStats').hidden && !$('#exProgress').hidden, 'page normale : statistiques affichées');
    },
  },
  {
    name: 'seance-reprise', hash: '#/seance', seed: guided(),
    run: async ({ check, $, text, click, sleep, stored, step, reload }) => {
      if (!step) {
        click('#planStart'); await sleep(100);
        click('#guideSkip'); await sleep(100);
        await reload();
      }
      check(location.hash === '#/seance/go' && text('#exTitle') === 'Pompes', 'rechargement : même exercice');
      location.hash = '#/'; await sleep(100);
      check(text('#planBannerState').includes('Reprendre'), 'reprise proposée sur l\'accueil');
      const s = stored('tt.guided'); s.at -= 2 * 3600e3; localStorage.setItem('tt.guided', JSON.stringify(s));
      location.hash = '#/seance/go'; await sleep(100);
      check(location.hash === '#/seance' && text('#planStart').includes('Commencer'), 'après 1 h : nouvelle séance');
    },
  },
  {
    name: 'seance-lateral-et-lest', hash: '#/seance/go',
    seed: () => ({
      'tt.guided': { ids: ['tractions', 'pompes', 'squats', 'lateral'], i: 3, at: Date.now(), startedAt: Date.now() },
      'tt.history': [{ date: Date.now() - 864e5, exId: 'lateral', name: 'Gainage latéral', sets: 4, reps: 180, best: 45, list: [45, 45, 45, 45], dur: 200 }],
      'tt.ui': { modes: { lateral: 'serie' } },
    }),
    run: async ({ check, text }) => {
      check(text('#goKicker').includes('Série 1 / 4') && text('#goKicker').includes('côté gauche'), '4 séries, côté annoncé');
      check(text('#guideTip').includes('gilet lesté'), 'conseil de lest');
    },
  },
  {
    name: 'seance-recap', hash: '#/seance',
    seed: guided({ 'tt.game': { v: 2, on: true, startedAt: 1, spent: { metal: 0, energy: 0, science: 0 }, buildings: { mine: [], centrale: [], labo: [], chantier: [] }, ships: {}, planets: {}, battles: { won: 0, lost: 0 }, assaults: null, scores: {}, tier: 0, tierScore: 0 } }),
    run: async ({ check, $, $$, text, click, sleep, stored }) => {
      click('#planStart'); await sleep(100);
      click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); await sleep(100);
      click('#guideSkip'); click('#guideSkip'); await sleep(100);
      click('#mainBtn'); await sleep(3500); click('#mainBtn'); await sleep(3500); click('#mainBtn'); await sleep(3500);
      check(location.hash === '#/seance' && !$('#planRecap').hidden, 'récap global');
      check($$('#planRecapList li').length === 2, 'les 2 exercices faits');
      check(text('#planRecapGame').includes('⛏') && text('#planRecapGame').includes('⚡'), 'gains additionnés');
      check(!stored('tt.guided'), 'séance terminée');
      check(!$('#planStretch').hidden && text('#planStretch').includes('Étirements guidés'), 'étirements proposés');
      location.hash = '#/'; await sleep(100);
      location.hash = '#/seance'; await sleep(100);
      check($('#planRecap').hidden && !$('#planIntro').hidden, 'au retour : nouvelle composition');
    },
  },
  {
    name: 'bips-dizaines', hash: '#/ex/planche',
    seed: () => ({ 'tt.exercises': [{ id: 'planche', start: 32, inc: 0, sets: 3, rest: 1, prep: 1 }], 'tt.ui': { modes: { planche: 'serie' } } }),
    // Faux audio (note chaque fréquence jouée) et horloge qu'on peut avancer
    before: `
      window.__tones = [];
      window.AudioContext = class {
        currentTime = 0; state = 'running'; destination = {};
        createOscillator() { const o = { frequency: { value: 0 }, connect: g => g, start: () => window.__tones.push(o.frequency.value), stop() {} }; return o; }
        createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
      };
      const realNow = Date.now.bind(Date);
      window.__skip = 0;
      Date.now = () => realNow() + window.__skip;
    `,
    run: async ({ check, click, sleep }) => {
      const tens = () => window.__tones.filter(f => f === 990).length;
      const skip = async s => { window.__tones.length = 0; window.__skip += s * 1000; await sleep(450); };
      click('#mainBtn'); await sleep(1500);   // préparation (1 s) puis tenue
      await skip(5);  check(tens() === 0, 'rien avant 10 s : ' + tens());
      await skip(5);  check(tens() === 1, '10 s : 1 bip, reçu ' + tens());
      await skip(2);  check(tens() === 0, 'pas répété entre deux dizaines');
      await skip(8);  check(tens() === 2, '20 s : 2 bips, reçu ' + tens());
      await skip(10); check(tens() === 0, '30 s sur 32 : le décompte final passe avant');
    },
  },
  {
    name: 'capture-seance-recap', shotOnly: true, height: 1000, hash: '#/seance', seed: guided(),
    run: async ({ click, sleep }) => {
      click('#planStart'); await sleep(100);
      click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); await sleep(100);
      click('#guideSkip'); click('#mainBtn'); click('#mainBtn'); await sleep(100);
      click('#guideSkip'); click('#guideSkip'); await sleep(100);
    },
  },
  {
    name: 'seance-tout-passer', hash: '#/seance', seed: guided(),
    run: async ({ check, $, text, click, sleep, stored }) => {
      click('#planStart'); await sleep(100);
      const entries = history.length;
      for (let i = 0; i < 4; i++) { click('#guideSkip'); await sleep(60); }
      check(text('#planRecap').includes('rien n\'est enregistré') && !(stored('tt.history') || []).length, 'rien enregistré');
      check(history.length === entries, 'le récap remplace la page de séance : « précédent » n\'y retourne pas');
      location.hash = '#/seance/go'; await sleep(100);
      check(location.hash === '#/seance' && history.length === entries + 1, 'redirection sans nouvelle entrée d\'historique');
    },
  },
  {
    name: 'seance-quitter', hash: '#/seance', seed: guided(),
    run: async ({ check, $, text, click, sleep, stored }) => {
      click('#planStart'); await sleep(100);
      click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); await sleep(50);
      location.hash = '#/reglages'; await sleep(100);
      const h = stored('tt.history') || [];
      check(h.length === 1 && h[0].sets === 2, 'les 2 séries validées sont enregistrées en quittant');
      check(stored('tt.guided').i === 1 && stored('tt.guided').done[0] === h[0]?.id, 'la séance reprendra à l\'exercice suivant');
      check(!$('#settingsView').hidden, 'on arrive bien sur la page demandée');
      location.hash = '#/seance/go'; await sleep(100);
      check(text('#exTitle') === 'Pompes', 'reprise');
    },
  },
  {
    name: 'seance-encouragement', hash: '#/seance/go',
    seed: () => ({
      'tt.guided': { ids: ['tractions', 'pompes', 'squats', 'planche'], i: 0, at: Date.now(), startedAt: Date.now() },
      'tt.exercises': [{ id: 'tractions', start: 1, inc: 0, sets: 2, rest: 1, prep: 1 }],
      'tt.history': [{ date: Date.now() - 864e5, exId: 'tractions', name: 'Tractions', sets: 2, reps: 2, best: 1, list: [1, 1], dur: 60 }],
      'tt.ui': { modes: { tractions: 'serie' } },
    }),
    run: async ({ check, text, click, sleep }) => {
      click('#mainBtn'); await sleep(50);
      check(text('#coach').includes('Plus que'), 'compte sur les 3 séries de la séance, pas sur le réglage : ' + text('#coach'));
    },
  },
  {
    name: 'seance-echauffement', hash: '#/seance', seed: () => ({}),
    run: async ({ check, text, click, sleep }) => {
      click('#planWarm'); await sleep(100);
      click('#warmStart'); await sleep(200);
      click('#warmStop'); await sleep(100);
      check(text('#warmDone').includes('Continuer la séance du jour'), 'retour proposé');
      click('#warmDone'); await sleep(100);
      check(location.hash === '#/seance', 'de retour sur la séance du jour');
    },
  },

  // ---------- Films ----------
  {
    name: 'films-boss', hash: '#/base', seed: base(), before: fakeVideo,
    run: async ({ check, $, text, click, sleep, stored }) => {
      click('button[data-g="fight"]');
      check(!!stored('tt.fight'), 'combat enregistré avant le film');
      await sleep(400);
      check(!!$('dialog.film[open]') && __films.at(-1) === 'arrivee', 'film d’arrivée affiché');
      __seek(1); await sleep(300);
      check(!$('.film-planet.on'), 'planète cachée pendant l’alerte');
      __seek(3.3); await sleep(300);
      check(!!$('.film-planet.on svg') && text('.film-text.on') === 'Golem de Caillou-7', 'planète et nom du boss par-dessus la vidéo');
      click('.film-skip'); await sleep(100);
      check(!$('dialog.film') && text('#gTarget').includes('Manche 1 / 10'), 'Passer rend le combat');
      check(stored('tt.ui').bossFilm === 'caillou:0', 'arrivée mémorisée');
      let rounds = 0;
      while (window.TTGame.pendingFight() && rounds++ < 10) {
        const f = window.TTGame.pendingFight();
        const threat = ['salve', 'barrage', 'nova'].includes(f.intent.kind);
        click(`button[data-c="order"][data-type="chasseur"][data-action="${threat ? 'esquive' : 'tir'}"]`);
        click('button[data-c="validate"]');
      }
      check(!!stored('tt.game').planets.caillou, 'victoire enregistrée avant le film');
      await sleep(400);
      check(__films.at(-1) === 'victoire', 'film de victoire');
      __seek(3); await sleep(300);
      check(text('dialog.film').includes('Caillou-7') && text('dialog.film').includes('Planète conquise'), 'planète nommée');
      check(document.querySelectorAll('.film-planet.on').length === 1, 'une seule planète à la fois');
      check(!$('#toast').classList.contains('show'), 'messages retenus pendant le film');
      __end(); await sleep(700);
      check(!$('dialog.film') && $('#toast').classList.contains('show'), 'messages affichés après le film');
    },
  },
  {
    name: 'films-ouverture', hash: '#/', seed: () => ({}), before: fakeVideo,
    run: async ({ check, $, click, sleep }) => {
      click('#gameToggle'); await sleep(300);
      check(__films.join() === 'ouverture', 'ouverture à la première activation');
      __end(); await sleep(100);
      click('#gameToggle'); click('#gameToggle'); await sleep(300);
      check(__films.length === 1, 'pas aux suivantes');
      location.hash = '#/base'; await sleep(200);
      click('button[data-g="film"]'); await sleep(300);
      check(__films.length === 2 && !!$('dialog.film[open]'), 'Revoir l’ouverture');
      location.hash = '#/'; await sleep(200);
      check(!$('dialog.film'), 'changer de page ferme le film');
    },
  },
  {
    // 100e séance ET 5e étoile des tractions (4 999 + 1 → 5 000) : deux films à la suite
    name: 'films-grands-moments', hash: '#/ex/tractions', before: fakeVideo,
    seed: () => ({
      'tt.exercises': [{ id: 'tractions', start: 1, inc: 0, sets: 1, rest: 1, prep: 1 }], 'tt.ui': { modes: { tractions: 'serie' } },
      'tt.history': Array.from({ length: 99 }, (_, i) => ({ date: Date.now() - (i + 1) * 20 * 864e5, exId: 'tractions', name: 'Tractions', sets: 1, reps: i ? 50 : 99, best: 50, list: [50], dur: 60 })),
    }),
    run: async ({ check, $, text, click, sleep, stored }) => {
      click('#mainBtn'); await sleep(300);
      check(stored('tt.history').length === 100, 'séance enregistrée avant le film');
      check(__films.join() === 'seances', 'film des 100 séances d’abord');
      const before = stored('tt.history').length;
      $('.film-skip').dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
      check(!$('#recap').hidden && stored('tt.history').length === before, 'Espace ne pilote pas la séance derrière');
      __end(); await sleep(400);
      check(__films.join() === 'seances,etoiles', 'puis les 5 étoiles');
      __seek(3); await sleep(300);
      check(text('dialog.film').includes('Tractions') && text('dialog.film').includes('5 étoiles'), 'exercice nommé');
      __end(); await sleep(200);
      check(!$('dialog.film') && !$('#recap').hidden, 'retour au récap');
    },
  },
  {
    // Pendant la séance du jour, le film attend le récap : il cacherait la récup
    name: 'films-seance-du-jour', hash: '#/seance', before: fakeVideo,
    seed: guided({ 'tt.history': Array.from({ length: 99 }, (_, i) => ({ date: Date.now() - (i + 1) * 20 * 864e5, exId: 'lsit', name: 'L-sit hang', sets: 1, reps: 1, best: 1, list: [1], dur: 60 })) }),
    run: async ({ check, $, click, sleep, stored }) => {
      click('#planStart'); await sleep(200);
      for (let n = 0; n < 80 && stored('tt.history').length < 100; n++) { click('#mainBtn'); await sleep(150); }
      check(stored('tt.history').length === 100 && !__films.length, 'aucun film entre deux exercices');
      for (let n = 0; n < 6 && location.hash === '#/seance/go'; n++) { click('#guideSkip'); await sleep(200); }
      await sleep(300);
      check(!$('#planRecap').hidden && __films.join() === 'seances', 'film au récap');
    },
  },
  {
    name: 'films-coupes', hash: '#/reglages', seed: () => ({}), before: fakeVideo,
    run: async ({ check, $, click, sleep, stored }) => {
      check($('#filmsOn').checked, 'allumés par défaut');
      click('#filmsOn');
      check(stored('tt.ui').films === false, 'choix mémorisé');
      location.hash = '#/'; await sleep(100);
      click('#gameToggle'); await sleep(300);
      check(!__films.length && !$('dialog.film') && $('#toast').classList.contains('show'), 'aucun film, message normal');
    },
  },
  {
    // Fichier vidéo absent, puis films.js absent : tout marche comme avant
    name: 'films-video-absente', hash: '#/', seed: () => ({}),
    run: async ({ check, $, click, sleep }) => {
      click('#gameToggle'); await sleep(900);
      check(!$('dialog.film') && !TTFilms.busy() && $('#toast').classList.contains('show'), 'on renonce au film');
    },
  },
  {
    name: 'films-sans-fichier', hash: '#/base', seed: base(), without: ['films.js'],
    run: async ({ check, $, text, click, sleep, stored }) => {
      click('button[data-g="fight"]');
      let rounds = 0;
      while (window.TTGame.pendingFight() && rounds++ < 10) {
        const f = window.TTGame.pendingFight();
        const threat = ['salve', 'barrage', 'nova'].includes(f.intent.kind);
        click(`button[data-c="order"][data-type="chasseur"][data-action="${threat ? 'esquive' : 'tir'}"]`);
        click('button[data-c="validate"]');
      }
      check(!!stored('tt.game').planets.caillou, 'combat normal');
      check(!$('button[data-g="film"]'), 'pas de bouton');
      location.hash = '#/reglages'; await sleep(100);
      check($('#filmsSet').hidden, 'réglage masqué');
    },
  },
  { name: 'capture-logo', shotOnly: true, height: 500, hash: '#/', seed: base(), run: async () => {} },
];
