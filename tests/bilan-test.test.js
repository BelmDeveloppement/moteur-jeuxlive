const test = require('node:test');
const assert = require('node:assert');
const B = require('../moteur/bilan-test.js');
const T = require('../moteur/test-final.js');
const fs = require('fs');

const etat = () => ({ joueurs: new Map(), valides: new Map(), enCours: new Map(), enAttente: new Map() });
const J = { k: 'J', n: 'Ada', nom: 'Lovelace', prenom: 'Ada', av: '🦊' };

test('une réponse reçue avant l’inscription est gardée puis rattachée', () => {
  const e = etat();
  assert.ok(B.appliquer(e, { k: 'V', rep: { 1: 0 } }, 'p1'));
  assert.strictEqual(e.valides.size, 0);
  assert.ok(B.appliquer(e, J, 'p1'));
  assert.deepStrictEqual(e.valides.get('p1'), { 1: 0 });
});

test('réponses en cours : gardées à chaque envoi, puis remplacées par la validation', () => {
  const e = etat();
  B.appliquer(e, J, 'p1');
  B.appliquer(e, { k: 'E', rep: { 1: 2 } }, 'p1');
  B.appliquer(e, { k: 'E', rep: { 1: 2, 2: 'nsp' } }, 'p1');
  assert.deepStrictEqual(e.enCours.get('p1'), { 1: 2, 2: 'nsp' });
  B.appliquer(e, { k: 'V', rep: { 1: 2, 2: 'nsp', 3: 1 } }, 'p1');
  assert.strictEqual(e.enCours.has('p1'), false);
  assert.strictEqual(B.appliquer(e, { k: 'E', rep: { 1: 0 } }, 'p1'), false);
});

test('validation définitive : une seule fois', () => {
  const e = etat();
  B.appliquer(e, J, 'p1');
  B.appliquer(e, { k: 'V', rep: { 1: 0 } }, 'p1');
  assert.strictEqual(B.appliquer(e, { k: 'V', rep: { 1: 3 } }, 'p1'), false);
  assert.deepStrictEqual(e.valides.get('p1'), { 1: 0 });
});

test('réponses invalides filtrées', () => {
  assert.deepStrictEqual(B.nettoyer({ 1: 0, 2: 9, x: 1, 3: 'nsp', 4: 'triche' }), { 1: 0, 3: 'nsp' });
  assert.strictEqual(B.nettoyer('n’importe quoi'), null);
});

test('correction : une question sans clé est signalée, pas ignorée', () => {
  const b = JSON.parse(fs.readFileSync(__dirname + '/../../26-cnam-systemes-information/publication/banque-joueur.json', 'utf8'));
  const banque = b.q.map(x => ({ num: x[0], theme: x[1], niveau: x[2], enonce: x[3], propositions: x[4] }));
  const tirage = T.choixEtudiant(T.tirer(banque, 'JEU26T7K9'), 'JEU26T7K9|p1');
  const cle = {};
  for (const c of tirage) cle[String(c.num)] = [0, ''];
  const absente = tirage[0].num;
  delete cle[String(absente)];
  const rep = { [tirage[1].num]: 0 };
  const res = B.corrigerEtudiant({ rep, statut: 'en cours', tirage, cle, banque });
  assert.strictEqual(res.r, null);
  assert.strictEqual(res.erreurs.length, 1);
  assert.strictEqual(res.lignes.length, 49);
  const ok = B.corrigerEtudiant({ rep, statut: 'terminé', tirage, cle: Object.assign(cle, { [absente]: [1, ''] }), banque });
  assert.ok(ok.r && ok.lignes.length === 50 && ok.erreurs.length === 0);
});
