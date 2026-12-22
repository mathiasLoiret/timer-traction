# Refaire les films

Les vidéos de `films/` sont fabriquées sur l'ordinateur, une fois pour toutes ; l'appli n'a besoin que des MP4.

| Fichier | Rôle |
|---|---|
| `scenes.py` | les images des six films (formes, textes, moments) |
| `son.py` | la musique et les bruitages, synthétisés |
| `sprites.js` | exporte les dessins de l'appli (bâtiments, vaisseaux, planètes, bonhomme) |
| `planche.py` | planche contact d'un film, pour vérifier sans tout rendre |
| `rendre.py` | rendu complet |

## Installation
1. FFmpeg et ffprobe dans le `PATH`, Python 3.10 ou plus.
2. `python -m pip install numpy scipy skia-python uharfbuzz opencv-python-headless`
3. `git clone https://github.com/Leonxlnx/cinetic` (outil Cinetic Studio, licence MIT).

## Rendu
Depuis le dossier du projet, `TMP` étant un dossier temporaire :
```sh
node films/src/sprites.js TMP/sprites
python films/src/planche.py --sprites TMP/sprites --film victoire --output TMP/planche.png
python films/src/rendre.py --studio cinetic/skills/cinetic-studio/scripts --sprites TMP/sprites --work TMP/rendu --films victoire
```
Sans `--films`, les six sont rendus (quelques minutes, processeur très chargé ; `--jobs` pour en limiter le nombre).

Ce que l'appli ajoute par-dessus (planète, noms, chiffres) est décrit dans `FILMS` (`films.js`) : si une place ou un moment change dans `scenes.py`, le reporter là-bas, puis lancer `node tests/films.js <dossier>` et regarder les captures.

Police : Barlow Condensed (licence OFL, `police/OFL.txt`).
