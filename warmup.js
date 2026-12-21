// =====================================================================
// Timer traction — échauffement d'avant séance : les mouvements et leurs visuels
//
// Ce fichier ne contient que des données. Le déroulé (timer, enregistrement, pages) est dans
// index.html, qui appelle window.TTWarmup : MOVES, PREP, PREP_MOVE, prepAt(), drawFigure().
// Le dessin et le format des poses sont dans figures.js (chargé avant).
// Facultatif : sans lui, le bandeau d'échauffement est simplement masqué.
// =====================================================================
(() => {
  'use strict';
  const PREP = 5;       // secondes de transition avant chaque mouvement
  const PREP_MOVE = 10; // … quand on change de position (debout, sol, barre)

  if (!window.TTFigures) return;
  const { front, side, FLOOR, BAR, arrow, arrow2, orbit, drawFigure } = window.TTFigures;

  // ---------- Poses ----------
  const legs = { q: [91, 115], k: [92, 150], f: [92, 184] };
  const stand = { h: [100, 42], n: [100, 64], p: [100, 115] };

  const jackDown = front({ ...stand, s: [83, 68], e: [74, 94], m: [71, 119], ...legs });
  const jackSide = front({ ...stand, s: [83, 68], e: [58, 68], m: [34, 66], q: [91, 115], k: [83, 149], f: [77, 183] });
  const jackUp = front({ ...stand, s: [83, 68], e: [64, 46], m: [80, 20], q: [91, 115], k: [74, 147], f: [62, 183] });

  // Cercles de bras : bras tendus qui décrivent un tour complet autour de chaque épaule
  const armCircle = Array.from({ length: 12 }, (_, i) => {
    const a = Math.PI / 2 + (i / 12) * 2 * Math.PI; // part du bas, passe par l'extérieur
    const at = d => [83 + d * Math.cos(a), 70 + d * Math.sin(a)];
    return front({ ...stand, s: [83, 70], e: at(23), m: at(46), ...legs });
  });

  // Rotations du buste : épaules qui pivotent, bras qui accompagnent d'un côté puis de l'autre
  const wide = { ql: [90, 115], qr: [110, 115], kl: [80, 149], kr: [120, 149], fl: [72, 184], fr: [128, 184] };
  const twistLeft = {
    h: [94, 42], n: [98, 64], p: [100, 115], ...wide,
    sl: [88, 72], el: [62, 80], ml: [36, 76], sr: [108, 62], er: [94, 90], mr: [64, 86],
  };
  const twistMid = {
    h: [100, 42], n: [100, 64], p: [100, 115], ...wide,
    sl: [82, 68], el: [62, 88], ml: [92, 82], sr: [118, 68], er: [138, 88], mr: [108, 82],
  };
  const twistRight = {
    h: [106, 42], n: [102, 64], p: [100, 115], ...wide,
    sl: [92, 62], el: [106, 90], ml: [136, 86], sr: [112, 72], er: [138, 80], mr: [164, 76],
  };

  // Poignets : de face, coudes près du corps, les mains tournent autour des poignets
  const wristCircle = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * 2 * Math.PI;
    const base = front({ ...stand, s: [83, 68], e: [66, 104], m: [48 + 18 * Math.cos(a), 88 + 18 * Math.sin(a)], ...legs });
    return { ...base, wl: [48, 88], wr: [152, 88] };
  });
  const WRIST_BODY = [
    ['n', 'p'], ['sl', 'n', 'sr'], ['ql', 'p', 'qr'],
    ['sl', 'el', 'wl', 'ml'], ['sr', 'er', 'wr', 'mr'],
    ['ql', 'kl', 'fl'], ['qr', 'kr', 'fr'],
  ];

  const squatUp = side({ h: [102, 40], n: [100, 62], p: [98, 115], e: [108, 88], m: [113, 112], k: [102, 150], f: [100, 184] });
  const squatDown = side({ h: [108, 82], n: [96, 100], p: [68, 146], e: [122, 108], m: [150, 104], k: [116, 148], f: [100, 184] });

  const scapLow = side({ h: [164, 128], n: [142, 136], p: [92, 156], e: [144, 160], m: [146, 184], k: [62, 169], f: [32, 182] });
  const scapHigh = side({ h: [162, 105], n: [142, 117], p: [92, 150], e: [144, 150], m: [146, 184], k: [62, 166], f: [32, 182] });

  const kneeUp = side({ h: [160, 112], n: [140, 126], p: [102, 156], e: [143, 154], m: [146, 184], k: [66, 182], f: [38, 156] });
  const kneeDown = side({ h: [160, 143], n: [141, 158], p: [102, 171], e: [119, 150], m: [146, 184], k: [66, 182], f: [38, 156] });



  // Pont fessier (profil), allongé sur le dos
  const bridgeLow = side({ h: [38, 170], n: [62, 176], p: [112, 177], e: [86, 182], m: [110, 183], k: [142, 140], f: [154, 184] });
  const bridgeHigh = side({ h: [38, 170], n: [62, 176], p: [108, 145], e: [86, 182], m: [110, 183], k: [147, 136], f: [154, 184] });

  // Suspension active (face) : on passe de « épaules aux oreilles » à « épaules basses »
  const hangLoose = front({ h: [100, 62], n: [100, 71], p: [100, 128], s: [87, 66], e: [79, 48], m: [73, 28], q: [92, 128], k: [93, 157], f: [93, 184] });
  const hangActive = front({ h: [100, 43], n: [100, 66], p: [100, 118], s: [85, 71], e: [78, 50], m: [73, 28], q: [92, 118], k: [93, 147], f: [93, 174] });

  // Tractions scapulaires (profil) : le corps monte de quelques centimètres, bras tendus
  const pullLow = side({ h: [117, 70], n: [100, 76], p: [96, 130], e: [100, 52], m: [100, 28], k: [102, 157], f: [96, 184] });
  const pullHigh = side({ h: [116, 50], n: [94, 61], p: [106, 113], e: [97, 44], m: [100, 28], k: [112, 142], f: [100, 168] });

  // Mains : devant la poitrine, ouvertes puis refermées en résistance
  const handsA = front({ ...stand, s: [83, 68], e: [68, 98], m: [95, 84], ...legs });
  const handsB = front({ ...stand, s: [83, 68], e: [62, 94], m: [87, 80], ...legs });

  // Coudes : mains aux épaules, les coudes dessinent des cercles
  const elbowCircle = Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI + (i / 8) * 2 * Math.PI;
    return front({ ...stand, s: [83, 68], e: [83 + 24 * Math.cos(a), 72 + 24 * Math.sin(a)], m: [89, 62], ...legs });
  });

  // Mollets (profil) : jambe arrière tendue, talon au sol, le poids avance
  const calfA = side({ h: [118, 50], n: [112, 72], p: [98, 120], e: [128, 88], m: [150, 94], k: [114, 152], f: [118, 184], k2: [78, 152], f2: [56, 184] });
  const calfB = side({ h: [128, 58], n: [120, 78], p: [102, 124], e: [136, 92], m: [156, 98], k: [122, 152], f: [122, 184], k2: [78, 158], f2: [48, 184] });

  // Gainage latéral (profil) : le bassin monte et descend légèrement ; 2e côté = image miroir
  const mirror = pose => { const o = {}; for (const k in pose) o[k] = [200 - pose[k][0], pose[k][1]]; return o; };
  const plankA = side({ h: [56, 122], n: [68, 142], p: [112, 160], e: [68, 170], m: [96, 182], k: [140, 171], f: [170, 182] });
  const plankB = side({ h: [56, 108], n: [68, 128], p: [112, 144], e: [68, 168], m: [96, 182], k: [140, 164], f: [170, 182] });

  // Montées de genoux (profil) : course sur place, un genou puis l'autre à hauteur de hanche
  const kneesA = side({ h: [104, 38], n: [101, 60], p: [99, 112], e: [114, 82], m: [128, 66], k: [128, 108], f: [124, 142], k2: [100, 148], f2: [98, 182] });
  const kneesB = side({ h: [104, 38], n: [101, 60], p: [99, 112], e: [90, 84], m: [80, 104], k: [100, 148], f: [98, 182], k2: [128, 108], f2: [124, 142] });

  // Burpees (profil) : accroupi → planche → saut bras en l'air (poses de demos.js)
  const burpSquat = side({ h: [116, 100], n: [104, 112], p: [84, 150], e: [120, 150], m: [128, 184], k: [112, 160], f: [96, 184] });
  const burpPlank = side({ h: [162, 105], n: [142, 117], p: [92, 150], e: [144, 150], m: [146, 184], k: [62, 166], f: [32, 182] });
  const burpJump = side({ h: [102, 28], n: [100, 50], p: [98, 104], e: [110, 30], m: [112, 8], k: [102, 138], f: [100, 164] });

  // ---------- Mouvements (ordre = ordre de l'échauffement) ----------
  // Du plus doux au plus cardio : petites articulations, bas du corps, activation au sol puis
  // à la barre, montée cardio. sec = durée d'effort ; pos = position (debout / sol / barre),
  // qui allonge la transition quand elle change (prepAt) ; period = durée d'un cycle
  // d'animation (s) ; loop = les poses s'enchaînent en boucle (sinon aller-retour) ;
  // still = poses montrées figées.
  const MOVES = [
    // 1. Réveil articulaire, debout
    { id: 'c-hands', name: 'Ouvertures de mains', sec: 15, pos: 'debout', zones: ['mains', 'doigts'],
      tip: 'Ouvre la main contre la résistance de l\'autre main, puis change. Protège le poignet : on compresse beaucoup, on ouvre peu.',
      frames: [handsA, handsB], period: 1.6, props: FLOOR + arrow2('M84 62H116') },
    { id: 'wrists', name: 'Moulinets de poignets', sec: 15, pos: 'debout', zones: ['poignets', 'avant-bras'],
      tip: 'Coudes près du corps, fais tourner les poignets lentement dans un sens puis dans l\'autre. Le plus simple et le plus utile.',
      frames: wristCircle, loop: true, period: 1.6, still: [0, 2], chains: WRIST_BODY,
      props: FLOOR + orbit(48, 88, 18) + orbit(152, 88, 18) + arrow('M28 66Q48 48 68 66') + arrow('M172 66Q152 48 132 66') },
    { id: 'c-elbows', name: 'Moulinets de coudes', sec: 15, pos: 'debout', zones: ['coudes'],
      tip: 'Mains sur les épaules, dessine de grands cercles avec les coudes. Les coudes sont les victimes des tendinites.',
      frames: elbowCircle, loop: true, period: 2.4, still: [0, 4], props: FLOOR + orbit(83, 72, 24) + orbit(117, 72, 24) },
    { id: 'arm-circles', name: 'Cercles de bras', sec: 15, pos: 'debout', zones: ['épaules'],
      tip: 'Bras tendus, grands cercles lents. Change de sens à mi-temps.',
      frames: armCircle, loop: true, period: 2.4, still: [3, 6],
      props: FLOOR + orbit(83, 70, 46) + orbit(117, 70, 46) },
    { id: 'twists', name: 'Rotations du buste', sec: 15, pos: 'debout', zones: ['dos', 'tronc'],
      tip: 'Pieds écartés, bassin face à toi : tourne le haut du corps d\'un côté puis de l\'autre, sans forcer.',
      frames: [twistLeft, twistMid, twistRight], period: 2.2, still: [0, 2],
      props: FLOOR + arrow2('M68 124Q100 140 132 124') },
    // 2. Bas du corps
    { id: 'c-calves', name: 'Mollets dynamiques', sec: 15, pos: 'debout', zones: ['mollets', 'chevilles'],
      tip: 'Jambe arrière tendue, talon au sol : fais avancer le poids du corps en pliant le genou avant, puis reviens. Pas de longue tenue.',
      frames: [calfA, calfB], period: 1.8, props: FLOOR + arrow2('M40 150Q50 138 62 134') },
    { id: 'squats', name: 'Squats lents', sec: 20, pos: 'debout', zones: ['jambes', 'hanches'],
      tip: 'Descends lentement, fesses en arrière, dos droit, talons au sol. Remonte en poussant dans les pieds.',
      frames: [squatUp, squatDown], period: 3, props: FLOOR + arrow2('M48 92V140') },
    // 3. Activation, au sol puis à la barre
    { id: 'glute-bridge', name: 'Pont fessier', sec: 15, pos: 'sol', zones: ['fessiers', 'bas du dos'],
      tip: 'Sur le dos, pieds au sol : monte le bassin en serrant les fessiers, puis redescends sans te poser complètement.',
      frames: [bridgeLow, bridgeHigh], period: 2.2, props: FLOOR + arrow2('M108 100V128') },
    { id: 'scap-pushups', name: 'Pompes scapulaires', sec: 15, pos: 'sol', zones: ['omoplates', 'gainage'],
      tip: 'En planche, bras TENDUS : laisse la poitrine descendre entre les omoplates, puis repousse le sol en arrondissant le haut du dos.',
      frames: [scapLow, scapHigh], period: 2.2, props: FLOOR + arrow2('M120 90V122') },
    { id: 'knee-pushups', name: 'Pompes sur les genoux', sec: 15, pos: 'sol', zones: ['pectoraux', 'triceps', 'coudes'],
      tip: 'Genoux au sol, corps aligné des genoux à la tête. Amplitude complète, sans chercher l\'épuisement.',
      frames: [kneeUp, kneeDown], period: 2.2, props: FLOOR + arrow2('M187 120V166') },
    { id: 'c-side-1', name: 'Gainage latéral · 1er côté', sec: 15, pos: 'sol', zones: ['obliques', 'épaules'],
      tip: 'Sur l\'avant-bras, corps aligné : monte et descends légèrement le bassin, ou tiens simplement.',
      frames: [plankA, plankB], period: 2, props: FLOOR + arrow2('M112 120V150') },
    { id: 'c-side-2', name: 'Gainage latéral · 2e côté', sec: 15, pos: 'sol', zones: ['obliques', 'épaules'],
      tip: 'Même chose de l\'autre côté, corps bien aligné.',
      frames: [mirror(plankA), mirror(plankB)], period: 2, props: FLOOR + arrow2('M88 120V150') },
    { id: 'active-hang', name: 'Suspension active', sec: 15, pos: 'barre', bar: true, zones: ['poigne', 'épaules'],
      tip: 'Suspends-toi à la barre, puis abaisse les épaules loin des oreilles et tiens. Pose les pieds si besoin.',
      frames: [hangLoose, hangActive, hangActive, hangActive], period: 4, still: [0, 1],
      props: BAR + arrow('M52 60V92') + arrow('M148 60V92') },
    { id: 'scap-pulls', name: 'Tractions scapulaires', sec: 15, pos: 'barre', bar: true, zones: ['dos', 'omoplates'],
      tip: 'À la barre, bras TENDUS : tire les omoplates vers le bas pour monter de quelques centimètres, puis relâche.',
      frames: [pullLow, pullHigh], period: 2.2, props: BAR + arrow2('M144 62V108') },
    // 4. Montée cardio, de plus en plus intense
    { id: 'jacks', name: 'Jumping jacks', sec: 25, pos: 'debout', zones: ['cardio', 'jambes', 'épaules'],
      tip: 'Saute en écartant les pieds et en montant les bras. Accélère peu à peu : le cœur doit monter.',
      frames: [jackDown, jackSide, jackUp], period: 1, still: [0, 2], props: FLOOR },
    { id: 'high-knees', name: 'Montées de genoux', sec: 20, pos: 'debout', zones: ['cardio', 'hanches', 'jambes'],
      tip: 'Cours sur place en montant les genoux à hauteur des hanches. Bras actifs, rythme soutenu.',
      frames: [kneesA, kneesB], loop: true, period: 0.6, still: [1, 0], props: FLOOR + arrow('M150 132V104') },
    { id: 'burpees', name: 'Burpees tranquilles', sec: 20, pos: 'debout', zones: ['cardio', 'tout le corps'],
      tip: 'Accroupi, jambes en arrière, reviens, saute. Fluide plutôt que rapide : finis en gardant la forme.',
      frames: [burpSquat, burpPlank, burpSquat, burpJump], loop: true, period: 2.4, still: [1, 0], props: FLOOR },
  ];

  // Transition avant le mouvement i : plus longue quand on change de position (debout → sol…)
  const prepAt = (moves, i) => (i > 0 && moves[i - 1].pos !== moves[i].pos ? PREP_MOVE : PREP);

  window.TTWarmup = { PREP, PREP_MOVE, MOVES, prepAt, drawFigure };
})();
