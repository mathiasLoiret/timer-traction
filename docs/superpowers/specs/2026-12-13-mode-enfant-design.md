# Mode « Avec un enfant » : conception

## Intention
Faire sa séance avec un enfant d'environ 5 ans. Un interrupteur sur l'accueil n'affiche que 15 exercices faisables ensemble, ludiques et utiles aussi à l'adulte.

## Objectifs, non-objectifs
- Objectifs : 15 exercices (8 repris, 7 nouveaux), disponibles pour tous les comptes ; filtre en un clic.
- Non-objectifs : l'enfant n'existe pas dans l'appli (ni profil, ni badges, ni score) ; aucun changement des pauses ; pas de routine guidée enfant.
- À éviter : modifier l'écran habituel au-delà des 7 nouvelles cartes, ou couper l'historique d'un mouvement en deux.

## Approches envisagées
1. Cinquième groupe « Jeux et animaux » : accueil habituel presque inchangé.
2. **Nouveaux exercices dans les groupes actuels (choisie par Mathias)** : pas de groupe en plus, « Au sol » passe de 8 à 15 cartes.
3. 15 exercices à part avec copies : objectifs indépendants, mais records coupés en deux et doublons.

## Les 15 exercices
Repris tels quels (mêmes réglages et records) : `deadhang`, `squats`, `pont`, `planche`, `superman`, `climbers`, `burpees`, `etir-papillon`.

Nouveaux, tous dans le groupe `floor` (sans matériel) :

| `id` | Nom | Type | Départ | Étoiles (cumul) | Badges | Ressource du jeu |
|---|---|---|---|---|---|---|
| `ours` | Marche de l'ours | tenu | 20 s | 2/10/30 min, 1 h, 2 h | 7, comme le gainage latéral | ⚡ |
| `crabe` | Marche du crabe | tenu | 20 s | idem | idem | ⚡ |
| `flamant` | Flamant rose (équilibre, un pied puis l'autre à chaque série) | tenu | 20 s | idem | idem | ⚡ |
| `chenille` | La chenille (mains qui avancent jusqu'à la planche, puis retour) | reps | 5 | 50/250/750/1500/3000 | 8, comme les dips | ⛏ |
| `grenouille` | Saut de grenouille | reps | 10 | 100/500/1500/3000/5000 | 8, comme les fentes | ⛏ |
| `fusee` | Saut de la fusée (accroupi, puis saut bras en l'air) | reps | 8 | 50/250/750/1500/3000 | 8, comme les dips | ⛏ |
| `etoile` | Sauts de l'étoile (jumping jacks) | reps | 20 | 100/500/1500/3000/5000 | 8, comme les fentes | ⛏ |

`inc: 0`, `sets: 0` (libre), `rest: 90`. Chaque nouveau a sa consigne (`how`), ses `tips` et sa démonstration à 3 positions dans `demos.js`. Les exercices tenus ont leurs propres textes (rien sur la barre).

## L'interrupteur
- Sur l'accueil, « 👨‍👦 Avec un enfant », au-dessus de la liste, `role="switch"`, même style que « Mode spatial ». Éteint par défaut, mémorisé dans `tt.ui.kids`.
- Allumé : une seule grille avec les 15 cartes (sans groupes), et les bandeaux Échauffement, Étirements guidés et Séance du jour sont masqués, car ils lancent d'autres exercices (**mon choix**).
- Allumé ou éteint, le reste ne change pas : flamme, badges, historique, Amis, mode spatial, pages d'exercice.
- La liste des 15 est un champ `kid: true` dans `DEFAULT_EX`.

## Conséquences
- 40 exercices au lieu de 33 ; le badge « Explorateur·rice » demande les 40 (acquis s'il est déjà gagné).
- La séance du jour ne pioche pas dans les nouveaux (**mon choix**).
- À mettre à jour : `game.js` (`SOURCE` pour les ⚡), `tests/scenarios.js` (compte de 33 cartes), `CLAUDE.md`.

## Laissé à la réalisation
Dessins des poses, textes des consignes et encouragements, noms et icônes des badges.

## Vérification
`node --test tests/*.test.js`, `node tests/e2e.js` avec un scénario pour l'interrupteur (15 cartes, choix conservé après rechargement), et captures des 7 démonstrations.
