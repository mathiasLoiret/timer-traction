# Accueil : carte « Ton entraînement » et enchaînement vers les étirements

## Pourquoi
L'accueil empile des entrées de même poids (séance du jour, échauffement, étirements) dans un ordre qui ne suit pas celui d'un entraînement (l'échauffement est sous la séance). Lancer un exercice habituel demande de déplier un groupe. En fin de séance, rien ne propose les étirements. But : en arrivant, savoir quoi faire en une seconde, et enchaîner naturellement.

## Objectifs
- Une carte unique **« Ton entraînement »** qui remplace les trois bandeaux, dans l'ordre : ① Échauffement → ② Séance → ③ Étirements.
- L'étape suivante est mise en avant (gros bouton), les étapes faites aujourd'hui sont cochées.
- Une rangée **« Récents »** : les exercices récents en un clic.
- Les récaps de fin de séance proposent **« Étirements guidés → »**.

## Non-objectifs / anti-objectifs
- Pas de parcours imposé ni enchaîné automatiquement : chaque étape reste facultative et cliquable à tout moment, dans n'importe quel ordre.
- Pages échauffement, séance du jour, étirements et exercice inchangées. Base stellaire, Amis, en-tête, flamme, groupes d'exercices et historique inchangés.
- Aucune nouvelle donnée stockée : tout est déduit de `tt.history` (et `tt.guided` pour « Reprendre »).

## Approches envisagées
- **A. Carte « Ton entraînement » + Récents + lien dans les récaps** — retenue : gain de clarté net, seul l'accueil change vraiment.
- B. Retouches (réordonner les bandeaux, Récents, lien) — moins de risque mais l'accueil reste chargé.
- C. Parcours enchaîné automatiquement — trop rigide pour les jours « juste des tractions », gros changements de navigation.

## Comportement
```
TON ENTRAÎNEMENT
 ① ♨️ Échauffement · 6:20             ✓ fait aujourd'hui
 ② 🎯 Séance du jour · ~25 min         [ COMMENCER ▶ ]     ← étape suivante = bouton plein
     ou un exercice : [Tractions] [Dead hang] [Pompes] [L-sit hang]
 ③ 🧘 Étirements guidés · 8:10         ensuite
```
- **Fait aujourd'hui** (même jour que `dayStart(Date.now())`) :
  - ① : une entrée d'échauffement (`isWarmup`) aujourd'hui (règle actuelle du bandeau).
  - ② : une séance d'un exercice **hors groupe `stretch`** aujourd'hui (séance du jour ou exercice libre, les deux comptent).
  - ③ : une séance d'un étirement de `STRETCH_ROUTINE` aujourd'hui (règle actuelle du bandeau).
- **Étape suivante** : la première étape non faite *après* la dernière étape faite (si la séance est faite sans échauffement, on propose les étirements, pas l'échauffement). Aucune faite → ①. Toutes faites → plus de bouton plein, message « Journée complète 💪 ».
- L'étape suivante a un bouton plein (`btn-go`) ; les autres restent des lignes cliquables discrètes, avec ✓ si faites. ② affiche « Reprendre ▶ » si une séance du jour est reprenable (règle actuelle).
- Clics : ① → `#/echauffement`, ② → `#/seance`, ③ → `#/etirements`, puce récente → `#/ex/<id>`.
- **Récents** : jusqu'à 4 exercices distincts les plus récemment faits (hors échauffement, ids présents dans `DEFAULT_EX`, étirements compris), dans l'ordre du plus récent. Rangée masquée sans historique.
- Une étape dont le module manque (`warmup.js`, `guide.js`, `demos.js`) est masquée ; la carte entière est masquée si aucune étape n'existe.
- **Mode « Avec un enfant »** : la carte entière est masquée (comme les bandeaux aujourd'hui).
- **Récaps** : récap d'un exercice (`#recap`) et récap de la séance du jour (`#planView`) gagnent un bouton secondaire « 🧘 Étirements guidés → » (vers `#/etirements`), absent si les étirements sont déjà faits aujourd'hui ou indisponibles, et absent après un exercice d'étirement. Le récap de l'échauffement ne change pas.

## Contraintes
- Pas de build, textes en français, tutoiement, `escapeHtml` pour tout `innerHTML`, couleurs via les variables existantes (`--go` pour l'étape suivante, `--rest` échauffement, `--blue` étirements).
- Ordinateur d'abord ; rester lisible sous 760 px.
- Tests e2e : scénarios des bandeaux (`echauffement-unique`, `mode-enfant`, `seance-*`) adaptés ; nouveaux scénarios pour l'étape suivante, les ✓, Récents et le lien des récaps. CLAUDE.md (section `#homeView`) mis à jour.

## Laissé au constructeur
Le détail visuel de la carte (espacements, taille des puces), les ids HTML, les libellés secondaires.
