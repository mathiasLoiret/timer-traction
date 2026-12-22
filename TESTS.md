# Tests — comptes, envoi et page Amis

Légende : ✅ testé et validé · 🧪 validé avec un faux serveur Supabase (simulé dans le navigateur) · ⏳ à faire après l'exécution de `supabase/schema.sql` (besoin du vrai serveur et de deux comptes).

Méthode : Chrome headless sur une copie de l'app avec des données injectées (voir CLAUDE.md, « Lancer / tester »). Exécuté le 24/11/2026.

## Non-régression

- ✅ **Sans compte, l'app fonctionne comme avant.** Séance de pompes, récap, historique, badges : OK. Aucun bouton d'envoi n'apparaît pour un invité. Seul ajout visible : le bouton « 👥 Amis · invité·e » et une phrase discrète dans le récap.
- ✅ **Migration des données existantes.** 2 100 anciennes séances sans id (dont certaines sans `exId`) : toutes gardées, 2 100 ids uniques, triées, `tt.schema = 2`, une sauvegarde `tt.backup.<date>` créée.
- ✅ **Relancer l'app ne relance pas la migration.** Après rechargement : 2 100 séances, toujours une seule sauvegarde, mêmes ids.
- ✅ **Plus de limite à 2 000 séances.** 2 100 séances + 1 nouvelle = 2 101, rien n'est tronqué.
- ✅ **Nouvelle séance.** Elle reçoit un id. Un double clic sur « Fin de l'exercice » n'enregistre qu'une séance.

## Sécurité des données (local)

- ✅ **Import d'un fichier invalide** (JSON cassé, ou sans historique) : message d'erreur, aucune donnée modifiée.
- ✅ **Import du même contenu** : « Rien de nouveau », aucun doublon.
- ✅ **Import avec 2 nouvelles séances + 1 doublon** : +2 séances, le badge du fichier est ajouté. Réimporter le même fichier n'ajoute rien.
- ✅ **Effacer l'historique.** Refusé si on ne tape pas « SUPPRIMER ». Accepté sinon, avec export automatique d'un fichier juste avant. Les badges sont conservés.
- ⏳ **Stockage plein** : le bandeau rouge et le toast « Séance NON enregistrée » sont codés (`store.set`), mais pas simulés.

## Envoi, retrait, rapatriement

- 🧪 **Rapatriement à la connexion.** Une séance présente seulement sur le serveur est ajoutée à l'historique local, et son badge aussi. Le statut « ✓ Envoyé » est reconstruit.
- 🧪 **Envoi.** `upsert` sur l'id. Points = 10 + 8 séries = 18. Le résumé et le payload (2 séances) sont corrects. Les badges partent avec `ignoreDuplicates`.
- 🧪 **L'entraînement grandit** (nouvelle séance dans l'heure) : le récap et la carte affichent « 🔄 Mettre à jour ».
- 🧪 **Retirer** → `update deleted_at`, et le bouton devient « 📤 Renvoyer ».
- ⏳ **Vider le stockage du navigateur puis se reconnecter** : historique et badges restaurés depuis le serveur, pour les entraînements envoyés.
- ⏳ **PC A et PC B avec chacun des séances, même compte** : après envoi des deux côtés et reconnexion, chacun a l'union.
- ⏳ **Se connecter sur ce navigateur avec un autre compte** : la confirmation est demandée avant de fusionner. Si on refuse, on est déconnecté et rien ne change.
- ⏳ **Se déconnecter** : les séances locales restent.

## Sécurité / RLS (deux comptes)

- 🧪 **Un pseudo `<img src=x onerror=alert(1)>`** s'affiche comme du texte, dans le classement, le podium, le fil et la fiche ami. Aucune balise n'est créée.
- ⏳ **Un visiteur non connecté ne peut rien lire** : `curl …/rest/v1/workouts` avec la clé publishable doit renvoyer 401 ou `permission denied`.
- ⏳ **Un compte sans code d'invitation** ne voit ni le classement ni le fil (listes vides).
- ⏳ **Un utilisateur ne peut ni modifier ni supprimer les entraînements ou badges d'un autre.** Test dans la console du navigateur connecté : `sb.from('workouts').update({points:500}).eq('user_id','<autre id>')` → 0 ligne modifiée. `delete` → refusé.
- ⏳ **Code d'invitation faux** → « Code d'invitation incorrect ». **Pseudo déjà pris** → message clair.

## Connexion par lien

- 🧪 **Demande du lien** : `emailRedirectTo` = adresse de la page, l'écran « Consulte tes emails » s'affiche.
- 🧪 **Retour avec une erreur, ou avec un `?code=` inutilisable** : page Amis avec un message clair, `?code=` retiré de l'adresse.
- ⏳ **Clic sur le vrai lien** (site en ligne, même navigateur) : connecté·e, puis création du profil.

## Page Amis

- ✅ **Sans compte** : le formulaire de connexion s'affiche (supabase-js chargé depuis le CDN).
- 🧪 **Classement** : podium du top 3, ma ligne en évidence, compte à rebours jusqu'à lundi 00:00 (Paris).
- 🧪 **Fil** : entraînements et badges, dates relatives en français, badges d'une même personne regroupés, badge inconnu affiché par son id.
- 🧪 **Fiche ami** : nombre d'entraînements, séries, série de jours, badges.
- ⏳ **Bascule du lundi 00:00, heure de Paris** : insérer des entraînements datés du dimanche 23:30 et du lundi 00:30 (heure de Paris) et vérifier `leaderboard_week`.
- ⏳ **Hors ligne** : la dernière version en cache s'affiche avec « ⚠ hors ligne · mis à jour il y a X ».
- ⏳ **Une séance envoyée apparaît dans le classement et le fil d'un autre compte** après « ↻ Rafraîchir ».

## Classement « Depuis toujours » et « Tout envoyer »

Exécuté le 26/11/2026, Chrome headless.

- 🧪 **Deux classements** : semaine puis « Depuis toujours », podium et tableau, pseudo piégé affiché comme du texte.
- 🧪 **Vue `leaderboard_total` absente** : seule la seconde carte disparaît, empires et fil intacts.
- 🧪 **Tout envoyer** (12 entraînements) : 9 proposés (jamais envoyés ou modifiés) ; exclus : celui à jour, le retiré, et un nouvel id reprenant une séance retirée.
- 🧪 **Erreur au 4e envoi** : arrêt, message avec 3 envoyés, bouton « Tout envoyer (6) » ; la relance envoie les 6, puis le bouton disparaît.
- ⏳ **Après avoir relancé `supabase/schema.sql`** : la vue réelle donne les bons totaux (retirés exclus), lisible par les membres seulement.
- ⏳ **À la main** : « Tout envoyer » sur le vrai historique.

## Échauffement

Exécuté le 26/11/2026, Chrome headless en temps accéléré.

- ✅ **Parcours complet** : 4 min 50, 12/12, une seule entrée (`reps: 0`), badges « Premier pas » et « Mise en route », bandeau « ✓ fait aujourd'hui ».
- ✅ **Règle des 10/12** : 2 mouvements passés → enregistré ; 3 passés → rien d'enregistré, aucun badge.
- ✅ **Pause** (Espace et bouton) : le temps et l'animation sont figés.
- ✅ **Quitter / Terminer** : refus de la confirmation → on reste ; acceptation → rien d'enregistré.
- ✅ **Avec un exercice** (échauffement puis pompes) : un seul entraînement, « 1 exercice · 1 série ». Les cartes d'exercice ne sont pas touchées par un échauffement.
- ✅ **Import d'un export contenant l'échauffement** : aucun doublon.
- ✅ **Sans `warmup.js`** : bandeau masqué, accueil normal, `#/echauffement` renvoie à l'accueil.
- 🧪 **Envoi** : seul → 0 série, 10 pts, résumé « Échauffement » ; avec 1 série de pompes → 11 pts.
- ✅ **Visuels** : captures des deux poses des 12 mouvements ; animation vérifiée avec un `requestAnimationFrame` simulé ; deux poses fixes avec « réduire les animations ».
- ⏳ **À la main** : lisibilité des mouvements en action, volume et rythme des bips, durée de transition suffisante pour rejoindre la barre.

## Série (flamme)

Nouvelle règle : 3 jours de repos au plus, 2 jours d'entraînement par semaine. Exécuté le 26/11/2026.

- ✅ **Calcul** (`streakInfo()` extraite d'`index.html`, Node, heure de Paris) : écarts de 4 et 5 jours, quota hebdomadaire, semaine de démarrage exemptée, dates limites, doublons, changements d'heure et d'année, dates futures.
- ✅ **Bandeau d'accueil** : aucune séance, série en cours (séance faite ou non), dernier délai, série éteinte.
- ✅ **Échauffement seul** : n'allume pas la flamme et ne la prolonge pas ; la phrase du récap le dit.
- ✅ **Badges** : « En feu » se débloque à 3 séances d'affilée ; un badge de série déjà gagné est conservé.
- 🧪 **Fiche ami** : série calculée avec la même règle, entraînement à 0 série ignoré.

## 14 exercices, étoiles et compteur de badges

Exécuté le 26/11/2026.

- ✅ **Définitions** (Node) : 14 exercices, 124 badges, aucun id ni nom en double, 5 paliers d'étoiles croissants, textes complets pour les exercices tenus.
- ✅ **Une séance sur chacun des 10 nouveaux exercices** (les tenus arrêtés avant la fin) : unités et pluriels, consigne, textes de préparation et d'effort, récap, étoiles et compteur.
- ✅ **Étoiles** : vides, à moitié, complètes, avec un historique injecté ; anciens badges conservés.
- ✅ **Accueil** : trois sections, 2 colonnes en large, 1 en étroit.
- ✅ **Non-régression** : scénarios d'échauffement (12 mouvements, 4 min 50) et calcul de la série relancés.
- ✅ **Échauffement unique (2026-12-21)** : `tests/warmup.test.js` (17 mouvements, positions, transitions 10 s aux changements de position, 6 min 20) ; scénario e2e `echauffement-unique` (un seul bandeau, 6:20 sur l'accueil et dans l'intro, minimum 14, ancienne adresse calisthénie redirigée) ; captures des 17 vignettes vérifiées.
- ⏳ **À la main** : réglages de départ des nouveaux exercices, paliers d'étoiles, lisibilité des 2 nouveaux bonshommes en mouvement.

## Page Réglages et nombre de séries

Exécuté le 26/11/2026, Chrome headless.

- ✅ **Page** : 14 exercices en trois groupes, saisie enregistrée, résumé et durée lisible mis à jour, ouverture directe sur l'exercice depuis sa page.
- ✅ **Valeurs invalides** (vide, 0, négatif, décimale, trop grande, texte) : ignorées, le champ reprend la dernière valeur valide.
- ✅ **Réinitialisation** d'un exercice et de tous (refus de la confirmation → rien ne change).
- ✅ **Anciens réglages** relus ; valeurs hors bornes ramenées dans les bornes.
- ✅ **Séries fixées** : fin automatique après la dernière (reps, tenu complet, tenu lâché), nombre exact enregistré, arrêt avant la fin possible, mode libre inchangé.
- ✅ **Lien pendant une séance** : confirmation ; refus → la séance continue.
- ✅ **Non-régression** : échauffement, nouveaux exercices, calcul de la série.

## Démonstration de la position (3 images)

Exécuté le 26/11/2026, Chrome headless.

- ✅ **14 exercices** : 3 poses chacun, articulations cohérentes, bloc affiché sur chaque page.
- ✅ **Animation** (avec un `requestAnimationFrame` simulé) : 1 → 2 → 3 puis retour, vignette surlignée ; arrêtée en quittant la page et pendant le récap.
- ✅ **Réduire les animations** : les 3 vignettes seules. **Sans `figures.js`/`demos.js`** : bloc masqué, la séance fonctionne.
- ✅ **Place** : en 1280 × 950, le bouton principal reste visible sans défiler (pas sur écran étroit).
- ✅ **Non-régression** : échauffement (dessin déplacé dans `figures.js`), page Réglages, séries fixées.
- ⏳ **À la main** : les positions sont-elles compréhensibles en mouvement (surtout dips, tuck sit, L-sit une jambe, étirements) ?

## Base stellaire (mode spatial)

Exécuté le 26/11/2026, Chrome headless en temps accéléré.

- ✅ **Mode éteint** : pas de bandeau, `#/base` renvoie à l'accueil. **Sans `game.js`** : interrupteur masqué, accueil et séances normaux.
- ✅ **Activation** avec 300 anciennes séances : prime plafonnée (600 / 400 / 200). Éteindre le mode conserve la base.
- ✅ **Boucle** : séance → gain dans le récap, construction, vaisseaux, attaque (résultat enregistré avant l'animation), export contenant la base.
- ✅ **`tt.game` corrompu** : valeurs ignorées, solde affiché à 0, pas d'erreur.
- ✅ **Équilibrage** (simulation Node, entraînements copieux, flamme au maximum, dépenses automatiques) : premier vaisseau au 2e entraînement au plus tard, dernière planète vers 31 semaines.
- ✅ **Captures** : accueil, page base en large et en étroit, bataille.
- 🧪 **Empires** : publication, mise à jour, retrait, carte et fiche ami (pseudo échappé), table absente (classement et fil intacts), reprise à la connexion sur un navigateur sans progression.
- ⏳ **Après avoir relancé `supabase/schema.sql`** : publication réelle, lecture par un second compte, empire retiré invisible pour les autres, écriture sur la ligne d'un autre refusée.
- ⏳ **À la main** : plaisir de jeu, prix et défenses, animation de bataille.

## Combats de boss

Exécuté le 30/11/2026. Remplace l'attaque au tirage au sort décrite ci-dessus. Commandes : `node --test tests/*.test.js` et `node tests/e2e.js`.

- ✅ **Moteur** (Node) : actions, combinaisons, recharges, bouclier, nova, victoire, défaite à la 10ᵉ manche, reprise après sérialisation, combats abîmés rejetés, 7 types ou un seul type : toujours terminés.
- ✅ **Équilibrage** (simulation, un joueur automatique qui anticipe 2 manches, flottes de 1 à 3 types) : pour les 10 boss, ≤ 5 % de victoires à 0,7 × la puissance conseillée, ≥ 50 % à 1,0, ≥ 90 % à 1,3, aucune victoire en tirant sans réfléchir ; chaque combinaison sert au moins une fois ; aucun type seul n'est le meilleur partout.
- ✅ **Jeu** (Node) : ancienne base conservée, assauts (réserve, échauffement, import, date future), deux onglets, reprise, déblocages, paliers, état publié sous la limite.
- ✅ **Chrome headless** : victoire complète, ordres et combinaisons, reprise après rechargement, abandon, sans `combat.js` ou `combat-ui.js`, mode éteint, ressource sur les pages, assaut dans le récap, badges, scores des amis (données hostiles) et publication.
- 🧪 **Empires** : scores et publication avec un faux serveur Supabase.
- ⏳ **Sur le vrai Supabase** : lecture des paliers et scores (`state->scores`), publication, badges visibles par un second compte.
- ⏳ **À la main** : plaisir de jeu, difficulté ressentie, paliers renforcés (non simulés), lisibilité sur écran étroit.

## 32 exercices, accueil en groupes, étirements guidés
- ✅ **Accueil** (e2e `accueil-groupes`) : 4 groupes repliables (Force ouverte par défaut), choix mémorisé dans `tt.ui`, 32 cartes compactes, stats et badges sur la page de l'exercice.
- ✅ **Démonstrations** (e2e `demos-nouveaux-exercices`, planche contact `capture-demos`) : 3 poses pour chacun des 18 nouveaux exercices.
- ✅ **Étirements** : tenue unique qui s'arrête seule (`etirement-tenue-unique`), ancien réglage « libre » ramené à 1 série (`etirement-ancien-reglage-libre`), routine guidée = une séance par étirement mené au bout, comptée pour la série (`routine-etirements`).
- ✅ **Badges** : 247 au total (237 sans le mode spatial), noms uniques (`badges-noms-uniques`).

## Mode série / incrémental
- Scénario e2e `mode-serie-incremental` : question à la première ouverture (tractions), exemples « 1, 1, 1 » / « 1, 2, 3 », bouton principal bloqué, objectif constant en mode série, choix mémorisé, aucune question pour les exercices à `inc = 0` (pompes). Résultat : réussi.

## Tractions australiennes
- Exercice `australiennes` (force, reps, 8 par série) : démonstration à 3 positions vérifiée (scénario `demos-nouveaux-exercices` + capture), 8 badges (total 255, 245 tant que le mode spatial n'a jamais été activé), accueil à 33 exercices. 24 / 24 scénarios e2e réussis.

## Accueil « Ton entraînement » (2026-12-21)
- ✅ Carte à 3 étapes (scénarios `accueil-parcours`, `accueil-parcours-sans-echauffement`) : étape suivante selon l'historique du jour (rien → échauffement, échauffement → séance, séance seule → étirements, étirement seul → repli sur l'échauffement, tout → « Journée complète »), ligne masquée sans `warmup.js`. Récents (`accueil-recents`) : 4 exercices distincts, sans échauffement, un clic ouvre l'exercice. « Étirements guidés → » dans les récaps (`recap-etirements`, `seance-recap`), absent après un étirement. 42 / 42 scénarios e2e, 91 tests unitaires ; captures de l'accueil et du récap vérifiées.

## HIIT de 10 min (2026-12-22)
- ✅ `tests/hiit.test.js` : 10 exercices dans l'ordre, 10 min pile, poses complètes et dans le cadre.
- ✅ Scénarios `hiit-complet` (déroulé, 5 exercices sur 10 enregistrés, flamme, badge, séance du jour cochée, historique), `hiit-trop-court` (4 exercices : rien d'enregistré), `hiit-sans-fichier` (ligne masquée, anciennes données intactes).
- ⬜ À vérifier à la main : ressemblance des gestes avec la vidéo (pompe scorpion, squat cosaque, gainage d'un côté à l'autre), écrits d'après les sous-titres seulement.

## Étirements guidés raccourcis (2026-12-22)
- ✅ 5 étirements en 7 tenues, 4:05 (scénarios `routine-etirements` et `accueil-parcours`).

## Films et logo animé (2026-12-22)
- ✅ Vraies vidéos (`node tests/films.js`) : les six se chargent, ont la bonne durée et se ferment seules ; captures vérifiées (planète dans son anneau, noms longs).
- ✅ Scénarios `films-boss`, `films-ouverture`, `films-grands-moments`, `films-seance-du-jour`, `films-coupes`, `films-video-absente`, `films-sans-fichier` : enregistrement avant le film, Passer, Espace sans effet sur la séance, messages retenus, réglage, repli.
- ⬜ À vérifier à la main : le son (volume, musique) et la fluidité sur l'appli en ligne.
