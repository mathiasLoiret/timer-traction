# Séance du jour (séance guidée corps entier)

## Intention
Lancer une séance cohérente sans choisir les exercices un par un.

**Non-buts** : pas de choix de durée ni de thème, pas de suivi de la charge (lest), pas d'écran de séance séparé, pas de tirage au hasard.
**Échec si** : il faut encore réfléchir à la suite pendant la séance, ou la séance guidée compte autrement qu'une séance normale.

## Approches
1. **Enchaîner les pages d'exercice actuelles** — retenue : plus petit changement ; records, tenues, modes, badges, historique, social et base stellaire marchent tels quels.
2. Un lecteur à part, comme l'échauffement — plus fluide, mais comptage des séries, tenues et records à recoder et à maintenir en double.
3. Une liste de 4 liens — écartée : il reste à cliquer et à penser à la suite.

## Design
**Entrée** : un grand bouton « Séance du jour » sur l'accueil → écran qui liste les 4 exercices et leur objectif, avec « Commencer » et « Échauffement d'abord » (facultatif ; on revient à la séance du jour après le récap de l'échauffement).

**Composition** : un exercice par famille, dans cet ordre, 3 séries chacun (≈ 25 min).

| Famille | Candidats |
|---|---|
| Tirage | tractions, australiennes |
| Poussée | pompes, piquées, déclinées, diamant (pas de dips) |
| Jambes | squats, fentes, squat bulgare, pont fessier |
| Gainage | planche, tuck sit, superman, L-sit à la barre, gainage latéral |

Gainage latéral : **4 séries** au lieu de 3, côtés alternés (« côté gauche / côté droit »), pour que les deux côtés soient égaux.

**Autre exercice** : bouton sur l'écran de départ (à côté de chaque exercice) et sur la page de l'exercice tant qu'aucune série n'est validée. Chaque appui propose le candidat suivant de la même famille (même ordre « le moins récent d'abord »), en boucle.

Dans chaque famille : l'exercice fait **le moins récemment** (jamais fait d'abord ; égalité → ordre du tableau). Calculé depuis l'historique, donc la variation est automatique et sans hasard.

**Déroulé** : la page de l'exercice habituelle, avec « Séance du jour · exercice n / 4 », « Ensuite : … » et « Passer cet exercice ».
- Objectifs, pauses et mode (série / incrémental) = ceux de l'exercice ; seul le nombre de séries est forcé à 3, sans toucher aux réglages.
- Fin d'un exercice (3e série ou « Fin de l'exercice ») : enregistrement normal, pause avec la durée de récup (passable), puis l'exercice suivant s'ouvre seul. Pas de récap intermédiaire ; records et badges restent fêtés en toast.
- « Je n'ai pas réussi » sans série validée : on reste sur l'exercice (réessayer ou passer).
- Fin : un récap de la séance entière (les exercices faits, durée, records, badges, gains de la base, « Envoyer »). Les 4 entrées forment un seul entraînement.

**Interruption** : quitter demande confirmation ; ce qui est fait reste enregistré. La composition et l'avancement sont gardés ; l'accueil propose « Reprendre la séance » pendant 1 h (`SESSION_GAP`), ensuite une nouvelle séance est composée.

**Conseil de lest** : dans la séance guidée seulement, si la dernière séance de l'exercice avait au moins 3 séries toutes au-dessus d'un seuil : « Facile pour toi ? Essaie avec un gilet lesté ou un poids. » Rien n'est enregistré.

| tractions | australiennes | pompes | piquées | déclinées | diamant | squats | fentes | bulgare | pont | planche | L-sit barre | latéral |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 8 | 15 | 20 | 12 | 15 | 12 | 25 | 24 | 15 | 30 | 60 s | 20 s | 45 s |

Pas de conseil pour le tuck sit et le superman.

**Tests** : composition (rotation, jamais fait, égalité), enchaînement des 4 exercices, autre exercice, passer, 4 séries du gainage latéral, reprise, réglages inchangés ; mode invité et mode spatial.

## Laissé à la réalisation
Forme exacte du bouton, du bandeau d'avancement et du récap ; route et clé de stockage de la séance en cours.
