# Mode « Avec un enfant » Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Exécution en session, sans relecture intermédiaire (demande : « en autonomie »).

**Goal:** 7 nouveaux exercices et un interrupteur d'accueil qui n'affiche que les 15 exercices « avec un enfant ».

**Architecture:** données dans `DEFAULT_EX` (champ `kid: true`), poses dans `demos.js`, filtre dans `renderHome()`.

**Spec:** `docs/superpowers/specs/2026-12-13-mode-enfant-design.md`

## Global Constraints
- Sans framework ni build ; textes en français, neutres en genre.
- Les `id` existants ne changent pas ; pauses inchangées (`rest: 90`), `inc: 0`.
- L'enfant n'apparaît pas dans les données.

## Review Focus
- Replier un groupe puis basculer l'interrupteur : l'état des groupes et les modes (`tt.ui`) sont conservés.
- Séance du jour en cours : en mode enfant son bandeau est masqué, et réapparaît à l'extinction.
- `tt.ui` absent ou abîmé : mode éteint.
- Id de badge en collision avec un préfixe existant (`et-` = triceps).
- Nouveaux exercices tenus : aucun texte « barre / suspendu ».

### Task 1 : les 7 exercices
**Files:** `index.html` (`DEFAULT_EX`, `BADGES`), `demos.js`, `game.js` (`SOURCE`, `RES.energy.from`), `tests/scenarios.js`
**Produces:** `kid: true` sur les 15 exercices de la spec ; `ours, crabe, flamant, chenille, grenouille, fusee, etoile`.
- [ ] Tests : 40 cartes, 298 badges affichés / 308 avec les boss, `demos-nouveaux-exercices` couvre les 7, scénario `enfant-badges-ids` (ids de badges uniques via `TT.BADGES` ou noms uniques), textes des tenus sans « suspendu ».
- [ ] Les voir échouer : `node tests/e2e.js`.
- [ ] Ajouter exercices (tableau de la spec), badges (`ou`, `cr`, `fl` : `timedBadges` comme `lateral` ; `ch`, `gr`, `fu`, `eto` : `repsBadges`), démos à 3 positions, `SOURCE` ⚡ pour `ours`, `crabe`, `flamant`.
- [ ] `node --test tests/*.test.js` et `node tests/e2e.js` au vert ; capture des 7 démonstrations.
- [ ] Commit.

### Task 2 : l'interrupteur
**Files:** `index.html` (HTML accueil, `el`, `renderHome()`), `tests/scenarios.js`, `CLAUDE.md`
**Produces:** `#kidToggle` (`role="switch"`), `tt.ui.kids`.
- [ ] Scénario `mode-enfant` : éteint par défaut ; clic → `aria-checked="true"`, 15 `.ex-card`, 0 `details.ex-section`, `#planBanner`/`#warmSplit`/`#stretchBanner` masqués, `tt.ui.kids === true` et `groups`/`modes` conservés ; second clic → 40 cartes, bandeaux revenus. Scénario `mode-enfant-memorise` : `tt.ui.kids` prérempli → 15 cartes.
- [ ] Le voir échouer, implémenter, le voir passer ; captures allumé / éteint (ordinateur).
- [ ] Mettre à jour `CLAUDE.md` (33 → 40, badges 308 / 298, tableau, `tt.ui`, mode).
- [ ] Commit.
