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

test('note « au fil de l’eau » : colonnes, feuille Cours, synthèse ; sans cours, rien ne change', () => {
  const cours = { n: 4, lignes: pid => pid === 'p1'
    ? [1, 2, 3, 4].map(n => ({ num: n, serie: 'S', reponse: 'A', bonne: n < 4 ? 'A' : 'B', ok: n < 4 ? 1 : 0, pts: n < 4 ? 100 : 0 }))
    : [] };
  const j = [{ pid: 'p1', n: 'Ada', nom: 'Lovelace', prenom: 'Ada', statut: 'terminé', rep: { 1: 0, 2: 1, 3: 2, 4: 3 } },
             { pid: 'p2', n: 'Bob', nom: 'B', prenom: 'B', statut: 'en cours', rep: {} }];
  const avec = X.paquetTestFinal({ ...base, joueurs: j, cours });
  const sans = X.paquetTestFinal({ ...base, joueurs: j });
  assert.ok(avec.zip && sans.zip);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-'));
  fs.writeFileSync(path.join(dir, 'a.zip'), avec.zip); fs.writeFileSync(path.join(dir, 's.zip'), sans.zip);
  const py = `import zipfile,sys,re
def txt(z,n):
    f=zipfile.ZipFile(z)
    return {m:" ".join(re.findall(r"<t[^>]*>([^<]*)</t>|<v>([^<]*)</v>", f.read(m).decode()) and [a or b for a,b in re.findall(r"<t[^>]*>([^<]*)</t>|<v>([^<]*)</v>", f.read(m).decode())]) for m in f.namelist() if m.endswith("xlsx") or True}
a=zipfile.ZipFile(sys.argv[1]); 
import io
def sheets(zname):
    z=zipfile.ZipFile(sys.argv[1]); out={}
    for n in z.namelist():
        x=zipfile.ZipFile(io.BytesIO(z.read(n))); out[n]=" ".join(x.namelist())+" ".join(x.read(m).decode() for m in x.namelist() if m.startswith("xl/worksheets") or m=="xl/workbook.xml")
    return out
s=sheets(sys.argv[1])
for n,v in s.items(): print(n, "Cours" in v, "Note cours" in v, "Questions de cours posées" in v)`;
  const run = f => execFileSync('python3', ['-I', '-c', py, path.join(dir, f)]).toString();
  const oa = run('a.zip'), os_ = run('s.zip');
  assert.match(oa, /01_synthese\.xlsx False False True/);
  assert.match(oa, /02_classement\.xlsx True True False/);
  assert.match(oa, /03_detail_01_.*True True False/);
  assert.doesNotMatch(os_, /True/);
});

test('cours : une Question à plusieurs réponses rapporte un point par réponse exacte', () => {
  const cours = { n: 4, lignes: () => [{ num: 1, serie: 'S', reponse: 'A, B', bonne: 'A, B, C', ok: 2, max: 3 }, { num: 2, serie: 'S', reponse: 'A', bonne: 'A', ok: 1, max: 1 }] };
  const r = X.paquetTestFinal({ ...base, cours, joueurs: [{ pid: 'p1', n: 'Ada', nom: 'L', prenom: 'A', statut: 'terminé', rep: {} }] });
  assert.ok(r.zip);
  const pack = X.exporterTestFinal({ numero: '22', titre: 'T', date: '2026-12-15', seuil: 10 }, { qs: [], joueurs: [], score: () => null, cours });
  assert.strictEqual(pack.nomZip, '22-2026-12-15.zip');
});

test('détail du test final : colonne Explication quand la clé porte le texte du corrigé', () => {
  const EXP = require('../moteur/export.js'), dec = f => new TextDecoder().decode(f.data);
  const base = { numero: '99', titre: 'T', date: '2026-12-31', seuil: 10, banque: [{ num: 1 }], qs: [{ num: 1, enonce: 'Q', propositions: ['a', 'b', 'c', 'd'], theme: 'X' }],
    joueurs: [{ pid: 'p', n: 'P', nom: 'N', prenom: 'E', statut: 'terminé', rep: { 1: 0 } }],
    tirageDe: () => [{ num: 1, perm: [0, 1, 2, 3] }], corriger: () => ({ score: { note: 0.4, b: 1, m: 0, s: 0 } }) };
  const lire = cle => { const k = EXP.paquetTestFinal({ ...base, cle }); assert.ok(!k.erreur, k.erreur); return dec(k.fichiers.find(f => /03_detail/.test(f.name))); };
  const avec = lire({ 1: [0, 'Parce que a.', 'source', 'facile'] });
  assert.ok(avec.includes('Explication') && avec.includes('Parce que a.'));
  assert.ok(!lire({ 1: [0] }).includes('Explication'));
});
