"""Musique et bruitages des six films, entièrement synthétisés et calés sur les images (120 BPM : un temps = 0,5 s)."""
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda s: np.arange(int(s * SR)) / SR


def filt(x, lo=None, hi=None, o=2):
    if lo:
        x = sosfilt(butter(o, lo, "high", fs=SR, output="sos"), x)
    if hi:
        x = sosfilt(butter(o, hi, "low", fs=SR, output="sos"), x)
    return x


class Piste:
    def __init__(self, seconds):
        self.n = int(seconds * SR)
        self.dry, self.wet = np.zeros((self.n, 2)), np.zeros((self.n, 2))
        self.g = np.random.default_rng(7)

    def put(self, x, t, gain=1.0, pan=0.0, send=0.0):
        a = int(t * SR)
        x = x[: max(0, self.n - a)]
        s = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * gain
        self.dry[a:a + len(x)] += s
        self.wet[a:a + len(x)] += s * send

    # ---- instruments
    def noise(self, d):
        return self.g.normal(size=int(d * SR))

    def pluck(self, m, d=.9):
        t = T(d)
        return sum(np.sin(2 * np.pi * hz(m) * k * t) * np.exp(-t * (5 + 4 * k)) / k ** 1.3 for k in range(1, 7)) * np.minimum(1, t / .002)

    def brass(self, ms, d=.5):
        t = T(d)
        x = sum((hz(m) * e * t) % 1 - .5 for m in ms for e in (.996, 1, 1.004)) / len(ms)
        dark, bright = filt(x, 90, 700), filt(x, 90, 3200)
        e = np.exp(-t * 7)
        return (dark * (1 - e) + bright * e) * np.minimum(1, t / .012) * np.minimum(1, (d - t) / .08)

    def bass(self, m, d=.22):
        t = T(d)
        return np.tanh(1.8 * np.sin(2 * np.pi * hz(m) * t)) * np.minimum(1, t / .006) * np.minimum(1, (d - t) / .04)

    def kick(self):
        t = T(.35)
        return np.sin(2 * np.pi * (48 * t + 5.2 * (1 - np.exp(-t * 32)))) * np.exp(-t * 11)

    def boom(self):
        t = T(1.4)
        return np.sin(2 * np.pi * (36 * t + 3.6 * (1 - np.exp(-t * 14)))) * np.exp(-t * 3.2) + .5 * filt(self.noise(1.4), 60, 900) * np.exp(-t * 7)

    def clap(self):
        t = T(.25)
        return filt(self.noise(.25), 900, 5200) * np.exp(-t * 24)

    def hat(self):
        t = T(.08)
        return filt(self.noise(.08), 7500) * np.exp(-t * 45)

    def clank(self, m):
        t = T(.7)
        return sum(np.sin(2 * np.pi * hz(m) * r * t) * np.exp(-t * (7 + 3 * k)) for k, r in enumerate((1, 2.76, 5.4, 8.9))) * np.minimum(1, t / .001)

    def laser(self):
        t = T(.16)
        return np.sign(np.sin(2 * np.pi * (500 * t + 1500 * (1 - np.exp(-t * 18)) / 18))) * np.exp(-t * 20)

    def whoosh(self, d, peak=.8, lo=300, hi=6000):
        u = np.linspace(0, 1, int(d * SR), endpoint=False)
        x = self.noise(d)[: len(u)]
        e = np.where(u < peak, (u / peak) ** 2.2, ((1 - u) / (1 - peak)) ** 1.8)
        return (filt(x, lo, lo * 3) * (1 - e) + filt(x, hi * .5, hi) * e) * e

    def riser(self, d, a=48, b=72):
        t = T(d)
        f = hz(a) * (hz(b) / hz(a)) ** (t / d) ** 2
        return filt(((np.cumsum(f) / SR) % 1 - .5), 120, 3000) * (t / d) ** 1.6

    def groove(self, start, beats, chords, roots, arp=True, drums=True):
        """Accompagnement : un accord toutes les deux pulsations."""
        for k in range(beats * 2):
            t, i = start + .25 * k, min(k // 4, len(chords) - 1)
            self.put(self.bass(roots[i]), t, .20 if k % 2 == 0 else .12)
            if arp:
                self.put(self.pluck(chords[i][(k * 2) % len(chords[i])] + 12 * (1 + (k % 4 == 3)), .6), t, .07, .4 * (-1) ** k, .5)
            if drums:
                if k % 2 == 0:
                    self.put(self.kick(), t, .5)
                if k % 4 == 2:
                    self.put(self.clap(), t, .13, 0, .2)
                self.put(self.hat(), t + .125, .05, .3)

    def finale(self, t, notes, gain=1.0):
        self.put(self.boom(), t, .5 * gain)
        self.put(self.brass(notes, 1.3), t, .5 * gain, 0, .6)
        for j, m in enumerate(notes):
            self.put(self.pluck(m + 12, 2.0), t + .02 * j, .11 * gain, (j - 2) / 4, .8)

    def rendre(self):
        t = T(1.4)
        ir = np.stack([filt(self.noise(1.4), 250, 6500) * np.exp(-t * 4.5) for _ in range(2)], 1)
        ir /= np.sqrt((ir ** 2).sum(0))
        x = self.dry + .5 * np.stack([fftconvolve(self.wet[:, c], ir[:, c])[: self.n] for c in range(2)], 1)
        n = int(.35 * SR)
        x[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5
        return (np.tanh(x * 1.4) / 1.4).astype(np.float32)


def arrivee(p):
    for k in range(4):                                           # sirène sur deux notes
        p.put(p.brass([57 + 6 * (k % 2), 69 + 6 * (k % 2)], .24), .25 * k, .55, 0, .3)
    for k in (0, .5):
        p.put(p.boom(), k, .4)
    p.put(p.riser(1.0, 45, 81), .9, .30, 0, .3)
    p.put(p.whoosh(1.05, .93, 300, 8000), .9, .30)
    p.finale(1.95, [38, 45, 50, 53, 57], .9)
    for k in range(8):
        p.put(p.clank(74 + k), 2.15 + .075 * k, .035, .4 * (-1) ** k, .3)
    p.put(p.boom(), 2.78, .35)
    p.put(p.brass([37, 49, 56, 61], .4), 2.78, .5, 0, .5)
    for k in range(5):
        p.put(p.kick(), 3.0 + .25 * k, .45)
        p.put(p.bass(38 if k < 3 else 37), 3.0 + .25 * k, .2)


def victoire(p):
    p.groove(0, 3, [[50, 57, 62, 65]], [38], arp=False)
    p.put(p.whoosh(.5, .5, 300, 5000), 0, .2)
    for k in range(11):
        p.put(p.laser(), .5 + .08 * k, .10, -.5 + .1 * k, .2)
    for k in range(5):
        p.put(p.clank(60 - k), .75 + .15 * k, .06, .4, .3)
    p.put(p.riser(.45, 60, 84), 1.02, .22)
    p.finale(1.5, [41, 48, 53, 57, 60])
    p.put(p.whoosh(.9, .1, 200, 5000), 1.5, .28)
    p.put(p.whoosh(.65, .9, 500, 7000), 2.0, .12)
    for t, m in ((2.0, 60), (2.25, 65), (2.5, 69)):               # fanfare
        p.put(p.brass([m, m - 12, m - 5], .24), t, .42, 0, .4)
    p.finale(2.65, [41, 53, 60, 65, 72], .85)
    p.groove(3.0, 3, [[53, 57, 60, 65]], [41])
    for k in range(5):
        p.put(p.pluck((77, 81, 84, 89, 93)[k], 1.2), 2.65 + .06 * k, .08, (k - 2) / 3, .7)


def ouverture(p):
    p.groove(0, 6, [[53, 57, 60, 65], [50, 57, 62, 65], [58, 62, 65, 70]], [41, 38, 34])
    for j in range(3):
        p.put(p.whoosh(.4, .85, 300, 4000), .1 + j, .10)
        for q, m in enumerate((77, 81, 84)):
            p.put(p.clank(m + 2 * j), .5 + j + .05 * q, .05, .3 * (q - 1), .4)
    p.put(p.whoosh(.5, .9, 200, 6000), 2.5, .25)
    p.groove(3, 6, [[53, 57, 60, 65], [55, 59, 62, 67], [57, 60, 64, 69]], [41, 43, 45])
    for j, ch in enumerate(([41, 53, 57, 60], [43, 55, 59, 62], [45, 57, 60, 64])):
        p.put(p.brass(ch, .7), 3 + j, .55, .4 * (j - 1), .4)
        p.put(p.boom(), 3 + j, .32)
        p.put(p.pluck(ch[-1] + 24, 1.2), 3.3 + j, .12, .4 * (j - 1), .6)
    p.put(p.whoosh(.55, .85, 200, 5000), 5.8, .22)
    p.groove(6.5, 4, [[58, 62, 65, 70], [60, 64, 67, 72]], [34, 36])
    for j, m in enumerate((58, 62, 65, 70)):                      # les bâtiments jaillissent
        p.put(p.boom(), 6.5 + .5 * j, .26)
        p.put(p.clank(m + 12), 6.5 + .5 * j, .10, .5 * (j - 1.5), .5)
    p.put(p.riser(.9, 41, 65), 8.6, .22)
    p.put(p.whoosh(1.4, .5, 150, 3500), 8.7, .32)
    p.groove(9.5, 4, [[53, 57, 60, 65], [55, 59, 62, 67]], [41, 43])
    p.put(p.brass([41, 53, 60, 65], .9), 9.5, .5, 0, .5)
    p.put(p.whoosh(.8, .6, 400, 8000), 10.8, .3)
    for i in range(10):                                           # les planètes, en gamme
        p.put(p.pluck((65, 67, 69, 72, 74, 77, 79, 81, 84, 86)[i], 1.0), 11.5 + .06 * i, .11, (i - 4.5) / 6, .6)
    p.groove(11.5, 2, [[50, 57, 62, 65]], [38], arp=False)
    p.put(p.riser(.75, 50, 86), 12.45, .28)
    p.put(p.whoosh(.75, .95, 300, 8000), 12.45, .24)
    p.finale(13.2, [41, 48, 53, 60, 65])
    p.put(p.brass([53, 60, 65, 69], .9), 13.7, .42, 0, .6)
    for k, m in enumerate((77, 81, 84, 89)):
        p.put(p.pluck(m, 1.4), 13.7 + .07 * k, .09, (k - 1.5) / 3, .8)


def seances(p):
    for j, a in enumerate((.25, .5, .75, .95, 1.15)):             # chaque disque sonne plus aigu
        p.put(p.whoosh(.2, .9, 400, 5000), a - .2, .10)
        p.put(p.clank(53 + 3 * j), a, .16, 0, .35)
        p.put(p.kick(), a, .55)
    p.put(p.riser(.5, 45, 69), 1.25, .26)
    p.finale(1.95, [41, 48, 53, 57, 65])
    p.put(p.whoosh(.35, .8, 200, 5000), 1.72, .22)
    p.groove(2.25, 4, [[53, 57, 60, 65], [58, 62, 65, 70]], [41, 34])
    for t, m in ((2.25, 65), (2.5, 69), (2.75, 72)):
        p.put(p.brass([m, m - 12], .24), t, .34, 0, .4)


def flamme(p):
    for i in range(30):                                           # un tic par jour, de plus en plus serrés
        t = .08 + 1.6 * ((i + .6) / 33) ** (1 / 1.6)
        p.put(p.pluck(57 + i * .6, .35), t, .10, np.sin(i / 30 * 6.28) * .6, .3)
    p.put(p.riser(1.5, 38, 74), .25, .24)
    p.put(p.whoosh(.5, .9, 200, 5000), 1.3, .2)
    p.finale(1.75, [38, 45, 50, 57, 62])
    p.put(p.whoosh(1.4, .08, 120, 2600), 1.75, .4)
    p.groove(2.25, 4, [[50, 57, 62, 65], [53, 57, 60, 65]], [38, 41])
    for t, m in ((2.25, 62), (2.5, 65), (2.75, 69)):
        p.put(p.brass([m, m - 12], .24), t, .34, 0, .4)


def etoiles(p):
    for j, (t, m) in enumerate(zip((.25, .5, .75, 1.0, 1.5), (65, 69, 72, 77, 81))):
        p.put(p.whoosh(.2, .9, 500, 7000), t - .2, .10)
        p.put(p.pluck(m, 1.2), t, .22, (-.6, .6, -.3, .3, 0)[j], .6)
        p.put(p.pluck(m + 12, 1.2), t, .10, 0, .6)
        p.put(p.kick(), t, .5)
    p.put(p.riser(.4, 60, 84), 1.1, .2)
    p.finale(1.5, [41, 48, 53, 57, 65])
    for k, m in enumerate((77, 81, 84, 89, 93)):                  # vague
        p.put(p.pluck(m, 1.2), 2.05 + .09 * k, .11, (k - 2) / 3, .7)
    p.groove(2.0, 4, [[53, 57, 60, 65], [58, 62, 65, 70]], [41, 34])


def build(name, seconds):
    p = Piste(seconds)
    globals()[name](p)
    return p.rendre()
