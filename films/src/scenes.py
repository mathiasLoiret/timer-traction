"""Les six films de Timer traction, dessinés en 1920 × 1080 avec les couleurs, la police et les dessins de l'appli.

La planète, les noms et les chiffres propres à chacun ne sont PAS dans l'image : films.js les ajoute en direct.
Leur place et leur moment sont dans FILMS (films.js) ; toute modification ici doit y être reportée.
"""
import functools
import json
import math
from pathlib import Path

import cv2 as cv
import numpy as np
import skia as sk

W, H, FPS = 1920, 1080, 60
BG, CARD, CARD2, LINE = (10, 13, 19), (19, 24, 36), (26, 32, 48), (37, 45, 61)
TEXT, MUTED = (238, 241, 247), (138, 147, 168)
GO, REST, DANGER, GOLD, BLUE = (61, 255, 138), (255, 159, 28), (255, 77, 94), (255, 200, 61), (91, 140, 255)
DUREES = {"arrivee": 4.5, "victoire": 5, "ouverture": 15, "seances": 4.5, "flamme": 4.5, "etoiles": 4.5}
CONFIG = {}

# ------------------------------------------------------------------ outils
clamp = lambda v: max(0.0, min(1.0, v))
ph = lambda t, a, d: clamp((t - a) / d)                        # avancement 0 → 1 depuis a, pendant d secondes
out = lambda p: 1 - (1 - clamp(p)) ** 3
inn = lambda p: clamp(p) ** 3
smooth = lambda p: clamp(p) ** 2 * (3 - 2 * clamp(p))
mix = lambda a, b, p: a + (b - a) * p


def pop(p):
    """0 → 1 avec un léger dépassement."""
    p = clamp(p)
    return 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2


def rnd(i, k=0):
    x = math.sin(i * 127.1 + k * 311.7) * 43758.5453
    return x - math.floor(x)


col = lambda c, a=1.0: sk.Color(*c, int(255 * clamp(a)))
fill = lambda c, a=1.0: sk.Paint(AntiAlias=True, Color=col(c, a))


def stroke(c, w, a=1.0, cap=sk.Paint.kRound_Cap):
    return sk.Paint(AntiAlias=True, Color=col(c, a), Style=sk.Paint.kStroke_Style, StrokeWidth=w, StrokeCap=cap)


@functools.lru_cache(None)
def font(size):
    f = sk.Font(sk.Typeface.MakeFromFile(str(Path(__file__).parent / "police/BarlowCondensed-ExtraBold.ttf")), size)
    f.setSubpixel(True)
    f.setEdging(sk.Font.Edging.kAntiAlias)
    return f


def text(c, s, x, y, size, color=TEXT, a=1.0, scale=1.0, align=0):
    """y = ligne de base ; align : 0 centré, -1 à gauche."""
    if a <= 0 or scale <= 0:
        return
    f = font(size)
    c.save()
    c.translate(x, y - size * .35)
    c.scale(scale, scale)
    c.drawString(s, -f.measureText(s) / 2 if align == 0 else 0, size * .35, f, fill(color, a))
    c.restore()


def poly(c, pts, paint):
    p = sk.Path()
    p.addPoly([sk.Point(*q) for q in pts], True)
    c.drawPath(p, paint)


@functools.lru_cache(None)
def sprites():
    d = Path(CONFIG["sprites"])
    info = json.loads((d / "planche.json").read_text("utf8"))
    sheet = cv.cvtColor(cv.imread(str(d / "planche.png"), cv.IMREAD_UNCHANGED), cv.COLOR_BGRA2RGBA)
    w, h = info["w"], info["h"]
    imgs = {}
    for i, name in enumerate(info["noms"]):
        x, y = i % info["cols"] * w, i // info["cols"] * h
        imgs[name] = sk.Image.fromarray(np.ascontiguousarray(sheet[y:y + h, x:x + w]), colorType=sk.kRGBA_8888_ColorType)
    return imgs, info["traction"]


def sprite(c, name, x, y, scale=1.0, angle=0.0, a=1.0, anchor=(330, 270), sx=1.0, sy=1.0):
    if scale <= 0 or a <= 0:
        return
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(scale * sx, scale * sy)
    c.drawImage(sprites()[0][name], -anchor[0], -anchor[1], sk.SamplingOptions(sk.FilterMode.kLinear, sk.MipmapMode.kLinear),
                sk.Paint(Alphaf=clamp(a)))
    c.restore()


ship = lambda c, name, x, y, k, angle=0.0: sprite(c, name, x, y, k * .273, angle)       # k = échelle du jeu
planet = lambda c, i, x, y, r: sprite(c, f"planete{i}", x, y, r / 165)


def stars(c, t, speed=30.0, stretch=0.0, n=130, dy=0.0):
    for i in range(n):
        d = .25 + rnd(i, 3)
        x = (rnd(i, 1) * W - t * speed * d) % (W + 40) - 20
        y = (rnd(i, 2) * H + dy * d) % H
        r = 1 + 2.4 * rnd(i, 4)
        a = .3 + .6 * rnd(i, 5) * (.75 + .25 * math.sin(t * 3 + i))
        if stretch > 0:
            c.drawLine(x, y, x + stretch * d, y, stroke(TEXT, r * 1.4, a))
        else:
            c.drawCircle(x, y, r, fill(TEXT, a))


def rays(c, x, y, t, a=1.0, n=14, color=CARD2, r=1500, speed=8.0, inner=0):
    if a <= 0:
        return
    for i in range(n):
        an = math.radians(i * 360 / n + t * speed)
        w = math.pi / n * .5
        poly(c, [(x + inner * math.cos(an), y + inner * math.sin(an)), (x + r * math.cos(an - w), y + r * math.sin(an - w)),
                 (x + r * math.cos(an + w), y + r * math.sin(an + w))], fill(color, a))


def arc(c, x, y, r, start, sweep, paint):
    c.drawArc(sk.Rect.MakeLTRB(x - r, y - r, x + r, y + r), start, sweep, False, paint)


def shock(c, x, y, p, r0, r1, color, w=30):
    if 0 < p < 1:
        q = out(p)
        c.drawCircle(x, y, mix(r0, r1, q), stroke(color, w * (1 - q) + 1, 1 - p ** 3))


def debris(c, x, y, t, n=60, r0=0.0, speed=900, life=1.5, seed=0, colors=(DANGER, REST, GOLD, TEXT), size=26, gravity=0.0):
    if not 0 < t < life:
        return
    q = 1 - math.exp(-3 * t)
    for i in range(n):
        an = rnd(i, seed) * math.tau
        d = r0 + speed * (.25 + .75 * rnd(i, seed + 1)) * q
        s = size * (.35 + .65 * rnd(i, seed + 2)) * (1 - (t / life) ** 3)
        c.save()
        c.translate(x + d * math.cos(an), y + d * math.sin(an) + gravity * t * t)
        c.rotate(rnd(i, seed + 3) * 360 + t * 400 * (rnd(i, seed + 4) - .5))
        c.drawRect(sk.Rect.MakeXYWH(-s / 2, -s / 4, s, s / 2), fill(colors[i % len(colors)]))
        c.restore()


def star(c, x, y, r, angle=0.0, color=GOLD, a=1.0):
    pts = []
    for k in range(10):
        q = r if k % 2 == 0 else r * .45
        an = math.radians(angle - 90 + 36 * k)
        pts.append((x + q * math.cos(an), y + q * math.sin(an)))
    p = fill(color, a)
    p.setStyle(sk.Paint.kStrokeAndFill_Style)
    p.setStrokeWidth(r * .14)
    p.setStrokeJoin(sk.Paint.kRound_Join)
    poly(c, pts, p)


def fade(c, t, end, d=.35):
    """Retour au fond de l'appli : l'appli réapparaît sans saut."""
    p = smooth(ph(t, end - d, d - .05))
    if p:
        c.drawColor(col(BG, p))


# ------------------------------------------------------------------ 1. arrivée d'un boss
SEG = 16


def shield(c, x, y, r, t, shown=SEG, color=DANGER, w=20, missing=()):
    for i in range(SEG):
        if i < shown and i not in missing:
            arc(c, x, y, r, i * 360 / SEG + t * 26, 360 / SEG - 8, stroke(color, w, 1, sk.Paint.kButt_Cap))


def hazard(c, y, h, t, direction):
    c.save()
    c.clipRect(sk.Rect.MakeXYWH(0, y, W, h))
    c.drawRect(sk.Rect.MakeXYWH(0, y, W, h), fill(GOLD))
    off = (t * 260 * direction) % 160
    for x in range(-320, W + 320, 160):
        poly(c, [(x + off, y + h), (x + 80 + off, y + h), (x + 80 + h + off, y), (x + h + off, y)], fill(BG))
    c.restore()


def arrivee(c, t):
    PX, PY, R = 960, 420, 190                                   # planète ajoutée par l'appli à 1,95 s
    if t < 1.9:
        go = inn(ph(t, .85, 1.05))
        base = tuple(int(mix(a, b, .5 - .5 * math.cos(t * math.tau * 2))) for a, b in zip((38, 10, 20), (92, 18, 36)))
        k = clamp(1 - go * 1.3)
        c.clear(col(tuple(int(mix(a, b, k)) for a, b in zip(BG, base))))
        for i in range(150):                                    # saut dans l'espace : des traits qui fuient le centre
            an = rnd(i, 1) * math.tau
            z = (rnd(i, 2) + go * 2.2 * (.5 + rnd(i, 3))) % 1
            r0 = 60 + 1200 * z ** 2
            r1 = r0 + (20 + 700 * z) * go
            if go > 0:
                c.drawLine(PX + r0 * math.cos(an), PY + r0 * math.sin(an), PX + r1 * math.cos(an), PY + r1 * math.sin(an),
                           stroke((TEXT, BLUE, TEXT, DANGER)[i % 4], 2 + 7 * z, min(1, go * 4)))
        s = out(ph(t, 0, .16)) - inn(ph(t, .85, .4))
        if s > 0:
            hazard(c, -150 + 150 * s, 150, t, 1)
            hazard(c, H - 150 * s, 150, t, -1)
        beat = 1 + .07 * (1 - ph(t % .5, 0, .3)) ** 2
        z = (.6 + .4 * pop(ph(t, 0, .2))) * beat * (1 + 9 * inn(ph(t, .8, .45)))
        text(c, "ALERTE", W / 2, 640, 420, TEXT, 1 - ph(t, 1.0, .25), z)
        return
    u = t - 1.9
    c.clear(col(BG))
    rays(c, PX, PY, t, out(u / .4), color=(30, 14, 24), n=12, speed=6)
    stars(c, t, 18)
    shock(c, PX, PY, u / .7, 120, 1300, TEXT, 40)
    shock(c, PX, PY, (u - .1) / .8, 100, 1100, DANGER, 26)
    n = int(SEG * ph(t, 2.15, .6) + .001)
    shield(c, PX, PY, R + 68, t, n)
    if n and t < 2.85:                                          # tête brillante du bouclier qui se construit
        an = math.radians((n - .5) * 360 / SEG + t * 26)
        c.drawCircle(PX + (R + 68) * math.cos(an), PY + (R + 68) * math.sin(an), 22, fill(TEXT))
    shock(c, PX, PY, (t - 2.78) / .5, R + 68, R + 240, DANGER, 18)
    for i in range(3):                                          # sentinelles en orbite
        q = pop(ph(t, 2.6 + .12 * i, .3))
        an = math.radians(-t * 55 + i * 120)
        x, y = PX + (R + 170) * math.cos(an), PY + (R + 170) * math.sin(an) * .92
        c.save()
        c.translate(x, y)
        c.rotate(math.degrees(an) - 90)
        c.scale(q, q)
        poly(c, [(-34, 0), (0, -15), (34, 0), (0, 15)], fill(DANGER))
        c.drawCircle(0, 0, 7, fill(BG))
        c.restore()
    fade(c, t, 4.5)


# ------------------------------------------------------------------ 2. victoire
def victoire(c, t):
    HIT = 1.5
    PX, PY, R = 1330, 540, 195                                  # planète (appli) jusqu'à HIT, puis au centre dès 1,72 s
    SX = [(560, 250, 3.2, "chasseur"), (470, 540, 2.7, "croiseur"), (560, 830, 3.2, "chasseur"), (250, 390, 2.6, "corvette"), (250, 690, 2.6, "corvette")]
    c.clear(col(BG))
    if t < HIT:
        stars(c, t, 160, 26)
        shield(c, PX, PY, R + 68, t, missing=[k for j, k in enumerate((8, 7, 9, 6, 10)) if t > .75 + .15 * j], color=TEXT if (t > .55 and int(t * 8) % 3 == 0) else DANGER)
        for j, (sx, sy, k, name) in enumerate(SX):
            x = mix(-420, sx, out(ph(t, .05 * j, .5))) + 14 * math.sin(t * 5 + j)
            for q in range(5):
                p = (t * 2.6 + q / 5 + j * .17) % 1
                if .45 + .04 * j < t < HIT - .12 and j < 3:
                    tx, ty = PX - R - 70, PY + (sy - PY) * .22
                    x0, y0 = x + 110, sy
                    a = mix(x0, tx, p), mix(y0, ty, p)
                    b = mix(x0, tx, min(1, p + .09)), mix(y0, ty, min(1, p + .09))
                    c.drawLine(*a, *b, stroke(GO, 11))
            ship(c, name, x, sy, k)
        for j in range(9):
            debris(c, PX - R - 70, PY + (j % 3 - 1) * 70, t - .6 - .1 * j, n=9, speed=260, life=.4, seed=40 + j, size=20, colors=(GO, TEXT, GOLD))
        p = ph(t, HIT - .3, .26)                                # tir final
        if p:
            c.drawLine(630, 540, mix(630, PX - R, out(p)), 540, stroke(GO, 46 * p))
            c.drawLine(630, 540, mix(630, PX - R, out(p)), 540, stroke(TEXT, 18 * p))
        return
    u = t - HIT
    CX, CY = 960, 390
    f = out(ph(t, HIT + .12, .35))
    rays(c, CX, CY, t, f, color=(17, 38, 36), n=16, speed=10)
    stars(c, t, 30)
    for i in range(SEG):                                        # le bouclier vole en éclats
        an = math.radians((i + .5) * 360 / SEG + HIT * 26)
        d = 1500 * out(u / 1.1) * (.6 + .5 * rnd(i, 9))
        if u < 1.1:
            c.save()
            c.translate(PX + d * math.cos(an), PY + d * math.sin(an))
            c.rotate(u * 500 * (rnd(i, 8) - .5))
            arc(c, 0, 0, R + 68, math.degrees(an) - 7, 14, stroke(DANGER, 20, 1 - ph(u, .7, .4), sk.Paint.kButt_Cap))
            c.restore()
    debris(c, PX, PY, u, n=120, r0=R, speed=1500, life=1.4, seed=3, size=34)
    shock(c, PX, PY, u / .8, R, 1900, GOLD, 60)
    shock(c, PX, PY, (u - .12) / .8, R, 1700, GO, 36)
    for j in range(5):                                          # la flotte défile derrière la planète
        ship(c, ("croiseur", "chasseur", "corvette", "chasseur", "corvette")[j], -300 - j * 230 + 3300 * ph(t, 2.5, 2.1), CY + 90 * ((j % 3) - 1), 1.8)
    ring = smooth(ph(t, 2.0, .65))                              # l'anneau du chrono se referme : planète conquise
    if ring:
        arc(c, CX, CY, 268, 0, 360, stroke(LINE, 24, out(ph(t, 2.0, .3))))
        arc(c, CX, CY, 268, -90, 360 * ring, stroke(GO, 24))
        shock(c, CX, CY, (t - 2.62) / .6, 268, 620, GO, 22)
        for i in range(5):
            q = pop(ph(t, 2.62 + .05 * i, .3))
            star(c, CX + (i - 2) * 74, CY - 325 + 16 * (i - 2) ** 2, 26 * q, (i - 2) * 9)
    debris(c, CX, -60, t - 2.6, n=80, speed=1200, life=2.4, seed=11, colors=(GO, GOLD, BLUE, REST), size=24, gravity=330)
    if u < .24:
        c.drawColor(col(TEXT, 1 - ph(u, .06, .18)))
    fade(c, t, 5)


# ------------------------------------------------------------------ 3. ouverture du mode spatial
def hexagon(c, x, y, r, angle=0.0, a=1.0, color=REST, heart=(255, 196, 110)):
    pts = [(x + r * math.cos(math.radians(angle + 60 * k + 30)), y + r * math.sin(math.radians(angle + 60 * k + 30))) for k in range(6)]
    poly(c, pts, fill(color, a))
    poly(c, [(x + (px - x) * .55, y + (py - y) * .55) for px, py in pts], fill(heart, a))


def bolt(c, x, y, r):
    pts = ((.15, -1), (-.55, .12), (-.05, .12), (-.2, 1), (.55, -.2), (.05, -.2))
    poly(c, [(x + px * r, y + py * r) for px, py in pts], fill(TEXT))


def flask(c, x, y, r):
    poly(c, [(x + px * r, y + py * r) for px, py in ((-.22, -.9), (.22, -.9), (.22, -.25), (.7, .8), (-.7, .8), (-.22, -.25))], fill(TEXT))
    poly(c, [(x + px * r, y + py * r) for px, py in ((-.36, .2), (.36, .2), (.58, .7), (-.58, .7))], fill((24, 150, 84)))
    c.drawRoundRect(sk.Rect.MakeXYWH(x - .34 * r, y - r, .68 * r, .2 * r), 8, 8, fill(TEXT))
    for dx, dy, q in ((-.1, .42, .09), (.18, .55, .07), (.05, .28, .05)):
        c.drawCircle(x + dx * r, y + dy * r, q * r, fill(TEXT))


def athlete(c, x, y, k, p):
    """Le bonhomme des démonstrations : p = 0 suspendu, 1 menton au-dessus de la barre."""
    poses = sprites()[1]
    q = clamp(p) * 2
    a, b, f = (poses[0], poses[1], q) if q < 1 else (poses[1], poses[2], q - 1)
    J = {n: (x + (mix(a[n][0], b[n][0], f) - 100) * k, y + (mix(a[n][1], b[n][1], f) - 28) * k) for n in a}
    for chain in (("n", "p"), ("sl", "n", "sr"), ("ql", "p", "qr"), ("sl", "el", "ml"), ("sr", "er", "mr"), ("ql", "kl", "fl"), ("qr", "kr", "fr")):
        path = sk.Path()
        path.addPoly([sk.Point(*J[n]) for n in chain if n in J], False)
        s = stroke(TEXT, 7 * k)
        s.setStrokeJoin(sk.Paint.kRound_Join)
        c.drawPath(path, s)
    c.drawCircle(*J["h"], 13 * k, fill(TEXT))
    for n in ("ml", "mr"):
        c.drawCircle(*J[n], 5 * k, fill(GO))


SOL = 800
SITES = (("mine", 330), ("centrale", 750), ("labo", 1170), ("chantier", 1590))


def base(c, t, dy=0.0):
    """La base au sol ; un bâtiment jaillit à chaque temps à partir de 6,5 s."""
    c.drawRect(sk.Rect.MakeXYWH(0, SOL + dy, W, H), fill(CARD2))
    c.drawRect(sk.Rect.MakeXYWH(0, SOL + dy, W, 7), fill(LINE))
    for i, (name, x) in enumerate(SITES):
        q = t - 6.5 - .5 * i
        if q > 0:
            s = pop(q / .3)
            sprite(c, name, x, SOL + dy, .8, anchor=(330, 516), sx=2 - max(.6, s) if s < 1 else 1, sy=s)
            shock(c, x, SOL + dy - 40, q / .5, 40, 330, GOLD, 20)
            debris(c, x, SOL + dy - 10, q, n=16, speed=330, life=.6, seed=60 + i, size=22, colors=(MUTED, GOLD, TEXT))


def ouverture(c, t):
    c.clear(col(BG))
    if t < 3:                                                   # tu t'entraînes : chaque traction donne du métal
        rays(c, 960, 420, t, 1, color=CARD, n=14)
        p = max(smooth(ph(t, .12 + j, .38)) * (1 - smooth(ph(t, .62 + j, .4))) for j in range(3))
        c.drawLine(660, 150, 1260, 150, stroke(GOLD, 24))
        athlete(c, 960, 150, 4.1, p)
        for j in range(3):
            q = t - .5 - j
            if q > 0:
                shock(c, 960, 150, q / .45, 60, 420, GO, 16)
                for m in range(4):
                    s = (-1 if m % 2 else 1)
                    x = 960 + s * (120 + (330 + 130 * m) * out(q / .8))
                    y = 230 - 330 * math.sin(math.pi * clamp(q / 1.1)) * (.4 + .2 * m) + 900 * inn((q - .35) / .9)
                    hexagon(c, x, y, 40 * pop(q / .2), q * 200 * s)
        f = font(150)
        w1, w2, sp = f.measureText("TU"), f.measureText("T'ENTRAÎNES"), 36
        for w, x, cc, a in (("TU", 960 - (w2 + sp) / 2, TEXT, .2), ("T'ENTRAÎNES", 960 + (w1 + sp) / 2, GO, .5)):
            text(c, w, x, 985, 150, cc, out(ph(t, a, .2)), .7 + .3 * pop(ph(t, a, .25)))
        q = inn(ph(t, 2.62, .38))                               # un morceau de métal vient remplir l'écran
        if q:
            hexagon(c, 960, 540, 60 + 2400 * q, 40 * q)
            c.drawColor(col(REST, ph(t, 2.88, .12)))
        return
    if t < 6.3:                                                 # force, gainage, étirements : trois volets
        drop = [inn(ph(t, 5.78 + .08 * j, .4)) for j in range(3)]
        base(c, t)
        n2, n3 = out(ph(t, 4, .28)), out(ph(t, 5, .28))
        w = W / (1 + n2 + n3)
        for j, (cc, a, b, icon) in enumerate(((REST, "FORCE", "MÉTAL", 0), ((62, 104, 226), "GAINAGE", "ÉNERGIE", 1), ((24, 150, 84), "ÉTIREMENTS", "SCIENCE", 2))):
            on = t - 3 - j
            if on < 0:
                continue
            x0 = w * j
            y0 = 1100 * drop[j]
            c.save()
            c.clipRect(sk.Rect.MakeXYWH(x0, y0, w + 1, H))
            c.drawColor(col(cc))
            mx = x0 + w / 2
            rays(c, mx, 400 + y0, t, .13, color=TEXT, n=12, speed=14)
            s = pop(on / .3)
            hop = -36 * abs(math.sin(math.pi * on)) * math.exp(-on * .8)
            if icon == 0:
                hexagon(c, mx, 400 + y0 + hop, 175 * s, t * 30, 1, TEXT, REST)
            elif icon == 1:
                bolt(c, mx, 400 + y0 + hop, 200 * s)
            else:
                flask(c, mx, 400 + y0 + hop, 185 * s)
            ink = (29, 20, 0) if j == 0 else TEXT
            text(c, a, mx, 760 + y0, 130, ink, out((on - .05) / .15), .7 + .3 * pop((on - .05) / .25))
            text(c, "= " + b, mx, 890 + y0, 112, ink, out((on - .3) / .15), .7 + .3 * pop((on - .3) / .25))
            c.restore()
        return
    if t < 11.5:                                                # ta base grandit, puis ta flotte décolle
        lift = smooth(ph(t, 8.7, 1.3))
        dy = 900 * lift
        stars(c, t, 20 + 500 * smooth(ph(t, 9.6, .5)), 90 * smooth(ph(t, 9.7, .5)), dy=dy * .5)
        if t < 10.2:
            base(c, t, dy)
        a = 1 - ph(t, 8.75, .2)
        text(c, "TA BASE GRANDIT", 960, 985, 150, TEXT, out(ph(t, 6.6, .2)) * a, .7 + .3 * pop(ph(t, 6.6, .28)))
        fleet = (("amiral", 960, 500, 3.6), ("croiseur", 480, 300, 2.8), ("croiseur", 480, 700, 2.8), ("corvette", 1500, 260, 2.6), ("corvette", 1500, 720, 2.6),
                 ("chasseur", 1130, 180, 2.3), ("chasseur", 1130, 810, 2.3), ("chasseur", 190, 500, 2.3))
        for j, (name, x, y, k) in enumerate(fleet):
            q = t - 8.85 - .07 * j
            if q <= 0:
                continue
            p = out(q / 1.1)                                    # montent du sol vers la formation, puis plein gaz
            go = inn(ph(t, 10.95 + .03 * j, .5))
            xx = x - 1150 * (1 - p) + 2600 * go + 10 * math.sin(3 * t + j)
            yy = y + 1250 * (1 - p) ** 1.4 + 9 * math.sin(4 * t + 2 * j)
            ship(c, name, xx, yy, k, -48 * (1 - smooth(q / 1.0)))
        text(c, "TA FLOTTE DÉCOLLE", 960, 1000, 150, TEXT, out(ph(t, 9.5, .2)) * (1 - ph(t, 11.0, .2)), .7 + .3 * pop(ph(t, 9.5, .28)))
        return
    CX, CY = 960, 430
    if t < 13.2:                                                # dix planètes, la dernière sous bouclier
        z = inn(ph(t, 12.75, .45))
        stars(c, t, 60)
        for i in range(10):
            q = pop((t - 11.5 - .06 * i) / .3)
            if q <= 0:
                continue
            row, k = divmod(i, 5)
            x, y = 320 + 320 * k, 290 + 330 * row
            x = mix(x, x + (x - 1600) * 1.6, z) if i < 9 else mix(x, CX, smooth(z))
            y = mix(y, y + (y - 620) * 1.6, z) if i < 9 else mix(y, CY, smooth(z))
            r = 92 * q * (1 + .06 * math.sin(4 * t + i)) if i < 9 else mix(92 * q, 190, z)
            planet(c, i, x, y, r)
            if i == 9:
                shield(c, x, y, r * 1.36, t, int(SEG * ph(t, 12.1, .35)), w=mix(12, 20, z))
        text(c, "10 PLANÈTES · 10 BOSS", 960, 985, 150, TEXT, out(ph(t, 11.8, .2)) * (1 - ph(t, 12.75, .2)), .7 + .3 * pop(ph(t, 11.8, .28)))
        return
    u = t - 13.2                                                # le bouclier devient l'anneau vert
    rays(c, CX, CY, t, out(u / .4), color=(17, 38, 36), n=16, speed=10)
    stars(c, t, 30)
    debris(c, CX, CY, u, n=90, r0=230, speed=1300, life=1.3, seed=21, size=30)
    shock(c, CX, CY, u / .8, 250, 1500, GO, 44)
    arc(c, CX, CY, 258, 0, 360, stroke(LINE, 24))
    arc(c, CX, CY, 258, -90, 360 * smooth(u / .5), stroke(GO, 24))
    planet(c, 9, CX, CY, 190 + 16 * math.exp(-u * 7) * math.cos(u * 25))
    text(c, "BASE STELLAIRE", 960, 880, 190, TEXT, out(u / .12), .7 + .3 * pop(u / .3))
    text(c, "À TOI DE JOUER", 960, 1000, 92, GO, out((u - .5) / .15), .7 + .3 * pop((u - .5) / .28))
    if u < .2:
        c.drawColor(col(TEXT, 1 - u / .2))
    fade(c, t, 15)


# ------------------------------------------------------------------ 4. 100 séances
def seances(c, t):
    c.clear(col(BG))
    LIFT = 1.75
    up = out(ph(t, LIFT, .38))
    dip = 34 * math.sin(math.pi * ph(t, LIFT - .3, .3))
    rays(c, 960, 560, t, up, color=(44, 35, 16), n=16, speed=10)
    y = 560 + dip - 245 * up + 16 * math.exp(-4 * max(0, t - LIFT - .3)) * math.sin(22 * max(0, t - LIFT - .3))
    plates = ((.25, 260, GO), (.5, 235, BLUE), (.75, 208, REST), (.95, 178, DANGER), (1.15, 145, GOLD))
    hits = sum(math.exp(-(t - a) * 16) * math.sin((t - a) * 60) for a, *_ in plates if t > a)
    y += 9 * hits
    bend = 26 * dip / 34 - 46 * math.exp(-5 * max(0, t - LIFT)) * math.sin(20 * max(0, t - LIFT)) * (t > LIFT)
    p = sk.Path()
    p.moveTo(960 - 900 * out(ph(t, -.1, .3)), y + bend)
    p.quadTo(960, y - bend, 960 + 900 * out(ph(t, -.1, .3)), y + bend)
    c.drawPath(p, stroke((170, 180, 200), 22))
    c.drawLine(780, y, 1140, y, stroke(MUTED, 30))
    for j, (a, h, cc) in enumerate(plates):
        q = ph(t, a - .2, .2)
        if q <= 0:
            continue
        for s in (-1, 1):
            x = 960 + s * mix(1150, 400 + 62 * j, inn(q))
            c.drawRoundRect(sk.Rect.MakeXYWH(x - 26, y + bend * .4 - h, 52, 2 * h), 16, 16, fill(cc))
            c.drawRoundRect(sk.Rect.MakeXYWH(x - 26, y + bend * .4 - h, 16, 2 * h), 8, 8, fill(TEXT, .22))
            debris(c, x, y, t - a, n=8, speed=230, life=.35, seed=70 + j, size=18, colors=(GOLD, TEXT))
    if t > .2:
        for s in (-1, 1):
            c.drawRoundRect(sk.Rect.MakeXYWH(960 + s * 352 - 17, y - 46, 34, 92), 8, 8, fill(MUTED))
    shock(c, 960, 315, (t - LIFT - .2) / .8, 120, 1500, GOLD, 40)
    debris(c, 960, 315, t - LIFT - .2, n=130, r0=120, speed=1400, life=2.4, seed=30, colors=(GOLD, GO, BLUE, REST), size=30, gravity=240)
    fade(c, t, 4.5)


# ------------------------------------------------------------------ 5. 30 séances d'affilée
def flame(c, x, y, h, t, color, seed=0.0):
    """Flamme en aplat : base arrondie en (x, y), pointe qui ondule."""
    w = h * .36
    s = lambda k: math.sin(t * 7 + k + seed)
    p = sk.Path()
    p.moveTo(x, y)
    p.cubicTo(x - w * 1.25, y, x - w * 1.25, y - h * .42, x - w * .62 + 6 * s(1), y - h * .62)
    p.cubicTo(x - w * .5, y - h * .46, x - w * .3, y - h * .5, x - w * .22, y - h * .56)
    p.cubicTo(x - w * .4, y - h * .8, x + w * .05, y - h * .82, x + w * .1 + h * .05 * s(2), y - h * (1 + .03 * s(3)))
    p.cubicTo(x + w * .3, y - h * .78, x + w * 1.3, y - h * .55, x + w * 1.02, y - h * .26)
    p.cubicTo(x + w * .9, y - h * .06, x + w * .5, y, x, y)
    p.close()
    c.drawPath(p, fill(color))


def flamme(c, t):
    c.clear(col(BG))
    CX, CY, R, FIRE = 960, 480, 390, 1.75
    n = 33 * ph(t, .08, FIRE - .15) ** 1.6                       # trente jours, de plus en plus vite
    burst = out(ph(t, FIRE, .35))
    rays(c, CX, CY, t, burst, color=(48, 26, 14), n=16, speed=12)
    for i in range(30):
        an = math.radians(i * 12 - 90)
        on = clamp(n - i)
        r = R + 26 * math.sin(math.pi * clamp((n - i) / 3)) + 40 * math.sin(math.pi * ph(t, FIRE, .3)) + 5 * math.sin(6 * t + i) * burst
        c.save()
        c.translate(CX + r * math.cos(an), CY + r * math.sin(an))
        c.rotate(i * 12)
        k = 1 + .5 * math.sin(math.pi * clamp((n - i) / 2))
        c.drawRoundRect(sk.Rect.MakeXYWH(-13 * k, -30 * k, 26 * k, 60 * k), 12, 12, fill(LINE))
        if on:
            c.drawRoundRect(sk.Rect.MakeXYWH(-13 * k, -30 * k, 26 * k, 60 * k), 12, 12, fill(GOLD if burst and i % 2 else REST, on))
        c.restore()
    g = mix(110 + 7.5 * n, 640, pop(ph(t, FIRE, .4)) if t > FIRE else 0) * out(ph(t, 0, .2)) * (1 - .22 * math.sin(math.pi * ph(t, FIRE - .2, .2)))
    base_y = CY + mix(90 + 2 * n, 290, burst)
    flame(c, CX, base_y, g, t, DANGER)
    flame(c, CX, base_y - g * .02, g * .82, t * 1.1, REST, 1.7)
    flame(c, CX, base_y - g * .04, g * .62, t * 1.2, GOLD, 3.1)
    shock(c, CX, CY, (t - FIRE) / .7, 200, 1500, REST, 46)
    for i in range(46):                                          # braises
        q = t - FIRE - 1.2 * rnd(i, 5)
        if q > 0:
            v = q / (1.2 + rnd(i, 6))
            if v < 1:
                c.drawCircle(CX + (rnd(i, 7) - .5) * 1500 + 30 * math.sin(4 * q + i), 1000 - 1000 * v, 9 * (1 - v) + 2, fill((REST, GOLD, DANGER)[i % 3]))
    fade(c, t, 4.5)


# ------------------------------------------------------------------ 6. cinq étoiles
def etoiles(c, t):
    c.clear(col(BG))
    T = (.25, .5, .75, 1.0, 1.5)
    done = out(ph(t, 1.5, .3))
    rays(c, 960, 400, t, done, color=(46, 37, 16), n=18, speed=10)
    stars(c, t, 14, n=60)
    shake = 12 * math.exp(-9 * (t - 1.5)) * math.sin(70 * (t - 1.5)) if t > 1.5 else 0
    c.save()
    c.translate(0, shake)
    order = (0, 4, 1, 3, 2)                                      # la grande au milieu tombe la dernière
    for j, slot in enumerate(order):
        x = 960 + (slot - 2) * 290
        big = slot == 2
        y = 400 + 34 * abs(slot - 2) - (40 if big else 0)
        r = 190 if big else 118
        star(c, x, y, r * .92, (slot - 2) * 7, CARD2)
        q = ph(t, T[j] - .2, .2)
        if q <= 0:
            continue
        after = max(0, t - T[j])
        wave = -44 * math.sin(math.pi * ph(t, 2.05 + .09 * slot, .34))
        sc = mix(5, 1, inn(q)) * (1 + .22 * math.exp(-9 * after) * math.cos(26 * after) * (after > 0))
        a = out(q * 1.5)
        star(c, x, y + wave, r * sc, (slot - 2) * 7 + 90 * (1 - q), GOLD, a)
        if q == 1:
            star(c, x, y + wave, r * .56, (slot - 2) * 7, (255, 222, 130))
        shock(c, x, y, after / .5, r, r * (4.5 if big else 2.4), TEXT if big else GOLD, 26 if big else 16)
        debris(c, x, y, after, n=60 if big else 14, r0=r * .8, speed=1200 if big else 330, life=1.6 if big else .55, seed=80 + j, size=26,
               colors=(GOLD, TEXT, REST) if not big else (GOLD, GO, BLUE, REST), gravity=200 if big else 0)
    c.restore()
    fade(c, t, 4.5)


FILMS = {"arrivee": arrivee, "victoire": victoire, "ouverture": ouverture, "seances": seances, "flamme": flamme, "etoiles": etoiles}
# Images qui ouvrent un nouveau plan (pas de flou de mouvement à cheval)
CUTS = {"arrivee": (114,), "victoire": (90,), "ouverture": (180, 378, 690, 792), "seances": (), "flamme": (), "etoiles": ()}


def scene(name):
    surface = sk.Surface(W, H)
    draw = FILMS[name]

    def at(t, _i):
        with surface as c:
            c.save()
            draw(c, t)
            c.restore()
        return cv.cvtColor(surface.makeImageSnapshot().toarray(colorType=sk.kRGBA_8888_ColorType), cv.COLOR_RGBA2RGB)
    return at
