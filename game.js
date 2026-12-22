// =====================================================================
// Timer traction — mode « Base stellaire » (facultatif, interrupteur sur l'accueil)
//
// Principes :
//  - Les ressources GAGNÉES sont toujours recalculées depuis l'historique ; tt.game ne garde que
//    les décisions (dépenses, constructions, vaisseaux, planètes).
//  - Un bonus (bâtiment, planète) ne vaut que pour les séances faites APRÈS son obtention : d'où
//    les dates stockées dans buildings et planets.
//  - Rien ne s'accumule avec le temps qui passe et rien n'est détruit pendant une pause.
//
// Le cœur (index.html) appelle : init(TT), isOn(), toggle(), renderHome(el), render(el),
// renderRecap(el, idSéance). social.js utilise : snapshot(), restore(), hasProgress(), summary(),
// scoreLines(). Les règles d'un combat sont dans combat.js (facultatif), son écran dans combat-ui.js.
// =====================================================================
(() => {
  'use strict';
  const A = () => window.TTGameArt;
  const CB = () => window.TTCombat;
  const KEY = 'tt.game';
  const FIGHT_KEY = 'tt.fight';   // combat en cours : { tier, fight } — jamais publié ni exporté

  // ---------- Règles (tout l'équilibrage est ici) ----------
  const RES = {
    metal:   { icon: '⛏', name: 'Métal', from: 'exercices de force', fromNew: 'exercices de force et HIIT' },
    energy:  { icon: '⚡', name: 'Énergie', from: 'dead hang, L-sit, gainage, marches d\'animaux, flamant rose et HIIT' },
    science: { icon: '🔬', name: 'Science', from: 'étirements et échauffement' },
  };
  const KEYS = Object.keys(RES);
  // Exercices absents de cette table → métal
  const SOURCE = {
    deadhang: 'energy', lsit: 'energy', planche: 'energy', tuck: 'energy', lsit1: 'energy', lateral: 'energy', ours: 'energy', crabe: 'energy', flamant: 'energy', hiit: 'energy',
    'etir-epaules': 'science', 'etir-ischios': 'science', 'etir-hanches': 'science', echauffement: 'science',
    'etir-cou': 'science', 'etir-pecs': 'science', 'etir-triceps': 'science', 'etir-poignets': 'science', 'etir-dos': 'science',
    'etir-torsion': 'science', 'etir-quads': 'science', 'etir-mollets': 'science', 'etir-pigeon': 'science', 'etir-papillon': 'science',
  };
  const PER_SET = 10, PER_WARMUP = 30;
  const DAY_CAP = 200;                               // par ressource et par jour, avant bonus
  // Depuis le 23 décembre 2026 (heure locale), selon la date de la séance : force doublée, HIIT partagé.
  // Ne jamais changer cette date : les gains des séances passées en dépendent.
  const NEW_RULE_AT = new Date(2026, 11, 23).getTime();
  const FORCE_PER_SET = 20, HIIT_PER_SET = { metal: 5, energy: 5 }, METAL_DAY_CAP = 400;
  const isNewRule = date => date >= NEW_RULE_AT;
  const dayCap = (res, date) => (res === 'metal' && isNewRule(date) ? METAL_DAY_CAP : DAY_CAP);
  // Gain brut d'une série à cette date : { ressource: quantité }
  function perSet(exId, date) {
    if (isNewRule(date) && exId === 'hiit') return HIIT_PER_SET;
    const res = SOURCE[exId] || 'metal';
    return { [res]: res === 'metal' && isNewRule(date) ? FORCE_PER_SET : PER_SET };
  }
  const STREAK_STEP = 0.05, STREAK_MAX = 0.5;        // bonus de flamme
  const BUILDING_STEP = 0.10;                        // +10 % par niveau
  const START_RATE = 0.2;                            // prime de départ sur l'ancien historique…
  const START_CAP = { metal: 600, energy: 400, science: 200 }; // … plafonnée
  const MAX_LEVEL = 5, MAX_SHIPS = 999;
  const MAX_ASSAULTS = 3;
  const TIER_STEP = 1.15, MAX_TIER = 9999;            // paliers après la dernière planète
  const MAX_ROUNDS = 10;
  const BASE_COMBOS = ['escorte', 'essaim'];

  const c = (metal = 0, energy = 0, science = 0) => ({ metal, energy, science });
  const BUILDINGS = {
    mine:     { name: 'Mine', boost: 'metal', costs: [c(60), c(150), c(350), c(700), c(1200)] },
    centrale: { name: 'Centrale', boost: 'energy', costs: [c(50), c(120, 30), c(250, 80), c(500, 150), c(900, 300)] },
    labo:     { name: 'Labo', boost: 'science', costs: [c(50), c(120, 0, 30), c(250, 0, 80), c(500, 0, 150), c(900, 0, 300)] },
    chantier: { name: 'Chantier spatial', boost: null, costs: [c(40), c(150, 0, 40), c(400, 0, 120), c(900, 0, 300), c(1800, 0, 600)] },
  };
  const SHIPS = {
    chasseur: { name: 'Chasseur', squad: 'Chasseurs', yard: 1, power: 10, cost: c(40) },
    corvette: { name: 'Corvette', squad: 'Corvettes', yard: 2, power: 40, cost: c(120, 20) },
    croiseur: { name: 'Croiseur', squad: 'Croiseurs', yard: 3, power: 150, cost: c(380, 60, 40) },
    amiral:   { name: 'Vaisseau amiral', squad: 'Vaisseaux amiraux', yard: 5, power: 600, cost: c(1300, 200, 150) },
    // Débloqués par un boss (voir `unlock` des planètes)
    porteur:      { name: 'Porte-bouclier', squad: 'Porte-boucliers', yard: 2, power: 80, cost: c(220, 80, 20) },
    bombardier:   { name: 'Bombardier', squad: 'Bombardiers', yard: 3, power: 100, cost: c(260, 60, 30) },
    ravitailleur: { name: 'Ravitailleur', squad: 'Ravitailleurs', yard: 3, power: 60, cost: c(180, 40, 60) },
  };
  const P = (id, name, defense, fuel, bonus, unlock) => ({ id, name, defense, fuel, bonus, unlock });
  const PLANETS = [
    P('caillou', 'Caillou-7', 20, 10, c(.05), { combo: 'marteau' }),
    P('rouille', 'Rouille', 50, 20, c(0, .05), { ship: 'porteur' }),
    P('ondine', 'Ondine', 110, 35, c(0, 0, .05), { combo: 'forteresse' }),
    P('verdalia', 'Verdalia', 220, 50, c(.05), { ship: 'bombardier' }),
    P('braise', 'Braise', 400, 70, c(0, .05), { combo: 'pluie' }),
    P('amethys', 'Améthys', 700, 90, c(0, 0, .05), { ship: 'ravitailleur' }),
    P('solaris', 'Solaris', 1150, 120, c(.1), { combo: 'sauvetage' }),
    P('cryon', 'Cryon', 1900, 150, c(0, .1), { combo: 'siege' }),
    P('ecarlate', 'Écarlate', 3100, 200, c(0, 0, .1), { combo: 'etendard' }),
    P('nexus', 'Nexus, la planète-mère', 5000, 250, c(.1, .1, .1), { combo: 'citadelle' }),
  ];

  // ---------- État ----------
  let TT = null;
  let state = null;
  let root = null;           // conteneur de la page base
  let fx = null;             // réaction ponctuelle de la scène { building | ship }, jouée au rendu suivant
  let report = null;         // dernier combat terminé { target, won, rounds }

  const blank = () => ({
    v: 2, on: false, startedAt: null, spent: c(),
    buildings: { mine: [], centrale: [], labo: [], chantier: [] },
    ships: Object.fromEntries(Object.keys(SHIPS).map(id => [id, 0])),
    planets: {}, battles: { won: 0, lost: 0 },
    assaults: null,          // { n: réserve, at: date de ce compte } ; les gains suivants viennent de l'historique
    scores: {},              // { planète: manches de la victoire }
    tier: 0, tierScore: 0,   // paliers vaincus après la dernière planète, manches du dernier
  });

  // Reconstruit un état valide à partir d'une donnée quelconque (stockage, import, serveur)
  function clean(raw) {
    const s = blank();
    if (!raw || typeof raw !== 'object') return s;
    const int = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
    const isDate = v => Number.isFinite(v) && v > 0;
    s.on = raw.on === true;
    s.startedAt = isDate(raw.startedAt) ? raw.startedAt : null;
    for (const k of KEYS) s.spent[k] = int(raw.spent?.[k], 1e9);
    for (const id of Object.keys(BUILDINGS)) {
      const list = raw.buildings?.[id];
      if (Array.isArray(list)) s.buildings[id] = list.filter(isDate).slice(0, MAX_LEVEL);
    }
    for (const id of Object.keys(SHIPS)) s.ships[id] = int(raw.ships?.[id], MAX_SHIPS);
    for (const p of PLANETS) if (isDate(raw.planets?.[p.id])) s.planets[p.id] = raw.planets[p.id];
    s.battles = { won: int(raw.battles?.won, 1e6), lost: int(raw.battles?.lost, 1e6) };
    const a = raw.assaults;
    if (a && Number.isInteger(a.n) && a.n >= 0 && a.n <= MAX_ASSAULTS && isDate(a.at)) s.assaults = { n: a.n, at: a.at };
    for (const p of PLANETS) {
      const v = raw.scores?.[p.id];
      if (isRounds(v)) s.scores[p.id] = v;
    }
    if (isTier(raw.tier)) {
      s.tier = raw.tier;
      if (isRounds(raw.tierScore)) s.tierScore = raw.tierScore;
    }
    return s;
  }
  const isRounds = v => Number.isInteger(v) && v >= 1 && v <= MAX_ROUNDS;
  const isTier = v => Number.isInteger(v) && v >= 1 && v <= MAX_TIER;
  const save = () => TT.store.set(KEY, state);
  // Un autre onglet a pu jouer ou dépenser : repartir de ce qui est enregistré avant toute action
  function sync() {
    const raw = TT.store.get(KEY, null);
    if (raw) state = clean(raw);
  }

  const level = (s, id) => s.buildings[id].length;
  const baseLevel = s => Object.keys(BUILDINGS).reduce((n, id) => n + level(s, id), 0);
  const power = s => Object.entries(SHIPS).reduce((n, [id, d]) => n + s.ships[id] * d.power, 0);
  const conquered = s => PLANETS.filter(p => s.planets[p.id]).length;
  const progressed = s => KEYS.some(k => s.spent[k] > 0) || baseLevel(s) > 0 || power(s) > 0 || conquered(s) > 0;
  const summary = raw => {
    const s = clean(raw);
    return { baseLevel: baseLevel(s), power: power(s), planets: conquered(s), total: PLANETS.length, ships: s.ships,
      tier: s.tier, tierScore: s.tierScore, scores: s.scores };
  };
  // Scores lisibles ; accepte la ligne partielle (et non fiable) d'un ami
  function scoreLines(raw) {
    const list = PLANETS.filter(p => isRounds(raw?.scores?.[p.id])).map(p => ({ name: p.name, rounds: raw.scores[p.id] }));
    if (isTier(raw?.tier) && isRounds(raw?.tierScore)) list.push({ name: `Palier ${raw.tier}`, rounds: raw.tierScore });
    return list;
  }

  // Cible du prochain combat : la première planète libre, puis les paliers (boss en boucle, plus forts)
  function currentTarget(s = state) {
    const i = PLANETS.findIndex(p => !s.planets[p.id]);
    if (i >= 0) {
      const p = PLANETS[i];
      return { bossId: p.id, planetIndex: i, name: p.name, defense: p.defense, fuel: p.fuel, tier: 0 };
    }
    const tier = s.tier + 1, j = s.tier % PLANETS.length, p = PLANETS[j];
    const defense = Math.round(PLANETS[PLANETS.length - 1].defense * TIER_STEP ** tier);
    return { bossId: p.id, planetIndex: j, name: `${p.name} · palier ${tier}`, defense, fuel: p.fuel, tier };
  }

  // Déblocages : entièrement déduits des planètes conquises
  function unlocked(s = state) {
    const won = PLANETS.filter(p => s.planets[p.id]);
    return {
      ships: won.map(p => p.unlock.ship).filter(Boolean),
      combos: [...BASE_COMBOS, ...won.map(p => p.unlock.combo).filter(Boolean)],
    };
  }
  const isLockedShip = id => PLANETS.some(p => p.unlock.ship === id && !state.planets[p.id]);
  const canBuy = id => !!SHIPS[id] && !isLockedShip(id) && level(state, 'chantier') >= SHIPS[id].yard;

  // ---------- Gains (recalculés depuis l'historique) ----------
  // Renvoie { total: {metal…}, start: {prime de départ}, bySession: Map(id → { ressource: gain }) }
  function earnings() {
    const total = c(), start = c(), bySession = new Map();
    const past = c();                      // brut des séances antérieures à l'activation
    const used = new Map();                // « jour|ressource » → brut déjà compté
    const exDays = [];                     // jours d'exercice déjà vus (pour la flamme)
    let flame = null, flameDay = null;     // série au jour de la séance en cours de calcul
    const since = state.startedAt ?? Date.now();
    const sessions = TT.history.filter(h => h && Number.isFinite(h.date)).sort((a, b) => a.date - b.date);

    for (const h of sessions) {
      const day = TT.dayStart(h.date);
      const isEx = h.exId !== 'echauffement';
      const newDay = isEx && exDays[exDays.length - 1] !== day;
      if (newDay) exDays.push(day);
      const counted = {};
      for (const [res, n] of Object.entries(isEx ? perSet(h.exId, h.date) : { science: PER_WARMUP })) {
        const raw = isEx ? n * Math.max(0, h.sets || 0) : n;
        const key = `${day}|${res}`, before = used.get(key) || 0;
        counted[res] = Math.min(raw, dayCap(res, h.date) - before);
        used.set(key, before + counted[res]);
      }
      if (h.date < since) { for (const res in counted) past[res] += counted[res]; continue; }

      // Série à la date de la séance (calculée une fois par jour d'exercice)
      if (newDay || flame === null || flameDay !== day) {
        flame = TT.streakInfo(exDays, h.date).count;
        flameDay = day;
      }
      const gains = {};
      for (const res in counted) {
        let mult = 1 + Math.min(STREAK_MAX, STREAK_STEP * flame);
        for (const [id, d] of Object.entries(BUILDINGS)) {
          if (d.boost === res) mult += BUILDING_STEP * state.buildings[id].filter(t => t <= h.date).length;
        }
        for (const p of PLANETS) if (state.planets[p.id] <= h.date) mult += p.bonus[res];
        gains[res] = Math.round(counted[res] * mult);
        total[res] += gains[res];
      }
      bySession.set(h.id, gains);
    }
    for (const k of KEYS) {
      start[k] = Math.min(START_CAP[k], Math.round(past[k] * START_RATE));
      total[k] += start[k];
    }
    return { total, start, bySession };
  }

  // Solde disponible. Peut être négatif après un « Effacer » : affiché à 0, les constructions restent.
  function balance() {
    const { total } = earnings();
    const b = c();
    for (const k of KEYS) b[k] = total[k] - state.spent[k];
    return b;
  }
  const missing = (cost, bal) => KEYS.filter(k => cost[k] > 0 && bal[k] < cost[k])
    .map(k => `${cost[k] - Math.max(0, bal[k])} ${RES[k].icon}`);
  function pay(cost) {
    if (missing(cost, balance()).length) return false;
    for (const k of KEYS) state.spent[k] += cost[k];
    return true;
  }
  // Multiplicateur actuel d'une ressource (hors flamme)
  function currentBoost(res) {
    let b = 0;
    for (const [id, d] of Object.entries(BUILDINGS)) if (d.boost === res) b += BUILDING_STEP * level(state, id);
    for (const p of PLANETS) if (state.planets[p.id]) b += p.bonus[res];
    return Math.round(b * 100);
  }

  // ---------- Assauts ----------
  // Le premier est offert à la première fois où le mode est actif
  function ensureAssaults() {
    if (!state.on || state.assaults) return;
    state.assaults = { n: 1, at: Date.now() };
    save();
  }
  // Réserve = ce qui restait au dernier combat + les entraînements commencés depuis (avec un exercice)
  function assaults() {
    const a = state.assaults;
    if (!a) return 0;
    const now = Date.now();
    const earned = TT.buildWorkouts().filter(w => {
      const first = w.entries.find(e => e.exId !== 'echauffement');
      return first && first.date > a.at && first.date <= now;
    }).length;
    return Math.min(MAX_ASSAULTS, a.n + earned);
  }

  // ---------- Combats ----------
  function pendingFight() {
    const raw = TT.store.get(FIGHT_KEY, null);
    const fight = CB() && raw ? CB().cleanFight(raw.fight) : null;
    if (!fight || fight.status !== 'on') return null;
    const t = currentTarget();
    return fight.bossId === t.bossId && raw.tier === t.tier ? fight : null;
  }
  // Pourquoi on ne peut pas lancer de combat (null = on peut)
  function blockReason() {
    if (!CB()) return 'engine';
    if (pendingFight()) return 'pending';
    if (assaults() < 1) return 'assault';
    if (power(state) <= 0) return 'ship';
    if (missing(c(0, currentTarget().fuel), balance()).length) return 'fuel';
    return null;
  }
  function startFight() {
    sync();
    if (blockReason()) return false;
    const t = currentTarget(), reserve = assaults();
    const fight = CB().createFight({
      bossId: t.bossId, defense: t.defense, combos: unlocked().combos,
      fleet: Object.entries(SHIPS).map(([type, d]) => ({ type, count: state.ships[type], power: d.power })),
      seed: Math.floor(Math.random() * 4294967296),
    });
    state.spent.energy += t.fuel;
    state.assaults = { n: reserve - 1, at: Date.now() };
    report = null;
    save();
    TT.store.set(FIGHT_KEY, { tier: t.tier, fight });
    return true;
  }
  // `round` = manche affichée au moment du clic : une manche déjà jouée n'est jamais rejouée
  function submitRound(orders, round) {
    sync();
    const fight = pendingFight();
    if (!fight || fight.round !== round) return null;
    let next;
    try { next = CB().playRound(fight, orders); } catch (e) { console.warn('[game] ordres refusés', e.message); return null; }
    if (next.status === 'on') TT.store.set(FIGHT_KEY, { tier: currentTarget().tier, fight: next });
    else finishFight(next.status === 'won', next.round);
    return next;
  }
  function abandonFight() {
    sync();
    if (pendingFight()) finishFight(false, 0);
  }
  // Le résultat est enregistré avant tout affichage : recharger la page n'y change rien
  function finishFight(won, rounds) {
    const t = currentTarget();
    if (!won) state.battles.lost++;
    else {
      state.battles.won++;
      if (t.tier) { state.tier = t.tier; state.tierScore = rounds; }
      else { state.planets[t.bossId] = Date.now(); state.scores[t.bossId] = rounds; }
    }
    report = { target: t, won, rounds };
    save();
    TT.store.set(FIGHT_KEY, null);
    if (won) announceBadges();
  }
  const announceBadges = () => (TT.checkBadges() || []).forEach(b => TT.toast(`🏅 Badge débloqué : ${b.name}`));
  const badgeStats = () => Object.fromEntries(PLANETS.map(p => [`boss-${p.id}`, state.planets[p.id] ? 1 : 0]));
  const visible = () => !!state?.startedAt;

  // ---------- Actions ----------
  function build(id) {
    sync();
    const d = BUILDINGS[id], l = d && level(state, id);
    if (!d || l >= MAX_LEVEL || !pay(d.costs[l])) return;
    state.buildings[id].push(Date.now());
    fx = { building: id };
    save();
    TT.toast(`🏗 ${d.name} niveau ${l + 1} !`);
    render(root);
  }
  function buy(id) {
    sync();
    const d = SHIPS[id];
    if (!canBuy(id) || state.ships[id] >= MAX_SHIPS || !pay(d.cost)) return;
    state.ships[id]++;
    fx = { ship: id };
    save();
    TT.toast(`🚀 ${d.name} construit · puissance ${power(state)}`);
    render(root);
  }
  // ---------- Rendu ----------
  const costHtml = (cost, bal) => KEYS.filter(k => cost[k] > 0)
    .map(k => `<span class="g-cost${bal[k] < cost[k] ? ' short' : ''}" title="${RES[k].name}">${RES[k].icon} ${cost[k]}</span>`).join('');
  const resourcesHtml = (bal, detail) => KEYS.map(k => {
    const boost = detail ? currentBoost(k) : 0;
    return `<div class="g-res ${k}"><b>${RES[k].icon} ${Math.max(0, bal[k]).toLocaleString('fr-FR')}</b><span>${RES[k].name}${boost ? ` · +${boost} %` : ''}</span>` +
      (detail ? `<small>${(isNewRule(Date.now()) && RES[k].fromNew) || RES[k].from}</small>` : '') + '</div>';
  }).join('');
  const bonusText = b => KEYS.filter(k => b[k]).map(k => `+${Math.round(b[k] * 100)} % ${RES[k].icon}`).join(' ');

  const unlockText = u => (u.ship ? `vaisseau ${SHIPS[u.ship].name}` : `combinaison ${CB()?.COMBOS[u.combo].name || u.combo}`);
  function reportHtml() {
    if (!report) return '';
    const { target: t, won, rounds } = report;
    const name = TT.escapeHtml(t.name);
    if (!won) return `<p class="g-report lost">💥 Repoussé·e par ${name}. Assaut et carburant perdus, ta flotte est intacte : change de tactique ou renforce-la !</p>`;
    const p = PLANETS[t.planetIndex];
    return `<p class="g-report won">🏆 Victoire en ${TT.plural(rounds, 'manche')} ! ` + (t.tier
      ? `Palier ${t.tier} franchi.`
      : `${name} est conquise : ${bonusText(p.bonus)} sur tes prochaines séances. ✨ Débloqué : ${unlockText(p.unlock)}.`) + '</p>';
  }
  const canFight = () => (window.TTCombatUI ? blockReason() : 'engine');
  function targetHtml(bal) {
    const t = currentTarget(), p = PLANETS[t.planetIndex], why = canFight();
    const boss = CB()?.BOSSES[t.bossId].name;
    const reasons = {
      engine: 'Combat indisponible : les fichiers du combat sont introuvables.',
      assault: 'Aucun assaut : termine un entraînement avec au moins un exercice.',
      ship: 'Construis au moins un vaisseau au hangar.',
      fuel: `Carburant insuffisant : il manque ${missing(c(0, t.fuel), bal).join(' ')}.`,
    };
    return reportHtml() +
      (PLANETS.every(x => state.planets[x.id]) ? '<p class="g-report won">👑 Toute la galaxie est à toi. Les boss reviennent, renforcés.</p>' : '') +
      `<div class="g-target-row">${A().planet(t.planetIndex)}<div class="g-target-info"><h3>${TT.escapeHtml(t.name)}</h3>` +
      (boss ? `<p>Boss : <b>${TT.escapeHtml(boss)}</b></p>` : '') +
      `<p>Puissance conseillée <b>${t.defense}</b> · la tienne <b>${power(state)}</b></p>` +
      `<p>${t.tier ? `Récompense : palier ${t.tier}` : `Récompense : ${bonusText(p.bonus)} · ${unlockText(p.unlock)}`}</p>` +
      `<p>Assauts <b>${assaults()} / ${MAX_ASSAULTS}</b></p>` +
      `<div class="g-buy"><button class="btn-skip" data-g="fight" ${why ? 'disabled' : ''}>⚔ Lancer le combat</button>` +
      `<span>carburant ${costHtml(c(0, t.fuel), bal)}</span></div>` +
      (why ? `<p class="g-why">${reasons[why] || ''}</p>` : '') + '</div></div>';
  }
  // ---------- Films (films.js, facultatif) ----------
  // Arrivée d'un boss : une seule fois par cible, pas à chaque nouvel essai
  const bossKey = t => `${t.bossId}:${t.tier}`;
  const bossSeen = () => TT.store.get('tt.ui', {}).bossFilm === bossKey(currentTarget());
  function arrivalFilm() {
    const t = currentTarget();
    if (!window.TTFilms || bossSeen()) return;
    window.TTFilms.play('arrivee', { planet: A().planet(t.planetIndex), title: CB().BOSSES[t.bossId].name, sub: `${t.name} · puissance ${t.defense}` })
      .then(shown => { if (shown) TT.store.set('tt.ui', { ...TT.store.get('tt.ui', {}), bossFilm: bossKey(t) }); });
  }
  const victoryFilm = (t, rounds) => window.TTFilms?.play('victoire', {
    planet: A().planet(t.planetIndex), kicker: t.tier ? `Palier ${t.tier} franchi` : 'Planète conquise', title: PLANETS[t.planetIndex].name,
    sub: `Victoire en ${TT.plural(rounds, 'manche')}`,
  }) || Promise.resolve(false);

  function mountFight(el, fight) {
    const t = currentTarget();
    window.TTFilms?.prepare('victoire');
    window.TTCombatUI.mount(el, {
      fight, title: `${CB().BOSSES[fight.bossId].name} · ${t.name}`,
      names: Object.fromEntries(Object.entries(SHIPS).map(([id, d]) => [id, d.squad])),
      art: A().ship, bossArt: A().planet(t.planetIndex), escapeHtml: TT.escapeHtml,
      onRound(orders) {
        const next = submitRound(orders, fight.round);
        render(root);
        if (next?.status === 'won') { victoryFilm(t, next.round).then(TT.confetti); TT.toast(`🪐 ${t.name} : victoire !`); }
        if (next && next.status !== 'on') showConquest();
      },
      onAbandon() { abandonFight(); render(root); showConquest(); },
    });
  }
  const showConquest = () => root.querySelector('#gTarget')?.closest('section').scrollIntoView({ block: 'nearest' });

  function buildingHtml([id, d], bal) {
    const l = level(state, id), max = l >= MAX_LEVEL;
    let effect;
    if (d.boost) effect = `+${l * 10} % ${RES[d.boost].icon}${max ? '' : ` → +${(l + 1) * 10} %`}`;
    else {
      const next = Object.values(SHIPS).find(s => s.yard === l + 1);
      effect = max ? 'Tous les vaisseaux débloqués' : next ? `Niveau ${l + 1} : débloque ${next.name}` : 'Prépare le vaisseau suivant';
    }
    return `<div class="g-item"><b>${d.name}</b><div class="g-pips">${Array.from({ length: MAX_LEVEL }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div>` +
      `<small>${effect}</small>` +
      (max ? '<span class="g-max">Niveau max</span>'
        : `<div class="g-costs">${costHtml(d.costs[l], bal)}</div><button data-g="build" data-id="${id}" ${missing(d.costs[l], bal).length ? 'disabled' : ''}>${l ? 'Améliorer' : 'Construire'}</button>`) +
      '</div>';
  }

  function shipHtml([id, d], bal) {
    const boss = PLANETS.find(p => p.unlock.ship === id && !state.planets[p.id]);
    const locked = !canBuy(id);
    return `<div class="g-item${locked ? ' locked' : ''}">${A().ship(id)}<b>${d.name} <em>× ${state.ships[id]}</em></b><small>puissance ${d.power}</small>` +
      (locked ? `<span class="g-lock">🔒 ${boss ? `Boss de ${TT.escapeHtml(boss.name)}` : `Chantier niveau ${d.yard}`}</span>`
        : `<div class="g-costs">${costHtml(d.cost, bal)}</div><button data-g="ship" data-id="${id}" ${missing(d.cost, bal).length ? 'disabled' : ''}>Construire</button>`) +
      '</div>';
  }

  function render(el) {
    if (!el || !TT || !A()) return;
    if (!root) {
      el.addEventListener('click', e => {
        const b = e.target.closest('button[data-g]');
        if (!b || b.disabled) return;
        report = null;
        if (b.dataset.g === 'build') build(b.dataset.id);
        else if (b.dataset.g === 'ship') buy(b.dataset.id);
        else if (b.dataset.g === 'film') window.TTFilms?.play('ouverture');
        else if (b.dataset.g === 'fight') { if (startFight()) { render(root); showConquest(); arrivalFilm(); } else render(root); }
      });
    }
    root = el;
    sync();
    const bal = balance();
    const next = PLANETS.find(p => !state.planets[p.id]);
    const fight = window.TTCombatUI ? pendingFight() : null;
    const scene = fx;
    fx = null;
    el.innerHTML =
      `<section class="card"><div class="g-resources">${resourcesHtml(bal, true)}</div>` +
      `<p class="empty g-help">${isNewRule(Date.now())
        ? `${FORCE_PER_SET} par série de force, ${PER_SET} par autre série (${PER_WARMUP} par échauffement, HIIT : ${HIIT_PER_SET.metal} ⛏ + ${HIIT_PER_SET.energy} ⚡ par exercice).`
        : `${PER_SET} par série validée (${PER_WARMUP} par échauffement).`}` +
      ' Ta flamme rapporte +5 % par séance d\'affilée, jusqu\'à +50 %.</p></section>' +
      `<section class="card g-scene-card">${A().base(Object.fromEntries(Object.keys(BUILDINGS).map(id => [id, level(state, id)])), state.ships, scene || {})}` +
      `<p class="g-stats">Base niveau <b>${baseLevel(state)}</b> · puissance <b>${power(state)}</b> · planètes <b>${conquered(state)} / ${PLANETS.length}</b>` +
      `${window.TTFilms?.enabled() ? ' <button class="btn-link" data-g="film">🎬 Revoir l\'ouverture</button>' : ''}</p></section>` +
      `<section class="card"><div class="section-head"><h2>🪐 Conquête</h2><small>${TT.plural(state.battles.won, 'victoire')} · ${TT.plural(state.battles.lost, 'défaite')}</small></div>` +
      `<div id="gTarget">${fight ? '' : targetHtml(bal)}</div>` +
      `<ol class="g-galaxy">${PLANETS.map((p, i) => {
        const won = !!state.planets[p.id], cur = next === p;
        return `<li class="${won ? 'won' : cur ? 'cur' : 'unknown'}">${won || cur ? A().planet(i) : '<span class="g-q">?</span>'}<small>${won || cur ? TT.escapeHtml(p.name) : 'Inconnue'}</small></li>`;
      }).join('')}</ol></section>` +
      `<section class="card"><div class="section-head"><h2>🏗 Bâtiments</h2><small>les bonus valent pour les séances suivantes</small></div>` +
      `<div class="g-grid">${Object.entries(BUILDINGS).map(e => buildingHtml(e, bal)).join('')}</div></section>` +
      `<section class="card"><div class="section-head"><h2>🚀 Hangar</h2><small>puissance totale ${power(state)}</small></div>` +
      `<div class="g-grid">${Object.entries(SHIPS).map(e => shipHtml(e, bal)).join('')}</div></section>` +
      (window.TTSocial?.empireHtml?.() || '');
    if (fight) mountFight(el.querySelector('#gTarget'), fight);
    else if (!canFight() && !bossSeen()) window.TTFilms?.prepare('arrivee');
  }

  // Bandeau d'accueil
  function renderHome(el) {
    if (!el) return;
    sync();
    el.hidden = !isOn();
    if (!isOn()) return;
    const bal = balance();
    el.innerHTML = '<span class="ic">🛰</span>' +
      `<span class="txt"><b>Ma base stellaire</b><small>Niveau ${baseLevel(state)} · puissance ${power(state)} · ` +
      `${pendingFight() ? '⚔ Combat en cours' : `⚔ Assauts ${assaults()} / ${MAX_ASSAULTS}`} · ` +
      `cible : ${TT.escapeHtml(currentTarget().name)}</small></span>` +
      `<span class="g-mini">${KEYS.map(k => `<span>${RES[k].icon} ${Math.max(0, bal[k]).toLocaleString('fr-FR')}</span>`).join('')}</span>`;
  }

  // Ressource rapportée, affichée sur la page d'un exercice et sur l'échauffement
  function resourceHint(exId) {
    if (!isOn()) return '';
    if (exId === 'echauffement') return `${RES.science.icon} ${PER_WARMUP} science par échauffement`;
    const gains = Object.entries(perSet(exId, Date.now()));
    const by = exId === 'hiit' ? 'exercice mené au bout' : 'série';
    if (gains.length > 1) return `${gains.map(([k, n]) => `${RES[k].icon} ${n} ${RES[k].name.toLowerCase()}`).join(' + ')} par ${by}`;
    const [res, n] = gains[0];
    const of = { metal: 'du métal', energy: "de l'énergie", science: 'de la science' }[res];
    return `${RES[res].icon} Rapporte ${of} · ${n} par ${by}`;
  }

  // Gains d'une séance (ou de plusieurs : séance du jour), dans le récap
  function renderRecap(el, sessionIds) {
    if (!el) return;
    const bySession = isOn() ? earnings().bySession : null;
    const ids = [].concat(sessionIds || []).filter(id => bySession?.has(id));
    if (!ids.length) { el.innerHTML = ''; return; }
    const sums = {};
    for (const id of ids) {
      for (const [res, n] of Object.entries(bySession.get(id))) sums[res] = (sums[res] || 0) + n;
    }
    const gains = Object.keys(sums)
      .map(res => (sums[res] ? `+${sums[res]} ${RES[res].icon} ${RES[res].name}` : `${RES[res].icon} Plafond du jour atteint`))
      .join(' · ');
    const exercise = ids.some(id => TT.history.find(h => h.id === id)?.exId !== 'echauffement');
    const ready = exercise ? assaults() : 0;
    el.innerHTML = `<div class="g-gain"><b>${gains}</b>` +
      (ready ? `<span class="g-assault">⚔ Assaut disponible (${ready} / ${MAX_ASSAULTS})</span>` : '') +
      `<a href="#/base">${ready ? 'Combattre' : 'Voir ma base'} →</a></div>`;
  }

  // ---------- Activation ----------
  const isOn = () => !!state && state.on;
  function toggle() {
    sync();
    state.on = !state.on;
    const first = state.on && !state.startedAt;
    if (first) state.startedAt = Date.now();
    save();
    ensureAssaults();
    if (!state.on) return TT.toast('Mode spatial désactivé : ta base est conservée');
    if (first) window.TTFilms?.play('ouverture');
    const { start } = earnings();
    const gift = KEYS.filter(k => start[k]).map(k => `${start[k]} ${RES[k].icon}`).join(' · ');
    TT.toast(first && gift ? `🚀 Prime de départ : ${gift}` : '🚀 Mode spatial activé');
  }

  // ---------- Export / import / serveur ----------
  const snapshot = () => {
    sync();
    return state.startedAt ? JSON.parse(JSON.stringify(state)) : null;
  };
  const hasProgress = () => progressed(state);
  // Reprend un empire sauvegardé (fichier ou compte). Jamais sans accord si une progression existe.
  function restore(raw, source) {
    const next = clean(raw);
    if (!next.startedAt || !progressed(next)) return false;
    sync();
    const mine = summary(state), other = summary(next);
    const same = JSON.stringify({ ...state, on: 0 }) === JSON.stringify({ ...next, on: 0 });
    if (same) return false;
    const line = s => `base niveau ${s.baseLevel}, puissance ${s.power}, ${s.planets} planète(s)`;
    const msg = progressed(state)
      ? `Remplacer ta base stellaire actuelle (${line(mine)}) par celle ${source} (${line(other)}) ?\n\nAnnuler = garder la tienne.`
      : `Reprendre la base stellaire ${source} (${line(other)}) ?`;
    if (!confirm(msg)) return false;
    // Une base déjà jouée garde SA réserve : réimporter un export ne rend pas les assauts dépensés.
    // Sinon (navigateur neuf), celle de la base reprise, si elle en a une.
    const reserve = (progressed(state) && state.assaults) || next.assaults || state.assaults;
    state = { ...next, assaults: reserve, on: progressed(state) ? state.on : true };
    report = null;
    save();
    TT.store.set(FIGHT_KEY, null);
    ensureAssaults();
    announceBadges();
    return true;
  }

  function init(api) {
    TT = api;
    state = clean(TT.store.get(KEY, null));
    ensureAssaults();
  }

  window.TTGame = {
    init, isOn, toggle, renderHome, render, renderRecap, snapshot, restore, hasProgress, summary, scoreLines,
    assaults, currentTarget: () => currentTarget(), blockReason, startFight, pendingFight, submitRound, abandonFight,
    unlocked: () => unlocked(), canBuy, badgeStats, visible, resourceHint,
  };
})();
