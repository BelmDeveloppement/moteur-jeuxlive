const test = require('node:test');
const assert = require('node:assert');
const L = require('../moteur/livrables.js');

const liv = L.declarer([{ id: 'ex2', exercice: 2, titre: 'Analyse des risques', chapitre: 'Chapitre 2', item: 'Processus d\'analyse des risques', competence: 'C15', modeleUrl: 'x.docx', nomFichier: '29-modele-exercice-2.docx' }]);

test('livrable : statut initial non téléchargé', () => {
  const s = new Map();
  assert.strictEqual(L.statut(s, 'p1', 'ex2'), L.STATUT.NON_TELECHARGE);
});

test('livrable : téléchargé puis reçu', () => {
  const s = new Map();
  L.telechargement(s, 'p1', 'ex2');
  assert.strictEqual(L.statut(s, 'p1', 'ex2'), L.STATUT.TELECHARGE);
  assert.ok(L.envoyer(s, 'p1', 'ex2', { nom: 'Dupont', prenom: 'Léa', nomFichier: 'a.docx', contenu: 'base64', date: '2026-12-20T11:50' }).ok);
  assert.strictEqual(L.statut(s, 'p1', 'ex2'), L.STATUT.RECU);
});

test('livrable : en-tête incomplet refusé', () => {
  const s = new Map();
  const r = L.envoyer(s, 'p1', 'ex2', { nom: 'Dupont', prenom: '  ', nomFichier: 'a.docx', contenu: 'x' });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(L.statut(s, 'p1', 'ex2'), L.STATUT.NON_TELECHARGE);
});

test('livrable : envoi définitif, un second envoi est refusé', () => {
  const s = new Map();
  const envoi = { nom: 'Dupont', prenom: 'Léa', nomFichier: 'a.docx', contenu: 'x', date: 'd' };
  assert.ok(L.envoyer(s, 'p1', 'ex2', envoi).ok);
  const r2 = L.envoyer(s, 'p1', 'ex2', Object.assign({}, envoi, { nomFichier: 'b.docx' }));
  assert.strictEqual(r2.ok, false);
  assert.strictEqual(s.get('p1').ex2.nomFichier, 'a.docx');
});

test('livrable : suivi TDC une ligne par joueur et par livrable', () => {
  const s = new Map();
  L.telechargement(s, 'p1', 'ex2');
  const lignes = L.tableauSuivi([{ pid: 'p1', pseudo: 'Ada' }, { pid: 'p2', pseudo: 'Bob' }], s, liv);
  assert.strictEqual(lignes.length, 2);
  assert.strictEqual(lignes[0].statut, L.STATUT.TELECHARGE);
  assert.strictEqual(lignes[1].statut, L.STATUT.NON_TELECHARGE);
});

test('note livrable : trois critères sur 15 ramenés sur 20', () => {
  assert.strictEqual(L.noteLivrable([5, 5, 5]), 20);
  assert.strictEqual(L.noteLivrable([3, 2, 0]), 6.7);
  assert.strictEqual(L.noteLivrable([0, 0, 0]), 0);
});

test('note livrable : valeur hors échelle ou critère manquant refusé', () => {
  assert.strictEqual(L.noteLivrable([5, 4, 5]), null);
  assert.strictEqual(L.noteLivrable([5, 5]), null);
});

test('note au fil de l\'eau : moyenne à égalité des Questions et des livrables notés', () => {
  assert.strictEqual(L.noteFilEau(12, [16]), 14);
  assert.strictEqual(L.noteFilEau(12, [16, 8]), 12);   // moyenne des livrables : 12 ; (12 + 12) / 2
});

test('note au fil de l\'eau : sans livrable noté, la note reste celle des Questions', () => {
  assert.strictEqual(L.noteFilEau(12, []), 12);
  assert.strictEqual(L.noteFilEau(12, undefined), 12);
});

test('réception : nom de fichier normalisé (nom, prénom, jeu, livrable, date)', () => {
  const n = L.nomFichierEnvoi({ nom: 'de la Fontaine', prenom: 'Élodie-Marie', jeu: '28', livrable: 'j28-ex1', date: '2026-12-23T10:00:00', nomOriginal: 'Mon Fichier FINAL.DOCX' });
  assert.strictEqual(n, 'DE-LA-FONTAINE_Elodie-Marie_jeu28_ex1_2026-12-23.docx');
});
test('réception : nom ou prénom manquant, pas de nom de fichier', () => {
  assert.strictEqual(L.nomFichierEnvoi({ nom: 'Dupont', prenom: ' ', jeu: '28', livrable: 'j28-ex1' }), null);
});
test('réception : caractères dangereux supprimés, extension inconnue = bin', () => {
  const n = L.nomFichierEnvoi({ nom: '../Dupont', prenom: 'Léa;rm', jeu: '31', livrable: 'ex 2', date: '2026-01-05T08:00:00', nomOriginal: 'sans-extension' });
  assert.ok(/^DUPONT_Lea-rm_jeu31_ex-2_2026-01-05\.bin$/.test(n), n);
});
test('réception : liste de tous les joueurs avec statut reçu / non reçu et bilan', () => {
  const s = new Map();
  L.envoyer(s, 'p1', 'ex2', { nom: 'Dupont', prenom: 'Léa', nomFichier: 'DUPONT_Lea_jeu29_ex2_2026-12-23.docx', contenu: 'x', date: '2026-12-23T10:00:00' });
  const l = L.suiviReception([{ pid: 'p1', pseudo: 'lea' }, { pid: 'p2', pseudo: 'tom' }], s, liv);
  assert.deepStrictEqual(l.map(x => x.reception), ['✓ reçu', '✗ non reçu']);
  assert.strictEqual(l[0].nomFichier, 'DUPONT_Lea_jeu29_ex2_2026-12-23.docx');
  assert.strictEqual(l[1].nomFichier, '');
  assert.deepStrictEqual(L.bilanReception(l).map(b => [b.recus, b.attendus]), [[1, 2]]);
});

test('transport : découpage en morceaux de 1 500 caractères, réassemblage dans le désordre', () => {
  const contenu = 'A'.repeat(1499) + 'B'.repeat(1501) + 'C'.repeat(1200);     // 4 200 caractères
  const morceaux = L.decouper(contenu, 1500);
  assert.strictEqual(morceaux.length, 3);
  const r = L.reassembleur();
  const ordre = [2, 0, 1];
  let fini = null;
  ordre.forEach(i => { fini = r.recevoir({ n: 3, i, d: morceaux[i] }); });
  assert.strictEqual(fini, contenu);
});

test('transport : doublons ignorés, fichier incomplet non assemblé', () => {
  const r = L.reassembleur();
  assert.strictEqual(r.recevoir({ n: 2, i: 0, d: 'xx' }), null);
  assert.strictEqual(r.recevoir({ n: 2, i: 0, d: 'xx' }), null);       // doublon
  assert.deepStrictEqual(r.manquants(), [1]);
  assert.strictEqual(r.recevoir({ n: 2, i: 1, d: 'yy' }), 'xxyy');
});

test('transport : un fichier de 100 Ko est découpé en 1 500 caractères et tient dans un message ntfy (4 Ko)', () => {
  const base64 = 'Q'.repeat(Math.ceil(100 * 1024 * 4 / 3));                  // 100 Ko encodés en base64
  const morceaux = L.decouper(base64, 1500);
  assert.ok(morceaux.every(m => m.length <= 1500));
  assert.strictEqual(morceaux.join(''), base64);
  assert.ok(morceaux.length > 90);
});
