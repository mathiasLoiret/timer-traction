// =====================================================================
// Séance du jour : règles pures (composition, séries, conseil de lest, reprise).
// Aucun DOM ni stockage : l'enchaînement et l'affichage sont dans index.html.
// =====================================================================
(() => {
  'use strict';
  // Un exercice par famille, dans cet ordre ; l'ordre des listes départage les égalités
  const FAMILIES = [
    { id: 'pull', name: 'Tirage', exos: ['tractions', 'australiennes'] },
    { id: 'push', name: 'Poussée', exos: ['pompes', 'piquees', 'declinees', 'diamant'] },
    { id: 'legs', name: 'Jambes', exos: ['squats', 'fentes', 'bulgare', 'pont'] },
    { id: 'core', name: 'Gainage', exos: ['planche', 'tuck', 'superman', 'lsit', 'lateral'] },
  ];
  const GAP = 60 * 60 * 1000; // au-delà, une séance interrompue n'est plus proposée (= SESSION_GAP)
  // Valeur à atteindre sur chaque série pour conseiller le lest (reps ou secondes)
  const THRESHOLDS = { tractions: 8, australiennes: 15, pompes: 20, piquees: 12, declinees: 15, diamant: 12,
    squats: 25, fentes: 24, bulgare: 15, pont: 30, planche: 60, lsit: 20, lateral: 45 };

  // Du moins récemment fait au plus récent (jamais fait d'abord)
  function candidates(familyId, history) {
    const fam = FAMILIES.find(f => f.id === familyId);
    const last = id => history.reduce((max, h) => (h.exId === id && h.date > max ? h.date : max), 0);
    return fam.exos.map(id => [id, last(id)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  }
  const compose = history => FAMILIES.map(f => candidates(f.id, history)[0]);
  function swap(ids, i, history) {
    const list = candidates(FAMILIES[i].id, history);
    const out = ids.slice();
    out[i] = list[(list.indexOf(ids[i]) + 1) % list.length];
    return out;
  }

  // Le gainage latéral fait un côté après l'autre : un nombre pair de séries
  const setsFor = exId => (exId === 'lateral' ? 4 : 3);
  const side = (exId, setNo) => (exId !== 'lateral' ? '' : setNo % 2 ? 'gauche' : 'droit');

  // history du plus récent au plus ancien (comme tt.history)
  function tip(exId, history) {
    const goal = THRESHOLDS[exId];
    const last = history.find(h => h.exId === exId);
    return !!(goal && last && Array.isArray(last.list) && last.list.length >= 3 && last.list.every(v => v >= goal));
  }

  const strings = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string') : []);
  // État relu du stockage : { ids, i, at, startedAt, done, badges, records } ou null
  function clean(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.ids) || raw.ids.length !== FAMILIES.length) return null;
    if (!FAMILIES.every((f, k) => f.exos.includes(raw.ids[k]))) return null;
    const { i, at, startedAt } = raw;
    if (!Number.isInteger(i) || i < 0 || i >= FAMILIES.length || !Number.isFinite(at) || !Number.isFinite(startedAt)) return null;
    return { ids: raw.ids.slice(), i, at, startedAt, done: strings(raw.done), badges: strings(raw.badges), records: strings(raw.records) };
  }
  function resumable(raw, now) {
    const s = clean(raw);
    return s && now - s.at < GAP ? s : null;
  }

  window.TTGuide = { FAMILIES, GAP, candidates, compose, swap, setsFor, side, tip, clean, resumable };
})();
