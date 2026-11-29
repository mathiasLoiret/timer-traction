'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { load, plain } = require('./load');

const { TTCombat: C } = load(['combat.js']);

const sq = (type, power = 100, count = 1) => ({ type, count, power });
const fight = (fleet, o = {}) => C.createFight({ bossId: 'caillou', defense: 100, fleet, combos: [], seed: 1, ...o });
const play = (f, ...orders) => C.playRound(f, orders);
const hpOf = (f, type) => f.squads.find(s => s.type === type).hp;
// Force l'intention de la manche (les règles se testent indépendamment des motifs de boss)
const intent = (f, kind, target = null) => ({ ...f, intent: { kind, target } });
const o = (type, action) => ({ type, action });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);

test('createFight : points de vie, manche 1, première intention', () => {
  const f = fight([sq('chasseur')]);
  assert.strictEqual(f.maxHp, 600);
  assert.strictEqual(f.hp, 600);
  assert.strictEqual(f.round, 1);
  assert.strictEqual(f.intent.kind, 'repos');
  assert.strictEqual(f.status, 'on');
});

test('un tir fait puissance × effectif, plafonné par manche', () => {
  near(play(fight([sq('chasseur', 200)]), o('chasseur', 'tir')).hp, 600 - 108);
  near(play(fight([sq('chasseur', 50)]), o('chasseur', 'tir')).hp, 550);
});

test('salve : escadrille visée sans ordre abîmée, esquive indemne', () => {
  const f = intent(fight([sq('chasseur')]), 'salve', 'chasseur');
  near(hpOf(play(f), 'chasseur'), 0.4);
  near(hpOf(play(f, o('chasseur', 'esquive')), 'chasseur'), 1);
});

test('salve : seule la cible est touchée', () => {
  const f = intent(fight([sq('chasseur'), sq('corvette')]), 'salve', 'corvette');
  const n = play(f);
  near(hpOf(n, 'chasseur'), 1);
  near(hpOf(n, 'corvette'), 1 - 0.6 * C.TYPES.corvette.armor);
});

test('protéger réduit la nova pour toute la flotte', () => {
  const f = intent(fight([sq('chasseur'), sq('corvette')]), 'nova');
  near(hpOf(play(f, o('corvette', 'proteger')), 'chasseur'), 0.4);
});

test('les protections de flotte ne se cumulent pas', () => {
  const f = intent(fight([sq('chasseur'), sq('corvette'), sq('porteur')]), 'nova');
  near(hpOf(play(f, o('corvette', 'proteger'), o('porteur', 'rempart')), 'chasseur'), 1 - 1.5 * 0.2);
});

test('nova sans défense : tout est détruit, défaite', () => {
  const n = play(intent(fight([sq('chasseur'), sq('amiral')]), 'nova'), o('chasseur', 'tir'), o('amiral', 'tir'));
  assert.strictEqual(n.status, 'lost');
});

test('bouclier : tir très réduit, ce qui perce passe', () => {
  const f = intent(fight([sq('chasseur', 50), sq('bombardier', 20), sq('croiseur', 20)], { combos: ['essaim'] }), 'bouclier');
  near(play(f, o('chasseur', 'tir')).hp, 600 - 10);
  near(play(f, o('bombardier', 'bombarder')).hp, 600 - 32);
  near(play(f, { combo: 'essaim' }).hp, 600 - Math.min(108, 70 * C.COMBOS.essaim.mult));
});

test('charger puis tirer : dégâts multipliés, charge consommée', () => {
  let f = fight([sq('croiseur', 20)]);
  f = play(f, o('croiseur', 'charger'));
  assert.strictEqual(f.squads[0].charged, true);
  near(f.hp, 600);
  const n = play(intent(f, 'bouclier'), o('croiseur', 'tir'));
  near(n.hp, 600 - 20 * C.RULES.chargeMult);
  assert.strictEqual(n.squads[0].charged, false);
});

test('bombarder deux manches de suite est refusé', () => {
  const f = play(fight([sq('bombardier', 10)]), o('bombardier', 'bombarder'));
  assert.throws(() => play(f, o('bombardier', 'bombarder')));
  const g = play(f, o('bombardier', 'tir'));
  assert.doesNotThrow(() => play(g, o('bombardier', 'bombarder')));
});

test('commander : un ordre de plus à la manche suivante seulement', () => {
  const f = play(fight([sq('amiral', 10), sq('chasseur', 10)]), o('amiral', 'commander'));
  assert.strictEqual(C.maxOrders(f), 4);
  assert.strictEqual(C.maxOrders(play(f)), 3);
});

test('pas plus de 3 ordres', () => {
  const f = fight([sq('chasseur', 1), sq('corvette', 1), sq('croiseur', 1), sq('amiral', 1)]);
  assert.throws(() => play(f, o('chasseur', 'tir'), o('corvette', 'tir'), o('croiseur', 'tir'), o('amiral', 'tir')));
});

test('combo : coûte 2 ordres, exige les deux types, se recharge, doit être débloqué', () => {
  const fleet = [sq('chasseur', 5), sq('croiseur', 5), sq('corvette', 5), sq('amiral', 5)];
  const f = fight(fleet, { combos: ['essaim'] });
  assert.throws(() => play(f, { combo: 'essaim' }, o('corvette', 'tir'), o('amiral', 'tir')));
  assert.throws(() => play(f, { combo: 'essaim' }, o('chasseur', 'tir')));
  assert.throws(() => play(f, { combo: 'marteau' }));
  assert.throws(() => play(fight([sq('chasseur')], { combos: ['essaim'] }), { combo: 'essaim' }));
  let n = play(f, { combo: 'essaim' }, o('corvette', 'tir'));
  for (let i = 0; i < 3; i++) {
    assert.strictEqual(C.legalOrders(n).combos[0].ready, false, `manche ${n.round}`);
    assert.throws(() => play(n, { combo: 'essaim' }));
    n = play(intent(n, 'repos'));
  }
  assert.strictEqual(C.legalOrders(n).combos[0].ready, true);
});

test('réparer soigne l’escadrille vivante la plus abîmée', () => {
  let f = fight([sq('chasseur'), sq('ravitailleur')]);
  f = play(intent(f, 'salve', 'chasseur'));
  near(hpOf(play(intent(f, 'repos'), o('ravitailleur', 'reparer')), 'chasseur'), 0.7);
});

test('ordres illégaux refusés', () => {
  const f = fight([sq('chasseur'), sq('corvette')]);
  assert.throws(() => play(f, o('chasseur', 'tir'), o('chasseur', 'esquive')));
  assert.throws(() => play(f, o('amiral', 'tir')));
  assert.throws(() => play(f, o('chasseur', 'proteger')));
  const dead = play(intent(f, 'salve', 'chasseur'));
  const gone = play(intent(dead, 'salve', 'chasseur'));
  assert.strictEqual(hpOf(gone, 'chasseur'), 0);
  assert.throws(() => play(gone, o('chasseur', 'tir')));
  assert.throws(() => play({ ...f, status: 'won' }, o('chasseur', 'tir')));
});

test('playRound est pur, déterministe et reprend après sérialisation', () => {
  const f = fight([sq('chasseur', 30), sq('corvette', 30)]);
  const before = plain(f);
  const a = play(f, o('chasseur', 'tir'));
  assert.deepStrictEqual(plain(f), before);
  assert.deepStrictEqual(plain(play(f, o('chasseur', 'tir'))), plain(a));
  const again = C.playRound(C.cleanFight(JSON.parse(JSON.stringify(a))), [o('corvette', 'tir')]);
  assert.deepStrictEqual(plain(again), plain(play(a, o('corvette', 'tir'))));
});

test('victoire : manche gagnante conservée, le boss ne riposte pas', () => {
  const f = intent({ ...fight([sq('chasseur')]), hp: 10, round: 7 }, 'nova');
  const n = play(f, o('chasseur', 'tir'));
  assert.strictEqual(n.status, 'won');
  assert.strictEqual(n.round, 7);
  assert.strictEqual(n.hp, 0);
  near(hpOf(n, 'chasseur'), 1);
});

test('10 manches sans abattre le boss : défaite', () => {
  let f = fight([sq('chasseur', 1)]);
  for (let i = 0; i < 10 && f.status === 'on'; i++) f = play(intent(f, 'repos'));
  assert.strictEqual(f.status, 'lost');
  assert.strictEqual(f.round, 10);
});

test('toute composition finit en 10 manches au plus, sans valeur invalide', () => {
  const types = Object.keys(C.TYPES);
  const fleets = [types.map(t => sq(t, 15)), ...types.map(t => [sq(t, 100)])];
  for (const fleet of fleets) {
    for (let seed = 1; seed <= 20; seed++) {
      let rnd = seed;
      const pick = n => { rnd = (rnd * 48271) % 2147483647; return rnd % n; };
      let f = fight(fleet, { seed, combos: Object.keys(C.COMBOS), bossId: 'nexus' });
      let rounds = 0;
      while (f.status === 'on') {
        const legal = C.legalOrders(f);
        const orders = [];
        let left = C.maxOrders(f);
        for (const s of legal.squads) {
          if (left && pick(3)) { orders.push(o(s.type, s.actions[pick(s.actions.length)])); left--; }
        }
        f = C.playRound(f, orders);
        assert.ok(++rounds <= 10);
        for (const s of f.squads) assert.ok(s.hp >= 0 && s.hp <= 1, `hp ${s.hp}`);
        assert.ok(Number.isFinite(f.hp) && f.hp >= 0);
      }
    }
  }
});

test('cleanFight rejette un combat abîmé et garde un combat valide', () => {
  const f = fight([sq('chasseur')], { combos: ['essaim'] });
  assert.deepStrictEqual(plain(C.cleanFight(plain(f))), plain(f));
  const bad = [null, {}, 'x', { ...plain(f), bossId: 'inconnu' }, { ...plain(f), hp: NaN },
    { ...plain(f), squads: [{ ...plain(f).squads[0], type: 'xwing' }] },
    { ...plain(f), squads: [{ ...plain(f).squads[0], hp: 3 }] },
    { ...plain(f), intent: { kind: 'zzz' } }, { ...plain(f), combos: [{ id: 'zzz', wait: 0 }] }];
  for (const b of bad) assert.strictEqual(C.cleanFight(b), null, JSON.stringify(b));
});

test('motifs des boss : 10 planètes, charge avant chaque nova, première nova ≤ manche 5', () => {
  const ids = ['caillou', 'rouille', 'ondine', 'verdalia', 'braise', 'amethys', 'solaris', 'cryon', 'ecarlate', 'nexus'];
  assert.deepStrictEqual(Object.keys(C.BOSSES), ids);
  const seen = new Set();
  for (const id of ids) {
    const { name, pattern } = C.BOSSES[id];
    assert.ok(name);
    pattern.forEach((k, i) => { if (k === 'nova') assert.strictEqual(pattern[(i + pattern.length - 1) % pattern.length], 'charge', id); });
    const first = pattern.indexOf('nova');
    assert.ok(first >= 1 && first <= 4, `${id} : nova en manche ${first + 1}`);
    seen.add(pattern.join());
  }
  assert.strictEqual(seen.size, ids.length);
});

test('cleanFight : un résumé de manche abîmé est oublié, le combat reste jouable', () => {
  const f = plain(play(fight([sq('chasseur')]), o('chasseur', 'tir')));
  assert.deepStrictEqual(plain(C.cleanFight(f).last), f.last);
  const bad = [{ dealt: 1 }, 'x', 7, { ...f.last, dealt: 'x' }, { ...f.last, losses: null }, { ...f.last, losses: [] },
    { ...f.last, losses: { xwing: 0.5 } }, { ...f.last, losses: { chasseur: 'x' } }, { ...f.last, repaired: -1 }];
  for (const last of bad) assert.strictEqual(C.cleanFight({ ...f, last }).last, null, JSON.stringify(last));
  const { last, ...without } = f;
  assert.strictEqual(C.cleanFight(without).last, null);
});
