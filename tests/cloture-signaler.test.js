const test = require('node:test'), assert = require('node:assert');
const C = require('../moteur/cloture-livrables.js'), S = require('../moteur/signaler.js');
const IDS = ['ex1', 'ex2', 'journal'];
test('clôture : la page de correction désigne son exercice, quelle que soit la casse', () => {
  assert.strictEqual(C.exerciceCorrige('Ex1:c', IDS), 'ex1'); assert.strictEqual(C.exerciceCorrige('ex2:c', IDS), 'ex2');
  for (const g of ['ex1', 'QJ1-1:c', 'TEST:c', 'Ex-S10:c', '', undefined]) assert.strictEqual(C.exerciceCorrige(g, IDS), '');
});
test('clôture : un fichier parti avant reste accepté, un fichier parti après est refusé', () => {
  const c = C.creer(); assert.ok(C.accepte(c, 'ex1', 5e6)); assert.ok(C.clore(c, 'ex1', 1e6)); assert.ok(C.clos(c, 'ex1'));
  assert.ok(C.accepte(c, 'ex1', 999000)); assert.ok(!C.accepte(c, 'ex1', 1e6 + 60000)); assert.ok(C.accepte(c, 'ex2', 5e6));
});
test('clôture : la tour rouvre ; seule une nouvelle correction, plus récente, clôt encore', () => {
  const c = C.creer(); C.clore(c, 'ex1', 1000); assert.ok(!C.clore(c, 'ex1', 2000)); assert.ok(C.rouvrir(c, 'ex1', 3000)); assert.ok(C.accepte(c, 'ex1', 9e9));
  assert.ok(!C.rouvrir(c, 'ex1', 3500)); assert.ok(!C.clore(c, 'ex1', 2500)); assert.ok(C.clore(c, 'ex1', 4000)); assert.deepStrictEqual(C.publier(c), { ex1: 'clos' });
});
test('clôture : chez le joueur, la correction ferme aussitôt, sauf si la tour a rouvert', () => {
  assert.ok(C.closChezJoueur(undefined, 'ex1', true)); assert.ok(!C.closChezJoueur(undefined, 'ex1', false));
  assert.ok(C.closChezJoueur({ ex1: 'clos' }, 'ex1', false)); assert.ok(!C.closChezJoueur({ ex1: 'rouvert' }, 'ex1', true));
});
test('signaler : le bouton de revue rappelle le nombre à approuver', () => { assert.strictEqual(S.libelleRevue(3), 'Revue du backlog (3)'); assert.strictEqual(S.libelleRevue(), 'Revue du backlog (0)'); });
