# Base stellaire : plus de métal à partir du 23 décembre 2026

## Intention
Le métal est difficile à obtenir par rapport aux autres ressources : il représente environ 85 % du coût des bâtiments, mais moins de la moitié des gains d'une journée complète (90 ⛏, 30 à 40 ⚡, 100 🔬), et un HIIT n'en rapporte pas.

**Non-buts** : prix, combats, flamme, bonus des bâtiments et des planètes, points et badges inchangés.
**Échec si** : le gain d'une séance antérieure au 23 décembre 2026 change.

## Approches
- **A. Force doublée** : la plus simple, mais un HIIT ne rapporte toujours aucun métal.
- **B. Force doublée et HIIT partagé** — choisie par Mathias : remplacer la séance du jour par un HIIT fait aussi avancer la base. En échange, une séance peut donner deux ressources, et le HIIT donne moins d'énergie.
- **C. 5 ⛏ sur chaque série** : hausse comparable, mais plus d'un tiers viendrait des étirements.

## Design
Règle choisie selon la **date de la séance**, à partir du 23 décembre 2026 à 0 h (heure locale) :

| | Avant | À partir du 23 décembre |
|---|---|---|
| Série de force | 10 ⛏ | 20 ⛏ |
| Exercice de HIIT mené au bout | 10 ⚡ | 5 ⛏ + 5 ⚡ |
| Autres séries, échauffement | inchangé | inchangé |
| Plafond de métal par jour, avant bonus | 200 | 400 |
| Plafonds d'énergie et de science | 200 | 200 |

- La date est fixe et la même pour tout le monde. Une ancienne séance importée ou rapatriée garde l'ancienne règle.
- Chaque part d'un HIIT reçoit les bonus et le plafond de sa propre ressource.
- La prime de départ garde son taux et ses plafonds ; les séances qu'elle compte suivent la règle de leur date.
- Aucun changement de format dans les données enregistrées.

### Textes
- Page d'un exercice de force : « ⛏ Rapporte du métal · 20 par série ».
- HIIT : « ⛏ 5 métal + ⚡ 5 énergie par exercice mené au bout ».
- Page de la base : « 20 par série de force, 10 par autre série (30 par échauffement, HIIT : 5 ⛏ + 5 ⚡ par exercice) ». La phrase sur la flamme reste.
- Sous les ressources de la base : le HIIT est cité pour le métal et pour l'énergie.
- Récap d'un HIIT : les deux gains sont affichés.
- Ces textes suivent la date du jour : ils montrent l'ancienne règle jusqu'au 22 décembre au soir.

## Vérification
Tests automatiques : séance juste avant et juste après minuit, HIIT avant et après, plafonds de 400 et 200, bonus appliqués à chaque part, textes et récap. Mettre à jour `CLAUDE.md` et les tests existants des textes.
