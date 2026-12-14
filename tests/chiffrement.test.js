const test = require('node:test');
const assert = require('node:assert');
const C = require('../moteur/chiffrement.js');

// Chiffrement de référence, avec les mêmes paramètres que tools/build_bank.py.
async function chiffrer(code, objet) {
  const sel = Buffer.from('0123456789abcdef');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const cle = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sel, iterations: 1000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, new TextEncoder().encode(JSON.stringify(objet))));
  return { salt: sel.toString('base64'), iv: Buffer.from(iv).toString('base64'), ct: Buffer.from(ct).toString('base64'), it: 1000 };
}

test('déchiffrement : le bon code rend la clé', async () => {
  const enc = await chiffrer('CODE-TEST-0001', { k: { '1': [2, 'corrigé'] } });
  const k = await C.dechiffrer('CODE-TEST-0001', enc);
  assert.deepStrictEqual(k, { '1': [2, 'corrigé'] });
});

test('déchiffrement : un mauvais code est refusé', async () => {
  const enc = await chiffrer('CODE-TEST-0001', { k: { '1': [0, 'x'] } });
  await assert.rejects(() => C.dechiffrer('mauvais', enc));
});
