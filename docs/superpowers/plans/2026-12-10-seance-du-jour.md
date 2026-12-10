# Séance du jour — plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un bouton « Séance du jour » qui compose 4 exercices (tirage, poussée, jambes, gainage) et les enchaîne sans rien choisir.

**Architecture:** Les règles (composition, séries, conseil de lest, reprise) vont dans un nouveau fichier pur `guide.js` (`window.TTGuide`), testé avec Node. `index.html` ajoute une page `#/seance` (départ et récap) et un « mode guidé » (`#/seance/go`) de la page exercice existante.

**Tech Stack:** HTML/CSS/JS sans framework ni build ; `node --test` ; `node tests/e2e.js` (Chrome headless).

**Spec:** `docs/superpowers/specs/2026-12-10-seance-du-jour-design.md`

## Global Constraints

- Aucun framework, aucun build, aucune dépendance. Interface et messages de commit en français, tutoiement, formulations neutres en genre.
- Les séances guidées sont des entrées `tt.history` normales : même format, `sessionId()`, `checkBadges()`. Aucune migration.
- Ne jamais modifier les réglages (`tt.exercises`) : le nombre de séries guidé est un remplacement à l'affichage et à la fin de séance seulement.
- `guide.js` est facultatif : sans `window.TTGuide`, le bouton est masqué et l'app marche comme avant.
- Textes exacts : « Séance du jour », « Commencer ▶ », « Échauffement d'abord », « Autre exercice », « Passer cet exercice », « Reprendre la séance », « Facile pour toi ? Essaie avec un gilet lesté ou un poids. »
- Travailler sur la branche `seance-du-jour`. N'ajouter aux commits que les fichiers nommés (il y a des fichiers non suivis sans rapport).

## Review Focus

- Rechargement ou fermeture en pleine séance : reprise au bon exercice pendant 1 h, nouvelle composition ensuite (tâches 1 et 3).
- `tt.guided` abîmé ou périmé (id inconnu, `i` hors bornes) : ignoré sans erreur (tâche 1).
- Réglage perso `sets` à 5 ou 0 : la séance guidée fait 3 séries, la page normale garde le réglage (tâche 3).
- Les 4 exercices passés : rien d'enregistré, récap qui le dit (tâche 4).
- Historique vide : premier candidat de chaque famille (tâche 1).

---

### Task 1: Les règles (`guide.js`)

**Files:**
- Create: `guide.js`, `tests/guide.test.js`
- Modify: `index.html` (balise `<script src="guide.js">` avant les autres scripts du cœur)

**Interfaces — Produces:** `window.TTGuide` :
- `FAMILIES: [{ id, name, exos: string[] }]` — dans l'ordre : `pull` « Tirage » [tractions, australiennes] ; `push` « Poussée » [pompes, piquees, declinees, diamant] ; `legs` « Jambes » [squats, fentes, bulgare, pont] ; `core` « Gainage » [planche, tuck, superman, lsit, lateral]
- `GAP = 3600000`
- `candidates(familyId, history) → string[]` : le moins récent d'abord, jamais fait en tête, égalité → ordre de `exos`
- `compose(history) → string[4]`
- `swap(ids, i, history) → string[4]` : nouvelle copie, candidat suivant de la famille `i`, en boucle
- `setsFor(exId) → 3 | 4` (4 pour `lateral`)
- `side(exId, setNo) → '' | 'gauche' | 'droit'` (`lateral` seulement ; impair = gauche)
- `tip(exId, history) → boolean` : la dernière entrée de l'exercice (historique du plus récent au plus ancien) a `list.length >= 3` et toutes les valeurs `>=` le seuil
- `clean(raw) → state | null`, `resumable(raw, now) → state | null` (`now - at < GAP`)
- `state = { ids: string[4], i: 0..3, at: ms, startedAt: ms, done: string[], badges: string[], records: string[] }` (les trois tableaux valent `[]` par défaut)

Seuils : tractions 8, australiennes 15, pompes 20, piquees 12, declinees 15, diamant 12, squats 25, fentes 24, bulgare 15, pont 30, planche 60, lsit 20, lateral 45 ; aucun pour tuck et superman.

- [ ] **Step 1: Tests qui échouent** — `tests/guide.test.js` :

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');
const G = load(['guide.js']).TTGuide;
const e = (exId, date, list = [1]) => ({ exId, date, list });

test('historique vide : premier de chaque famille', () => {
  assert.deepEqual(plain(G.compose([])), ['tractions', 'pompes', 'squats', 'planche']);
});
test('le moins récent d\'abord, jamais fait en tête', () => {
  const h = [e('tractions', 3), e('pompes', 2), e('australiennes', 1)];
  assert.deepEqual(plain(G.candidates('pull', h)), ['australiennes', 'tractions']);
  assert.equal(G.compose(h)[1], 'piquees');
});
test('autre exercice : candidat suivant, en boucle, sans modifier l\'entrée', () => {
  const ids = G.compose([]);
  const b = G.swap(ids, 0, []);
  assert.equal(b[0], 'australiennes');
  assert.equal(G.swap(b, 0, [])[0], 'tractions');
  assert.equal(ids[0], 'tractions');
});
test('séries et côtés', () => {
  assert.equal(G.setsFor('pompes'), 3);
  assert.equal(G.setsFor('lateral'), 4);
  assert.deepEqual([1, 2, 3, 4].map(n => G.side('lateral', n)), ['gauche', 'droit', 'gauche', 'droit']);
  assert.equal(G.side('planche', 1), '');
});
test('conseil de lest : dernière séance seulement, 3 séries au seuil', () => {
  assert.equal(G.tip('pompes', [e('pompes', 2, [20, 20, 21])]), true);
  assert.equal(G.tip('pompes', [e('pompes', 2, [20, 20, 19])]), false);
  assert.equal(G.tip('pompes', [e('pompes', 2, [30, 30])]), false);
  assert.equal(G.tip('pompes', [e('pompes', 2, [5]), e('pompes', 1, [30, 30, 30])]), false);
  assert.equal(G.tip('superman', [e('superman', 1, [99, 99, 99])]), false);
  assert.equal(G.tip('pompes', []), false);
});
test('reprise : 1 h, état abîmé ignoré', () => {
  const s = { ids: G.compose([]), i: 1, at: 1000, startedAt: 500 };
  assert.deepEqual(plain(G.resumable(s, 1000 + G.GAP - 1)).done, []);
  assert.equal(G.resumable(s, 1000 + G.GAP), null);
  for (const bad of [null, 'x', {}, { ...s, i: 4 }, { ...s, i: -1 }, { ...s, ids: ['pompes', 'pompes', 'squats', 'planche'] }, { ...s, ids: ['tractions'] }, { ...s, at: 'hier' }]) {
    assert.equal(G.clean(bad), null, JSON.stringify(bad));
  }
});
```

- [ ] **Step 2:** `node --test tests/guide.test.js` → FAIL (`guide.js` absent).
- [ ] **Step 3:** Écrire `guide.js` (IIFE, aucun DOM ni stockage) et ajouter la balise dans `index.html`.
- [ ] **Step 4:** `node --test tests/guide.test.js` → PASS.
- [ ] **Step 5:** Commit « Séance du jour : règles de composition » (`guide.js`, `tests/guide.test.js`, `index.html`, la spec et ce plan).

---

### Task 2: Bouton d'accueil et écran de départ

**Files:** Modify `index.html` ; `tests/scenarios.js`

**Interfaces:**
- Consumes: `TTGuide.compose/swap/setsFor/resumable/FAMILIES`.
- Produces: `PLAN_HASH = '#/seance'`, `GO_HASH = '#/seance/go'` ; clé `tt.guided` (un `state`) ; `showPlan()` (vue `'plan'`) ; `#planBanner` (accueil, au-dessus de `#warmSplit`) avec `#planBannerState` (« Commencer → » ou « Reprendre → ») ; `#planView` avec `#planBack`, `#planList` (4 `li` : famille, nom, `n séries · objectif`, bouton `data-swap="<i>"` « Autre exercice »), `#planStart`, `#planWarm`, `#planNew`.

Comportement : `#planStart` écrit `tt.guided` (`i: 0`, `at`, `startedAt`) et va sur `GO_HASH`. Les choix « Autre exercice » restent en mémoire jusqu'au retour à l'accueil. Si `resumable(tt.guided)` : liste de la séance en cours avec les faits cochés, sans « Autre exercice », bouton principal « Reprendre la séance », `#planNew` (« Nouvelle séance ») qui efface `tt.guided` après `confirm`.

- [ ] **Step 1: Scénario qui échoue** — ajouter à `tests/scenarios.js` :

```js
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
```

- [ ] **Step 2:** `node tests/e2e.js seance-depart` → ✖.
- [ ] **Step 3:** Ajouter la vue (`setView`, `route`, `el`), le rendu et les styles (réutiliser `.warm-banner` en variante verte `--go`, `.card`, `.actions`, `.btn-go`). `renderHome` affiche le bouton seulement si `window.TTGuide`.
- [ ] **Step 4:** `node tests/e2e.js seance-depart` → ✔.
- [ ] **Step 5:** Commit « Séance du jour : bouton et écran de départ ».

---

### Task 3: L'enchaînement sur la page exercice

**Files:** Modify `index.html` ; `tests/scenarios.js`

**Interfaces:**
- Consumes: tâches 1 et 2.
- Produces: variable `guided: state | null` (non nulle sur `GO_HASH`) ; `setsOf() → number` (`guided ? TTGuide.setsFor(activeId) : active().sets`) ; `advance(entryId | null, prevRest)` ; `finishGuided(state)` appelé après le 4e exercice (la tâche 4 le complète ; ici : `tt.guided` supprimé et `location.hash = PLAN_HASH`) ; `#guideBar` sur la page exercice : « Séance du jour · exercice n / 4 », « Ensuite : A, B », `#guideSwap`, `#guideSkip`, `#guideTip`.

Règles :
- Remplacer **toutes** les lectures de `active().sets` / `ex.sets` de la séance (`targetReached`, `setLabel`, libellé de `#mainBtn`, `#hint`) par `setsOf()`.
- `lateral` guidé : `#goKicker` et `#nextLabel` ajoutent « · côté gauche / droit ».
- `saveSession()` en mode guidé : enregistre comme d'habitude, ajoute à `done`, `badges`, `records` (les rubans du récap actuel), toast par badge, puis `advance` au lieu de `renderRecap`.
- `advance` : `i + 1`, `at = Date.now()`, écrit `tt.guided`, ouvre l'exercice suivant ; si une entrée vient d'être enregistrée, la récup (`prevRest`, durée de l'exercice fini) démarre sur sa page (passable avec le bouton principal). C'est la page suivante qui s'affiche pendant la pause, pour voir la position à prendre.
- `#guideSkip` : avec des séries validées → `saveSession()` ; sinon `advance(null)` sans pause.
- `#guideSwap` : visible si `session.reps.length === 0` et phase `go` ou `rest` ; arrête le timer, `swap`, écrit, ouvre.
- `route()` : `GO_HASH` sans séance reprenable → `PLAN_HASH`. Quitter `GO_HASH` demande « La séance du jour est en cours. La quitter ? Ce qui est fait reste enregistré. » si `sessionInProgress()` ou `done.length` ; refus → hash remis à `GO_HASH`. Aucune question après le 4e exercice.
- `#/ex/<id>` reste le mode normal (`guided = null`).

- [ ] **Step 1: Scénarios qui échouent**

```js
// en tête de scenarios.js
const guided = (over = {}) => `() => Object.assign({
  'tt.exercises': ['tractions', 'pompes', 'squats', 'planche', 'australiennes'].map(id => ({ id, start: 1, inc: 0, sets: 5, rest: 1, prep: 1 })),
}, ${JSON.stringify(over)})`;
```

```js
  {
    name: 'seance-enchainement', hash: '#/seance', seed: guided(),
    run: async ({ check, $, text, click, sleep, stored }) => {
      click('#planStart'); await sleep(100);
      check(text('#guideBar').includes('exercice 1 / 4') && text('#goKicker').includes('Série 1 / 3'), '3 séries malgré le réglage à 5');
      click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); click('#mainBtn'); await sleep(100);
      check(text('#exTitle') === 'Pompes' && !$('#restPanel').hidden, 'exercice suivant, en récup');
      check(stored('tt.history')[0].sets === 3, 'tractions enregistrées');
      check($('#guideSwap').hidden === false, 'autre exercice possible avant la 1re série');
      click('#guideSkip'); await sleep(100);
      check(text('#exTitle') === 'Squats' && stored('tt.history').length === 1, 'passer sans rien enregistrer');
      click('#mainBtn'); click('#mainBtn'); await sleep(50);
      click('#guideSkip'); await sleep(100);
      check(stored('tt.history').length === 2 && stored('tt.history')[0].sets === 1, 'passer garde la série faite');
      check(stored('tt.exercises').every(x => x.sets === 5), 'réglages inchangés');
      location.hash = '#/ex/pompes'; await sleep(100);
      check($('#guideBar').hidden && text('#goKicker').includes('/ 5'), 'page normale : réglage perso');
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
```

- [ ] **Step 2:** `node tests/e2e.js seance` → les 3 nouveaux ✖.
- [ ] **Step 3:** Implémenter les règles ci-dessus.
- [ ] **Step 4:** `node tests/e2e.js seance` → tous ✔.
- [ ] **Step 5:** Commit « Séance du jour : enchaînement des exercices ».

---

### Task 4: Récap global, échauffement, base stellaire, documentation

**Files:** Modify `index.html`, `game.js` (`renderRecap`), `tests/scenarios.js`, `CLAUDE.md`

**Interfaces:**
- Consumes: `finishGuided(state)`, `state.done/badges/records`.
- Produces: `#planRecap` dans `#planView` : `#planRecapMsg`, `#planRecapList` (un `li` par exercice enregistré : nom, total, séries), `#planRecapTime`, rubans, badges, `#planRecapStreak`, `#planRecapGame`, `#planRecapSocial`, `#planDone` (retour accueil) ; `TTGame.renderRecap(el, idOuIds)` accepte une chaîne ou un tableau et additionne les gains par ressource (rendu identique pour une seule séance).

Règles :
- Le récap n'est affiché que juste après la fin (données en mémoire) ; revenir sur `#/seance` ensuite compose une nouvelle séance.
- Aucune entrée : « Aucune série validée : rien n'est enregistré. », sans gains ni bouton d'envoi.
- `#planWarm` va à l'échauffement de base ; son récap affiche « Continuer la séance du jour → » (sur `#warmDone`) qui ramène à `PLAN_HASH`. Retour à l'accueil : ce détour est oublié. Sans `warmup.js`, `#planWarm` est masqué.

- [ ] **Step 1: Scénarios qui échouent**

```js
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
    },
  },
  {
    name: 'seance-tout-passer', hash: '#/seance', seed: guided(),
    run: async ({ check, $, text, click, sleep, stored }) => {
      click('#planStart'); await sleep(100);
      for (let i = 0; i < 4; i++) { click('#guideSkip'); await sleep(60); }
      check(text('#planRecap').includes('rien n\'est enregistré') && !(stored('tt.history') || []).length, 'rien enregistré');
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
```

- [ ] **Step 2:** `node tests/e2e.js seance` → les 3 nouveaux ✖.
- [ ] **Step 3:** Implémenter récap, détour et `renderRecap` multi-séances.
- [ ] **Step 4:** Mettre à jour `CLAUDE.md` : `guide.js` dans l'architecture et la vérif de syntaxe, section « Séance du jour », routes, clé `tt.guided`.
- [ ] **Step 5:** `node --test tests/*.test.js` puis `node tests/e2e.js` → tout passe. Captures `--shot seance-depart` et `--shot seance-lateral-et-lest` regardées à l'œil.
- [ ] **Step 6:** Commit « Séance du jour : récap, échauffement et documentation ».
