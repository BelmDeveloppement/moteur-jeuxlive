const test = require('node:test');
const assert = require('node:assert');
const B = require('../moteur/bilan-test.js');
const T = require('../moteur/test-final.js');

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
  const banque = Array.from({ length: 60 }, (_, i) => ({ num: i + 1, theme: 'T', niveau: i % 3, enonce: 'Question ' + (i + 1), propositions: ['a', 'b', 'c', 'd'] }));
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

test('questions neutralisées : retirées du calcul, note recalculée sur les questions restantes', () => {
  const T = require('../moteur/test-final.js'), B = require('../moteur/bilan-test.js');
  const banque = Array.from({ length: 4 }, (_, i) => ({ num: i + 1, enonce: 'Q' + (i + 1), propositions: ['a', 'b', 'c', 'd'] }));
  const cle = { 1: [0], 2: [0], 3: [0], 4: [0] };
  const tirage = banque.map(q => ({ num: q.num, perm: [0, 1, 2, 3], propositions: q.propositions, enonce: q.enonce }));
  const rep = { 1: 0, 2: 0, 3: 1, 4: 'nsp' };      // 2 bonnes, 1 mauvaise, 1 sans point
  const sans = B.corrigerEtudiant({ rep, tirage, cle, banque });
  assert.strictEqual(sans.r.bonnes, 2);
  const avec = B.corrigerEtudiant({ rep, tirage, cle, banque, neutralisees: [3] });   // la mauvaise est neutralisée
  assert.strictEqual(avec.r.mauvaises, 0);
  assert.strictEqual(avec.r.blanches, 1);
  assert.strictEqual(avec.r.note, Math.round(20 * 2 / 3 * 10) / 10);   // 20 × 2 ÷ 3 questions comptées
  assert.ok(avec.lignes.find(l => l.num === 3).neutralisee);
  assert.strictEqual(T.noter(30, 0).note, 12);                           // 50 questions : inchangé (0,4 × bonnes)
});
