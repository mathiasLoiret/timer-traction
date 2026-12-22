// =====================================================================
// Timer traction — HIIT de 10 minutes : les exercices et leurs visuels
//
// Programme repris d'une vidéo de Brieuc Le Dantec : 10 exercices sans matériel, 45 s d'effort
// et 15 s de pause. Données uniquement : le déroulé (timer, enregistrement, pages) est celui de
// l'échauffement, dans index.html, qui appelle window.TTHiit : REST, MIN, MOVES.
// Le dessin et le format des poses sont dans figures.js (chargé avant).
// Facultatif : sans lui, la ligne « HIIT » de l'accueil est simplement masquée.
// =====================================================================
(() => {
  'use strict';
  const WORK = 45; // secondes d'effort par exercice
  const REST = 15; // secondes de pause avant chaque exercice (la première sert à se préparer)
  const MIN = 5;   // exercices menés au bout (sur 10) pour que le HIIT soit enregistré

  if (!window.TTFigures) return;
  const { front, side, FLOOR, arrow, arrow2 } = window.TTFigures;

  // Image miroir d'une pose de face : les côtés gauche et droit sont échangés
  const mirror = pose => {
    const o = {};
    for (const k in pose) {
      const other = k.length < 2 ? k : k[0] + (k[1] === 'l' ? 'r' : 'l');
      o[other] = [200 - pose[k][0], pose[k][1]];
    }
    return o;
  };
  // Pose entière penchée autour d'un point (degrés)
  const tilt = (pose, deg, [cx, cy]) => {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), o = {};
    for (const k in pose) {
      const x = pose[k][0] - cx, y = pose[k][1] - cy;
      o[k] = [cx + x * c - y * s, cy + x * s + y * c];
    }
    return o;
  };

  // ---------- Poses ----------
  // Burpees (profil)
  const burpSquat = side({ h: [116, 100], n: [104, 112], p: [84, 150], e: [120, 150], m: [128, 184], k: [112, 160], f: [96, 184] });
  const burpPlank = side({ h: [162, 105], n: [142, 117], p: [92, 150], e: [144, 150], m: [146, 184], k: [62, 166], f: [32, 182] });
  const burpDown = side({ h: [166, 154], n: [143, 163], p: [92, 172], e: [116, 148], m: [146, 184], k: [62, 177], f: [32, 182] });
  const burpJump = side({ h: [102, 28], n: [100, 50], p: [98, 104], e: [110, 30], m: [112, 8], k: [102, 138], f: [100, 164] });

  // Bateau (face) : assis en équilibre, jambes levées ; tout le corps tangue
  const boat = front({ h: [100, 82], n: [100, 104], p: [100, 164], s: [83, 108], e: [62, 98], m: [40, 86], q: [91, 164], k: [68, 152], f: [42, 136] });
  const SEAT = [100, 180];

  // Montées de genoux puis talons-fesses (profil), jambes alternées
  const run = { h: [104, 38], n: [101, 60], p: [99, 112] };
  const armFront = { e: [114, 82], m: [128, 66] }, armBack = { e: [90, 84], m: [80, 104] };
  const down = { k: [100, 148], f: [98, 182] }, down2 = { k2: [100, 148], f2: [98, 182] };
  const kneeA = side({ ...run, ...armFront, k: [128, 108], f: [124, 142], ...down2 });
  const kneeB = side({ ...run, ...armBack, ...down, k2: [128, 108], f2: [124, 142] });
  const heelA = side({ ...run, ...armFront, k: [102, 148], f: [74, 128], ...down2 });
  const heelB = side({ ...run, ...armBack, ...down, k2: [102, 148], f2: [74, 128] });

  // Gainage bras tendus (profil) : un bras porte, l'autre va toucher épaules, genoux, pieds
  const touch = ({ er, mr, ...pose }) => { const o = side(pose); return { ...o, sr: o.n, er, mr }; };
  const HAND = [146, 184], TOES = [32, 182];
  const plank = touch({ h: [162, 105], n: [142, 117], p: [92, 150], e: [144, 150], m: HAND, k: [62, 166], f: TOES, er: [144, 150], mr: HAND });
  const touchShoulder = touch({ h: [162, 105], n: [142, 117], p: [92, 150], e: [144, 150], m: HAND, k: [62, 166], f: TOES, er: [162, 142], mr: [143, 122] });
  const touchKnee = touch({ h: [124, 160], n: [118, 139], p: [70, 122], e: [136, 160], m: HAND, k: [52, 153], f: TOES, er: [86, 150], mr: [56, 153] });
  const touchFoot = touch({ h: [108, 172], n: [108, 150], p: [70, 118], e: [130, 164], m: HAND, k: [52, 150], f: TOES, er: [76, 164], mr: [44, 178] });

  // Fente avant → genou levé → fente arrière (profil) ; la jambe d'appui est grisée
  const lungeFront = side({ h: [122, 66], n: [118, 87], p: [116, 140], e: [126, 112], m: [134, 134], k: [146, 148], f: [150, 184], k2: [106, 172], f2: [76, 180] });
  const lungeMid = side({ h: [97, 41], n: [94, 62], p: [92, 115], e: [104, 88], m: [118, 100], k: [124, 126], f: [112, 158], k2: [92, 150], f2: [86, 184] });
  const lungeBack = side({ h: [82, 68], n: [77, 89], p: [72, 142], e: [88, 114], m: [98, 134], k: [56, 172], f: [26, 180], k2: [103, 150], f2: [90, 184] });

  // Jumping jacks (face)
  const stand = { h: [100, 42], n: [100, 64], p: [100, 115] };
  const jackDown = front({ ...stand, s: [83, 68], e: [74, 94], m: [71, 119], q: [91, 115], k: [92, 150], f: [92, 184] });
  const jackSide = front({ ...stand, s: [83, 68], e: [58, 68], m: [34, 66], q: [91, 115], k: [83, 149], f: [77, 183] });
  const jackUp = front({ ...stand, s: [83, 68], e: [64, 46], m: [80, 20], q: [91, 115], k: [74, 147], f: [62, 183] });

  // Pompe scorpion (profil) : on descend, un pied passe par-dessus les fesses, genou plié
  const scorpUp = side({ h: [162, 105], n: [142, 117], p: [92, 150], e: [144, 150], m: HAND, k: [62, 166], f: TOES, k2: [62, 166], f2: TOES });
  const scorpDown = side({ h: [166, 146], n: [143, 155], p: [92, 160], e: [118, 142], m: HAND, k: [62, 144], f: [78, 114], k2: [62, 171], f2: TOES });

  // Squat cosaque (face) : tout le poids sur une jambe, l'autre tendue ; squat entre les deux
  const cossackLeft = {
    h: [80, 84], n: [78, 106], p: [72, 158], sl: [61, 110], sr: [95, 110], el: [58, 134], er: [98, 134], ml: [76, 128], mr: [82, 128],
    ql: [63, 158], kl: [40, 151], fl: [54, 184], qr: [81, 158], kr: [113, 171], fr: [146, 184],
  };
  const cossackMid = front({ h: [100, 70], n: [100, 92], p: [100, 144], s: [83, 96], e: [78, 120], m: [96, 114], q: [91, 144], k: [62, 150], f: [54, 184] });

  // Gainage sur les avant-bras, vu de dessus : le bassin bascule à gauche puis à droite
  const sway = x => ({
    h: [100, 34], n: [100, 56], p: [100 + x, 112], sl: [82, 60], sr: [118, 60], el: [72, 52], er: [128, 52], ml: [80, 24], mr: [120, 24],
    ql: [91 + x, 112], qr: [109 + x, 112], kl: [91 + x * .5, 147], kr: [109 + x * .5, 147], fl: [92, 182], fr: [108, 182],
  });

  // Chaise (profil), dos au mur ; presque immobile : seule la respiration bouge
  const chairA = side({ h: [84, 71], n: [76, 92], p: [74, 146], e: [88, 116], m: [106, 134], k: [110, 146], f: [110, 184] });
  const chairB = side({ h: [84, 69], n: [76, 90], p: [74, 146], e: [89, 115], m: [106, 134], k: [110, 146], f: [110, 184] });
  const WALL = '<path class="prop" d="M62 24V187"/>';

  // ---------- Exercices (ordre de la vidéo) ----------
  // easy = version plus facile, affichée après la consigne. Autres champs : voir warmup.js.
  const MOVES = [
    { id: 'burpees', name: 'Burpees', zones: ['cardio', 'tout le corps'],
      tip: 'Accroupi, jambes en arrière, une pompe, reviens et saute bras en l\'air.',
      easy: 'pompe sur les genoux, et un squat à la place du saut.',
      frames: [burpSquat, burpPlank, burpDown, burpPlank, burpSquat, burpJump], loop: true, period: 3.2, still: [1, 5], props: FLOOR },
    { id: 'bateau', name: 'Bateau dans la tempête', zones: ['abdos', 'équilibre'],
      tip: 'Assis en équilibre sur les fesses, jambes levées : tangue lentement d\'un côté puis de l\'autre.',
      easy: 'plie les genoux.',
      frames: [tilt(boat, -15, SEAT), boat, tilt(boat, 15, SEAT)], period: 3.6, still: [0, 2], props: FLOOR + arrow2('M64 46Q100 28 136 46') },
    { id: 'genoux-talons', name: '4 montées de genoux, 4 talons-fesses', zones: ['cardio', 'jambes', 'coordination'],
      tip: 'Sur place : 4 montées de genoux, puis 4 talons-fesses, et on recommence sans s\'arrêter.',
      easy: 'marche sur place au lieu de courir.',
      frames: [kneeA, kneeB, kneeA, kneeB, heelA, heelB, heelA, heelB], loop: true, period: 3.2, still: [0, 4], props: FLOOR },
    { id: 'gainage-touches', name: 'Gainage : épaules, genoux, pieds', zones: ['gainage', 'épaules', 'coordination'],
      tip: 'En planche bras tendus, touche tes épaules, puis tes genoux, puis tes pieds, une main après l\'autre. Monte les fesses pour aller loin.',
      easy: 'écarte les pieds, et touche les tibias au lieu des pieds.',
      frames: [plank, touchShoulder, plank, touchKnee, touchFoot], loop: true, period: 4.5, still: [1, 4], props: FLOOR },
    { id: 'fentes', name: 'Fente avant, fente arrière', zones: ['jambes', 'équilibre'],
      tip: 'Une fente avant puis une fente arrière avec la même jambe, sans poser le pied entre les deux. Ensuite, change de jambe.',
      easy: 'pose le pied au milieu et descends moins bas.',
      frames: [lungeFront, lungeMid, lungeBack], period: 3.6, still: [0, 2], props: FLOOR },
    { id: 'jacks', name: 'Jumping jacks', zones: ['cardio', 'jambes', 'épaules'],
      tip: 'Saute en écartant les pieds et en montant les bras. C\'est la « petite pause » : trouve un rythme régulier.',
      easy: 'écarte un pied après l\'autre, sans sauter.',
      frames: [jackDown, jackSide, jackUp], period: 1, still: [0, 2], props: FLOOR },
    { id: 'scorpion', name: 'Pompes scorpion', zones: ['pectoraux', 'triceps', 'hanches'],
      tip: 'En descendant dans la pompe, lève une jambe pliée et passe le pied par-dessus les fesses. Change de côté à chaque pompe.',
      easy: 'garde les bras tendus et fais seulement le mouvement de jambe.',
      frames: [scorpUp, scorpDown], period: 3, props: FLOOR + arrow('M34 158Q36 112 62 102') },
    { id: 'cosaque', name: 'Squats cosaques', zones: ['jambes', 'hanches', 'adducteurs'],
      tip: 'Pieds très écartés : descends sur une jambe en gardant l\'autre tendue, passe par un squat au milieu, puis descends de l\'autre côté.',
      easy: 'descends moins bas, mains devant toi pour l\'équilibre.',
      frames: [cossackLeft, cossackMid, mirror(cossackLeft)], period: 4, still: [1, 0], props: FLOOR },
    { id: 'gainage-cotes', name: 'Gainage d\'un côté à l\'autre', zones: ['gainage', 'obliques'],
      tip: 'En planche sur les avant-bras, bascule le bassin d\'un côté puis de l\'autre, en contrôlant (dessin vu de dessus).',
      easy: 'pose les genoux.',
      frames: [sway(-22), sway(0), sway(22)], period: 2.6, still: [0, 2], props: arrow2('M58 134Q100 150 142 134') },
    { id: 'chaise', name: 'Chaise', zones: ['cuisses', 'respiration'],
      tip: 'Dos au mur, cuisses à l\'horizontale : tiens, et reprends ton souffle. Dernier effort !',
      easy: 'remonte un peu le long du mur.',
      frames: [chairA, chairB], period: 3.5, props: FLOOR + WALL },
  ].map(m => ({ ...m, sec: WORK }));

  window.TTHiit = { WORK, REST, MIN, MOVES };
})();
