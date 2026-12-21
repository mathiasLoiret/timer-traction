# Échauffement unique (fusion base + calisthénie)

## Pourquoi
Deux échauffements qui se recoupent (poignets, buste, pompes et tractions scapulaires en double), et aucun ne finit en cardio. On n'en garde qu'un : il commence très doucement (petites articulations) et se termine avec le rythme cardiaque haut.

## Objectifs
- Une seule routine d'environ 6 min, en 4 blocs : réveil articulaire → bas du corps → activation (sol puis barre) → montée cardio en crescendo.
- 5 s de transition par défaut, plus long quand on change de position.

## Non-objectifs / à ne pas casser
- Pas de changement de l'entrée d'historique (`exId: 'echauffement'`, `reps: 0`), des badges d'échauffement, du jeu (30 🔬) ni du social.
- Pas de réglage utilisateur de l'échauffement (toujours non réglable).

## Approches envisagées
- **A. Position par mouvement (`pos: 'debout' | 'sol' | 'barre'`), transition calculée** : 5 s, 10 s si la position diffère du mouvement précédent. Reste juste si on réordonne. **Retenue.**
- B. Durée de transition écrite à la main sur certains mouvements : plus souple, mais facile à oublier en déplaçant un mouvement.

## La routine (17 mouvements)
| # | Mouvement | Effort | Position |
|---|---|---|---|
| 1 | Ouvertures de mains | 15 s | debout |
| 2 | Moulinets de poignets | 15 s | debout |
| 3 | Moulinets de coudes | 15 s | debout |
| 4 | Cercles de bras | 15 s | debout |
| 5 | Rotations du buste | 15 s | debout |
| 6 | Mollets dynamiques | 15 s | debout |
| 7 | Squats lents | 20 s | debout |
| 8 | Pont fessier | 15 s | sol |
| 9 | Pompes scapulaires | 15 s | sol |
| 10 | Pompes sur les genoux | 15 s | sol |
| 11 | Gainage latéral · 1er côté | 15 s | sol |
| 12 | Gainage latéral · 2e côté | 15 s | sol |
| 13 | Suspension active | 15 s | barre |
| 14 | Tractions scapulaires | 15 s | barre |
| 15 | Jumping jacks | 25 s | debout |
| 16 | Montées de genoux (nouveau) | 20 s | debout |
| 17 | Burpees tranquilles | 20 s | debout |

Transitions : 10 s à chaque changement de position (avant 8 : debout → sol, avant 13 : sol → barre, avant 15 : barre → debout), 5 s sinon. Total : 280 s d'effort + 3 × 10 s + 14 × 5 s = 380 s → **6 min 20**. Plafond : 6 min 30 (si on dépasse, raccourcir d'abord les jumping jacks puis les squats).

Retirés : extensions d'épaules, résistance des pouces, montées sur orteils, cercles de coude soutenu, bateau, relevés de jambes, russian twist, compressions assises, dips légers (barres parallèles).

Enregistrement : à partir de **14** mouvements menés au bout sur 17.

## Ce qui change dans l'app
- `warmup.js` : `MOVES` remplacé par la routine ci-dessus (champ `pos`, textes `tip` repris des deux anciennes listes), `CALI` supprimé, nouvelles `frames` pour les montées de genoux et les burpees. Exposer une fonction (ex. `prepOf(moves, i)`) ou une constante `PREP_MOVE = 10` pour la transition longue.
- `index.html` : la durée de transition se calcule par mouvement partout où `rt.prep` était utilisé (déroulé, durée totale affichée, `dur` enregistrée). Suppression de la variante `calis`, du bandeau `#caliBanner` / `#warmSplit` (un seul bandeau) ; `#/echauffement-calisthenie` redirige vers `#/echauffement`. `WARMUP_MIN` = 14, texte d'intro mis à jour (barre au milieu, cardio à la fin).
- Les étirements guidés gardent leur transition fixe (`STRETCH_PREP`).
- Tests : scénarios calisthénie remplacés (redirection), test qui vérifie total ≤ 6 min 30 et la règle des transitions. CLAUDE.md (section Échauffement) mis à jour.

## Laissé au constructeur
Le dessin exact des nouvelles poses, la formulation des consignes, les ids des mouvements (non stockés).
