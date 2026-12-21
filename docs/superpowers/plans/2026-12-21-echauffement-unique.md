# Échauffement unique — plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** remplacer les deux échauffements (base + calisthénie) par une seule routine de 17 mouvements, 6 min 20, du plus doux au plus cardio, avec une transition de 10 s à chaque changement de position.

**Architecture :** `warmup.js` porte les données (mouvements avec leur `pos`) et la règle de transition `prepAt()` ; `index.html` utilise cette règle à la place de la transition fixe et perd la variante `calis`.

**Tech Stack :** HTML/CSS/JS sans build, tests `node --test` et `node tests/e2e.js` (Chrome headless).

**Spec :** `docs/superpowers/specs/2026-12-21-echauffement-unique-design.md`

## Global Constraints
- Entrée d'historique inchangée : `{ exId: 'echauffement', name: 'Échauffement', sets, reps: 0, best: 0, list: [], dur }`.
- Transition : `PREP` = 5 s, `PREP_MOVE` = 10 s quand `pos` diffère du mouvement précédent ; le 1er mouvement a `PREP`.
- Total (effort + transitions) = 380 s (6:20), plafond 390 s.
- Enregistré à partir de **14** mouvements menés au bout sur 17.
- Étirements guidés : transition fixe `STRETCH_PREP` = 5 s, inchangée.
- Textes en français, tutoiement, `escapeHtml` pour tout `innerHTML`. Messages de commit en français.

## Review Focus
- Ancien favori `#/echauffement-calisthenie` → doit mener à `#/echauffement`, sans page vide (test e2e, tâche 2).
- « Passer ⏭ » juste avant un changement de position : la transition suivante reste de 10 s (règle basée sur la liste, pas sur ce qui a été fait) (test unitaire, tâche 1).
- Mode « Avec un enfant » : le bandeau d'échauffement unique reste masqué (scénario `mode-enfant`, tâche 2).
- `prefers-reduced-motion` : chaque mouvement a au moins 2 `frames` (test unitaire, tâche 1).
- Durée affichée sur le bandeau d'accueil et dans l'intro = 6:20, la même partout (test e2e, tâche 2).

---

### Task 1 : la routine dans `warmup.js`

**Files :**
- Modify : `warmup.js` (liste `MOVES`, suppression de `CALI_MOVES`/`CALI_MIN` et des poses devenues inutiles, export)
- Create : `tests/warmup.test.js`

**Interfaces :**
- Produces : `window.TTWarmup = { PREP, PREP_MOVE, MOVES, prepAt, drawFigure }` (plus de `CALI`).
  - `MOVES[i].pos` ∈ `'debout' | 'sol' | 'barre'`.
  - `prepAt(moves, i) -> number` : `PREP` si `i === 0` ou `moves[i - 1].pos === moves[i].pos`, sinon `PREP_MOVE`.

- [ ] **Step 1 : écrire `tests/warmup.test.js`** (charger `figures.js` puis `warmup.js` avec `load()` de `tests/load.js`, globals `{ matchMedia: () => ({ matches: false }) }` si nécessaire).

```js
const W = load(['figures.js', 'warmup.js']).TTWarmup;
test('17 mouvements dans l\'ordre du plus doux au plus cardio', () => {
  assert.deepEqual(plain(W.MOVES.map(m => m.id)), ['c-hands', 'wrists', 'c-elbows', 'arm-circles', 'twists', 'c-calves', 'squats',
    'glute-bridge', 'scap-pushups', 'knee-pushups', 'c-side-1', 'c-side-2', 'active-hang', 'scap-pulls', 'jacks', 'high-knees', 'burpees']);
});
test('positions', () => {
  assert.deepEqual(plain(W.MOVES.map(m => m.pos)), [...Array(7).fill('debout'), ...Array(5).fill('sol'), 'barre', 'barre', 'debout', 'debout', 'debout']);
  for (const m of W.MOVES) assert.equal(!!m.bar, m.pos === 'barre', m.id);
});
test('transitions : 10 s aux changements de position, 5 s sinon', () => {
  const p = W.MOVES.map((_, i) => W.prepAt(W.MOVES, i));
  assert.deepEqual(plain(p.map((v, i) => v === 10 ? i : -1).filter(i => i >= 0)), [7, 12, 14]);
  assert.ok(p.every(v => v === 5 || v === 10));
  assert.equal(W.prepAt(W.MOVES, 0), W.PREP);
});
test('durée totale 6:20, jamais plus de 6:30', () => {
  const total = W.MOVES.reduce((n, m, i) => n + m.sec + W.prepAt(W.MOVES, i), 0);
  assert.equal(total, 380); assert.ok(total <= 390);
});
test('chaque mouvement est complet', () => {
  for (const m of W.MOVES) {
    assert.ok(m.name && m.tip && m.zones.length && m.sec > 0, m.id);
    assert.ok(m.frames.length >= 2, m.id + ' : 2 poses au moins (réduire les animations)');
  }
  assert.equal(new Set(W.MOVES.map(m => m.id)).size, 17);
  assert.equal(W.CALI, undefined);
});
```

- [ ] **Step 2 : lancer** `node --test tests/warmup.test.js` → échec (12 mouvements, `prepAt` absent).

- [ ] **Step 3 : réécrire `MOVES`** avec ces valeurs (frames/props/period repris du mouvement d'origine sauf mention) :

| id | name | sec | pos | repris de |
|---|---|---|---|---|
| `c-hands` | Ouvertures de mains | 15 | debout | calis `c-hands` |
| `wrists` | Moulinets de poignets | 15 | debout | base `wrists` (tip de `c-wrists`) |
| `c-elbows` | Moulinets de coudes | 15 | debout | calis |
| `arm-circles` | Cercles de bras | 15 | debout | base |
| `twists` | Rotations du buste | 15 | debout | base |
| `c-calves` | Mollets dynamiques | 15 | debout | calis |
| `squats` | Squats lents | 20 | debout | base ; tip : « Descends lentement, fesses en arrière, dos droit, talons au sol. Remonte en poussant dans les pieds. » |
| `glute-bridge` | Pont fessier | 15 | sol | base |
| `scap-pushups` | Pompes scapulaires | 15 | sol | base |
| `knee-pushups` | Pompes sur les genoux | 15 | sol | base |
| `c-side-1` / `c-side-2` | Gainage latéral · 1er / 2e côté | 15 | sol | calis |
| `active-hang` | Suspension active | 15 | barre | base (`bar: true`) |
| `scap-pulls` | Tractions scapulaires | 15 | barre | base (`bar: true`) |
| `jacks` | Jumping jacks | 25 | debout | base ; tip : « Saute en écartant les pieds et en montant les bras. Accélère peu à peu : le cœur doit monter. » |
| `high-knees` | Montées de genoux | 20 | debout | **nouveau** : course sur place de profil, genoux à hauteur de hanche en alternance (`side()` avec `k2`/`f2`, 2 poses en boucle, `period` ≈ 0.6) ; zones `['cardio', 'hanches', 'jambes']` ; tip : « Cours sur place en montant les genoux à hauteur des hanches. Bras actifs, rythme soutenu. » |
| `burpees` | Burpees tranquilles | 20 | debout | **nouveau** : les 3 poses de `demos.js` `burpees` recopiées (accroupi → planche → saut), `loop: true`, `period` ≈ 2.4, props `FLOOR` ; zones `['cardio', 'tout le corps']` ; tip : « Accroupi, jambes en arrière, reviens, saute. Fluide plutôt que rapide : finis en gardant la forme. » |

Ajouter `const PREP_MOVE = 10;` près de `PREP`, `prepAt` (voir Interfaces), mettre à jour l'en-tête du fichier et le commentaire de la liste, supprimer `CALI_MOVES`, `CALI_MIN` et les poses qui ne servent plus (`extLow/extHigh`, `compDown/compUp`, `thumbA/B`, `dipUp/Down`, `toeDown/Up`, `elbowHold`, `boat*`, `leg*`, `plank*`, `russ*`, `DIPBARS`, `custom` si inutilisé).

- [ ] **Step 4 : lancer** `node --test tests/*.test.js` et `node --check warmup.js` → tout passe.

- [ ] **Step 5 : commit** `git add warmup.js tests/warmup.test.js && git commit -m "Échauffement unique : 17 mouvements, transitions selon la position"`

### Task 2 : `index.html` sur la routine unique

**Files :**
- Modify : `index.html` (HTML du bandeau ~l. 832-842, CSS `.warm-split` ~l. 531-534, constantes ~l. 1380-1384, `el` ~l. 1976, `route()` ~l. 2022, bloc échauffement ~l. 2581-2866, mode enfant ~l. 3045, écouteur ~l. 3538)
- Modify : `tests/scenarios.js` (scénarios `echauffement-calisthenie`, `capture-calisthenie`, `mode-enfant`)
- Modify : `CLAUDE.md` (section Échauffement, liste des pages/accueil), `TESTS.md` (lignes « 12 mouvements, 4 min 50 »)

**Interfaces :**
- Consumes : `TTWarmup.prepAt(moves, i)`, `TTWarmup.MOVES[i].pos` (tâche 1).
- Produces : `rt.prepAt(i) -> number` sur la routine courante : `i => W().prepAt(W().MOVES, i)` pour l'échauffement, `() => STRETCH_PREP` pour les étirements. `rt.prep` disparaît.

- [ ] **Step 1 : mettre à jour `tests/scenarios.js`** : remplacer `echauffement-calisthenie` par `echauffement-unique` :

```js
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
check(location.hash === '#/echauffement' && $$('#warmList li').length === 17, 'ancienne adresse redirigée');
```

Renommer `capture-calisthenie` en `capture-echauffement` (hash `#/echauffement`). Dans `mode-enfant`, remplacer `'#warmSplit'` par `'#warmBanner'`.

- [ ] **Step 2 : lancer** `node tests/e2e.js echauffement` → `echauffement-unique` échoue.

- [ ] **Step 3 : modifier `index.html`**
  - Bandeau : un seul `<button class="warm-banner" id="warmBanner">` hors de tout conteneur, titre « Échauffement » ; supprimer `#warmSplit`, `#caliBanner`, la CSS `.warm-split`, les entrées `el.*` et l'écouteur de `caliBanner`. Mode enfant et `renderWarmBanner()` : `el.warmBanner.hidden` à la place de `el.warmSplit.hidden`.
  - `WARMUP_MIN = 14` ; supprimer `CALI_HASH` de `HASH_OF` ; garder `const OLD_CALI_HASH = '#/echauffement-calisthenie'` et, en tête de `route()`, `location.replace(WARM_HASH)` puis `return` si le hash vaut celui-là.
  - `routineOf()` : deux cas seulement (`stretch` / `warm`) avec `prepAt` (voir Interfaces). `warmTotalSec()` = somme de `m.sec + rt.prepAt(i)` ; `warmPrepare()` lance `warmCountdown('prep', rt.prepAt(warm.i))` ; `saveStretchRoutine()` garde `STRETCH_PREP` pour `dur`. `renderWarmBanner()` affiche la même durée que l'intro (`${fmt(total)} · du plus doux au cardio, barre au milieu`).
  - `showWarmup()`/`warmIntro()` : plus de branche `calis` ; intro : « … enchaînés automatiquement avec des bips. On commence tout doux, la barre arrive au milieu (suspension et tractions scapulaires) et on finit en cardio. Enregistré à partir de 14 mouvements menés au bout. » (le 14 vient de `rt.min`).
  - Recherche finale : `grep -n "calis\|CALI\|caliBanner\|warmSplit\|rt.prep\b" index.html` → aucun résultat.

- [ ] **Step 4 : vérifier**
  - `node --check` sur le `<script>` extrait d'`index.html` et sur `warmup.js`.
  - `node --test tests/*.test.js` → vert.
  - `node tests/e2e.js` → tous les scénarios verts.
  - `node tests/e2e.js --shot capture-echauffement <scratchpad>/echauffement.png` et `--shot capture-accueil-echauffement <scratchpad>/accueil.png` : regarder les 17 vignettes (montées de genoux et burpees lisibles) et le bandeau seul.

- [ ] **Step 5 : docs** : `CLAUDE.md` — section Échauffement réécrite (17 mouvements, 4 blocs, `pos` / `prepAt()` / `PREP_MOVE`, 6 min 20, plafond 6 min 30, `WARMUP_MIN` = 14, redirection de l'ancienne adresse, variante calisthénie supprimée), accueil (un seul bandeau `#warmBanner`), contrat de `warmup.js` (`MOVES`, `PREP`, `PREP_MOVE`, `prepAt`, `drawFigure`). `TESTS.md` : ligne de non-régression mise à jour (17 mouvements, 6 min 20).

- [ ] **Step 6 : commit** `git add index.html tests/scenarios.js CLAUDE.md TESTS.md && git commit -m "Un seul échauffement : accueil, déroulé et transitions selon la position"`
