const test = require('node:test');
const assert = require('node:assert');
const V = require('../moteur/voyant.js');
const A = require('../moteur/apercu.js');

test('voyant : WebSocket = OK, ntfy = secours, autre = coupée', () => {
  assert.strictEqual(V.etatVoyant('WebSocket'), 'ok');
  assert.strictEqual(V.etatVoyant('ntfy'), 'secours');
  assert.strictEqual(V.etatVoyant('reconnexion'), 'coupee');
  assert.strictEqual(V.etatVoyant(undefined), 'coupee');
});

test('voyant : chaque état porte un symbole et un mot (règle 9)', () => {
  assert.strictEqual(V.libelleVoyant('ok'), '● OK');
  assert.strictEqual(V.libelleVoyant('secours'), '▲ SECOURS (ntfy)');
  assert.strictEqual(V.libelleVoyant('coupee'), '■ COUPÉE');
});

test('compteur de signal : secondes puis minutes, et message sans signal', () => {
  assert.strictEqual(V.ageSignal(0, 5000), 'aucun signal PowerPoint reçu');
  assert.strictEqual(V.ageSignal(1000, 31000), 'dernier signal il y a 30 s');
  assert.strictEqual(V.ageSignal(0 + 1000, 1000 + 180000), 'dernier signal il y a 3 min');
  assert.strictEqual(V.texteSynchro(4, 12, 1000, 11000), 'page 4 / 12 · dernier signal il y a 10 s');
  assert.strictEqual(V.texteSynchro(0, 12, 0, 0), 'aucune page reçue · aucun signal PowerPoint reçu');
});

test('resynchronisation : réabonnement sur WebSocket, réouverture sinon', () => {
  assert.strictEqual(V.actionResync(true), 'reabonner');
  assert.strictEqual(V.actionResync(false), 'rouvrir');
});

test('aperçu : marqueur lu dans le fragment, jamais d\'envoi au relais', () => {
  assert.strictEqual(A.urlApercu('#seance=ABC123'), '#seance=ABC123&apercu=1');
  assert.strictEqual(A.estApercu('#seance=ABC123&apercu=1'), true);
  assert.strictEqual(A.estApercu('#seance=ABC123&apercu=10'), false);
  assert.strictEqual(A.estApercu(''), false);
  assert.strictEqual(A.peutEnvoyer(true), false);
  assert.strictEqual(A.peutEnvoyer(false), true);
  assert.strictEqual(A.joueurApercu().pid, 'apercu');
  assert.strictEqual(A.BANDEAU, 'Aperçu joueur · non compté');
});
