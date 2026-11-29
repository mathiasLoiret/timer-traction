// Critères d'équilibrage de la spécification, vérifiés par simulation.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { C, shootOnly, smart, run } = require('./strategies');

const IDS = Object.keys(C.BOSSES);
const DEFENSE = [20, 50, 110, 220, 400, 700, 1150, 1900, 3100, 5000];
const SEEDS = 10;
// Déblocages dans l'ordre des planètes (même ordre que PLANETS dans game.js)
const UNLOCKS = ['marteau', 'porteur', 'forteresse', 'bombardier', 'pluie', 'ravitailleur', 'sauvetage', 'siege', 'etendard', 'citadelle'];
const OLD = ['chasseur', 'corvette', 'croiseur', 'amiral'];

const types = i => (i === 0 ? ['chasseur'] : [...OLD, ...UNLOCKS.slice(0, i).filter(u => C.TYPES[u])]);
const combos = i => ['escorte', 'essaim', ...UNLOCKS.slice(0, i).filter(u => C.COMBOS[u])];
const MIXES = [
  'chasseur', 'chasseur corvette', 'chasseur croiseur', 'corvette croiseur', 'chasseur corvette croiseur',
  'chasseur corvette amiral', 'corvette croiseur amiral', 'chasseur corvette porteur', 'corvette croiseur porteur',
  'chasseur croiseur bombardier', 'corvette bombardier porteur', 'chasseur bombardier porteur',
  'croiseur bombardier porteur', 'chasseur porteur ravitailleur', 'croiseur porteur ravitailleur',
].map(s => s.split(' '));
const fleetsAt = i => MIXES.filter(m => m.every(t => types(i).includes(t)));

const setup = (i, mix, ratio, seed, allowed = combos(i)) => ({
  bossId: IDS[i], defense: DEFENSE[i], seed, combos: allowed,
  fleet: mix.map(type => ({ type, count: 1, power: ratio * DEFENSE[i] / mix.length })),
});

const cache = new Map();
function measure(i, mix, ratio, strategy = smart, allowed = combos(i)) {
  const key = [i, mix, ratio, strategy.name, allowed].join('|');
  if (cache.has(key)) return cache.get(key);
  const seeds = mix.length > 1 ? SEEDS : 1; // une seule escadrille : aucune part de hasard
  let wins = 0, rounds = 0;
  const all = [];
  for (let seed = 1; seed <= seeds; seed++) {
    const r = run(strategy, setup(i, mix, ratio, seed, allowed));
    if (r.won) { wins++; rounds += r.rounds; all.push(r.rounds); }
  }
  const out = { rate: wins / seeds, rounds: wins ? rounds / wins : Infinity, all };
  cache.set(key, out);
  return out;
}
const better = (a, b) => a.rate > b.rate + 1e-9 || (a.rate >= b.rate - 1e-9 && a.rounds < b.rounds - 1e-9);
function best(i, ratio) {
  let top = null;
  for (const mix of fleetsAt(i)) {
    const m = measure(i, mix, ratio);
    if (!top || better(m, top)) top = { ...m, mix };
  }
  return top;
}

IDS.forEach((id, i) => {
  test(`${id} : quasi impossible à 0,7 × la puissance conseillée`, () => {
    const b = best(i, 0.7);
    assert.ok(b.rate <= 0.05, `${id} 0,7 : ${b.rate} avec ${b.mix}`);
  });
  test(`${id} : gagnable en jouant bien à la puissance conseillée, en 6 à 10 manches`, () => {
    const b = best(i, 1);
    assert.ok(b.rate >= 0.5, `${id} 1,0 : ${b.rate} avec ${b.mix}`);
    assert.ok(b.all.every(r => r >= 6 && r <= 10), `${id} manches ${b.all}`);
  });
  test(`${id} : sûr à 1,3 en jouant bien, jamais en tirant sans réfléchir`, () => {
    const b = best(i, 1.3);
    assert.ok(b.rate >= 0.9, `${id} 1,3 : ${b.rate} avec ${b.mix}`);
    for (const mix of fleetsAt(i)) {
      for (const ratio of [1.3, 10]) {
        const s = measure(i, mix, ratio, shootOnly);
        assert.strictEqual(s.rate, 0, `${id} tir seul ×${ratio} : ${s.rate} avec ${mix}`);
      }
    }
  });
});

test('aucun type de vaisseau seul n\'est le meilleur partout', () => {
  for (const type of Object.keys(C.TYPES)) {
    const beaten = IDS.some((_, i) => types(i).includes(type) && [1, 1.3].some(ratio => {
      const mono = measure(i, [type], ratio);
      return fleetsAt(i).some(mix => mix.length > 1 && better(measure(i, mix, ratio), mono));
    }));
    assert.ok(beaten, `${type} seul n'est jamais battu`);
  }
});

// Tous les boss et toutes les paires sont essayés, quel que soit le stade de déblocage (paliers)
test('chaque combinaison est un bon choix contre au moins un boss', () => {
  for (const [id, { pair }] of Object.entries(C.COMBOS)) {
    const thirds = [null, 'corvette', 'chasseur', 'porteur'].filter(t => !pair.includes(t));
    const useful = [1, 1.3, 0.85].some(ratio => thirds.some(third => {
      const mix = third ? [...pair, third] : pair;
      return IDS.some((_, i) => better(measure(i, mix, ratio, smart, [id]), measure(i, mix, ratio, smart, [])));
    }));
    assert.ok(useful, `${id} n'apporte jamais rien`);
  }
});
