const test = require('node:test');
const assert = require('node:assert');
const X = require('../moteur/export.js');
const T = { synthese: [['Ada', '', '', 40, 6, 4, 22.7, '✓ réussi', 8, 13.3, '✓ terminé', '']], detail: [], classementL: [[1, 'Ada', 8, 100]], signaux: [] };

test('pas d’export sans clé de la tour', async () => {
  assert.strictEqual(X.exportPossible(null, null), X.MSG_CLE);
  assert.strictEqual(X.exportPossible({ 1: [0] }, null), X.MSG_CLE);
  assert.strictEqual(X.exportPossible({ 1: [0] }, [{ num: 1 }]), null);
  const r1 = await X.exporterTest({ prefixe: '26', t: T, cle: null, banque: null, date: '2026-12-15' });
  assert.strictEqual(r1.erreur, X.MSG_CLE);
  assert.strictEqual(r1.zip, undefined);
  const r2 = await X.exporterSynthese({ prefixe: '26', t: T, cle: null, banque: null, date: '2026-12-15' });
  assert.strictEqual(r2.erreur, X.MSG_CLE);
  assert.strictEqual(r2.xlsx, undefined);
});

test('avec clé : ZIP nommé numéro-date, quatre classeurs préfixés', async () => {
  const r = await X.exporterTest({ prefixe: '26', t: T, cle: { 1: [0] }, banque: [{ num: 1 }], date: '2026-12-15' });
  assert.strictEqual(r.nom, '26-2026-12-15.zip');
  const bytes = r.zip;
  const txt = Buffer.from(bytes).toString('latin1');
  for (const n of ['26_Test-final_Synthese_classe.xlsx', '26_Test-final_Detail.xlsx', '26_Classement_seance.xlsx', '26_Signalements.xlsx']) assert.ok(txt.includes(n), n);
});

test('synthèse seule : refusée sans clé, nommée avec le numéro avec clé', async () => {
  const r = await X.exporterSynthese({ prefixe: '26', t: T, cle: { 1: [0] }, banque: [{ num: 1 }], date: '2026-12-15' });
  assert.strictEqual(r.nom, '26_resultats_2026-12-15.xlsx');
  assert.ok(r.xlsx instanceof Uint8Array && r.xlsx.length > 100);
});
