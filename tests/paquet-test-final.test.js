const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const X = require('../moteur/export.js');

const qs = Array.from({ length: 4 }, (_, i) => ({ num: i + 1, theme: 'T', enonce: 'Q' + (i + 1), propositions: ['a', 'b', 'c', 'd'] }));
const cle = { 1: [0], 2: [1], 3: [2], 4: [3] };
const tirageDe = () => qs.map(q => ({ num: q.num, perm: [0, 1, 2, 3], propositions: q.propositions, enonce: q.enonce }));
const corriger = j => {
  const r = { bonnes: 0, mauvaises: 0, blanches: 0 };
  qs.forEach(q => { const v = j.rep[q.num]; if (v === undefined || v === 'nsp') r.blanches++; else if (v === cle[q.num][0]) r.bonnes++; else r.mauvaises++; });
  const note = Math.max(0, Math.round(0.4 * (r.bonnes - r.mauvaises / 3) * 10) / 10);
  return { erreurs: [], score: { note, b: r.bonnes, m: r.mauvaises, s: r.blanches } };
};
const base = { numero: '26', titre: 'Test', date: '2026-12-15', seuil: 10, qs, banque: qs, cle, tirageDe, corriger };

test('sans clé : aucun paquet', () => {
  assert.strictEqual(X.paquetTestFinal({ ...base, cle: null }).erreur, X.MSG_CLE);
});

test('avec clé : ZIP « 26-date.zip » et les fichiers préfixés par le numéro', () => {
  const r = X.paquetTestFinal({ ...base, joueurs: [
    { pid: 'p1', n: 'Ada', nom: 'Lovelace', prenom: 'Ada', statut: 'terminé', rep: { 1: 0, 2: 'nsp', 3: 1, 4: 3 } },
    { pid: 'p2', n: 'Bob', nom: '', prenom: '', statut: 'en cours', rep: { 1: 2 } }] });
  assert.strictEqual(r.nomZip, '26-2026-12-15.zip');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pq-'));
  fs.writeFileSync(path.join(dir, 'x.zip'), r.zip);
  const out = execFileSync('python3', ['-I', '-c', 'import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print("\\n".join(z.namelist()))', path.join(dir, 'x.zip')]).toString();
  assert.match(out, /26_01_synthese\.xlsx/);
  assert.match(out, /26_02_classement\.xlsx/);
  assert.match(out, /26_03_detail_01_/);
  assert.match(out, /26_03_detail_02_/);
});

test('correction incomplète : aucun fichier', () => {
  const bad = { ...base, corriger: () => ({ erreurs: ['question 9 : clé absente'], score: null }) };
  const r = X.paquetTestFinal({ ...bad, joueurs: [{ pid: 'p1', n: 'Ada', nom: 'L', prenom: 'A', statut: 'terminé', rep: {} }] });
  assert.match(r.erreur, /Correction incomplète/);
  assert.strictEqual(r.zip, undefined);
});
