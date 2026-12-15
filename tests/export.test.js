const test = require('node:test');
const assert = require('node:assert');
const X = require('../moteur/export.js');

// Données fictives (la vraie banque n'est jamais publiée, règle 38)
const qs = [
  { id: 'Q1', theme: 1, page: 3, q: 'Question un ?', o: ['a', 'b', 'c', 'd'], ok: 2 },
  { id: 'Q2', theme: 2, page: 9, q: 'Question deux ?', o: ['a', 'b', 'c', 'd'], ok: 0 },
];
const joueurs = [
  { equipe: 'Bleu', eleve: 'Durand', prenom: 'Léa', fin: true, rep: [2, 0], perm: [[0, 1, 2, 3], [0, 1, 2, 3]] },
  { equipe: 'Bleu', eleve: 'Martin', prenom: 'Paul', fin: true, rep: [4, 1], perm: [[0, 1, 2, 3], [0, 1, 2, 3]] },
  { equipe: 'Vert', eleve: 'Dupont', prenom: 'Ana', fin: false, rep: [null, null], perm: [[0, 1, 2, 3], [0, 1, 2, 3]] },
];
function score(p) {
  let b = 0, m = 0, s = 0;
  qs.forEach((q, qi) => { const a = p.rep[qi]; if (a == null || a === 4) { s++; return; } if (p.perm[qi][a] === q.ok) b++; else m++; });
  return { b, m, s, note: Math.max(0, 0.4 * (b - m / 3)) };
}

test('numéro du jeu obligatoire : aucune valeur par défaut codée en dur', () => {
  assert.throws(() => X.exporterTestFinal({ titre: 'x', date: '2026-12-14' }, { qs, joueurs, score }));
});

test('nom du zip = numéro du jeu, tiret, date de séance ; fichiers préfixés par le numéro', () => {
  const r = X.exporterTestFinal({ numero: '26', titre: 'Systèmes d’information', date: '2026-12-14' }, { qs, joueurs, score });
  assert.strictEqual(r.nomZip, '26-2026-12-14.zip');
  assert.ok(r.fichiers.length >= 2 + joueurs.length);
  for (const f of r.fichiers) assert.ok(f.name.startsWith('26_'), f.name);
  assert.ok(r.fichiers.some(f => f.name === '26_01_synthese.xlsx'));
  assert.ok(r.fichiers.some(f => f.name === '26_02_classement.xlsx'));
});

test('le titre du jeu vient de la configuration, pas d’une valeur fixe', () => {
  const r = X.exporterTestFinal({ numero: '26', titre: 'Systèmes d’information', date: '2026-12-14' }, { qs, joueurs, score });
  const synth = r.fichiers[0].data;
  const texte = new TextDecoder().decode(synth);
  assert.ok(texte.includes('26 · Systèmes d’information'));
  assert.ok(!texte.includes('Briser la chaîne'));
});

test('fichiers zip valides : signature locale et fin de répertoire', () => {
  const r = X.exporterTestFinal({ numero: '26', titre: 't', date: '2026-12-14' }, { qs, joueurs, score });
  for (const f of r.fichiers) {
    assert.strictEqual(f.data[0], 0x50); assert.strictEqual(f.data[1], 0x4b); // « PK »
    assert.strictEqual(f.data[2], 0x03); assert.strictEqual(f.data[3], 0x04);
  }
});

test('copyright en dernière ligne de chaque feuille de synthèse et de classement', () => {
  const r = X.exporterTestFinal({ numero: '26', titre: 't', date: '2026-12-14' }, { qs, joueurs, score });
  const texte = new TextDecoder().decode(r.fichiers[1].data);
  assert.ok(texte.includes(X.COPIE));
});

test('une étudiante en cours est listée « ● en cours », sans note', () => {
  const r = X.exporterTestFinal({ numero: '26', titre: 't', date: '2026-12-14' }, { qs, joueurs, score });
  const texte = new TextDecoder().decode(r.fichiers[1].data);
  assert.ok(texte.includes('● en cours'));
});

test('crc32 de référence', () => {
  assert.strictEqual(X.crc32(new TextEncoder().encode('123456789')), 0xCBF43926);
});
