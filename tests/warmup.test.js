'use strict';
// Échauffement unique : ordre, positions, transitions et durée (warmup.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');
const W = load(['figures.js', 'warmup.js']).TTWarmup;

test('17 mouvements dans l\'ordre du plus doux au plus cardio', () => {
  assert.deepEqual(plain(W.MOVES.map(m => m.id)), ['c-hands', 'wrists', 'c-elbows', 'arm-circles', 'twists', 'c-calves', 'squats',
    'glute-bridge', 'scap-pushups', 'knee-pushups', 'c-side-1', 'c-side-2', 'active-hang', 'scap-pulls', 'jacks', 'high-knees', 'burpees']);
});
test('positions', () => {
  assert.deepEqual(plain(W.MOVES.map(m => m.pos)),
    [...Array(7).fill('debout'), ...Array(5).fill('sol'), 'barre', 'barre', 'debout', 'debout', 'debout']);
  for (const m of W.MOVES) assert.equal(!!m.bar, m.pos === 'barre', m.id);
});
test('transitions : 10 s aux changements de position, 5 s sinon', () => {
  const p = W.MOVES.map((_, i) => W.prepAt(W.MOVES, i));
  assert.deepEqual(plain(p.map((v, i) => (v === 10 ? i : -1)).filter(i => i >= 0)), [7, 12, 14]);
  assert.ok(p.every(v => v === 5 || v === 10));
  assert.equal(W.prepAt(W.MOVES, 0), W.PREP);
  assert.equal(W.PREP, 5);
  assert.equal(W.PREP_MOVE, 10);
});
test('durée totale 6:20, jamais plus de 6:30', () => {
  const total = W.MOVES.reduce((n, m, i) => n + m.sec + W.prepAt(W.MOVES, i), 0);
  assert.equal(total, 380);
  assert.ok(total <= 390);
});
test('chaque mouvement est complet', () => {
  for (const m of W.MOVES) {
    assert.ok(m.name && m.tip && m.zones.length && m.sec > 0, m.id);
    assert.ok(m.frames.length >= 2, m.id + ' : 2 poses au moins (réduire les animations)');
  }
  assert.equal(new Set(W.MOVES.map(m => m.id)).size, 17);
  assert.equal(W.CALI, undefined);
});
