# Accueil « Ton entraînement » — plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** remplacer les trois bandeaux de l'accueil par une carte « Ton entraînement » (① échauffement → ② séance → ③ étirements, étape suivante mise en avant, exercices récents en un clic) et proposer les étirements dans les récaps.

**Architecture :** tout dans `index.html` (HTML de l'accueil, CSS, `renderHome()` / `renderWarmBanner()`, récaps). Les lignes de la carte **gardent les ids des anciens bandeaux** (`#warmBanner`, `#planBanner`, `#stretchBanner` et leurs `…Info` / `…State`) : écouteurs de clic et tests existants restent valables.

**Tech Stack :** HTML/CSS/JS sans build ; tests `node tests/e2e.js` (Chrome headless, scénarios dans `tests/scenarios.js`, `seed` renvoie les clés `localStorage`).

**Spec :** `docs/superpowers/specs/2026-12-21-parcours-accueil-design.md`

## Global Constraints
- Aucune nouvelle clé stockée ; tout est déduit de `history` (+ `resumable()` pour « Reprendre »).
- Jour = `dayStart(h.date) === dayStart(Date.now())`.
- Textes en français, tutoiement ; `escapeHtml` pour tout nom injecté par `innerHTML`.
- Couleurs : variables existantes (`--go` étape suivante, `--rest` échauffement, `--blue` étirements, `--muted`).
- Lisible sous 760 px. Mode « Avec un enfant » : carte entière masquée.

## Review Focus
- Étirement fait le matin seulement → l'étape mise en avant ne doit pas disparaître : on propose ① (règle de repli, test tâche 1).
- Séance du jour en cours (reprenable) → ② affiche « Reprendre » même si ① est l'étape suivante (scénario `seance-*` existant, ligne `planBannerState`).
- Sans `warmup.js` ou sans `demos.js` → la ligne correspondante disparaît, la numérotation reste ① ② ③ visuelle sans trou gênant (on numérote les lignes visibles) (test tâche 1 avec `without`).
- Nom d'exercice dans « Récents » → via `escapeHtml` (ids venant de `DEFAULT_EX` seulement, tâche 2).
- Récap d'un exercice pendant la séance du jour (`guided`) → pas de bouton étirements (c'est le récap de la séance du jour qui le porte) (tâche 3).

---

### Task 1 : la carte « Ton entraînement »

**Files :**
- Modify : `index.html` — HTML des bandeaux (~l. 826-850), CSS « Échauffement » / « Séance du jour » (~l. 521-545), `renderHome()` (~l. 3006-3030), `renderWarmBanner()` (~l. 2833-2856), objet `el` (~l. 1976)
- Modify : `tests/scenarios.js` (`mode-enfant` l. ~392 ; nouveau scénario `accueil-parcours`)

**Interfaces :**
- Produces :
  - `todaySteps() -> { avail: { warm, plan, stretch }: booleans, done: { warm, plan, stretch }: booleans, next: 'warm' | 'plan' | 'stretch' | null }`.
    - `done.warm` : entrée `isWarmup` aujourd'hui ; `done.plan` : entrée aujourd'hui dont l'exercice n'est pas du groupe `stretch` et pas l'échauffement ; `done.stretch` : entrée aujourd'hui d'un id de `STRETCH_ROUTINE`.
    - `avail` : `warm = !!W()`, `plan = !!GD()`, `stretch = !!stretchMoves()`.
    - `next` : parmi les étapes disponibles dans l'ordre warm, plan, stretch : la première non faite après la dernière faite ; s'il n'y en a pas mais qu'il reste une étape non faite, la première non faite (repli) ; toutes faites → `null`.
  - `renderTrainCard()` remplace `renderWarmBanner()` (renommer tous ses appels).
  - HTML : `<section class="card train" id="trainCard" hidden>` avec `.kicker` « Ton entraînement », puis trois `<button class="train-step" id="warmBanner|planBanner|stretchBanner">` (contenu : `.num`, `.ic`, `.txt` avec `<b>` et `<small id="…Info">`, `.state` id `…State`), un `<div class="recents" id="recents" hidden>` placé juste sous `#planBanner` (rempli en tâche 2), et `<p class="train-done" id="trainDone" hidden>Journée complète 💪</p>`. Classe `next` sur l'étape suivante, `done` sur les étapes faites.

- [ ] **Step 1 : scénarios.** Dans `mode-enfant`, remplacer la liste de bandeaux par `['#trainCard']`. Ajouter :

```js
{
  name: 'accueil-parcours', hash: '#/',
  seed: () => ({}),
  run: async ({ check, $, $$, text, sleep }) => {
    const nexts = () => $$('#trainCard .train-step.next').map(b => b.id);
    const today = (exId, min = 0) => ({ date: Date.now() - min * 60e3, exId, name: exId, sets: 1, reps: exId === 'echauffement' ? 0 : 5, best: 5, list: exId === 'echauffement' ? [] : [5], dur: 60 });
    const set = async h => { localStorage.setItem('tt.history', JSON.stringify(h)); location.hash = '#/badges'; await sleep(50); location.hash = '#/'; await sleep(100); };
    check(!$('#trainCard').hidden && $$('#trainCard .train-step').length === 3, 'carte avec 3 étapes');
    check(nexts().join() === 'warmBanner', 'rien fait : échauffement proposé');
    check(text('#warmBannerInfo').includes('6:20') && text('#stretchBannerInfo').includes('8:10'), 'durées');
    await set([today('echauffement')]);
    check(nexts().join() === 'planBanner' && $('#warmBanner').classList.contains('done'), 'échauffement fait : séance proposée');
    await set([today('tractions')]);
    check(nexts().join() === 'stretchBanner' && !$('#warmBanner').classList.contains('done'), 'séance sans échauffement : étirements proposés');
    await set([today('etir-epaules')]);
    check(nexts().join() === 'warmBanner', 'étirement seul (matin) : repli sur l’échauffement');
    await set([today('etir-epaules'), today('tractions', 30), today('echauffement', 60)]);
    check(!nexts().length && !$('#trainDone').hidden, 'tout fait : journée complète');
    const posWarm = $('#warmBanner').getBoundingClientRect().top, posPlan = $('#planBanner').getBoundingClientRect().top;
    check(posWarm < posPlan, 'échauffement au-dessus de la séance');
  },
},
{
  name: 'accueil-parcours-sans-echauffement', hash: '#/', seed: () => ({}), without: ['warmup.js'],
  run: async ({ check, $, $$ }) => {
    check($('#warmBanner').hidden && !$('#planBanner').hidden, 'ligne échauffement masquée');
    check($$('#trainCard .train-step.next').map(b => b.id).join() === 'planBanner', 'séance proposée');
  },
},
```

(Vérifier dans `tests/e2e.js` que `without` retire bien un script ; il est déjà utilisé avec `['config.js']`.)

- [ ] **Step 2 : lancer** `node tests/e2e.js accueil-parcours` → échec (`#trainCard` absent).

- [ ] **Step 3 : implémenter.**
  - HTML : la carte remplace `#planBanner`, `#warmBanner`, `#stretchBanner` ; ordre des lignes : échauffement, séance du jour, (récents), étirements. Titres : « Échauffement », « Séance du jour », « Étirements guidés » ; `#planBannerInfo` = « Tirage · poussée · jambes · gainage · environ 25 min ».
  - CSS : remplacer les styles `.warm-banner` / `.stretch-banner` / `.plan-banner` de l'accueil par `.train` / `.train-step` (ligne pleine largeur, `.num` rond, `<b>` en `--display` coloré par étape : `--rest`, `--go`, `--blue`) ; `.train-step.next .state` = style de bouton plein `--go` ; `.train-step.done .state` en `--go` discret ; autres `.state` en `--muted`. Ne pas supprimer une classe encore utilisée ailleurs (`grep` avant).
  - `renderTrainCard()` : appelle `todaySteps()`, masque chaque ligne indisponible, numérote les lignes visibles 1, 2, 3, pose `next`/`done`, remplit les durées (échauffement via `prepAt`, étirements comme aujourd'hui), états : faite → « ✓ fait aujourd'hui » ; sinon « S'échauffer », « Commencer » / « Reprendre » (si `resumable()`), « Se détendre », suivis de « ▶ » si `next`, « → » sinon. `#trainDone` visible si `next === null` et au moins une étape disponible. Carte masquée si aucune étape disponible ou en mode enfant (dans `renderHome()`).
  - `renderHome()` : supprimer `el.planBanner.hidden = …` / `planBannerState` (déplacés dans `renderTrainCard()`) ; en mode enfant, `el.trainCard.hidden = true`.

- [ ] **Step 4 : vérifier.** `node --check` sur le script extrait ; `node tests/e2e.js accueil-parcours` → 2/2 ; `node tests/e2e.js` → tout vert (notamment `mode-enfant`, `echauffement-unique`, `routine-etirements`, `seance-*`).

- [ ] **Step 5 : commit** `git commit -m "Accueil : carte « Ton entraînement » à la place des trois bandeaux"`

### Task 2 : exercices récents en un clic

**Files :** Modify `index.html` (`renderTrainCard()`, écouteur délégué sur `#recents`, CSS `.recents`) ; Modify `tests/scenarios.js` (scénario `accueil-recents`).

**Interfaces :**
- Consumes : `#recents` (tâche 1).
- Produces : `recentExercises(n = 4) -> string[]` : ids distincts de `history` (déjà trié du plus récent au plus ancien), hors échauffement, présents dans `exercises`.

- [ ] **Step 1 : scénario**

```js
{
  name: 'accueil-recents', hash: '#/',
  seed: () => { const t = Date.now(), e = (exId, h) => ({ date: t - h * 3600e3, exId, name: exId, sets: 1, reps: 5, best: 5, list: [5], dur: 60 });
    return { 'tt.history': [e('pompes', 1), { ...e('echauffement', 2), reps: 0, list: [] }, e('tractions', 3), e('pompes', 4), e('deadhang', 5), e('etir-cou', 6), e('squats', 7)] }; },
  run: async ({ check, $, $$, click, sleep }) => {
    const chips = $$('#recents [data-ex]').map(b => b.dataset.ex);
    check(chips.join() === 'pompes,tractions,deadhang,etir-cou', 'les 4 plus récents, distincts, sans échauffement : ' + chips);
    check($('#recents [data-ex]').textContent.includes('Pompes'), 'nom affiché');
    click('#recents [data-ex="tractions"]'); await sleep(100);
    check(location.hash === '#/ex/tractions', 'un clic ouvre l’exercice');
  },
},
```

et, dans `accueil-parcours`, vérifier `$('#recents').hidden` au tout début (historique vide).

- [ ] **Step 2 : lancer** `node tests/e2e.js accueil-recents` → échec.
- [ ] **Step 3 : implémenter** : `#recents` = « ou un exercice : » + `<button class="chip" data-ex="<id>">${escapeHtml(nom)}</button>` ; masqué sans récent ; clic délégué → `location.hash = exHash(id)`. CSS : puces compactes sur une ligne qui passe à la ligne si besoin.
- [ ] **Step 4 : vérifier** `node tests/e2e.js accueil` → tous verts.
- [ ] **Step 5 : commit** `git commit -m "Accueil : exercices récents en un clic"`

### Task 3 : « Étirements guidés → » dans les récaps, docs

**Files :** Modify `index.html` (HTML des actions de `#recap` et `#planRecap`, `saveSession`/rendu du récap ~l. 2975-2996, `renderPlanRecap()` ~l. 2053, écouteurs) ; Modify `tests/scenarios.js` ; Modify `CLAUDE.md` (description de `#homeView`, `#exView`, séance du jour), `TESTS.md` (une ligne datée).

**Interfaces :**
- Consumes : `todaySteps()` (tâche 1).
- Produces : `stretchOffer(exId?) -> boolean` = `todaySteps().avail.stretch && !todaySteps().done.stretch && (!exId || exById(exId).group !== 'stretch')`.
  Boutons `<button class="btn-ghost" id="recapStretch" hidden>🧘 Étirements guidés →</button>` (dans `#recap .actions`, après « Nouvelle séance ») et `#planStretch` (dans `#planRecap .actions`, après « Retour à l'accueil ») ; clic → `location.hash = ROUTINE_HASH`.

- [ ] **Step 1 : scénarios.** Ajouter `recap-etirements` : exercice `tractions` avec `tt.exercises` à `{ start: 1, inc: 0, sets: 1, rest: 1 }`, `#/ex/tractions`, cliquer `#mainBtn` (1 série, la séance se termine seule) → `!$('#recapStretch').hidden` ; clic → hash `#/etirements`. Puis même chose avec `etir-epaules` à `{ start: 1, sets: 1, prep: 1 }` (Lancer, attendre ~2,5 s) → `#recapStretch` masqué. Dans un scénario `seance-*` existant qui atteint le récap global, ajouter `check(!$('#planStretch').hidden, 'étirements proposés')`.
- [ ] **Step 2 : lancer** `node tests/e2e.js recap-etirements` → échec.
- [ ] **Step 3 : implémenter** : dans le rendu du récap d'exercice, `el.recapStretch.hidden = !!guided || !stretchOffer(ex.id)` ; dans `renderPlanRecap()`, `el.planStretch.hidden = !any || !stretchOffer()`.
- [ ] **Step 4 : vérifier** `node tests/e2e.js` (tout) et `node --test tests/*.test.js` → verts. Captures : `node tests/e2e.js --shot capture-accueil <scratchpad>/accueil.png` et `--shot capture-historique …` ; regarder la carte (lisible, étape suivante évidente).
- [ ] **Step 5 : docs** : CLAUDE.md — `#homeView` (carte « Ton entraînement » `#trainCard`, `todaySteps()`, règle de l'étape suivante et repli, `#recents`, ids conservés des anciens bandeaux), récap (`#recapStretch`, `#planStretch`, `stretchOffer()`), mode enfant (carte masquée) ; section Échauffement « Accueil » mise à jour. TESTS.md : une ligne « Accueil Ton entraînement (2026-12-21) ».
- [ ] **Step 6 : commit** `git commit -m "Récaps : proposer les étirements guidés ; docs de l'accueil"`
