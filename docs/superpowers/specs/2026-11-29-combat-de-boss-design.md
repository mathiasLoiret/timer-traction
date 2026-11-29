# Base stellaire : combats de boss, combinaisons et ressource par exercice

Document de conception — 29 novembre 2026. « *(choix proposé)* » signale une décision prise pendant la rédaction, à vérifier. Le reste a été vu et accepté en discussion.

## Intention

Aujourd'hui les vaisseaux ne donnent qu'un chiffre de puissance, utile pour passer 10 planètes au tirage au sort. Les plus gros sont toujours les plus rentables : aucune composition à choisir, et plus rien à faire ensuite. On veut **donner un intérêt aux vaisseaux** et **ajouter du temps de jeu** : après l'entraînement, 3 à 5 minutes de combat contre un boss, où les décisions et la composition de la flotte comptent.

## Objectifs
- Un combat de boss au tour par tour, avec des ordres à chaque manche.
- Des combinaisons entre vaisseaux qui rendent la composition de la flotte intéressante.
- De nouvelles combinaisons et de nouveaux vaisseaux à chaque boss vaincu.
- Du prestige : badges et meilleurs scores visibles par les amis.
- La ressource rapportée affichée sur la page de chaque exercice.

## Hors sujet
- Nouvelle source de ressources (un combat n'en rapporte aucune).
- Combat entre joueurs, temps réel, minuteries d'attente.
- Nouvelle table ou migration Supabase.

## Ce qui serait un échec
- Gagner en cliquant « Tirer » sans réfléchir.
- Pouvoir enchaîner les combats sans faire de sport.
- Perdre la moindre progression existante (base, vaisseaux, planètes).
- Changer quoi que ce soit à l'appli quand le mode spatial est éteint.
- Un combat qui dure bien plus de 5 minutes.

## Contraintes
- HTML/CSS/JS sans framework, sans dépendance nouvelle, sans build. Marche en `file://`.
- Facultatif comme le reste du jeu : sans `combat.js`, l'appli et la base fonctionnent.
- `empires.state` est limité à 5000 octets : ce qui est publié doit rester compact et ne pas grossir avec le nombre de séances ou de combats.
- Les anciennes données `tt.game` et les anciens fichiers d'export restent lisibles. Les `id` existants ne changent pas.
- Interface en français, tutoiement, formulations neutres en genre.

## Approches considérées

| Approche | Pour | Contre |
|---|---|---|
| **A. Fichier `combat.js` à part (retenue)** | règles séparées de l'affichage, combats simulables automatiquement pour l'équilibrage | un contrat de plus entre fichiers |
| B. Tout dans `game.js` | rien à brancher | fichier plus que doublé, mêlant économie, combat et affichage, difficile à tester |
| C. A, livrée en deux temps | jouer et ajuster plus tôt | deux passages de réalisation et de tests |

Choix : **A, livrée d'un seul bloc**.

Pour la façon de jouer, trois styles ont été comparés sur croquis : **ordres à chaque manche** (retenu), placement sur grille (plus calme, puzzle), cartes (plus de hasard, plus long à équilibrer).

## Les assauts
- Un **entraînement** (au sens `groupSessions()`) contenant au moins un exercice donne **un assaut**. L'échauffement seul n'en donne pas. Ajouter des exercices au même entraînement n'en donne pas un second.
- Réserve de **3 assauts** maximum.
- **Un assaut offert** à l'arrivée de la fonctionnalité. Les entraînements antérieurs n'en donnent pas.
- Le droit vient de l'historique ; `tt.game` ne garde que ce qu'il faut pour savoir ce qui a été dépensé.
- Lancer un combat coûte **un assaut et le carburant** (énergie) du boss. Il faut au moins un vaisseau.
- Le récap d'un entraînement signale l'assaut disponible, avec un lien vers la base. *(choix proposé)*

## Le combat
Il remplace le bouton « Attaquer » et son tirage au sort. Les **10 planètes** et leur ordre restent ; chacune a son boss.

- Chaque type de vaisseau possédé forme une **escadrille**. La flotte est figée au lancement.
- À chaque manche, le boss **annonce son attaque**, puis tu donnes **jusqu'à 3 ordres**, un par escadrille au plus. Une escadrille sans ordre n'agit pas. *(choix proposé)*
- Actions *(choix proposé pour l'amiral et les nouveaux)* :

| Escadrille | Actions |
|---|---|
| Chasseurs | Tirer / Esquiver |
| Corvettes | Tirer / Protéger |
| Croiseurs | Tirer / Charger |
| Amiral | Tirer / Commander (un ordre de plus à la manche suivante) |

- Les pertes réduisent la force de l'escadrille **pour ce combat seulement** : aucun vaisseau n'est détruit pour de bon.
- **Victoire** : boss à zéro. **Défaite** : toute la flotte hors de combat, ou boss encore debout après **10 manches** *(choix proposé)*. Une victoire typique prend 6 à 10 manches.
- Défaite : assaut et carburant perdus, boss remis à neuf.
- **Combat interrompu** (page fermée, navigation) : repris à l'identique. Recharger ne permet pas de rejouer une manche ni d'obtenir un autre tirage.
- Abandon possible, avec confirmation, compté comme une défaite. *(choix proposé)*
- Le combat en cours n'est pas publié avec l'empire. Dans un export ou entre deux navigateurs, il n'est pas repris : l'assaut reste dépensé. *(choix proposé)*

## Combinaisons
- Une combinaison associe **deux types de vaisseaux**. Elle occupe l'ordre des deux escadrilles à la place de leurs actions, puis doit se recharger quelques manches. *(choix proposé)*
- **2 au départ** : chasseurs + corvettes, chasseurs + croiseurs. *(choix proposé pour les paires)*
- Les 10 boss débloquent **3 nouveaux vaisseaux et 7 combinaisons**. *(choix proposé pour la répartition)*
- Nouveaux vaisseaux *(choix proposé)* : bombardier (tir lourd qui perce les défenses), porte-bouclier (protège toute la flotte), ravitailleur (répare). Ils s'achètent ensuite avec les ressources, comme les autres.
- Les planètes **déjà conquises** donnent immédiatement leurs déblocages et leurs badges.

## Équilibrage *(choix proposé)*
Les défenses actuelles des planètes (20 à 5000) servent de repère de puissance conseillée, affichée avant le combat :
- flotte à environ 0,7 × le repère ou moins : victoire quasi impossible ;
- flotte au repère : gagnable en jouant bien ;
- flotte à 1,3 × et plus : gagnable avec des choix raisonnables, jamais en répétant « Tirer ».

Aucune composition d'un seul type ne doit être la meilleure partout. Chaque combinaison doit avoir au moins un boss où elle est un bon choix.

## Après la 10ᵉ planète
Les boss reviennent en **version renforcée**, par paliers, sans limite. Chaque victoire fait monter d'un palier ; les boss se succèdent dans l'ordre des planètes, en boucle, de plus en plus forts. Pour les paliers, seuls le palier atteint et le dernier score sont conservés (limite de taille). *(choix proposé)* Mêmes coûts en assaut et en carburant que la planète d'origine. Récompense : le palier atteint et les scores, sans nouveau bonus de ressources.

## Récompenses et prestige
- Boss vaincu : planète conquise avec son **bonus actuel** (inchangé, sur les séances suivantes), déblocage, **badge** (10 en tout).
- **Score** = nombre de manches de la victoire, le plus bas étant le meilleur. Il est fixé à la victoire ; on ne rejoue ni un boss ni un palier vaincu. *(choix proposé)* Les planètes conquises avant n'ont pas de score.
- Amis : le palier renforcé apparaît dans le tableau « Empires », le détail des scores dans la fiche de l'ami. Publication **manuelle**, comme aujourd'hui, et « Mettre à jour » apparaît quand un score ou un palier a changé.
- Les badges de boss ont leur groupe « Base stellaire » sur la page badges, visible seulement si le mode a déjà été activé ou si l'un d'eux est gagné. *(choix proposé)*

## Ressource sur les pages d'exercice
Mode spatial activé : sous le titre, « ⛏ Rapporte du métal · 10 par série » (⚡ énergie ou 🔬 science selon l'exercice). Page échauffement : « 🔬 30 science par échauffement ». Valeurs de base, sans les bonus. La correspondance vient de la table du jeu, sans copie. Mode éteint : rien.

## Écran de combat (croquis)
```
Manche 3 / 10                👾 Boss ████████░░░░
⚠ Il vise tes chasseurs      Ordres : ●●●

[Chasseurs ×8]   [Corvettes ×3]   [Croiseur ×1]
 Tirer/Esquiver   Tirer/Protéger   Tirer/Charger

✨ Combo « Essaim » (chasseurs + croiseur) : prêt
                  [ Valider la manche ]
```
On doit comprendre d'un coup d'œil ce que le boss prépare, ce qu'il reste à la flotte et ce que la manche précédente a donné. Conçu pour l'ordinateur, thème sombre, avec `prefers-reduced-motion` respecté.

## Vérification
- Script de simulation sur `combat.js` : pour chaque boss et plusieurs flottes, comparer « toujours tirer », hasard et une stratégie raisonnable aux repères d'équilibrage.
- Tests headless : gain et réserve des assauts, combat repris après rechargement, ancien `tt.game`, mode éteint, `combat.js` absent.
- Mise à jour de `CLAUDE.md` (architecture, règles, nombre de badges, données) et de `TESTS.md`.

## Laissé à la réalisation
Valeurs chiffrées, comportements et noms des boss, effets et noms des combinaisons, ordre des déblocages, prix et niveau de chantier requis des nouveaux vaisseaux, dessins, format exact des données, contrat entre `game.js` et `combat.js`, textes.
