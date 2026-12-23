/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
const test = require('node:test'), assert = require('node:assert');
const E = require('../moteur/enveloppe.js'), C = require('../moteur/chiffrement.js');
let K, bloc, pub, prive;
test('clés : seul le bon code ouvre la tour', async () => {
  K = await E.genererCles(); bloc = await E.verrouiller('bon-code', K.prive);
  assert.equal(bloc.it, 600000);
  assert.ok(!JSON.stringify(bloc).includes(K.prive.enc.d.slice(0, 20)));
  pub = await E.clesPubliques(K.pub); prive = await E.clesPrivees('bon-code', bloc, C.dechiffrer);
  await assert.rejects(E.clesPrivees('mauvais', bloc, C.dechiffrer));
});
test('message scellé : lisible par la tour seule, altération détectée', async () => {
  const e = await E.sceller(pub, { nom: 'Élève', id: 'ex2' });
  assert.ok(!JSON.stringify(e).includes('Élève'));
  assert.deepEqual(await E.desceller(prive, e), { nom: 'Élève', id: 'ex2' });
  const faux = Object.assign({}, e, { ct: E.b64(E.oct(e.ct).map((x, i) => i ? x : x ^ 1)) });
  assert.equal(await E.desceller(prive, faux), null);
  const autre = await E.clesPrivees('x', await E.verrouiller('x', (await E.genererCles()).prive), C.dechiffrer);
  assert.equal(await E.desceller(autre, e), null);
});
test('fichier de 300 Ko : aller-retour intact', async () => {
  const o = new Uint8Array(300 * 1024).map((_, i) => i % 251);
  assert.deepEqual(await E.dechiffrerOctets(await E.chiffrer(o)), o);
});
test('ordre de la tour : signature vérifiée, imitation refusée', async () => {
  const o = await E.signer(prive, { k: 'reset', ts: 5 });
  assert.deepEqual(await E.verifier(pub, o), { k: 'reset', ts: 5 });
  assert.equal(await E.verifier(pub, { m: o.m.replace('5', '6'), s: o.s }), null);
  assert.equal(await E.verifier(pub, { k: 'reset' }), null);
});
