/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
/* Déchiffrement de la clé des réponses du test final (règle 33). Logique pure, sans stockage.
   La clé est dérivée du code de la tour (PBKDF2-HMAC-SHA256, AES-GCM). Le code n'est jamais écrit. */
(function (root) {
  function octets(base64) {
    const bin = atob(base64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  // enc : { salt, iv, ct, it } en base64 (sortie de tools/build_bank.py). Renvoie l'objet k : { numéro: [position, corrigé] }.
  async function dechiffrer(code, enc) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(code)), 'PBKDF2', false, ['deriveKey']);
    const cle = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: octets(enc.salt), iterations: enc.it, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: octets(enc.iv) }, cle, octets(enc.ct));
    return JSON.parse(new TextDecoder().decode(clair)).k;   // rejette si le code est faux
  }
  const api = { dechiffrer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { CHIFFREMENT: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
