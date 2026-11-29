# Combats de boss — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer l'attaque de planète au hasard par des combats de boss au tour par tour (escadrilles, ordres, combinaisons, déblocages, scores) et afficher la ressource rapportée par chaque exercice.

**Architecture:** `combat.js` est un moteur pur et déterministe (aucun DOM, aucun stockage). `combat-ui.js` dessine un combat et remonte les ordres. `game.js` garde l'économie, les assauts, les déblocages et la persistance. `index.html` et `social.js` n'ajoutent que l'affichage (ressource, badges, scores).

**Tech Stack:** HTML/CSS/JS sans framework ni build ; tests avec `node --test` (Node 24, modules `node:test`, `node:assert`, `node:vm`) et Chrome headless.

**Spec:** `docs/superpowers/specs/2026-11-29-combat-de-boss-design.md`

## Global Constraints
- Aucune dépendance nouvelle, aucun `package.json`, aucun build ; marche en `file://`. Scripts en IIFE exposant un global sur `window`.
- Sans `combat.js` ou `combat-ui.js`, l'appli et la base fonctionnent (la carte « Conquête » affiche « Combat indisponible »).
- Mode spatial éteint et jamais activé : appli inchangée (124 badges affichés).
- Aucune ressource gagnée en combat ; aucun vaisseau détruit ; aucune progression existante perdue ; aucun `id` existant renommé.
- `JSON.stringify` de l'état publié < 4000 caractères (limite base : 5000 octets en jsonb).
- Aucune migration Supabase.
- Interface en français, tutoiement, neutre en genre ; `escapeHtml` sur tout texte injecté.
- 3 assauts en réserve au plus ; 3 ordres par manche ; 10 manches au plus.
- Travail sur la branche `combat-de-boss`. Messages de commit en français, terminés par `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Ne jamais ajouter `.agents/`, `.claude/`, `.mcp.json`, `skills-lock.json`. Aucun push.

## Review Focus
1. Deux onglets ouverts sur le même combat : valider dans l'onglet en retard ne rejoue pas la manche et ne dépense rien (Tâche 3).
2. `tt.fight` ou `tt.game` abîmé (type de vaisseau inconnu, nombres non finis, cible déjà conquise) : ignoré sans erreur, l'appli s'ouvre (Tâches 1 et 3).
3. Flotte de 7 types, ou composée d'un seul gros type : il reste toujours un ordre valide (ou « manche sans ordre ») et le combat finit en 10 manches au plus (Tâche 1).
4. Import d'un vieil historique ou séance datée dans le futur : aucun assaut gagné en plus (Tâche 3).
5. Empire d'un ami avec des scores malformés ou contenant du HTML : affiché sans balise ni erreur (Tâche 7).

---

### Task 1 : moteur de combat

**Files:** Create `combat.js`, `tests/load.js`, `tests/combat.test.js`, `.gitignore` (ligne `.superpowers/`).

**Interfaces — Produces:**
- `tests/load.js` : `load(files: string[], globals?: object) -> sandbox` ; exécute les fichiers via `vm` avec `sandbox.window === sandbox`.
- `window.TTCombat = { RULES, TYPES, COMBOS, BOSSES, createFight, playRound, legalOrders, maxOrders, cleanFight }`
- `createFight({ bossId, defense, fleet: [{type, count, power}], combos: string[], seed }) -> Fight`
- `playRound(fight, orders: Array<{type, action} | {combo}>) -> Fight` (ne modifie pas l'argument ; lève `Error` si ordres illégaux ou combat terminé). `[]` est légal.
- `legalOrders(fight) -> { squads: [{type, actions: string[]}], combos: [{id, ready: boolean, wait: number}] }`
- `maxOrders(fight) -> number` ; `cleanFight(raw) -> Fight | null`
- `Fight = { v:1, bossId, defense, hp, maxHp, round, bonus, intent:{kind, target:string|null}, squads:[{type, count, power, hp /*0..1*/, charged, reload}], combos:[{id, wait}], seed, status:'on'|'won'|'lost', last: null | {dealt, blocked, losses:{[type]:number}, repaired} }`. `Fight` est du JSON pur. À la victoire `round` reste la manche gagnante (= score).

**Règles (toutes les valeurs dans `RULES`, `TYPES`, `COMBOS`, `BOSSES`) :**

`RULES = { hpPerDefense: 5.5, capPerRound: 0.18, maxRounds: 10, orders: 3, shield: 0.2, salve: 0.6, barrage: 0.25, nova: 1.5, chargeMult: 2.5, comboWait: 3 }`

Dégâts d'une escadrille = `count × power × hp × multiplicateur`.

| type | `armor` | action : effet |
|---|---|---|
| `chasseur` | 1 | `tir` ×1 · `esquive` : ne subit rien |
| `corvette` | 0.9 | `tir` ×1 · `proteger` : toute la flotte subit ×0.4 |
| `croiseur` | 0.8 | `tir` ×1 (×2.5 et perce si `charged`) · `charger` : `charged = true`, subit ×0.5 |
| `amiral` | 0.7 | `tir` ×1 · `commander` : `bonus = 1` à la manche suivante, subit ×0.5 |
| `bombardier` | 1 | `tir` ×1 · `bombarder` ×1.6, perce, `reload = 1` (interdit à la manche suivante) |
| `porteur` | 0.7 | `tir` ×0.5 · `rempart` : toute la flotte subit ×0.2 |
| `ravitailleur` | 0.9 | `tir` ×0.5 · `reparer` : +0.3 `hp` à l'escadrille vivante la plus abîmée |

| combo | paire | multiplicateur sur la somme des deux | perce | effet |
|---|---|---|---|---|
| `essaim` (Essaim) | chasseur + croiseur | 1.6 | oui | — |
| `escorte` (Escorte) | chasseur + corvette | 1 | non | flotte ×0.4 |
| `marteau` (Marteau) | corvette + croiseur | 1.8 | oui | — |
| `forteresse` (Forteresse) | corvette + porteur | 0.6 | non | flotte ×0.1 |
| `pluie` (Pluie de feu) | chasseur + bombardier | 2 | oui | — |
| `sauvetage` (Sauvetage) | porteur + ravitailleur | 0 | non | flotte +0.2 `hp`, subit ×0.4 |
| `siege` (Siège) | croiseur + bombardier | 2.4 | oui | — |
| `etendard` (Étendard) | chasseur + amiral | 1.4 | non | `bonus = 1` |
| `citadelle` (Citadelle) | amiral + porteur | 1.2 | non | flotte ×0.2 |

Un combo coûte 2 ordres, exige les deux escadrilles vivantes et sans autre ordre, puis `wait = 3`. Plusieurs protections de flotte ne se cumulent pas : on garde la plus petite ; elle se multiplie avec la défense propre et `armor`.

Résolution d'une manche, dans l'ordre : protections → dégâts (calculés avec les `hp` du début de manche ; intention `bouclier` : ×0.2 sauf ce qui perce ; total plafonné à `0.18 × maxHp`) → réparations → boss à 0 = `won` (il n'attaque pas) → attaque du boss (`perte = base × armor × défense propre × protection`) → flotte à 0 ou manche 10 terminée = `lost` → manche suivante et nouvelle intention.

Intentions : `repos`, `bouclier`, `charge` (aucun dégât), `salve` (escadrille `target` seule), `barrage` (toutes), `nova` (toutes). L'intention de la manche n est `pattern[(n-1) % pattern.length]` ; la cible d'une salve est choisie parmi les escadrilles vivantes par un hachage de `(seed, n)`, au moment de l'annonce.

`BOSSES` (clé = id de planète) : chaque entrée `{ name, pattern }`. `caillou.pattern = ['repos','salve','charge','nova','repos']`. Les neuf autres (`rouille`, `ondine`, `verdalia`, `braise`, `amethys`, `solaris`, `cryon`, `ecarlate`, `nexus`) ont un nom propre et un motif distinct où `charge` précède toujours `nova` et où la première `nova` tombe à la manche 5 au plus tard.

- [ ] **Step 1 : créer la branche** `git checkout -b combat-de-boss`, écrire `.gitignore` et `tests/load.js`.
- [ ] **Step 2 : écrire les tests** dans `tests/combat.test.js`, avec un utilitaire `fight(fleet, opts)` (boss `caillou`, defense 100, seed 1) :
  - `createFight` : `maxHp === 550`, `round === 1`, `intent.kind === 'repos'`.
  - un `tir` de 1×100 : `hp === 451` (550 − 99 : plafond `0.18 × 550`) ; un `tir` de 1×50 : `hp === 500`.
  - salve : escadrille visée sans ordre → `hp === 0.4` ; avec `esquive` → `hp === 1`.
  - `proteger` contre `nova` : une escadrille de chasseurs sans ordre garde `0.4`.
  - `bouclier` : `tir` ×0.2 ; `bombarder` et un combo perçant intacts.
  - `charger` puis `tir` : dégâts ×2.5, `charged` retombe à `false`.
  - `bombarder` deux manches de suite : `throws`.
  - `commander` : `maxOrders === 4` la manche suivante, puis 3.
  - combo : coûte 2 (combo + 2 ordres → `throws`), exige les deux types, indisponible pendant 3 manches, refusé s'il n'est pas dans `combos`.
  - ordre en double pour un type, type absent, escadrille détruite, action d'un autre type, combat terminé : `throws`.
  - `playRound` ne modifie pas son argument ; mêmes entrées → mêmes sorties ; `playRound(JSON.parse(JSON.stringify(f)), o)` identique.
  - victoire : `status === 'won'`, `round` = manche gagnante, aucune perte à cette manche ; 10 manches sans ordre → `status === 'lost'`.
  - 7 types, et chaque type seul, 20 seeds, ordres tirés au hasard parmi les légaux : fini en ≤ 10 manches, `0 ≤ hp ≤ 1`, jamais de `NaN`.
  - `cleanFight` renvoie `null` pour `null`, `{}`, un type inconnu, `hp: NaN`, un `bossId` inconnu ; renvoie l'équivalent pour un combat valide.
  - chaque `BOSSES[id].pattern` : les 10 planètes présentes, `charge` avant chaque `nova`, première `nova` ≤ manche 5.
- [ ] **Step 3 :** `node --test tests/` → échec (fichier `combat.js` absent).
- [ ] **Step 4 :** implémenter `combat.js` selon l'interface et les règles.
- [ ] **Step 5 :** `node --test tests/` → tout passe ; `node --check combat.js`.
- [ ] **Step 6 :** commit `Moteur de combat de boss`.

### Task 2 : équilibrage

**Files:** Create `tests/strategies.js`, `tests/balance.test.js` ; Modify `combat.js` (constantes seulement).

**Interfaces — Consumes:** `TTCombat` (Tâche 1). **Produces:** `strategies.js` : `shootOnly(fight)`, `random(rng)(fight)`, `smart(fight)` → ordres ; `run(strategy, setup) -> { won: boolean, rounds: number }`.

- `shootOnly` : `tir` pour les 3 (ou `maxOrders`) escadrilles vivantes les plus fortes.
- `smart` : essaie toutes les combinaisons d'ordres légales sur 2 manches avec `playRound`, garde le premier coup du meilleur score `gagné ≫ 2×(1 − hp/maxHp) + moyenne pondérée par la puissance des hp − défaite`.
- Flottes de référence : les 10 planètes, composées des seuls types disponibles à ce stade (départ : les 4 anciens ; `porteur` après `rouille`, `bombardier` après `verdalia`, `ravitailleur` après `amethys`), 1 à 3 types, puissance totale = `ratio × défense` (`count: 1`, `power` = part). `caillou` : chasseurs seuls. Combos = ceux débloqués à ce stade (table de la Tâche 3). Défenses : 20, 50, 110, 220, 400, 700, 1150, 1900, 3100, 5000. 30 seeds.

- [ ] **Step 1 : écrire les tests** (un message d'échec donnant boss, ratio et taux) :
  - ratio 0.7 : meilleur taux de `smart` parmi les flottes ≤ 0.05.
  - ratio 1.0 : meilleur taux ≥ 0.5 ; manches des victoires entre 6 et 10.
  - ratio 1.3 : meilleur taux ≥ 0.9.
  - ratio 1.3 et ratio 10 : `shootOnly` = 0.
  - types : pour chacun des 7 types, il existe un boss où une flotte mixte bat la flotte de ce seul type à puissance égale (taux plus haut, ou égal avec moins de manches).
  - combos : pour chacun des 9, il existe un boss et une flotte (ratio 1.0 ou 1.3) où l'autoriser donne un meilleur taux ou moins de manches que l'interdire.
- [ ] **Step 2 :** `node --test tests/` → noter les échecs.
- [ ] **Step 3 :** ajuster uniquement `RULES`, les multiplicateurs de `TYPES`/`COMBOS` et les `pattern`, jusqu'au vert ; reporter les valeurs modifiées dans les tests de la Tâche 1. Si un critère reste impossible sans changer une règle du moteur, **s'arrêter et le signaler**.
- [ ] **Step 4 :** `node --test tests/` → tout passe en moins de 60 s.
- [ ] **Step 5 :** commit `Équilibrage des boss vérifié par simulation`.

### Task 3 : assauts, déblocages et cycle d'un combat dans `game.js`

**Files:** Modify `game.js` ; Create `tests/game.test.js`.

**Interfaces — Consumes:** `TTCombat`, `TT.buildWorkouts()` (`entries` en ordre chronologique), `TT.store`, `TT.checkBadges()`.
**Produces (ajouts à `window.TTGame`):**
- `assaults() -> number` (0..3)
- `currentTarget() -> { bossId, planetIndex, name, defense, fuel, tier }` (`tier` 0 = planète)
- `blockReason() -> null | 'engine' | 'pending' | 'assault' | 'ship' | 'fuel'`
- `startFight() -> boolean` ; `pendingFight() -> Fight | null` ; `submitRound(orders, round) -> Fight | null` ; `abandonFight()`
- `badgeStats() -> { 'boss-<planetId>': 0|1 }` ; `visible() -> boolean` (mode déjà activé)
- `summary(raw)` ajoute `tier`, `tierScore`, `scores`
- `scoreLines(raw) -> [{ name: string, rounds: number }]` (planètes dans l'ordre, puis « Palier n »)

**Données.** `tt.game` passe en `v: 2` et ajoute `assaults: { n, at } | null`, `scores: { planetId: 1..10 }`, `tier: 0..9999`, `tierScore: 0..10`, et les vaisseaux `bombardier`, `porteur`, `ravitailleur`. Le combat en cours est dans une clé séparée `tt.fight` = `{ tier, fight }`, jamais dans `snapshot()`.

Nouveaux vaisseaux : `porteur` « Porte-bouclier » yard 2, power 80, `c(220,80,20)` ; `bombardier` « Bombardier » yard 3, power 100, `c(260,60,30)` ; `ravitailleur` « Ravitailleur » yard 3, power 60, `c(180,40,60)`. Achetables seulement une fois débloqués.

Déblocage par planète (champ `unlock` de `PLANETS`) : caillou → combo `marteau` ; rouille → vaisseau `porteur` ; ondine → `forteresse` ; verdalia → `bombardier` ; braise → `pluie` ; amethys → `ravitailleur` ; solaris → `sauvetage` ; cryon → `siege` ; ecarlate → `etendard` ; nexus → `citadelle`. Combos de départ : `escorte`, `essaim`. Tout est dérivé de `state.planets` (rétroactif, rien de stocké).

Assauts : à la première fois où le mode est actif (`init` ou `toggle`) avec `assaults === null` → `{ n: 1, at: maintenant }`. Réserve = `min(3, n + nombre d'entraînements dont la première séance hors échauffement a at < date ≤ maintenant)`. `startFight` écrit `{ n: réserve − 1, at: maintenant }` et paie le carburant.

Paliers : après les 10 planètes, cible = palier `tier + 1` : planète d'index `tier % 10`, `defense = round(5000 × 1.15^(tier+1))`, même carburant, nom « <planète> · palier n ».

Fin d'un combat (enregistrée avant tout rendu) : victoire de planète → `planets[id] = now`, `scores[id] = round` ; victoire de palier → `tier++`, `tierScore = round` ; défaite ou abandon → `battles.lost++`. Puis `tt.fight` est vidé et, sur victoire, `TT.checkBadges()`.

- [ ] **Step 1 : écrire les tests** (`load(['combat.js','game.js'], …)`, faux `TT` avec `store` en mémoire, horloge `Date` contrôlée) :
  - ancien `tt.game` v1 avec 3 planètes : tout conservé, 7 compteurs de vaisseaux, déblocages `marteau`/`porteur`/`forteresse` actifs, aucun score.
  - premier chargement mode actif : `assaults() === 1` ; entraînements antérieurs : toujours 1.
  - un entraînement de deux exercices : +1 (pas +2) ; échauffement seul : +0 ; échauffement puis exercice : +1 ; 5 entraînements : 3 ; dépenser à 3 réserve pleine → 2.
  - exercice ajouté au même entraînement après dépense : +0.
  - **RF4** : import de séances antérieures à `at` : +0 ; séance datée de demain : +0.
  - `startFight` : débite assaut et carburant ; `blockReason()` vaut `assault`, `ship`, `fuel`, `pending`, `engine` (sans `combat.js`) dans les cas correspondants ; un refus ne débite rien.
  - reprise : recharger `game.js` sur le même `store` → `pendingFight()` identique ; `snapshot()` ne contient pas le combat.
  - **RF1** : `submitRound(o, 1)` appelé deux fois : le second renvoie `null`, la manche reste 2.
  - victoire : planète, score, `battles.won`, `tt.fight` vide ; achat du vaisseau débloqué possible, refusé avant.
  - défaite et abandon : planète non conquise, assaut non rendu.
  - paliers : 10 planètes → cible `tier 1`, défense 5750, carburant de caillou ; victoire → `tier === 1`.
  - **RF2** : `tt.fight` abîmé, ou visant une planète déjà conquise → `pendingFight() === null`, aucune erreur ; `tt.game` avec `scores: { caillou: 'x', inconnu: 3 }`, `tier: -2` → nettoyé.
  - `restore` d'un état sans `assaults` garde la réserve courante ; tout `restore` accepté vide `tt.fight`.
  - état maximal (10 planètes, 10 scores, bâtiments et compteurs au max) : `JSON.stringify(snapshot()).length < 4000`.
- [ ] **Step 2 :** `node --test tests/game.test.js` → échec.
- [ ] **Step 3 :** implémenter ; supprimer `odds()` et `attack()` (le bouton est refait en Tâche 4). `progressed()` inchangé dans son principe.
- [ ] **Step 4 :** `node --test tests/` → tout passe.
- [ ] **Step 5 :** commit `Assauts, déblocages, paliers et sauvegarde des combats`.

### Task 4 : écran de combat

**Files:** Create `combat-ui.js`, `tests/e2e.js` ; Modify `game.js` (rendu), `game-art.js` (3 vaisseaux, `SLOTS`, retrait de `battle`), `index.html` (balises `<script>` : `combat.js` puis `combat-ui.js` après `game-art.js`, avant `game.js` ; CSS : ajouter `.c-*`, retirer `.g-odds`, `.g-fight`, `.g-battle`, `.g-laser`, `.g-boom`, `.g-target` animés).

**Interfaces — Consumes:** API de la Tâche 3, `legalOrders`, `maxOrders`.
**Produces:** `window.TTCombatUI = { mount(el, { fight, title, names: {[type]:string}, art(type) -> svg, bossArt: svg, escapeHtml, onRound(orders), onAbandon() }) }`.

Écran (croquis de la spec), rendu dans `#gTarget` tant qu'un combat est en cours :
- en tête « Manche n / 10 », nom et barre du boss, intention en orange : `repos` « Il reprend son souffle » · `bouclier` « Bouclier levé : tes tirs sont presque bloqués » · `charge` « Il charge une attaque dévastatrice » · `salve` « ⚠ Il vise tes <escadrille> » · `barrage` « ⚠ Barrage sur toute la flotte » · `nova` « 💥 Nova imminente sur toute la flotte » ;
- ordres restants en pastilles ; une carte par escadrille (dessin, `ceil(count × hp)` / `count`, barre, deux boutons `aria-pressed`, cartes détruites grisées) ; chaque action a une aide d'une ligne en `title` et sous le bouton ;
- boutons de combo avec les deux types et « prêt » ou « dans n manches » ;
- résumé de la manche précédente (dégâts, bloqués, pertes, réparations) ;
- « Valider la manche » (confirmation si aucun ordre) et « Abandonner » (confirmation).
La sélection est conservée si la page est redessinée sur la même manche. Identifiants : `data-c="order" data-type data-action`, `data-c="combo" data-id`, `data-c="validate"`, `data-c="abandon"`.

Hors combat, la carte « Conquête » : cible, puissance conseillée (= `defense`) et la tienne, carburant, réserve « Assauts n / 3 », prochain déblocage, bouton `data-g="fight"` « ⚔ Lancer le combat » désactivé avec la raison de `blockReason()` en clair ; compte rendu « 🏆 Victoire en n manches ! » + bonus et déblocage, ou « 💥 Repoussé·e… » ; confettis à la victoire. Hangar : vaisseau non débloqué = « 🔒 Boss de <planète> ». Bandeau d'accueil : « Assauts n / 3 » ou « ⚔ Combat en cours ».

- [ ] **Step 1 : écrire `tests/e2e.js`** : copie les `.html`/`.js` de l'app dans un dossier temporaire, injecte les données (script après `<body>`, drapeau `sessionStorage`) et un script de scénario écrivant dans `<pre id="e2e">`, lance Chrome (`--headless --disable-gpu --user-data-dir=<tmp> --virtual-time-budget=20000 --dump-dom`, délai max 40 s), affiche le journal et sort en erreur si une ligne commence par `ECHEC`. Pas de `history.back()`. Scénarios : (a) `#/base`, lancer, donner `esquive`/`tir` selon l'intention jusqu'à la victoire sur caillou avec 3 chasseurs ; (b) lancer, jouer une manche, recharger, vérifier manche 2 ; (c) abandonner ; (d) sans `combat.js` : « Combat indisponible », aucune erreur ; (e) mode éteint : bandeau masqué, aucune erreur (`window.onerror` journalisé).
- [ ] **Step 2 :** `node tests/e2e.js` → échec.
- [ ] **Step 3 :** implémenter UI, rendu, dessins, CSS (variables `:root`, `--display`, `tabular-nums`, `prefers-reduced-motion`).
- [ ] **Step 4 :** `node tests/e2e.js` → aucun `ECHEC` ; `node --test tests/` ; `node --check` sur les `.js`.
- [ ] **Step 5 :** capture `--screenshot` (1280×900) d'un combat à 4 escadrilles et de la carte Conquête ; les relire : rien ne déborde, intention et pertes lisibles sans défiler dans la carte.
- [ ] **Step 6 :** commit `Écran de combat de boss`.

### Task 5 : ressource sur les pages d'exercice et assaut dans le récap

**Files:** Modify `game.js`, `index.html` (`<p id="exResource" class="ex-resource" hidden>` avant `#exProgress` ; `<p id="warmResource" …>` dans `#warmIntro`) ; Test `tests/game.test.js`, `tests/e2e.js`.

**Interfaces — Produces:** `TTGame.resourceHint(exId) -> string` (`''` si mode éteint), d'après `SOURCE`, `PER_SET`, `PER_WARMUP`. `renderRecap(el, sessionId)` ajoute, pour une séance hors échauffement avec `assaults() > 0`, « ⚔ Assaut disponible (n / 3) » avec le lien `#/base`.

- [ ] **Step 1 : tests** : `resourceHint('tractions') === '⛏ Rapporte du métal · 10 par série'` ; `'lsit'` → `'⚡ Rapporte de l\'énergie · 10 par série'` ; `'etir-hanches'` → `'🔬 Rapporte de la science · 10 par série'` ; `'echauffement'` → `'🔬 30 science par échauffement'` ; mode éteint → `''`. E2e : texte visible sur `#/ex/dips`, caché mode éteint ; récap d'une séance contenant « Assaut disponible ».
- [ ] **Step 2 :** lancer, voir échouer.
- [ ] **Step 3 :** implémenter ; remplir dans `renderExHeader()` et `warmIntro()` via `G()?.resourceHint` (élément `hidden` si vide).
- [ ] **Step 4 :** `node --test tests/ ; node tests/e2e.js` → vert.
- [ ] **Step 5 :** commit `Ressource rapportée sur les pages d'exercice et assaut dans le récap`.

### Task 6 : badges de boss

**Files:** Modify `index.html` ; Test `tests/e2e.js`.

**Interfaces — Consumes:** `badgeStats()`, `visible()`.

10 badges `B('boss-<planetId>', 'base', icône, nom, 'Vaincre le boss de <planète>', 'boss-<planetId>', 1)`. `statsCache()`, `checkBadges()` et la page badges lisent `G()?.badgeStats() || {}` pour `ex === 'base'`. Nouvelle `visibleBadges()` = tous sauf le groupe `base` quand `!G()?.visible()` et qu'aucun n'est gagné ; elle sert aux compteurs (accueil, page badges), à « Prochains objectifs » et à la section « Base stellaire ». `G()?.init(TT)` passe avant le premier `checkBadges()`.

- [ ] **Step 1 : scénarios e2e** : mode jamais activé → « / 124 », pas de section ; ancien `tt.game` avec 2 planètes → `boss-caillou` et `boss-rouille` gagnés au chargement, « / 134 » ; mode activé puis éteint → section visible ; sans `game.js` → « / 124 » ; victoire → badge débloqué.
- [ ] **Step 2 :** `node tests/e2e.js` → échec.
- [ ] **Step 3 :** implémenter.
- [ ] **Step 4 :** `node tests/e2e.js` → vert.
- [ ] **Step 5 :** commit `Badges des boss`.

### Task 7 : scores entre amis

**Files:** Modify `social.js` ; Test `tests/e2e.js` (faux client Supabase décrit dans `CLAUDE.md`).

**Interfaces — Consumes:** `summary(raw)`, `scoreLines(raw)`, `snapshot()`.

- Sélection : `empires.select('user_id, base_level, fleet_power, planets, tier:state->tier, scores:state->scores, tierScore:state->tierScore')`.
- Tableau « Empires » : colonne « Palier » (`–` si 0), tri planètes, puis palier, puis puissance.
- Fiche ami : liste « nom · n manches » issue de `G()?.scoreLines({ ...ligne, planets: … })` ; sans `game.js`, rien. `scoreLines` accepte un objet `{ scores, tier, tierScore }` partiel et non fiable.
- `empireUpToDate` compare aussi `tier`, `tierScore` et `scores`.
- `sendEmpire()` envoie aussi les badges (`sendBadges()`).

- [ ] **Step 1 : scénarios e2e** : palier et scores affichés ; **RF5** : `scores: { caillou: '<img src=x onerror=alert(1)>' }`, `tier: 'abc'`, `scores: null` → aucune balise `img`, aucune erreur ; après une victoire, bouton « Mettre à jour » ; publication → `upsert` sur `empires` et `user_badges` journalisés ; ligne sans les nouveaux champs → affichée.
- [ ] **Step 2 :** `node tests/e2e.js` → échec.
- [ ] **Step 3 :** implémenter.
- [ ] **Step 4 :** `node --test tests/ ; node tests/e2e.js` → vert.
- [ ] **Step 5 :** commit `Paliers et scores des boss chez les amis`.

### Task 8 : documentation et non-régression

**Files:** Modify `CLAUDE.md`, `TESTS.md`.

- [ ] **Step 1 :** `CLAUDE.md` : fichiers et contrats (`combat.js`, `combat-ui.js`), section « Base stellaire » réécrite (assauts, combat, combos, déblocages, paliers), 134 badges, clés `tt.game` v2 et `tt.fight`, commandes de test.
- [ ] **Step 2 :** `node --test tests/ ; node tests/e2e.js` et `node --check` sur tous les `.js` et sur le `<script>` extrait d'`index.html` → aucune erreur.
- [ ] **Step 3 :** `TESTS.md` : section « Combats de boss » avec uniquement ce qui a été réellement exécuté, et en ⏳ la publication d'empire sur le vrai Supabase.
- [ ] **Step 4 :** commit `Documentation des combats de boss` (inclure la spec et le plan).
