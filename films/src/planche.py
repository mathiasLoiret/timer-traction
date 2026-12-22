"""Planche contact d'un film, pour vérifier sans tout rendre.
python films/src/planche.py --sprites <dossier> --film victoire --temps 0.3,1.2,2 --output planche.png"""
import argparse
import cv2 as cv
import numpy as np
import scenes

a = argparse.ArgumentParser()
for n in ("sprites", "film", "output"):
    a.add_argument("--" + n, required=True)
a.add_argument("--temps", default="")
a = a.parse_args()
scenes.CONFIG["sprites"] = a.sprites
at, end = scenes.scene(a.film), scenes.DUREES[a.film]
times = [float(x) for x in a.temps.split(",")] if a.temps else [end * (k + .5) / 20 for k in range(20)]
tiles = []
for t in times:
    im = cv.resize(at(t, 0), (480, 270), interpolation=cv.INTER_AREA)
    cv.putText(im, f"{t:.2f}", (8, 262), cv.FONT_HERSHEY_SIMPLEX, .5, (255, 255, 255), 1, cv.LINE_AA)
    tiles.append(im)
while len(tiles) % 4:
    tiles.append(np.zeros_like(tiles[0]))
sheet = np.vstack([np.hstack(tiles[j:j + 4]) for j in range(0, len(tiles), 4)])
cv.imencode(".png", sheet[..., ::-1])[1].tofile(a.output)
