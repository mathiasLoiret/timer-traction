'use strict';
// HIIT de 10 minutes : exercices, ordre et durée (hiit.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');
const H = load(['figures.js', 'hiit.js']).TTHiit;

test('10 exercices, dans l\'ordre de la vidéo', () => {
  assert.deepEqual(plain(H.MOVES.map(m => m.id)), ['burpees', 'bateau', 'genoux-talons', 'gainage-touches', 'fentes', 'jacks',
    'scorpion', 'cosaque', 'gainage-cotes', 'chaise']);
});
test('45 s d\'effort, 15 s de pause : 10 min pile', () => {
  assert.ok(H.MOVES.every(m => m.sec === 45));
  assert.equal(H.REST, 15);
  assert.equal(H.MOVES.reduce((n, m) => n + m.sec + H.REST, 0), 600);
  assert.equal(H.MIN, 5);
});
test('chaque exercice est complet et ses poses ont les mêmes articulations', () => {
  for (const m of H.MOVES) {
    assert.ok(m.name && m.tip && m.easy && m.zones.length && m.period > 0, m.id);
    assert.ok(m.frames.length >= 2, m.id);
    const keys = Object.keys(m.frames[0]).sort().join();
    for (const f of m.frames) {
      assert.equal(Object.keys(f).sort().join(), keys, m.id + ' : articulations');
      for (const p of Object.values(f)) assert.ok(p.every(v => v >= 0 && v <= 200), m.id + ' : hors du cadre');
    }
  }
});
test('sans figures.js, rien n\'est défini', () => {
  assert.equal(load(['hiit.js']).TTHiit, undefined);
});
