// =====================================================================
// Timer traction — échauffement d'avant séance : les mouvements et leurs visuels
//
// Ce fichier ne contient que des données. Le déroulé (timer, enregistrement, pages) est dans
// index.html, qui appelle window.TTWarmup : MOVES, PREP, drawFigure().
// Le dessin et le format des poses sont dans figures.js (chargé avant).
// Facultatif : sans lui, le bandeau d'échauffement est simplement masqué.
// =====================================================================
(() => {
  'use strict';
  const PREP = 5; // secondes de transition avant chaque mouvement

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

  const compDown = side({ h: [68, 103], n: [66, 126], p: [58, 178], e: [78, 154], m: [96, 183], k: [108, 179], f: [160, 179] });
  const compUp = side({ h: [84, 108], n: [76, 130], p: [58, 178], e: [86, 156], m: [96, 183], k: [108, 167], f: [158, 152] });

  // Extensions d'épaules (profil) : bras tendus qui partent vers l'arrière
  const extBody = { h: [106, 42], n: [102, 64], p: [102, 115], k: [102, 150], f: [102, 184] };
  const extLow = side({ ...extBody, e: [100, 90], m: [102, 116] });
  const extHigh = side({ ...extBody, e: [76, 80], m: [50, 88] });

  // Pont fessier (profil), allongé sur le dos
  const bridgeLow = side({ h: [38, 170], n: [62, 176], p: [112, 177], e: [86, 182], m: [110, 183], k: [142, 140], f: [154, 184] });
  const bridgeHigh = side({ h: [38, 170], n: [62, 176], p: [108, 145], e: [86, 182], m: [110, 183], k: [147, 136], f: [154, 184] });

  // Suspension active (face) : on passe de « épaules aux oreilles » à « épaules basses »
  const hangLoose = front({ h: [100, 62], n: [100, 71], p: [100, 128], s: [87, 66], e: [79, 48], m: [73, 28], q: [92, 128], k: [93, 157], f: [93, 184] });
  const hangActive = front({ h: [100, 43], n: [100, 66], p: [100, 118], s: [85, 71], e: [78, 50], m: [73, 28], q: [92, 118], k: [93, 147], f: [93, 174] });

  // Tractions scapulaires (profil) : le corps monte de quelques centimètres, bras tendus
  const pullLow = side({ h: [117, 70], n: [100, 76], p: [96, 130], e: [100, 52], m: [100, 28], k: [102, 157], f: [96, 184] });
  const pullHigh = side({ h: [116, 50], n: [94, 61], p: [106, 113], e: [97, 44], m: [100, 28], k: [112, 142], f: [100, 168] });

  // ---------- Mouvements (ordre = ordre de l'échauffement) ----------
  // sec = durée d'effort ; period = durée d'un cycle d'animation (s) ;
  // loop = les poses s'enchaînent en boucle (sinon aller-retour) ; still = poses montrées figées
  const MOVES = [
    { id: 'jacks', name: 'Jumping jacks', sec: 25, zones: ['cardio', 'jambes', 'épaules'],
      tip: 'Saute en écartant les pieds et en montant les bras, puis reviens. Rythme tranquille pour monter en température.',
      frames: [jackDown, jackSide, jackUp], period: 1.2, still: [0, 2], props: FLOOR },
    { id: 'arm-circles', name: 'Cercles de bras', sec: 20, zones: ['épaules'],
      tip: 'Bras tendus, grands cercles lents. Change de sens à mi-temps.',
      frames: armCircle, loop: true, period: 2.4, still: [3, 6],
      props: FLOOR + orbit(83, 70, 46) + orbit(117, 70, 46) },
    { id: 'shoulder-ext', name: 'Extensions d\'épaules', sec: 15, zones: ['épaules', 'triceps'],
      tip: 'Debout, bras tendus : monte-les doucement vers l\'arrière, poitrine ouverte, puis reviens. Prépare les dips.',
      frames: [extLow, extHigh], period: 2.2, props: FLOOR + arrow2('M72 122Q48 118 36 100') },
    { id: 'twists', name: 'Rotations du buste', sec: 15, zones: ['dos', 'tronc'],
      tip: 'Pieds écartés, bassin face à toi : tourne le haut du corps d\'un côté puis de l\'autre, sans forcer.',
      frames: [twistLeft, twistMid, twistRight], period: 2.2, still: [0, 2],
      props: FLOOR + arrow2('M68 124Q100 140 132 124') },
    { id: 'wrists', name: 'Cercles de poignets', sec: 15, zones: ['poignets', 'avant-bras'],
      tip: 'Coudes près du corps, fais tourner les poignets dans un sens puis dans l\'autre. Ouvre et ferme les mains.',
      frames: wristCircle, loop: true, period: 1.6, still: [0, 2],
      chains: WRIST_BODY,
      props: FLOOR + orbit(48, 88, 18) + orbit(152, 88, 18) + arrow('M28 66Q48 48 68 66') + arrow('M172 66Q152 48 132 66') },
    { id: 'squats', name: 'Squats', sec: 25, zones: ['jambes', 'hanches'],
      tip: 'Descends les fesses en arrière, dos droit, talons au sol. Remonte en poussant dans les pieds.',
      frames: [squatUp, squatDown], period: 2.4, props: FLOOR + arrow2('M48 92V140') },
    { id: 'glute-bridge', name: 'Pont fessier', sec: 20, zones: ['fessiers', 'bas du dos'],
      tip: 'Sur le dos, pieds au sol : monte le bassin en serrant les fessiers, puis redescends sans te poser complètement.',
      frames: [bridgeLow, bridgeHigh], period: 2.2, props: FLOOR + arrow2('M108 100V128') },
    { id: 'scap-pushups', name: 'Pompes scapulaires', sec: 20, zones: ['omoplates', 'gainage'],
      tip: 'En planche, bras TENDUS : laisse la poitrine descendre entre les omoplates, puis repousse le sol en arrondissant le haut du dos.',
      frames: [scapLow, scapHigh], period: 2.2, props: FLOOR + arrow2('M120 90V122') },
    { id: 'knee-pushups', name: 'Pompes sur les genoux', sec: 20, zones: ['pectoraux', 'triceps', 'coudes'],
      tip: 'Genoux au sol, corps aligné des genoux à la tête. Amplitude complète, sans chercher l\'épuisement.',
      frames: [kneeUp, kneeDown], period: 2.2, props: FLOOR + arrow2('M187 120V166') },
    { id: 'compressions', name: 'Compressions assises', sec: 20, zones: ['abdos', 'hanches', 'cuisses'],
      tip: 'Assis, jambes tendues, mains au sol près des genoux : décolle les talons quelques instants, repose, recommence.',
      frames: [compDown, compUp], period: 2.2, props: FLOOR + arrow('M176 176V148') },
    { id: 'active-hang', name: 'Suspension active', sec: 15, bar: true, zones: ['poigne', 'épaules'],
      tip: 'Suspends-toi à la barre, puis abaisse les épaules loin des oreilles et tiens. Pose les pieds si besoin.',
      frames: [hangLoose, hangActive, hangActive, hangActive], period: 4, still: [0, 1],
      props: BAR + arrow('M52 60V92') + arrow('M148 60V92') },
    { id: 'scap-pulls', name: 'Tractions scapulaires', sec: 20, bar: true, zones: ['dos', 'omoplates'],
      tip: 'À la barre, bras TENDUS : tire les omoplates vers le bas pour monter de quelques centimètres, puis relâche.',
      frames: [pullLow, pullHigh], period: 2.2, props: BAR + arrow2('M144 62V108') },
  ];

  // =====================================================================
  // Échauffement « calisthénie » (inspiré d'une routine vidéo) : 17 mouvements, 7 min
  // =====================================================================
  const mirror = pose => { const o = {}; for (const k in pose) o[k] = [200 - pose[k][0], pose[k][1]]; return o; };
  const custom = (arms, extra = {}) => ({ ...front({ ...stand, s: [83, 68], e: [66, 104], m: [48, 130], ...legs }), ...arms, ...extra });

  // Mains : devant la poitrine, ouvertes puis refermées / en résistance
  const handsA = front({ ...stand, s: [83, 68], e: [68, 98], m: [95, 84], ...legs });
  const handsB = front({ ...stand, s: [83, 68], e: [62, 94], m: [87, 80], ...legs });
  const thumbA = front({ ...stand, s: [83, 68], e: [68, 98], m: [96, 88], ...legs });
  const thumbB = front({ ...stand, s: [83, 68], e: [66, 92], m: [92, 76], ...legs });

  // Coudes : mains aux épaules, les coudes dessinent des cercles
  const elbowCircle = Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI + (i / 8) * 2 * Math.PI;
    return front({ ...stand, s: [83, 68], e: [83 + 24 * Math.cos(a), 72 + 24 * Math.sin(a)], m: [89, 62], ...legs });
  });

  // Mollets (profil) : jambe arrière tendue, talon au sol, le poids avance
  const calfA = side({ h: [118, 50], n: [112, 72], p: [98, 120], e: [128, 88], m: [150, 94], k: [114, 152], f: [118, 184], k2: [78, 152], f2: [56, 184] });
  const calfB = side({ h: [128, 58], n: [120, 78], p: [102, 124], e: [136, 92], m: [156, 98], k: [122, 152], f: [122, 184], k2: [78, 158], f2: [48, 184] });

  // Dips légers (profil, mains sur des barres)
  const dipUp = side({ h: [104, 40], n: [101, 62], p: [98, 112], e: [102, 84], m: [104, 106], k: [100, 148], f: [90, 178] });
  const dipDown = side({ h: [104, 58], n: [101, 80], p: [98, 130], e: [84, 94], m: [104, 106], k: [100, 162], f: [92, 186] });

  // Montées sur orteils (profil) : tout le corps monte, les pieds restent au sol
  const toeDown = side({ h: [102, 42], n: [100, 64], p: [100, 115], e: [104, 88], m: [106, 112], k: [101, 150], f: [100, 184] });
  const toeUp = side({ h: [102, 31], n: [100, 53], p: [100, 104], e: [104, 77], m: [106, 101], k: [101, 140], f: [100, 184] });

  // Cercles de coude soutenu : un bras en avant, l'autre main sous le coude ; l'avant-bras tourne
  const elbowHold = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * 2 * Math.PI;
    return custom({ sl: [83, 68], el: [66, 74], ml: [66 + 24 * Math.cos(a), 74 + 24 * Math.sin(a)], sr: [117, 68], er: [100, 98], mr: [68, 82] });
  });

  // Abdos
  const boatA = side({ h: [84, 112], n: [90, 134], p: [100, 172], e: [112, 138], m: [136, 134], k: [134, 156], f: [168, 140] });
  const boatB = side({ h: [80, 114], n: [88, 136], p: [100, 172], e: [112, 140], m: [138, 138], k: [132, 148], f: [166, 124] });
  const legDown = side({ h: [30, 172], n: [50, 176], p: [100, 177], e: [74, 180], m: [98, 182], k: [138, 176], f: [176, 180] });
  const legUp = side({ h: [30, 172], n: [50, 176], p: [100, 177], e: [74, 180], m: [98, 182], k: [100, 142], f: [100, 108] });
  const plankA = side({ h: [56, 122], n: [68, 142], p: [112, 160], e: [68, 170], m: [96, 182], k: [140, 171], f: [170, 182] });
  const plankB = side({ h: [56, 108], n: [68, 128], p: [112, 144], e: [68, 168], m: [96, 182], k: [140, 164], f: [170, 182] });
  const russA = side({ h: [84, 112], n: [90, 134], p: [100, 172], e: [112, 130], m: [138, 124], k: [132, 154], f: [160, 168] });
  const russB = side({ h: [84, 112], n: [90, 134], p: [100, 172], e: [96, 144], m: [108, 158], k: [132, 154], f: [160, 168] });

  const DIPBARS = '<path class="bar" d="M86 106H122"/>';
  const CALI_MOVES = [
    { id: 'c-hands', name: 'Ouvertures de mains', sec: 20, zones: ['mains', 'doigts'],
      tip: 'Ouvre la main contre la résistance de l\'autre main, puis change. Protège le poignet : on compresse beaucoup, on ouvre peu.',
      frames: [handsA, handsB], period: 1.6, props: FLOOR + arrow2('M84 62H116') },
    { id: 'c-thumbs', name: 'Résistance des pouces', sec: 20, zones: ['pouces', 'poignets'],
      tip: 'Pouce replié vers la paume : résiste avec l\'autre main en essayant de le déplier. Puis change de main.',
      frames: [thumbA, thumbB], period: 1.8, props: FLOOR + arrow2('M96 64V96') },
    { id: 'c-wrists', name: 'Moulinets de poignets', sec: 15, zones: ['poignets', 'avant-bras'],
      tip: 'Coudes près du corps, fais tourner les poignets lentement dans un sens puis dans l\'autre. Le plus simple et le plus utile.',
      frames: wristCircle, loop: true, period: 1.6, still: [0, 2], chains: WRIST_BODY,
      props: FLOOR + orbit(48, 88, 18) + orbit(152, 88, 18) + arrow('M28 66Q48 48 68 66') + arrow('M172 66Q152 48 132 66') },
    { id: 'c-elbows', name: 'Moulinets de coudes', sec: 15, zones: ['coudes'],
      tip: 'Mains sur les épaules, dessine de grands cercles avec les coudes. Les coudes sont les victimes des tendinites.',
      frames: elbowCircle, loop: true, period: 2.4, still: [0, 4], props: FLOOR + orbit(83, 72, 24) + orbit(117, 72, 24) },
    { id: 'c-shoulders', name: 'Moulinets d\'épaules', sec: 20, zones: ['épaules'],
      tip: 'Bras tendus, cercles tranquilles vers l\'avant puis vers l\'arrière. Contracte biceps et triceps, puis ajoute de l\'élan.',
      frames: armCircle, loop: true, period: 2.4, still: [3, 6], props: FLOOR + orbit(83, 70, 46) + orbit(117, 70, 46) },
    { id: 'c-twists', name: 'Twists du buste', sec: 20, zones: ['bas du dos', 'tronc'],
      tip: 'Pieds écartés, tourne le haut du corps d\'un côté puis de l\'autre : étire le bas du dos et réveille les jambes.',
      frames: [twistLeft, twistMid, twistRight], period: 2.2, still: [0, 2], props: FLOOR + arrow2('M68 124Q100 140 132 124') },
    { id: 'c-calves', name: 'Mollets dynamiques', sec: 15, zones: ['mollets', 'chevilles'],
      tip: 'Jambe arrière tendue, talon au sol : fais avancer le poids du corps en pliant le genou avant, puis reviens. Pas de longue tenue.',
      frames: [calfA, calfB], period: 1.8, props: FLOOR + arrow2('M40 150Q50 138 62 134') },
    { id: 'c-scap-pushups', name: 'Pompes scapulaires', sec: 20, zones: ['omoplates', 'gainage'],
      tip: 'En planche, bras TENDUS : la poitrine descend entre les omoplates, puis repousse le sol. Sur les genoux si besoin.',
      frames: [scapLow, scapHigh], period: 2.2, props: FLOOR + arrow2('M120 90V122') },
    { id: 'c-dips', name: 'Dips légers', sec: 20, bar: true, zones: ['pectoraux', 'triceps', 'épaules'],
      tip: 'Quelques dips tranquilles en contractant plus que nécessaire. Concentre-toi sur la qualité, pas sur la fatigue.',
      frames: [dipUp, dipDown], period: 2.4, props: FLOOR + DIPBARS + arrow2('M140 62V96') },
    { id: 'c-scap-pulls', name: 'Tractions scapulaires', sec: 20, bar: true, zones: ['dos', 'omoplates'],
      tip: 'À la barre, bras TENDUS : tire les omoplates vers le bas pour monter de quelques centimètres, puis relâche. Respire par le ventre.',
      frames: [pullLow, pullHigh], period: 2.2, props: BAR + arrow2('M144 62V108') },
    { id: 'c-toes', name: 'Montées sur orteils', sec: 25, zones: ['pieds', 'mollets', 'tibias'],
      tip: 'Monte bien sur le gros orteil, jambes tendues. Alterne ensuite des petites montées pour réveiller les tibias.',
      frames: [toeDown, toeUp], period: 1.6, props: FLOOR + arrow2('M150 84V120') },
    { id: 'c-elbow-circles', name: 'Cercles de coude soutenu', sec: 20, zones: ['coudes', 'avant-bras'],
      tip: 'Soutiens un coude avec l\'autre main et dessine des cercles avec l\'avant-bras, dans les deux sens. Change de bras à mi-temps.',
      frames: elbowHold, loop: true, period: 2, still: [0, 4], props: FLOOR + orbit(66, 74, 24) },
    { id: 'c-hollow', name: 'Bateau', sec: 20, zones: ['abdos', 'gainage'],
      tip: 'Assis en V, jambes et buste décollés, abdos contractés. Respiration longue et tranquille.',
      frames: [boatA, boatB], period: 2.4, props: FLOOR + arrow2('M174 112V146') },
    { id: 'c-leg-raises', name: 'Relevés de jambes', sec: 20, zones: ['abdos', 'hanches'],
      tip: 'Sur le dos, jambes tendues : monte-les à la verticale, redescends sans toucher le sol, bas du dos plaqué.',
      frames: [legDown, legUp], period: 2.4, props: FLOOR + arrow2('M128 112Q150 136 150 168') },
    { id: 'c-side-1', name: 'Gainage latéral · 1er côté', sec: 15, zones: ['obliques', 'épaules'],
      tip: 'Sur l\'avant-bras, corps aligné : monte et descends légèrement le bassin, ou tiens simplement.',
      frames: [plankA, plankB], period: 2, props: FLOOR + arrow2('M112 120V150') },
    { id: 'c-side-2', name: 'Gainage latéral · 2e côté', sec: 15, zones: ['obliques', 'épaules'],
      tip: 'Même chose de l\'autre côté, corps bien aligné.',
      frames: [mirror(plankA), mirror(plankB)], period: 2, props: FLOOR + arrow2('M88 120V150') },
    { id: 'c-russian', name: 'Russian twist', sec: 20, zones: ['abdos', 'obliques'],
      tip: 'Assis, pieds décollés si possible, tourne les mains d\'un côté puis de l\'autre en gardant le dos droit.',
      frames: [russA, russB], period: 1.8, props: FLOOR + arrow2('M120 150Q150 144 150 124') },
  ];
  const CALI_MIN = 14; // mouvements menés au bout (≈ 85 %) pour que l'échauffement soit enregistré

  window.TTWarmup = { PREP, MOVES, drawFigure, CALI: { MOVES: CALI_MOVES, MIN: CALI_MIN } };
})();
