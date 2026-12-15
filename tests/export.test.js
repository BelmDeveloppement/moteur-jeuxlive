const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const X = require('../moteur/export.js');

test('crc32 : valeur de référence', () => {
  assert.strictEqual(X.crc32(new TextEncoder().encode('123456789')), 0xCBF43926);
});

test('classeur : feuilles, en-têtes, notes et copyright, zip valide', () => {
  const t = {
    synthese: [['Ada', 'Lovelace', 'Ada', 40, 6, 4, 22.7, '✓ réussi', 8, 13.3, '✓ terminé', '']],
    detail: [['Ada', 'Lovelace', 'Ada', 1, 'Énoncé « test » & <x>', 'Réponse', 'Bonne', '+1', 'terminé']],
    classementL: [[1, 'Ada', 8, 100]],
    signaux: [['Ada', 'joueur', 'Autre', 'texte', 'à approuver', 'Question 3']]
  };
  const f = X.feuillesDe(t);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'exp-'));
  return X.classeur([f.synthese]).then(oct => {
    fs.writeFileSync(path.join(dir, 'a.xlsx'), oct);
    const py = `import zipfile,sys
import xml.dom.minidom as m
z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None
for n in z.namelist():
    if n.endswith('.xml') or n.endswith('.rels'): m.parseString(z.read(n))
s=z.read('xl/worksheets/sheet1.xml').decode()
assert 'Pseudo' in s and 'Remarque' in s and '© 2026 SAS BELM DEVELOPPEMENT' in s, 'contenu'
print('OK', len(z.namelist()))`;
    const out = execFileSync('python3', ['-I', '-c', py, path.join(dir, 'a.xlsx')]).toString();
    assert.match(out, /^OK/);
  });
});

test('zip multi-fichiers lisible', async () => {
  const o1 = await X.classeur([X.feuillesDe({ synthese: [], detail: [], classementL: [], signaux: [] }).synthese]);
  const zip = X.fabriquerZip([{ nom: 'un.xlsx', octets: o1 }, { nom: 'deux.txt', octets: new TextEncoder().encode('bonjour') }]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zip-'));
  fs.writeFileSync(path.join(dir, 'x.zip'), zip);
  const out = execFileSync('python3', ['-I', '-c', 'import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(z.namelist())', path.join(dir, 'x.zip')]).toString();
  assert.match(out, /un\.xlsx/);
  assert.match(out, /deux\.txt/);
});
