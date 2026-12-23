const test = require('node:test');
const assert = require('node:assert');
const PC = require('../moteur/points-cours.js');

test('points cours : une seule bonne réponse (règle 26)', () => {
  const rep = new Map([['p1', { '1': 1, '2': 0 }]]);
  const cle = { '1': { b: 'B' }, '2': { b: 'A' } };
  assert.strictEqual(PC.pointsCours(rep, cle, 'p1'), 2);
});

test('points cours : plusieurs réponses, un point par réponse exacte (règle 26)', () => {
  const rep = new Map([['p1', { '5': [0, 2] }]]);   // coché A et C
  const cle = { '5': { bs: ['A', 'C', 'D'] } };       // bonnes : A, C, D
  assert.strictEqual(PC.pointsCours(rep, cle, 'p1'), 2);
});

test('points cours : mélange de questions à une et plusieurs réponses', () => {
  const rep = new Map([['p1', { '1': 1, '5': [0, 1, 2] }]]);   // Q1 : B (bonne) ; Q5 : A, B, C cochées
  const cle = { '1': { b: 'B' }, '5': { bs: ['A', 'C'] } };     // Q5 : seules A et C sont exactes
  assert.strictEqual(PC.pointsCours(rep, cle, 'p1'), 1 + 2);
});

test('nombre de Questions de cours posées : questions distinctes, toutes réponses confondues', () => {
  const rep = new Map([['p1', { '1': 0 }], ['p2', { '1': 1, '2': 0 }]]);
  assert.strictEqual(PC.nbQuestionsCours(rep), 2);
});

test('points maximaux : 1 pour une seule réponse, nombre de lettres pour plusieurs réponses', () => {
  const rep = new Map([['p1', { '1': 0, '5': [0] }]]);
  const cle = { '1': { b: 'A' }, '5': { bs: ['A', 'C', 'D'] } };
  assert.strictEqual(PC.maxPointsCours(rep, cle), 1 + 3);
});

test('note au fil de l’eau : ramenée sur le total atteignable, pas sur le nombre de questions', () => {
  // Une seule Question à plusieurs réponses (3 exactes) posée ; le joueur en coche 2 sur 3.
  const rep = new Map([['p1', { '5': [0, 1] }]]);
  const cle = { '5': { bs: ['A', 'B', 'C'] } };
  assert.strictEqual(PC.noteFilEau(rep, cle, 'p1'), Math.round(20 * 2 / 3 * 10) / 10);
});

test('note au fil de l’eau : comportement inchangé pour des questions à une seule réponse', () => {
  const rep = new Map([['p1', { '1': 1, '2': 0 }]]);   // 1 bonne sur 2
  const cle = { '1': { b: 'B' }, '2': { b: 'B' } };
  assert.strictEqual(PC.noteFilEau(rep, cle, 'p1'), 10);
});

test('classement cours : points calculés et classement trié', () => {
  const rep = new Map([['p1', { '1': 0 }], ['p2', { '1': 1 }]]);
  const cle = { '1': { b: 'A' } };
  const liste = PC.classementCours([{ pid: 'p1', n: 'Ana', av: '🦊' }, { pid: 'p2', n: 'Bo', av: '🐼' }], rep, cle);
  assert.strictEqual(liste.find(j => j.pid === 'p1').pts, 1);
  assert.strictEqual(liste.find(j => j.pid === 'p2').pts, 0);
});

// Cinq propositions (A à E) : une Question à plusieurs réponses peut avoir E parmi les bonnes (règle 26).
test('Question à cinq propositions : un point par réponse exacte, E comprise', () => {
  const PC = require('../moteur/points-cours.js');
  assert.strictEqual(PC.pointsQuestion({ bs: ['A', 'C', 'E'] }, [0, 2, 4]), 3);
  assert.strictEqual(PC.pointsQuestion({ bs: ['A', 'C', 'E'] }, [0, 4]), 2);
  assert.strictEqual(PC.pointsQuestion({ b: 'E' }, 4), 1);
});
