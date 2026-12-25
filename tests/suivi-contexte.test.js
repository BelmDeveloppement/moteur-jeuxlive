const test = require('node:test'), assert = require('node:assert');
const S = require('../moteur/suivi.js'), C = require('../moteur/contexte.js');
const J = [{ pid: 'a', nom: 'Petit', prenom: 'Ana', pseudo: 'Panda', av: '🐼' }, { pid: 'b', nom: 'Dupont', prenom: 'Léa', pseudo: 'Lynx', av: '🦊' }, { pid: 'c', nom: 'Écart', prenom: 'Zoé', pseudo: 'Z', av: '' }];
test('suivi : ordre alphabétique, puis en attente d\'abord, avec un mot et un symbole', () => {
  const l = S.lignes(J, p => p === 'b', 'question');
  assert.deepStrictEqual(l.map(x => x.nom), ['Dupont', 'Écart', 'Petit']); assert.deepStrictEqual(S.attenteDabord(l).map(x => x.nom), ['Écart', 'Petit', 'Dupont']);
  assert.strictEqual(l[0].mention, '✓ a répondu'); assert.strictEqual(l[1].mention, '● en attente'); assert.strictEqual(S.total(l, 'question'), '1 réponse sur 3');
});
test('suivi : livrable et test final ont leurs propres mots', () => {
  assert.strictEqual(S.lignes(J, () => true, 'livrable')[0].mention, '✓ reçu'); assert.strictEqual(S.lignes(J, () => false, 'test')[0].mention, '● en cours');
  assert.strictEqual(S.total(S.lignes(J, () => true, 'livrable'), 'livrable'), '3 fichiers reçus sur 3'); assert.strictEqual(S.total([], 'test'), '0 test terminé sur 0');
});
test('suivi : l\'écran projeté ne reçoit ni pseudo, ni identifiant, ni réponse', () => {
  assert.deepStrictEqual(Object.keys(S.pourProjection(S.lignes(J, () => true, 'question'))[0]).sort(), ['av', 'mention', 'nom', 'ok', 'prenom']);
});
test('suivi : une projection ouverte après coup reçoit le dernier état, pour sa séance seulement', () => {
  const T = []; class BC { constructor(n) { this.n = n; T.push(this); } postMessage(d) { T.filter(x => x !== this && x.n === this.n && x.onmessage).forEach(x => x.onmessage({ data: d })); } close() { T.splice(T.indexOf(this), 1); } }
  const e = S.emetteur('SEANCE1', BC), r1 = [], r2 = []; e.envoyer({ type: 'question', l: [1] });
  S.recepteur('SEANCE1', m => r1.push(m), BC); S.recepteur('SEANCE2', m => r2.push(m), BC); e.envoyer({ type: 'question', l: [2] });
  assert.deepStrictEqual(r1.map(m => m.l[0]), [1, 2]); assert.strictEqual(r2.length, 0);
});
test('contexte : une fiche sans source ou sans colonne est refusée', () => {
  const c = { titre: 'T', source: 'S', colonnes: [{ titre: 'A', lignes: [['m', 'e']] }] };
  assert.ok(C.valide(c)); assert.ok(!C.valide({ ...c, source: '' })); assert.ok(!C.valide({ ...c, colonnes: [] }));
});
