const test = require('node:test'), assert = require('node:assert');
const A = require('../moteur/alleger-docx.js');
const te = new TextEncoder(), td = new TextDecoder();
const doc = () => A.ecrireZip([
  { nom: '[Content_Types].xml', data: te.encode('<Types><Default Extension="png" ContentType="image/png"/></Types>') },
  { nom: 'word/document.xml', data: te.encode('<w:document>texte</w:document>') },
  { nom: 'word/_rels/document.xml.rels', data: te.encode('<R Target="media/image1.png"/><R Target="media/image2.emf"/>') },
  { nom: 'word/media/image1.png', data: crypto.getRandomValues(new Uint8Array(50000)) },
  { nom: 'word/media/image2.emf', data: new Uint8Array([1, 2, 3]) }]);
test('les images sont allégées, les liens et les types suivent, le texte ne change pas', async () => {
  const r = await A.alleger(await doc(), async () => ({ octets: new Uint8Array(100), ext: 'jpg' }));
  assert.strictEqual(r.images, 1); assert.ok(r.apres < r.avant);
  const z = Object.fromEntries((await A.lireZip(r.octets)).map(f => [f.nom, f.data]));
  assert.ok(z['word/media/image1_png.jpg']); assert.ok(z['word/media/image2.emf']);
  assert.match(td.decode(z['word/_rels/document.xml.rels']), /media\/image1_png\.jpg"/);
  assert.match(td.decode(z['[Content_Types].xml']), /Extension="jpg"/);
  assert.strictEqual(td.decode(z['word/document.xml']), '<w:document>texte</w:document>');
});
test('sans gain, le fichier d’origine est gardé ; un fichier qui n’est pas un Word est refusé', async () => {
  const d = await doc(), r = await A.alleger(d, async () => null);
  assert.strictEqual(r.octets, d);
  await assert.rejects(A.alleger(await A.ecrireZip([{ nom: 'a.txt', data: te.encode('a') }]), async () => null), /Word/);
});
