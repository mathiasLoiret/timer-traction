// =====================================================================
// Timer traction — moteur des combats de boss (mode « Base stellaire »)
//
// window.TTCombat : règles pures et déterministes, sans DOM ni stockage. Un combat (« Fight »)
// est un objet JSON ; playRound() en renvoie un nouveau. Le seul hasard (la cible d'une salve)
// vient de `seed` : recharger la page ne permet pas d'obtenir un autre tirage.
// L'économie, les déblocages et la sauvegarde sont dans game.js, l'affichage dans combat-ui.js.
// =====================================================================
(() => {
  'use strict';

  // ---------- Règles (tout l'équilibrage du combat est ici) ----------
  const RULES = {
    hpPerDefense: 6,   // points de vie du boss = défense × ce nombre
    capPerRound: 0.18,   // part maximale de la vie du boss retirée en une manche
    maxRounds: 10,
    orders: 3,
    shield: 0.2,         // dégâts non perçants face au bouclier
    salve: 0.6, barrage: 0.25, nova: 1.5,   // part d'une escadrille détruite (avant défenses)
    chargeMult: 2.5,
    comboWait: 3,
  };

  // Actions : mult (dégâts), pierce, own (dégâts subis par l'escadrille), fleet (dégâts subis par
  // toute la flotte), charge, command, reload, heal
  const tir = (mult = 1) => ({ mult });
  const TYPES = {
    chasseur: { armor: 1, actions: { tir: tir(), esquive: { own: 0 } } },
    corvette: { armor: 0.9, actions: { tir: tir(), proteger: { fleet: 0.4 } } },
    croiseur: { armor: 0.8, actions: { tir: tir(), charger: { charge: true, own: 0.5 } } },
    amiral: { armor: 0.7, actions: { tir: tir(), commander: { command: true, own: 0.5 } } },
    bombardier: { armor: 1, actions: { tir: tir(), bombarder: { mult: 1.6, pierce: true, reload: true } } },
    porteur: { armor: 0.7, actions: { tir: tir(0.5), rempart: { fleet: 0.2 } } },
    ravitailleur: { armor: 0.9, actions: { tir: tir(0.5), reparer: { heal: 0.3 } } },
  };

  const K = (name, pair, mult, extra = {}) => ({ name, pair, mult, ...extra });
  const COMBOS = {
    essaim: K('Essaim', ['chasseur', 'croiseur'], 1.6, { pierce: true }),
    escorte: K('Escorte', ['chasseur', 'corvette'], 1, { fleet: 0.4 }),
    marteau: K('Marteau', ['corvette', 'croiseur'], 1.8, { pierce: true }),
    forteresse: K('Forteresse', ['corvette', 'porteur'], 0.6, { fleet: 0.1 }),
    pluie: K('Pluie de feu', ['chasseur', 'bombardier'], 2, { pierce: true }),
    sauvetage: K('Sauvetage', ['porteur', 'ravitailleur'], 0, { healAll: 0.2, fleet: 0.4 }),
    siege: K('Siège', ['croiseur', 'bombardier'], 2.4, { pierce: true }),
    etendard: K('Étendard', ['chasseur', 'amiral'], 1.4, { command: true }),
    citadelle: K('Citadelle', ['amiral', 'porteur'], 1.2, { fleet: 0.2 }),
  };

  // Intentions : repos, bouclier, charge (aucun dégât), salve (une escadrille), barrage, nova.
  // Dans chaque motif, « charge » annonce la « nova », qui arrive au plus tard à la manche 5.
  const BOSSES = {
    caillou: { name: 'Golem de Caillou-7', pattern: ['repos', 'salve', 'charge', 'nova', 'repos'] },
    rouille: { name: 'Ferrailleur', pattern: ['salve', 'repos', 'charge', 'nova', 'bouclier'] },
    ondine: { name: 'Léviathan', pattern: ['bouclier', 'barrage', 'charge', 'nova', 'repos', 'salve'] },
    verdalia: { name: 'Ronce-Mère', pattern: ['barrage', 'salve', 'repos', 'charge', 'nova'] },
    braise: { name: 'Brasier', pattern: ['salve', 'charge', 'nova', 'bouclier', 'barrage', 'repos'] },
    amethys: { name: 'Prisme', pattern: ['bouclier', 'salve', 'charge', 'nova', 'bouclier', 'barrage'] },
    solaris: { name: 'Hélion', pattern: ['repos', 'barrage', 'charge', 'nova', 'salve', 'bouclier'] },
    cryon: { name: 'Colosse de givre', pattern: ['salve', 'bouclier', 'barrage', 'charge', 'nova', 'repos'] },
    ecarlate: { name: 'Reine écarlate', pattern: ['barrage', 'charge', 'nova', 'salve', 'bouclier', 'repos'] },
    nexus: { name: 'Cœur du Nexus', pattern: ['salve', 'charge', 'nova', 'bouclier', 'charge', 'nova', 'barrage', 'repos'] },
  };

  const clamp = v => Math.max(0, Math.min(1, v < 1e-9 ? 0 : v));
  const alive = s => s.hp > 0;

  // Hachage entier (seed, manche) : choisit la cible d'une salve
  function hash(seed, n) {
    let h = Math.imul(seed ^ 0x9e3779b9, 2654435761) ^ Math.imul(n + 1, 40503);
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h = Math.imul(h ^ (h >>> 13), 3266489917);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function intentFor(bossId, round, seed, squads) {
    const { pattern } = BOSSES[bossId];
    const kind = pattern[(round - 1) % pattern.length];
    const live = squads.filter(alive);
    const target = kind === 'salve' && live.length ? live[hash(seed, round) % live.length].type : null;
    return { kind, target };
  }

  function createFight({ bossId, defense, fleet, combos = [], seed = 1 }) {
    if (!BOSSES[bossId]) throw new Error('boss inconnu : ' + bossId);
    const squads = fleet.filter(f => TYPES[f.type] && f.count > 0 && f.power > 0)
      .map(f => ({ type: f.type, count: f.count, power: f.power, hp: 1, charged: false, reload: 0 }));
    if (!squads.length) throw new Error('flotte vide');
    const maxHp = Math.round(defense * RULES.hpPerDefense);
    return {
      v: 1, bossId, defense, hp: maxHp, maxHp, round: 1, bonus: 0, seed: seed >>> 0,
      intent: intentFor(bossId, 1, seed >>> 0, squads),
      squads, combos: combos.filter(id => COMBOS[id]).map(id => ({ id, wait: 0 })),
      status: 'on', last: null,
    };
  }

  const maxOrders = fight => RULES.orders + fight.bonus;

  // Ce qui peut être ordonné cette manche
  function legalOrders(fight) {
    const live = new Set(fight.squads.filter(alive).map(s => s.type));
    return {
      squads: fight.squads.filter(alive).map(s => ({
        type: s.type,
        actions: Object.keys(TYPES[s.type].actions).filter(a => !(TYPES[s.type].actions[a].reload && s.reload > 0)),
      })),
      combos: fight.combos.filter(c => COMBOS[c.id].pair.every(t => live.has(t)))
        .map(c => ({ id: c.id, ready: c.wait === 0, wait: c.wait })),
    };
  }

  function playRound(fight, orders) {
    if (fight.status !== 'on') throw new Error('combat terminé');
    const f = JSON.parse(JSON.stringify(fight));
    const legal = legalOrders(f);
    const squad = type => f.squads.find(s => s.type === type);

    // Contrôle des ordres
    const busy = new Set();
    const acts = [], used = [];
    let cost = 0;
    for (const o of orders) {
      if (o.combo !== undefined) {
        if (!legal.combos.some(c => c.id === o.combo && c.ready)) throw new Error('combinaison indisponible : ' + o.combo);
        const def = COMBOS[o.combo];
        for (const t of def.pair) {
          if (busy.has(t)) throw new Error('escadrille déjà occupée : ' + t);
          busy.add(t);
        }
        used.push({ id: o.combo, def });
        cost += 2;
      } else {
        if (!legal.squads.some(s => s.type === o.type && s.actions.includes(o.action))) throw new Error(`ordre illégal : ${o.type} ${o.action}`);
        if (busy.has(o.type)) throw new Error('escadrille déjà occupée : ' + o.type);
        busy.add(o.type);
        acts.push({ s: squad(o.type), def: TYPES[o.type].actions[o.action] });
        cost += 1;
      }
    }
    if (cost > maxOrders(f)) throw new Error('trop d\'ordres');

    // 1. Protections
    const own = {};
    let cover = 1;
    for (const { s, def } of acts) {
      if (def.own !== undefined) own[s.type] = def.own;
      if (def.fleet !== undefined) cover = Math.min(cover, def.fleet);
    }
    for (const { def } of used) if (def.fleet !== undefined) cover = Math.min(cover, def.fleet);

    // 2. Dégâts (effectifs du début de manche)
    const shield = f.intent.kind === 'bouclier';
    let raw = 0, hit = 0;
    const strike = (amount, pierce) => { raw += amount; hit += shield && !pierce ? amount * RULES.shield : amount; };
    const force = s => s.count * s.power * s.hp;
    for (const { s, def } of acts) {
      if (def.mult === undefined) continue;
      const boosted = s.charged && !def.pierce;
      strike(force(s) * def.mult * (boosted ? RULES.chargeMult : 1), def.pierce || boosted);
      if (boosted) s.charged = false;
    }
    for (const { def } of used) strike(def.pair.reduce((n, t) => n + force(squad(t)), 0) * def.mult, def.pierce);
    const dealt = Math.min(hit, f.hp, RULES.capPerRound * f.maxHp);
    f.hp -= dealt;
    if (f.hp < 1e-6) f.hp = 0;

    // 3. Réparations
    let repaired = 0, command = false;
    const heal = (s, amount) => { const before = s.hp; s.hp = clamp(s.hp + amount); repaired += s.hp - before; };
    for (const { s, def } of acts) {
      if (def.charge) s.charged = true;
      if (def.command) command = true;
      if (def.heal) {
        const worst = f.squads.filter(alive).sort((a, b) => a.hp - b.hp)[0];
        if (worst) heal(worst, def.heal);
      }
    }
    for (const { def } of used) {
      if (def.command) command = true;
      if (def.healAll) f.squads.filter(alive).forEach(s => heal(s, def.healAll));
    }

    // 4. Attaque du boss (sauf s'il est abattu)
    const losses = {};
    if (f.hp > 0) {
      const { kind, target } = f.intent;
      const base = kind === 'salve' ? RULES.salve : kind === 'barrage' ? RULES.barrage : kind === 'nova' ? RULES.nova : 0;
      for (const s of f.squads.filter(alive)) {
        if (!base || (kind === 'salve' && s.type !== target)) continue;
        const before = s.hp;
        s.hp = clamp(s.hp - base * TYPES[s.type].armor * (own[s.type] ?? 1) * cover);
        if (before > s.hp) losses[s.type] = before - s.hp;
      }
    }
    f.last = { dealt, blocked: raw - dealt, losses, repaired };

    // Recharges
    for (const s of f.squads) s.reload = acts.some(a => a.s === s && a.def.reload) ? 1 : 0;
    for (const c of f.combos) c.wait = used.some(u => u.id === c.id) ? RULES.comboWait : Math.max(0, c.wait - 1);
    f.bonus = command ? 1 : 0;

    // 5. Issue ; `round` reste la manche jouée quand le combat s'arrête
    if (f.hp === 0) f.status = 'won';
    else if (!f.squads.some(alive) || f.round >= RULES.maxRounds) f.status = 'lost';
    else {
      f.round++;
      f.intent = intentFor(f.bossId, f.round, f.seed, f.squads);
    }
    return f;
  }

  // Reconstruit un combat valide à partir d'une donnée stockée, ou null
  function cleanFight(raw) {
    if (!raw || typeof raw !== 'object' || raw.v !== 1 || !Object.hasOwn(BOSSES, raw.bossId)) return null;
    const num = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
    const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
    if (!num(raw.defense, 1, 1e12) || !num(raw.maxHp, 1, 1e13) || !num(raw.hp, 0, raw.maxHp)) return null;
    if (!int(raw.round, 1, RULES.maxRounds) || !int(raw.bonus, 0, 1) || !int(raw.seed, 0, 4294967295)) return null;
    if (!['on', 'won', 'lost'].includes(raw.status)) return null;
    if (!Array.isArray(raw.squads) || !raw.squads.length || !Array.isArray(raw.combos)) return null;
    const okSquad = s => s && Object.hasOwn(TYPES, s.type) && num(s.count, 1e-9, 1e6) && num(s.power, 1e-9, 1e12) &&
      num(s.hp, 0, 1) && typeof s.charged === 'boolean' && int(s.reload, 0, 1);
    if (!raw.squads.every(okSquad) || new Set(raw.squads.map(s => s.type)).size !== raw.squads.length) return null;
    if (!raw.combos.every(c => c && Object.hasOwn(COMBOS, c.id) && int(c.wait, 0, RULES.comboWait))) return null;
    const i = raw.intent;
    if (!i || !['repos', 'bouclier', 'charge', 'salve', 'barrage', 'nova'].includes(i.kind)) return null;
    if (i.target !== null && !Object.hasOwn(TYPES, i.target)) return null;
    // Résumé de la manche précédente : seulement affiché, donc oublié s'il est abîmé
    const l = raw.last;
    const okLast = !!l && num(l.dealt, 0, 1e13) && num(l.blocked, -1e-6, 1e13) && num(l.repaired, 0, 100) &&
      !!l.losses && typeof l.losses === 'object' && !Array.isArray(l.losses) &&
      Object.entries(l.losses).every(([t, v]) => Object.hasOwn(TYPES, t) && num(v, 0, 1));
    return JSON.parse(JSON.stringify({ ...raw, last: okLast ? l : null }));
  }

  window.TTCombat = { RULES, TYPES, COMBOS, BOSSES, createFight, playRound, legalOrders, maxOrders, cleanFight };
})();
