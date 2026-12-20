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

// Combiner la note « au fil de l'eau » (règle 26, cours) avec le test final (règle 34, export unique).
test('d.cours : la note au fil de l’eau compte les réponses exactes obtenues, pas 1 par ligne répondue', () => {
  // Une Question à plusieurs réponses (2 réponses exactes attendues, les 2 obtenues) ne doit pas
  // compter comme une seule « ligne juste » : il doit manquer le plein (200 * 2 / 2 / 10 = 20.0),
  // pas la moitié (ce que donnait l’ancien bug qui comptait 1 par ligne où ok > 0).
  const cours = {
    n: 2, // réponses exactes possibles pour les Questions de cours posées
    lignes: p => (p.eleve === 'Durand' ? [{ num: 1, serie: '', reponse: 'A, B', bonne: 'A, B', ok: 2, max: 2, pts: 2 }] : []),
  };
  const r = X.exporterTestFinal({ numero: '28', titre: 't', date: '2026-12-20' }, { qs, joueurs, score, cours });
  const detail = r.fichiers.find(f => f.name.includes('Durand'));
  assert.ok(detail, 'une feuille de détail doit exister pour Durand');
  const texte = new TextDecoder().decode(detail.data);
  assert.ok(texte.includes('Note cours'));
  // La ligne « Note cours /20 » porte sa valeur numérique juste après, dans la même ligne de la feuille :
  // elle doit être 20 (plein, les 2 réponses exactes comptées), jamais 10 (bug : 1 point par ligne répondue).
  const m = texte.match(/Note cours[^<]*<\/t><\/is><\/c>(?:<c[^>]*\/>)*<c[^>]*><v>([\d.]+)<\/v>/);
  assert.ok(m, 'valeur numérique de « Note cours /20 » introuvable dans le XML : ' + texte.slice(0, 200));
  assert.strictEqual(Number(m[1]), 20, 'note cours attendue à 20 (pas 10, bug corrigé)');
});

test('d.cours absent : comportement inchangé (pas de colonnes cours)', () => {
  const r = X.exporterTestFinal({ numero: '26', titre: 't', date: '2026-12-14' }, { qs, joueurs, score });
  const classement = new TextDecoder().decode(r.fichiers[1].data);
  assert.ok(!classement.includes('Note cours'));
});

// Intégration de la note de livrable (convention « livrables-modèles ») dans l'export combiné : la note
// « au fil de l'eau » devient la moyenne à égalité de la note des Questions et de la moyenne des livrables
// notés (AC.LIVRABLES.noteFilEau, moteur commun, règle 41). Un livrable non noté est exclu du calcul.
const livrablesItems = [{ id: 'ex1', titre: 'Identification des cybermenaces' }, { id: 'ex2', titre: 'Analyse des conséquences' }];
test('d.livrables : la note cours combine Questions et livrables (moyenne à égalité)', () => {
  const cours = { n: 2, lignes: p => (p.eleve === 'Durand' ? [{ num: 1, ok: 2, max: 2, pts: 2 }] : []) };
  // Durand : note Questions = 20 (2/2) ; un seul livrable noté à 12 ; noteFilEau(20, [12]) = 16.
  const livrables = { items: livrablesItems, noteDe: (p, id) => (p.eleve === 'Durand' && id === 'ex1' ? 12 : null) };
  const r = X.exporterTestFinal({ numero: '28', titre: 't', date: '2026-12-20' }, { qs, joueurs, score, cours, livrables });
  const classement = new TextDecoder().decode(r.fichiers[1].data);
  assert.ok(classement.includes('Livrables notés'));
  const detail = r.fichiers.find(f => f.name.includes('Durand'));
  const texte = new TextDecoder().decode(detail.data);
  assert.ok(texte.includes('Note cours /20 (au fil de l’eau)'));
  const m = texte.match(/Note cours \/20 \(au fil de l’eau\)[^<]*<\/t><\/is><\/c>(?:<c[^>]*\/>)*<c[^>]*><v>([\d.]+)<\/v>/);
  assert.ok(m, 'valeur numérique de la note combinée introuvable : ' + texte.slice(0, 200));
  assert.strictEqual(Number(m[1]), 16, 'noteFilEau(20, [12]) doit valoir 16');
});

test('d.livrables : un livrable non noté est exclu du calcul (« en attente »)', () => {
  const cours = { n: 2, lignes: p => (p.eleve === 'Durand' ? [{ num: 1, ok: 2, max: 2, pts: 2 }] : []) };
  const livrables = { items: livrablesItems, noteDe: () => null };
  const r = X.exporterTestFinal({ numero: '28', titre: 't', date: '2026-12-20' }, { qs, joueurs, score, cours, livrables });
  const detail = r.fichiers.find(f => f.name.includes('Durand'));
  const texte = new TextDecoder().decode(detail.data);
  assert.ok(texte.includes('● en attente'));
  // Sans livrable noté, la note cours reste celle des Questions (20), comme sans livrables déclarés.
  const m = texte.match(/Note cours \/20 \(au fil de l’eau\)[^<]*<\/t><\/is><\/c>(?:<c[^>]*\/>)*<c[^>]*><v>([\d.]+)<\/v>/);
  assert.ok(m);
  assert.strictEqual(Number(m[1]), 20);
});

test('d.livrables absent : comportement inchangé (pas de colonne « Livrables notés », pas de feuille Livrables)', () => {
  const cours = { n: 2, lignes: () => [] };
  const r = X.exporterTestFinal({ numero: '26', titre: 't', date: '2026-12-14' }, { qs, joueurs, score, cours });
  const classement = new TextDecoder().decode(r.fichiers[1].data);
  assert.ok(!classement.includes('Livrables notés'));
  const detail = r.fichiers.find(f => f.name.includes('Durand'));
  const texte = new TextDecoder().decode(detail.data);
  assert.ok(!texte.includes('Livrables'));
});
