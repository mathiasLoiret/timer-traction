# Films et logo animé

## Intention
Donner un effet cinéma aux moments forts de l'appli (boss, ouverture du mode spatial, grands paliers) avec le projet Cinetic, et animer le logo. Les films récompensent, ils ne font jamais attendre.

**Non-buts** : démonstrations d'exercices en vidéo, bande-annonce, bilan annuel.
**Échec si** : un film retarde ou perd une séance, cache une récup, ou si l'appli dépend des vidéos.

## Approches
- **A. Tout en vidéo** : une vidéo par boss et par palier. Spectaculaire, mais plus de 20 films, environ 40 Mo, et un nouveau rendu à chaque changement.
- **B. Mixte** — choisie par Mathias : six films communs, sur lesquels l'appli ajoute la planète, le nom ou le chiffre.
- **C. Tout en direct** : animations de l'appli, sans Cinetic. Très léger, moins riche.

Style choisi par Mathias sur maquettes : **affiche en aplats** (couleurs, police et dessins de l'appli), plutôt que rétro pixel ou cinéma spatial.

## Design
| Film | Durée | Quand | Ajouté par l'appli |
|---|---|---|---|
| Arrivée d'un boss | 4,5 s | lancement d'un combat, une fois par cible | planète, nom du boss, puissance |
| Victoire | 5 s | boss battu | planète, nom, manches ou palier |
| Ouverture | 15 s | première activation du mode spatial | rien |
| 100 séances | 4,5 s | badge débloqué en fin de séance | chiffre |
| 30 séances d'affilée | 4,5 s | badge débloqué en fin de séance | chiffre |
| 5 étoiles | 4,5 s | la séance franchit le 5e palier d'un exercice | exercice, cumul |

Choix faits en autonomie :
- arrivée du boss montrée une seule fois par cible, pour ne pas lasser à chaque nouvel essai ;
- bouton « Revoir l'ouverture » sur la base, car le mode est déjà activé chez les utilisateurs actuels ;
- interrupteur « Films » dans les Réglages ; aucun film si les animations sont réduites ;
- pendant la séance du jour, les films attendent le récap global ;
- au-delà de 2,5 s de chargement, on renonce au film ;
- logo en SVG + CSS (une vidéo n'apporterait rien), joué à l'arrivée sur l'accueil et au clic.

## Vérification
`node tests/films.js` (vraies vidéos), scénarios `films-*` (fausse vidéo), suite complète.
