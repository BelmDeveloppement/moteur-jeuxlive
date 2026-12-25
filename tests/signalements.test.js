const test = require('node:test');
const assert = require('node:assert');
const S = require('../moteur/signalements.js');
const R = require('../moteur/rappel.js');

test('signalement joueur : statut « à approuver » et limites de longueur', () => {
  const r = S.signalementJoueur({ id: 'x'.repeat(30), pid: 'p1', n: 'Léa', qid: 'Q12', page: 3, type: 'Autre', txt: 'a'.repeat(600), ts: 1 });
  assert.strictEqual(r.st, 'à approuver');
  assert.strictEqual(r.from, 'joueur');
  assert.strictEqual(r.id.length, 20);
  assert.strictEqual(r.txt.length, 500);
});

test('pas de doublon à la réception d\'un même signalement', () => {
  const r = S.signalementJoueur({ id: 'a1', pid: 'p1', n: 'Léa', txt: 't', ts: 1 });
  let l = S.ajouterSignalement([], r);
  l = S.ajouterSignalement(l, r);
  assert.strictEqual(l.length, 1);
});

test('changement de statut : seuls les trois statuts sont acceptés', () => {
  const l = S.ajouterSignalement([], S.signalementJoueur({ id: 'a1', txt: 't', ts: 1 }));
  assert.strictEqual(S.changerStatut(l, 'a1', 'approuvé')[0].st, 'approuvé');
  assert.strictEqual(S.changerStatut(l, 'a1', 'n\'importe quoi')[0].st, 'à approuver');
  assert.strictEqual(S.aApprouver(l), 1);
});

test('export CSV : points-virgules et guillemets échappés', () => {
  const l = [S.signalementJoueur({ id: 'a1', n: 'Léa', qid: 'Q12', page: 3, type: 'Autre', txt: 'Oui; "non"', ts: 1700000000000 })];
  const csv = S.lignesCsv(l, q => 'Q' + q.slice(1));
  const lignes = csv.split('\r\n');
  assert.strictEqual(lignes[0], 'Statut;Date;Auteur;Origine;Question;Page;Type;Texte');
  assert.ok(lignes[1].endsWith('"Oui; ""non"""'));
});

test('rappel : champ rap sinon énoncé, null sans Question', () => {
  assert.strictEqual(R.texteRappel(null), null);
  assert.strictEqual(R.texteRappel({ txt: 'énoncé', rap: 'rappel court' }), 'rappel court');
  assert.strictEqual(R.texteRappel({ txt: 'énoncé' }), 'énoncé');
  assert.strictEqual(R.questionCourante({ cur: { qid: 'Q5' } }, {}), 'Q5');
  assert.strictEqual(R.questionCourante(null, { lq: 'Q4' }), 'Q4');
});

test('lignesCsv : un texte commençant par = + - @ n’est jamais une formule', () => {
  const r = S.signalementJoueur({ id: 'a', n: '=1+1', pid: 'p', qid: '', page: 0, type: 'Autre', txt: '=HYPERLINK("x")', ts: 0 });
  const l = S.lignesCsv([r], q => q);
  assert.ok(l.includes("'=1+1")); assert.ok(l.includes("\"'=HYPERLINK(\"\"x\"\")\"")); assert.ok(!/;=/.test(l));
});
