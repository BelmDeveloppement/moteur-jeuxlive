const test = require('node:test');
const assert = require('node:assert');
const L = require('../moteur/libelles.js');
const C = require('../moteur/classement.js');

test('code de séance : au moins 6 caractères alphanumériques (règle 40)', () => {
  assert.strictEqual(L.codeSeanceValide('ABC123'), true);
  assert.strictEqual(L.codeSeanceValide('ABC12'), false);
  assert.strictEqual(L.codeSeanceValide('AB-1234'), false);
  assert.strictEqual(L.codeSeanceValide(undefined), false);
});

test('libellés : QR étiqueté secours téléphone, lien PC en premier (règle 8)', () => {
  assert.strictEqual(L.LIBELLE_QR, 'secours téléphone');
  assert.match(L.LIBELLE_LIEN_PC, /en premier/);
  assert.strictEqual(L.indicateurRelais('WebSocket'), 'relais connecté (WebSocket)');
  assert.strictEqual(L.indicateurRelais('ntfy'), 'relais de secours (ntfy)');
  assert.strictEqual(L.indicateurRelais(''), 'relais non connecté');
});

test('avatars : seuls les libres sont proposés', () => {
  const libres = C.avatarsLibres(['Renard', 'Lynx']);
  assert.ok(!libres.includes('Renard'));
  assert.ok(!libres.includes('Lynx'));
  assert.strictEqual(libres.length, C.AVATARS.length - 2);
});

test('joueur qui change d\'appareil : compté une seule fois, meilleur score gardé', () => {
  const liste = C.unJoueurParIdentifiant([
    { pid: 'p1', n: 'Ana', pts: 3 },
    { pid: 'p1', n: 'Ana', pts: 5 },
    { pid: 'p2', n: 'Bo', pts: 1 }
  ]);
  assert.strictEqual(liste.length, 2);
  assert.strictEqual(liste.find(j => j.pid === 'p1').pts, 5);
});

test('classement : tri décroissant, égalités au même rang, barres en pourcentage', () => {
  const c = C.classement([
    { pid: 'a', n: 'Zoé', av: 'Lynx', pts: 4 },
    { pid: 'b', n: 'Anne', av: 'Cerf', pts: 4 },
    { pid: 'c', n: 'Marc', av: 'Loutre', pts: 2 }
  ]);
  assert.deepStrictEqual(c.map(j => j.rang), [1, 1, 3]);
  assert.strictEqual(c[0].n, 'Anne');
  assert.strictEqual(c[2].pct, 50);
  assert.strictEqual(c[2].barre, '■■■■■□□□□□');
  assert.strictEqual(c[0].texte, '1. Anne · 4 pts');
});

test('classement vide et score nul', () => {
  assert.deepStrictEqual(C.classement([]), []);
  const c = C.classement([{ pid: 'x', n: 'X', pts: 0 }]);
  assert.strictEqual(c[0].pct, 0);
  assert.strictEqual(c[0].texte, '1. X · 0 pt');
});

test('question à plusieurs réponses : un point par réponse exacte', () => {
  assert.strictEqual(C.pointsQuestionMultiple(['a', 'c', 'd'], ['a', 'c']), 2);
  assert.strictEqual(C.pointsQuestionMultiple(['b'], ['a', 'c']), 0);
});

test('progression : part de bonnes réponses sur le total du test (pas le meilleur joueur)', () => {
  const c = C.classement([{ pid: 'a', n: 'Seul', pts: 1 }], 50);
  assert.strictEqual(c[0].pct, 2);
  assert.strictEqual(c[0].barre, '□□□□□□□□□□');
  const d = C.classement([{ pid: 'a', n: 'A', pts: 25 }, { pid: 'b', n: 'B', pts: 50 }], 50);
  assert.deepStrictEqual(d.map(j => j.pct), [100, 50]);
});
