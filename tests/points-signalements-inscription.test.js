const test = require('node:test');
const assert = require('node:assert');
const P = require('../moteur/points-cours.js');
const S = require('../moteur/signalements.js');
const B = require('../moteur/bilan-test.js');

test('points de cours : une bonne réponse = un point ; note sur 20 selon les Questions posées', () => {
  const rep = new Map([['p1', { 1: 0, 2: 1 }], ['p2', { 1: 1 }]]);
  const cle = { 1: { b: 'A' }, 2: { b: 'C' } };
  assert.strictEqual(P.pointsCours(rep, cle, 'p1'), 1);
  assert.strictEqual(P.nbQuestionsCours(rep), 2);
  assert.strictEqual(P.noteFilEau(rep, cle, 'p1'), 10);
  assert.strictEqual(P.noteFilEau(new Map(), cle, 'p9'), 0);
});

test('classement de cours : rang et progression', () => {
  const rep = new Map([['p1', { 1: 0 }], ['p2', { 1: 0 }]]);
  const cle = { 1: { b: 'A' } };
  const liste = P.classementCours([{ pid: 'p1', n: 'Ada', av: '🦊' }, { pid: 'p2', n: 'Bob', av: '🐸' }], rep, cle);
  assert.strictEqual(liste.length, 2);
  assert.strictEqual(liste[0].pts, 1);
});

test('file hors ligne : envoi, ce qui échoue reste gardé', async () => {
  const store = new Map();
  const st = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, v) };
  S.ecrireFile(st, 'f', [{ id: 'a' }, { id: 'b' }]);
  const reste = await S.envoyerFile(st, 'f', async rec => rec.id === 'a');
  assert.deepStrictEqual(reste, [{ id: 'b' }]);
  assert.deepStrictEqual(S.lireFile(st, 'f'), [{ id: 'b' }]);
});

test('inscription : pseudo, nom et prénom obligatoires, champs nettoyés', () => {
  assert.match(B.preparerInscription('p1', { pseudo: '', nom: 'a', prenom: 'b' }).erreur, /pseudo/);
  assert.match(B.preparerInscription('p1', { pseudo: 'Ada', nom: '', prenom: 'b' }).erreur, /nom/);
  const m = B.preparerInscription('p1', { pseudo: '  Ada  ', nom: 'Lovelace', prenom: 'Ada', av: '🦊' }).message;
  assert.deepStrictEqual(m, { k: 'J', pid: 'p1', n: 'Ada', av: '🦊', nom: 'Lovelace', prenom: 'Ada' });
});

test('inscription : équipe (règle 13) optionnelle, absente en mode individuel', () => {
  const sansEquipe = B.preparerInscription('p1', { pseudo: 'Ada', nom: 'Lovelace', prenom: 'Ada' }).message;
  assert.ok(!('equipe' in sansEquipe));
  const avecEquipe = B.preparerInscription('p1', { pseudo: 'Ada', nom: 'Lovelace', prenom: 'Ada', equipe: 'bleu' }).message;
  assert.equal(avecEquipe.equipe, 'bleu');
});
