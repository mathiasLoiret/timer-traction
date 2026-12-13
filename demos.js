// =====================================================================
// Timer traction — la position à prendre pour chaque exercice, en 3 images
// Définit window.TTDemos : une entrée par `id` d'exercice de DEFAULT_EX (index.html).
// Dessin : figures.js (voir ce fichier pour le format des poses). Facultatif.
//
// Entrée : { props: accessoires, steps: 3 × { label, pose, arrow? } }
// `arrow` n'apparaît que sur la vignette de l'étape.
// =====================================================================
(() => {
  'use strict';
  if (!window.TTFigures) return;
  const { front, side, FLOOR, BAR, arrow } = window.TTFigures;
  const step = (label, pose, tip) => ({ label, pose, arrow: tip ? arrow(tip) : '' });
  const demo = (props, ...steps) => ({ props, steps });

  const DIP_BARS = '<path class="prop" d="M80 118V187M122 118V187"/><path class="bar" d="M74 118H128"/>';

  // ---------- Suspensions ----------
  const pull = (headY, neckY, hipY, shoulderY, elbow) => front({
    h: [100, headY], n: [100, neckY], p: [100, hipY], s: [86, shoulderY], e: elbow, m: [73, 28],
    q: [92, hipY], k: [93, hipY + 29], f: [93, hipY + 56],
  });
  // Profil à la barre : la tête est devant le bras
  const hang = (n, p, k, f) => side({ h: [n[0] + 15, n[1] - 9], n, p, e: [(n[0] + 100) / 2, (n[1] + 28) / 2], m: [100, 28], k, f });

  // ---------- Au sol, en appui ----------
  const floorBody = (h, n, p, e, k) => side({ h, n, p, e, m: [146, 184], k, f: [32, 182] });
  const pike = (h, n, p, e, k) => side({ h, n, p, e, m: [150, 184], k, f: [45, 182] });
  // L-sit au sol : mains posées près des hanches ; k2 / f2 = seconde jambe
  const sit = (h, n, p, e, k, f, k2, f2) => side({ h, n, p, e, m: [90, 183], k, f, k2, f2 });

  const CHAIR = FLOOR + '<path class="prop" d="M20 187V148M62 187V148M16 148H66"/>';
  const CHAIR_LOW = '<path class="prop" d="M14 187V140M50 187V140M10 140H54"/>';
  const WALL = FLOOR + '<path class="prop" d="M170 14V187"/>';

  window.TTDemos = {
    tractions: demo(BAR,
      step('Suspendu, bras tendus', pull(62, 71, 128, 66, [79, 48])),
      step('Tire les coudes vers le bas', pull(42, 56, 112, 56, [64, 54]), 'M44 40V72'),
      step('Menton au-dessus de la barre', pull(13, 34, 90, 38, [60, 54]), 'M44 76V42')),

    australiennes: demo(FLOOR + '<path class="prop" d="M44 108V187M80 108V187"/><path class="bar" d="M38 108H86"/>',
      step('Suspendu sous la barre, bras tendus', side({ h: [51, 150], n: [64, 143], p: [118, 165], e: [63, 126], m: [62, 108], k: [144, 175], f: [170, 184] })),
      step('Tire la poitrine vers la barre', side({ h: [54, 138], n: [67, 131], p: [120, 159], e: [76, 128], m: [62, 108], k: [145, 172], f: [170, 184] }), 'M96 150V122'),
      step('Poitrine contre la barre', side({ h: [56, 126], n: [70, 119], p: [122, 153], e: [84, 126], m: [62, 108], k: [146, 169], f: [170, 184] }), 'M100 140V110')),

    pompes: demo(FLOOR,
      step('Bras tendus, corps gainé', floorBody([162, 105], [142, 117], [92, 150], [144, 150], [62, 166])),
      step('Descends', floorBody([164, 128], [142, 138], [92, 160], [122, 156], [62, 171]), 'M182 112V148'),
      step('Poitrine près du sol', floorBody([166, 154], [143, 163], [92, 172], [116, 148], [62, 177]), 'M187 130V166')),

    deadhang: demo(BAR + FLOOR,
      step('Mains sur la barre', hang([100, 72], [100, 126], [102, 155], [100, 184])),
      step('Décolle les pieds', hang([100, 74], [98, 127], [108, 154], [82, 168]), 'M60 180V156'),
      step('Tiens, épaules engagées', hang([100, 63], [100, 116], [101, 145], [100, 172]), 'M68 54V82')),

    lsit: demo(BAR,
      step('Suspendu', hang([100, 70], [100, 123], [101, 153], [100, 181])),
      step('Monte les genoux', hang([97, 70], [94, 122], [127, 108], [124, 139]), 'M150 150V118'),
      step('Jambes tendues à l\'horizontale', hang([93, 70], [90, 122], [124, 121], [158, 120]), 'M170 150V128')),

    squats: demo(FLOOR,
      step('Debout', side({ h: [102, 40], n: [100, 62], p: [98, 115], e: [108, 88], m: [113, 112], k: [102, 150], f: [100, 184] })),
      step('Fesses en arrière', side({ h: [108, 60], n: [99, 80], p: [82, 130], e: [118, 98], m: [140, 104], k: [112, 150], f: [100, 184] }), 'M62 112L48 134'),
      step('Cuisses à l\'horizontale', side({ h: [108, 90], n: [94, 107], p: [66, 150], e: [122, 114], m: [150, 110], k: [116, 150], f: [100, 184] }), 'M40 120V156')),

    dips: demo(FLOOR + DIP_BARS,
      step('Appui, bras tendus', side({ h: [112, 55], n: [100, 68], p: [98, 118], e: [100, 92], m: [100, 115], k: [112, 142], f: [86, 160] })),
      step('Descends', side({ h: [118, 70], n: [104, 82], p: [99, 132], e: [84, 94], m: [100, 115], k: [114, 154], f: [86, 170] }), 'M148 62V100'),
      step('Coudes à angle droit', side({ h: [120, 84], n: [105, 96], p: [100, 146], e: [74, 94], m: [100, 115], k: [115, 166], f: [86, 180] }), 'M150 72V120')),

    piquees: demo(FLOOR,
      step('V renversé, hanches hautes', pike([143, 142], [128, 130], [90, 92], [139, 157], [67, 138])),
      step('Plie les coudes', pike([147, 156], [130, 144], [92, 101], [120, 162], [69, 143]), 'M176 128V160'),
      step('Tête près du sol', pike([152, 170], [133, 157], [94, 110], [113, 163], [70, 148]), 'M178 136V174')),

    planche: demo(FLOOR,
      step('Avant-bras et genoux au sol', side({ h: [162, 144], n: [142, 152], p: [100, 166], e: [142, 182], m: [168, 182], k: [66, 182], f: [38, 164], k2: [66, 182], f2: [38, 164] })),
      step('Tends les jambes', side({ h: [162, 143], n: [142, 151], p: [96, 164], e: [142, 182], m: [168, 182], k: [66, 182], f: [38, 164], k2: [64, 172], f2: [32, 182] }), 'M46 150L24 162'),
      step('Corps aligné, tiens', side({ h: [162, 142], n: [142, 150], p: [94, 163], e: [142, 182], m: [168, 182], k: [64, 172], f: [32, 182], k2: [64, 172], f2: [32, 182] }))),

    pont: demo(FLOOR,
      step('Sur le dos, genoux pliés', side({ h: [38, 170], n: [62, 176], p: [112, 177], e: [86, 182], m: [110, 183], k: [142, 140], f: [154, 184] })),
      step('Pousse dans les talons', side({ h: [38, 170], n: [62, 176], p: [110, 164], e: [86, 182], m: [110, 183], k: [145, 137], f: [154, 184] }), 'M108 140V112'),
      step('Épaules, hanches et genoux alignés', side({ h: [38, 170], n: [62, 176], p: [105, 153], e: [86, 182], m: [110, 183], k: [147, 132], f: [154, 184] }), 'M102 128V96')),

    tuck: demo(FLOOR,
      step('Assis, mains près des hanches', sit([80, 102], [77, 124], [70, 176], [86, 153], [110, 148], [126, 183])),
      step('Pousse : fesses décollées', sit([92, 88], [85, 110], [72, 158], [88, 146], [114, 137], [126, 183]), 'M48 176V146'),
      step('Pieds décollés, genoux groupés', sit([95, 86], [88, 108], [74, 155], [89, 145], [114, 126], [118, 160]), 'M146 182V156')),

    lsit1: demo(FLOOR,
      step('Appui, genoux groupés', sit([95, 86], [88, 108], [74, 155], [89, 145], [114, 126], [118, 160], [114, 126], [118, 160])),
      step('Tends une jambe', sit([95, 86], [87, 108], [74, 155], [89, 145], [115, 139], [142, 142], [112, 125], [116, 161]), 'M148 124L172 134'),
      step('Tiens, jambe tendue', sit([95, 86], [86, 108], [74, 155], [88, 145], [115, 150], [158, 146], [110, 123], [114, 160]))),

    'etir-epaules': demo(FLOOR,
      step('Mains jointes dans le dos', side({ h: [106, 42], n: [102, 64], p: [102, 115], e: [90, 90], m: [92, 114], k: [102, 150], f: [102, 184] })),
      step('Tends les bras', side({ h: [108, 42], n: [103, 64], p: [102, 115], e: [86, 88], m: [72, 110], k: [102, 150], f: [102, 184] }), 'M60 124L44 112'),
      step('Monte les mains, poitrine ouverte', side({ h: [112, 42], n: [106, 64], p: [102, 115], e: [78, 80], m: [52, 90], k: [102, 150], f: [102, 184] }), 'M36 106V70')),

    'etir-ischios': demo(FLOOR,
      step('Assis, jambes tendues, dos droit', side({ h: [60, 103], n: [57, 126], p: [55, 178], e: [74, 150], m: [94, 170], k: [105, 181], f: [155, 181] })),
      step('Penche-toi, dos long', side({ h: [96, 118], n: [80, 134], p: [55, 178], e: [100, 155], m: [122, 170], k: [105, 181], f: [155, 181] }), 'M92 86Q122 92 134 116'),
      step('Mains vers les pieds', side({ h: [118, 141], n: [98, 151], p: [55, 178], e: [124, 165], m: [152, 170], k: [105, 181], f: [155, 181] }), 'M126 104Q154 114 162 144')),

    'etir-hanches': demo(FLOOR,
      step('Genou arrière au sol', side({ h: [114, 68], n: [105, 89], p: [90, 134], e: [118, 114], m: [128, 142], k: [128, 146], f: [130, 184], k2: [80, 182], f2: [46, 180] })),
      step('Redresse le buste', side({ h: [90, 58], n: [90, 80], p: [90, 134], e: [104, 110], m: [124, 140], k: [128, 146], f: [130, 184], k2: [80, 182], f2: [46, 180] }), 'M62 104V68'),
      step('Avance le bassin', side({ h: [106, 66], n: [105, 88], p: [108, 142], e: [122, 118], m: [140, 143], k: [146, 147], f: [138, 184], k2: [80, 182], f2: [46, 180] }), 'M62 130H92')),

    // ---------- Au sol, sans matériel ----------
    fentes: demo(FLOOR,
      step('Debout, pieds joints', side({ h: [102, 40], n: [100, 62], p: [98, 115], e: [108, 88], m: [113, 112], k: [102, 150], f: [100, 184], k2: [102, 150], f2: [100, 184] })),
      step('Un grand pas en avant', side({ h: [102, 48], n: [100, 70], p: [98, 126], e: [106, 96], m: [112, 118], k: [130, 142], f: [136, 184], k2: [82, 166], f2: [58, 184] }), 'M120 100H160'),
      step('Descends, genou arrière près du sol', side({ h: [100, 66], n: [98, 88], p: [96, 142], e: [104, 112], m: [112, 134], k: [132, 144], f: [136, 184], k2: [70, 178], f2: [42, 170] }), 'M60 120V160')),

    bulgare: demo(CHAIR,
      step('Pied arrière sur la chaise', side({ h: [102, 40], n: [100, 62], p: [98, 115], e: [108, 88], m: [113, 112], k: [116, 150], f: [122, 184], k2: [78, 130], f2: [56, 142] })),
      step('Plie la jambe avant', side({ h: [104, 60], n: [100, 82], p: [98, 135], e: [108, 106], m: [114, 128], k: [124, 150], f: [126, 184], k2: [78, 142], f2: [56, 142] }), 'M140 100V140'),
      step('Cuisse avant à l\'horizontale', side({ h: [104, 76], n: [99, 98], p: [96, 150], e: [108, 120], m: [118, 138], k: [132, 152], f: [132, 184], k2: [74, 162], f2: [56, 142] }), 'M146 120V158')),

    climbers: demo(FLOOR,
      step('Position de pompe', side({ h: [162, 105], n: [142, 117], p: [92, 150], e: [144, 150], m: [146, 184], k: [62, 166], f: [32, 182], k2: [62, 166], f2: [32, 182] })),
      step('Un genou vers la poitrine', side({ h: [162, 105], n: [142, 117], p: [94, 148], e: [144, 150], m: [146, 184], k: [62, 166], f: [32, 182], k2: [120, 156], f2: [104, 170] }), 'M80 140L110 150'),
      step('Change de jambe, vite', side({ h: [162, 105], n: [142, 117], p: [94, 148], e: [144, 150], m: [146, 184], k: [120, 156], f: [104, 170], k2: [62, 166], f2: [32, 182] }), 'M80 140L110 150')),

    superman: demo(FLOOR,
      step('À plat ventre, bras devant', side({ h: [160, 172], n: [140, 176], p: [96, 178], e: [162, 177], m: [184, 178], k: [56, 178], f: [24, 178] })),
      step('Décolle bras et jambes', side({ h: [162, 160], n: [140, 168], p: [96, 178], e: [164, 160], m: [186, 150], k: [56, 168], f: [24, 158] }), 'M30 150V130'),
      step('Serre les fessiers, tiens', side({ h: [164, 148], n: [142, 162], p: [96, 176], e: [166, 146], m: [188, 132], k: [56, 160], f: [22, 142] }), 'M30 130V108')),

    diamant: demo(FLOOR + '<path class="prop" d="M141 189l6-6 6 6-6 6z"/>',
      step('Mains en losange sous la poitrine', side({ h: [162, 105], n: [142, 117], p: [92, 150], e: [144, 150], m: [146, 184], k: [62, 166], f: [32, 182] })),
      step('Descends, coudes près du corps', side({ h: [164, 128], n: [142, 138], p: [92, 160], e: [122, 156], m: [146, 184], k: [62, 171], f: [32, 182] }), 'M182 112V148'),
      step('Poitrine sur les mains', side({ h: [166, 154], n: [143, 163], p: [92, 172], e: [116, 148], m: [146, 184], k: [62, 177], f: [32, 182] }), 'M187 130V166')),

    declinees: demo(FLOOR + CHAIR_LOW,
      step('Pieds sur la chaise, bras tendus', side({ h: [162, 110], n: [142, 120], p: [92, 128], e: [144, 152], m: [146, 184], k: [66, 133], f: [40, 138] })),
      step('Descends, corps droit', side({ h: [164, 134], n: [142, 142], p: [92, 134], e: [124, 162], m: [146, 184], k: [66, 136], f: [40, 138] }), 'M184 112V150'),
      step('Poitrine près du sol', side({ h: [166, 158], n: [143, 164], p: [92, 142], e: [118, 168], m: [146, 184], k: [66, 140], f: [40, 138] }), 'M188 130V168')),

    burpees: demo(FLOOR,
      step('Accroupi, mains au sol', side({ h: [116, 100], n: [104, 112], p: [84, 150], e: [120, 150], m: [128, 184], k: [112, 160], f: [96, 184] })),
      step('Jambes en arrière, en planche', side({ h: [162, 105], n: [142, 117], p: [92, 150], e: [144, 150], m: [146, 184], k: [62, 166], f: [32, 182] }), 'M100 164L60 172'),
      step('Saute, bras en l\'air', side({ h: [102, 28], n: [100, 50], p: [98, 104], e: [110, 30], m: [112, 8], k: [102, 138], f: [100, 164] }), 'M60 160V120')),

    lateral: demo(FLOOR,
      step('Sur le côté, coude sous l\'épaule', side({ h: [46, 130], n: [52, 152], p: [100, 178], e: [52, 178], m: [74, 180], k: [130, 179], f: [160, 180] })),
      step('Soulève les hanches', side({ h: [46, 128], n: [52, 150], p: [100, 170], e: [52, 178], m: [74, 180], k: [130, 177], f: [160, 180] }), 'M100 160V136'),
      step('Corps en ligne, tiens', side({ h: [46, 126], n: [52, 148], p: [102, 164], e: [52, 178], m: [74, 180], k: [132, 172], f: [162, 180] }))),

    // ---------- Avec un enfant ----------
    ours: demo(FLOOR,
      step('Mains et pieds au sol, genoux décollés', side({ h: [158, 130], n: [138, 138], p: [88, 130], e: [142, 162], m: [146, 184], k: [94, 162], f: [66, 184], k2: [94, 162], f2: [66, 184] })),
      step('Avance une main et le pied opposé', side({ h: [166, 130], n: [146, 138], p: [96, 130], e: [160, 160], m: [172, 184], k: [98, 162], f: [70, 184], k2: [124, 154], f2: [106, 182] }), 'M112 108H156'),
      step('Puis l\'autre côté', side({ h: [172, 130], n: [152, 138], p: [102, 130], e: [156, 162], m: [160, 184], k: [132, 154], f: [116, 182], k2: [100, 162], f2: [74, 184] }), 'M118 108H162')),

    crabe: demo(FLOOR,
      step('Assis, mains derrière', side({ h: [56, 112], n: [68, 132], p: [96, 178], e: [52, 156], m: [48, 184], k: [130, 144], f: [150, 184], k2: [130, 144], f2: [150, 184] })),
      step('Soulève les fesses', side({ h: [46, 116], n: [66, 132], p: [112, 144], e: [58, 158], m: [54, 184], k: [146, 142], f: [150, 184], k2: [146, 142], f2: [150, 184] }), 'M108 178V158'),
      step('Marche, ventre vers le plafond', side({ h: [52, 116], n: [72, 132], p: [118, 146], e: [58, 156], m: [58, 184], k: [152, 142], f: [158, 184], k2: [156, 128], f2: [182, 164] }), 'M100 108H144')),

    flamant: demo(FLOOR,
      step('Debout sur tes deux pieds', side({ h: [102, 40], n: [100, 62], p: [98, 115], e: [108, 88], m: [113, 112], k: [102, 150], f: [100, 184], k2: [102, 150], f2: [100, 184] })),
      step('Lève un genou', side({ h: [102, 40], n: [100, 62], p: [98, 115], e: [112, 88], m: [128, 104], k: [130, 128], f: [116, 160], k2: [102, 150], f2: [100, 184] }), 'M146 160V132'),
      step('Ouvre les ailes, ne bouge plus', side({ h: [102, 40], n: [100, 62], p: [98, 115], e: [70, 72], m: [46, 58], k: [130, 128], f: [116, 160], k2: [102, 150], f2: [100, 184] }))),

    chenille: demo(FLOOR,
      step('Debout, pose les mains au sol', side({ h: [92, 146], n: [80, 132], p: [46, 108], e: [86, 158], m: [88, 184], k: [44, 146], f: [40, 182] })),
      step('Avance les mains', side({ h: [138, 122], n: [120, 130], p: [72, 128], e: [124, 156], m: [122, 184], k: [56, 156], f: [38, 182] }), 'M112 104H152'),
      step('Jusqu\'à la planche, puis reviens', side({ h: [162, 105], n: [142, 117], p: [92, 150], e: [144, 150], m: [146, 184], k: [62, 166], f: [32, 182] }), 'M172 120H190')),

    grenouille: demo(FLOOR,
      step('Accroupi, mains au sol', side({ h: [82, 100], n: [72, 114], p: [54, 158], e: [82, 148], m: [88, 184], k: [86, 150], f: [66, 184] })),
      step('Bondis !', side({ h: [112, 42], n: [104, 62], p: [90, 112], e: [124, 70], m: [144, 56], k: [106, 144], f: [80, 160] }), 'M40 150Q50 70 90 40'),
      step('Retombe accroupi', side({ h: [152, 100], n: [142, 114], p: [124, 158], e: [152, 148], m: [158, 184], k: [156, 150], f: [136, 184] }))),

    fusee: demo(FLOOR,
      step('Accroupi : 3, 2, 1…', side({ h: [108, 90], n: [96, 108], p: [74, 150], e: [106, 134], m: [122, 114], k: [116, 150], f: [100, 184] })),
      step('Pousse fort, bras en haut', side({ h: [102, 46], n: [100, 68], p: [98, 120], e: [112, 46], m: [114, 22], k: [102, 152], f: [100, 184] }), 'M62 150V100'),
      step('Décollage !', side({ h: [102, 28], n: [100, 50], p: [98, 100], e: [112, 30], m: [114, 8], k: [100, 134], f: [96, 164] }), 'M60 130V60')),

    etoile: demo(FLOOR,
      step('Pieds joints, bras le long du corps', front({ h: [100, 40], n: [100, 62], p: [100, 115], s: [86, 66], e: [78, 92], m: [76, 116], q: [94, 115], k: [95, 150], f: [96, 184] })),
      step('Saute en écartant', front({ h: [100, 34], n: [100, 56], p: [100, 108], s: [86, 60], e: [60, 62], m: [34, 60], q: [94, 108], k: [82, 140], f: [72, 170] }), 'M40 104V70'),
      step('En étoile !', front({ h: [100, 44], n: [100, 66], p: [100, 118], s: [86, 70], e: [66, 46], m: [48, 22], q: [94, 118], k: [76, 150], f: [58, 184] }))),

    // ---------- Étirements ----------
    'etir-cou': demo(FLOOR,
      step('Debout, épaules basses', front({ h: [100, 40], n: [100, 62], p: [100, 115], s: [86, 66], e: [78, 92], m: [84, 116], q: [92, 115], k: [93, 150], f: [93, 184] })),
      step('Incline l\'oreille vers l\'épaule', front({ h: [88, 45], n: [99, 62], p: [100, 115], s: [86, 68], e: [78, 94], m: [84, 118], q: [92, 115], k: [93, 150], f: [93, 184] }), 'M122 36Q112 28 96 30'),
      step('La main accompagne doucement', front({ h: [82, 50], n: [98, 62], p: [100, 115], s: [86, 68], e: [66, 62], m: [80, 40], q: [92, 115], k: [93, 150], f: [93, 184] }), 'M124 40Q114 32 96 34')),

    'etir-pecs': demo(WALL,
      step('Avant-bras contre le mur', side({ h: [104, 40], n: [102, 62], p: [98, 115], e: [150, 62], m: [162, 38], k: [102, 150], f: [100, 184], k2: [102, 150], f2: [100, 184] })),
      step('Un pas en avant', side({ h: [112, 42], n: [108, 64], p: [96, 116], e: [152, 62], m: [162, 38], k: [112, 150], f: [120, 184], k2: [84, 152], f2: [66, 184] }), 'M80 120H110'),
      step('Tourne le buste à l\'opposé', side({ h: [96, 44], n: [102, 64], p: [96, 116], e: [152, 62], m: [162, 38], k: [112, 150], f: [120, 184], k2: [84, 152], f2: [66, 184] }), 'M110 70Q90 60 80 80')),

    'etir-triceps': demo(FLOOR,
      step('Mains sur les épaules', front({ h: [100, 40], n: [100, 62], p: [100, 115], s: [86, 66], e: [70, 82], m: [88, 64], q: [92, 115], k: [93, 150], f: [93, 184] })),
      step('Coudes vers le plafond', front({ h: [100, 40], n: [100, 62], p: [100, 115], s: [86, 66], e: [78, 30], m: [92, 48], q: [92, 115], k: [93, 150], f: [93, 184] }), 'M70 56V22'),
      step('Main derrière la nuque, tiens', front({ h: [100, 40], n: [100, 62], p: [100, 115], s: [86, 66], e: [80, 22], m: [96, 52], q: [92, 115], k: [93, 150], f: [93, 184] }))),

    'etir-poignets': demo(FLOOR,
      step('À quatre pattes, mains sous les épaules', side({ h: [150, 108], n: [132, 120], p: [84, 128], e: [134, 152], m: [138, 184], k: [84, 172], f: [48, 184] })),
      step('Recule doucement les hanches', side({ h: [142, 112], n: [126, 124], p: [66, 140], e: [130, 154], m: [138, 184], k: [72, 176], f: [40, 184] }), 'M96 110L66 120'),
      step('Fesses vers les talons', side({ h: [138, 118], n: [122, 128], p: [52, 152], e: [128, 156], m: [138, 184], k: [66, 178], f: [34, 184] }))),

    'etir-dos': demo(FLOOR,
      step('À genoux, fesses sur les talons', side({ h: [80, 70], n: [78, 92], p: [70, 160], e: [90, 122], m: [108, 150], k: [112, 178], f: [56, 182] })),
      step('Allonge les bras devant', side({ h: [130, 116], n: [110, 118], p: [68, 160], e: [136, 148], m: [162, 174], k: [112, 178], f: [56, 182] }), 'M120 100L170 130'),
      step('Le front vers le sol, respire', side({ h: [148, 160], n: [124, 148], p: [66, 162], e: [154, 172], m: [182, 182], k: [112, 178], f: [56, 182] }))),

    'etir-torsion': demo(FLOOR,
      step('Sur le dos, genoux pliés', side({ h: [38, 170], n: [62, 176], p: [112, 177], e: [86, 182], m: [110, 183], k: [142, 140], f: [154, 184] })),
      step('Laisse tomber les genoux sur le côté', side({ h: [38, 170], n: [62, 176], p: [112, 177], e: [86, 182], m: [110, 183], k: [134, 154], f: [152, 178] }), 'M150 124Q166 140 162 162'),
      step('Épaules au sol, regard opposé', side({ h: [38, 172], n: [62, 177], p: [112, 177], e: [86, 182], m: [110, 183], k: [124, 170], f: [150, 180] }))),

    'etir-quads': demo(FLOOR,
      step('Debout, bien droit·e', side({ h: [102, 40], n: [100, 62], p: [98, 115], e: [108, 88], m: [113, 112], k: [102, 150], f: [100, 184], k2: [102, 150], f2: [100, 184] })),
      step('Plie un genou, talon vers les fesses', side({ h: [102, 40], n: [100, 62], p: [98, 115], e: [94, 92], m: [82, 126], k: [98, 152], f: [80, 162], k2: [102, 150], f2: [100, 184] }), 'M110 170Q92 176 80 164'),
      step('Attrape le pied, tiens', side({ h: [102, 40], n: [100, 62], p: [98, 115], e: [90, 98], m: [70, 132], k: [96, 154], f: [68, 134], k2: [102, 150], f2: [100, 184] }))),

    'etir-mollets': demo(WALL,
      step('Mains contre le mur', side({ h: [126, 40], n: [122, 62], p: [114, 116], e: [142, 82], m: [164, 92], k: [120, 150], f: [122, 184], k2: [118, 150], f2: [116, 184] })),
      step('Une jambe en arrière', side({ h: [130, 44], n: [126, 66], p: [110, 120], e: [144, 82], m: [164, 92], k: [122, 150], f: [124, 184], k2: [94, 152], f2: [76, 184] }), 'M100 176H64'),
      step('Talon au sol, avance le buste', side({ h: [142, 54], n: [134, 74], p: [104, 126], e: [150, 84], m: [166, 92], k: [130, 152], f: [128, 184], k2: [78, 156], f2: [48, 184] }))),

    'etir-pigeon': demo(FLOOR,
      step('À quatre pattes', side({ h: [150, 108], n: [132, 120], p: [88, 138], e: [134, 152], m: [140, 184], k: [112, 166], f: [96, 178], k2: [56, 176], f2: [26, 182] })),
      step('Genou plié devant, jambe arrière tendue', side({ h: [112, 76], n: [104, 98], p: [90, 152], e: [118, 128], m: [128, 170], k: [128, 170], f: [98, 178], k2: [56, 176], f2: [26, 182] }), 'M60 130L40 160'),
      step('Penche le buste vers l\'avant', side({ h: [152, 150], n: [132, 138], p: [90, 156], e: [152, 166], m: [178, 178], k: [128, 170], f: [98, 178], k2: [56, 176], f2: [26, 182] }))),

    'etir-papillon': demo(FLOOR,
      step('Assis, plantes de pieds jointes', front({ h: [100, 92], n: [100, 112], p: [100, 172], s: [86, 116], e: [80, 142], m: [86, 170], q: [92, 172], k: [58, 166], f: [94, 182] })),
      step('Laisse tomber les genoux', front({ h: [100, 92], n: [100, 112], p: [100, 172], s: [86, 116], e: [80, 142], m: [86, 170], q: [92, 172], k: [50, 178], f: [94, 182] }), 'M36 150V176'),
      step('Penche-toi, dos long', front({ h: [100, 120], n: [100, 134], p: [100, 172], s: [86, 140], e: [78, 160], m: [68, 176], q: [92, 172], k: [50, 178], f: [94, 182] }), 'M100 100V124')),
  };
})();
