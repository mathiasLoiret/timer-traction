// Joueurs automatiques pour vérifier l'équilibrage des boss.
'use strict';
const { load } = require('./load');

const { TTCombat: C } = load(['combat.js']);
const alive = s => s.hp > 0;
const force = s => s.count * s.power * s.hp;

// Tire avec les plus fortes escadrilles, sans jamais réfléchir
function shootOnly(fight) {
  return fight.squads.filter(alive).sort((a, b) => force(b) - force(a)).slice(0, C.maxOrders(fight))
    .map(s => ({ type: s.type, action: 'tir' }));
}

// Toutes les façons d'utiliser les ordres (on n'en laisse pas d'inutilisé : agir ne coûte rien)
function orderSets(fight) {
  const legal = C.legalOrders(fight);
  const out = [];
  const combos = legal.combos.filter(c => c.ready).map(c => c.id);
  function squads(i, orders, busy, left) {
    if (i === legal.squads.length || !left) {
      const idle = legal.squads.filter(s => !busy.has(s.type)).length;
      if (!left || !idle) out.push(orders);
      return;
    }
    const s = legal.squads[i];
    if (!busy.has(s.type)) {
      for (const action of s.actions) squads(i + 1, [...orders, { type: s.type, action }], new Set([...busy, s.type]), left - 1);
    }
    squads(i + 1, orders, busy, left);
  }
  function pick(from, orders, busy, left) {
    squads(0, orders, busy, left);
    for (let i = from; i < combos.length; i++) {
      const pair = C.COMBOS[combos[i]].pair;
      if (left < 2 || pair.some(t => busy.has(t))) continue;
      pick(i + 1, [...orders, { combo: combos[i] }], new Set([...busy, ...pair]), left - 2);
    }
  }
  pick(0, [], new Set(), C.maxOrders(fight));
  return out.length ? out : [[]];
}

const random = rng => fight => {
  const sets = orderSets(fight);
  return sets[Math.floor(rng() * sets.length)];
};

function score(f) {
  const total = f.squads.reduce((n, s) => n + s.count * s.power, 0);
  const health = f.squads.reduce((n, s) => n + force(s), 0) / total;
  if (f.status === 'won') return 1000 - f.round + health;
  const dmg = 1 - f.hp / f.maxHp;
  return (f.status === 'lost' ? -1000 : 0) + 2 * dmg + health;
}

// « Joue bien » : essaie toutes les suites de 2 manches et garde le premier coup de la meilleure
const memo = new Map();
function smart(fight) {
  const key = JSON.stringify({ ...fight, last: null });
  let best = memo.get(key);
  if (best) return best;
  let bestScore = -Infinity;
  for (const orders of orderSets(fight)) {
    const next = C.playRound(fight, orders);
    let value = score(next);
    if (next.status === 'on') {
      value = -Infinity;
      for (const second of orderSets(next)) value = Math.max(value, score(C.playRound(next, second)));
    }
    if (value > bestScore) { bestScore = value; best = orders; }
  }
  if (memo.size > 200000) memo.clear();
  memo.set(key, best);
  return best;
}

function run(strategy, setup) {
  let f = C.createFight(setup);
  while (f.status === 'on') f = C.playRound(f, strategy(f));
  return { won: f.status === 'won', rounds: f.round };
}

module.exports = { C, shootOnly, random, smart, run, orderSets };
