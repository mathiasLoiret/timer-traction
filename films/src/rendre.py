"""Rend les films dans films/ : images en parallèle, musique, normalisation du son.

    python films/src/rendre.py --studio <cinetic>/skills/cinetic-studio/scripts --sprites <dossier> --work <dossier neuf> [--films victoire,etoiles]

Voir films/src/README.md pour l'installation.
"""
import argparse
import subprocess as sp
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
a = argparse.ArgumentParser()
for n in ("studio", "sprites", "work"):
    a.add_argument("--" + n, required=True)
a.add_argument("--films")
a.add_argument("--sortie", default=str(HERE.parent))
a.add_argument("--jobs", type=int, default=12)
a.add_argument("--crf", type=int, default=23)
a.add_argument("--part", help="usage interne : film,début,fin")
a = a.parse_args()
sys.path[:0] = [a.studio, str(HERE)]
import cv2  # noqa: E402
import scenes  # noqa: E402
import son  # noqa: E402
import stage  # noqa: E402

FPS = scenes.FPS
work = Path(a.work)
piece = lambda name, x: work / f"{name}-{x:04d}.mp4"

if a.part:
    cv2.setNumThreads(1)
    name, x, y = a.part.split(",")
    scenes.CONFIG["sprites"] = a.sprites
    stage.render(scenes.scene(name), piece(name, int(x)), scenes.DUREES[name], samples=3, cuts=scenes.CUTS[name], start=int(x), stop=int(y), threads=2, crf=a.crf)
    sys.exit()

work.mkdir(parents=True)
names = a.films.split(",") if a.films else list(scenes.FILMS)
parts = [(n, x, min(x + 60, round(scenes.DUREES[n] * FPS))) for n in names for x in range(0, round(scenes.DUREES[n] * FPS), 60)]


def run(p):
    return sp.run([sys.executable, "-B", __file__, "--studio", a.studio, "--sprites", a.sprites, "--work", a.work, "--crf", str(a.crf), "--part", ",".join(map(str, p))]).returncode


with ThreadPoolExecutor(a.jobs) as pool:
    if any(pool.map(run, parts)):
        sys.exit("Un segment a échoué.")
for n in names:
    total = round(scenes.DUREES[n] * FPS)
    picture, final, out = work / f"{n}-image.mp4", work / f"{n}-son.mp4", Path(a.sortie) / f"{n}.mp4"
    stage._assemble([(piece(n, x), y - x) for m, x, y in parts if m == n], work, picture, FPS, total)
    stage.finish(str(picture), str(final), scenes.DUREES[n], FPS, bed=son.build(n, scenes.DUREES[n]), fade=.3, lufs=-17)
    # Son ramené à 128 kb/s : l'image n'est pas réencodée
    sp.run(["ffmpeg", "-v", "error", "-y", "-i", str(final), "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(out)], check=True)
    print(f"{out.name} : {out.stat().st_size / 1e6:.2f} Mo")
