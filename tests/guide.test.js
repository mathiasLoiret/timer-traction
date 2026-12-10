'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, plain } = require('./load');
const G = load(['guide.js']).TTGuide;
const e = (exId, date, list = [1]) => ({ exId, date, list });

test('historique vide : premier de chaque famille', () => {
  assert.deepEqual(plain(G.compose([])), ['tractions', 'pompes', 'squats', 'planche']);
});
test('le moins récent d\'abord, jamais fait en tête', () => {
  const h = [e('tractions', 3), e('pompes', 2), e('australiennes', 1)];
  assert.deepEqual(plain(G.candidates('pull', h)), ['australiennes', 'tractions']);
  assert.equal(G.compose(h)[1], 'piquees');
});
test('autre exercice : candidat suivant, en boucle, sans modifier l\'entrée', () => {
  const ids = G.compose([]);
  const b = G.swap(ids, 0, []);
  assert.equal(b[0], 'australiennes');
  assert.equal(G.swap(b, 0, [])[0], 'tractions');
  assert.equal(ids[0], 'tractions');
});
test('séries et côtés', () => {
  assert.equal(G.setsFor('pompes'), 3);
  assert.equal(G.setsFor('lateral'), 4);
  assert.deepEqual([1, 2, 3, 4].map(n => G.side('lateral', n)), ['gauche', 'droit', 'gauche', 'droit']);
  assert.equal(G.side('planche', 1), '');
});
test('conseil de lest : dernière séance seulement, 3 séries au seuil', () => {
  assert.equal(G.tip('pompes', [e('pompes', 2, [20, 20, 21])]), true);
  assert.equal(G.tip('pompes', [e('pompes', 2, [20, 20, 19])]), false);
  assert.equal(G.tip('pompes', [e('pompes', 2, [30, 30])]), false);
  assert.equal(G.tip('pompes', [e('pompes', 2, [5]), e('pompes', 1, [30, 30, 30])]), false);
  assert.equal(G.tip('superman', [e('superman', 1, [99, 99, 99])]), false);
  assert.equal(G.tip('pompes', []), false);
});
test('reprise : 1 h, état abîmé ignoré', () => {
  const s = { ids: G.compose([]), i: 1, at: 1000, startedAt: 500 };
  assert.deepEqual(plain(G.resumable(s, 1000 + G.GAP - 1)).done, []);
  assert.equal(G.resumable(s, 1000 + G.GAP), null);
  for (const bad of [null, 'x', {}, { ...s, i: 4 }, { ...s, i: -1 }, { ...s, ids: ['pompes', 'pompes', 'squats', 'planche'] }, { ...s, ids: ['tractions'] }, { ...s, at: 'hier' }]) {
    assert.equal(G.clean(bad), null, JSON.stringify(bad));
  }
});
