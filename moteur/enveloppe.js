/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
/* Enveloppe des échanges avec la tour (règles 34, 38 et 42). Logique pure, sans écran ni stockage.
   - Les joueurs ont la clé PUBLIQUE : ils scellent leurs messages et leurs fichiers, que seule la tour peut lire.
   - La tour a la clé PRIVÉE, publiée chiffrée avec le code de la tour (même format que chiffrement.js : PBKDF2-SHA256, AES-GCM).
   - Les ordres de la tour (accusé, Nouvelle partie) sont signés : un joueur ne peut pas les imiter.
   Web Crypto : exige une page en https (ou localhost). */
(function (root) {
  'use strict';
  const S = () => globalThis.crypto.subtle;
  const RSA = { name: 'RSA-OAEP', hash: 'SHA-256' }, EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', hash: 'SHA-256' };
  const ITERATIONS = 600000;
  const te = new TextEncoder(), td = new TextDecoder();
  function b64(buf) { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
  function oct(t) { const s = atob(t), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; }
  const alea = n => globalThis.crypto.getRandomValues(new Uint8Array(n));

  // ---- fabrication (outil enseignant, jamais en séance) ----
  async function genererCles() {
    const r = await S().generateKey({ name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
    const e = await S().generateKey(EC, true, ['sign', 'verify']);
    const x = k => S().exportKey('jwk', k);
    return { pub: { enc: await x(r.publicKey), sig: await x(e.publicKey) }, prive: { enc: await x(r.privateKey), sig: await x(e.privateKey) } };
  }
  async function verrouiller(code, prive) {
    const salt = alea(16), iv = alea(12);
    const base = await S().importKey('raw', te.encode(String(code)), 'PBKDF2', false, ['deriveKey']);
    const cle = await S().deriveKey({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    const ct = await S().encrypt({ name: 'AES-GCM', iv }, cle, te.encode(JSON.stringify({ k: prive })));
    return { salt: b64(salt), iv: b64(iv), ct: b64(ct), it: ITERATIONS };
  }

  // ---- import des clés ----
  async function clesPubliques(pub) {
    return { enc: await S().importKey('jwk', pub.enc, RSA, false, ['encrypt']), sig: await S().importKey('jwk', pub.sig, EC, false, ['verify']) };
  }
  // dechiffrer : AC.CHIFFREMENT.dechiffrer. Rejette si le code est faux.
  async function clesPrivees(code, bloc, dechiffrer) {
    const p = await dechiffrer(code, bloc);
    return { enc: await S().importKey('jwk', p.enc, RSA, false, ['decrypt']), sig: await S().importKey('jwk', p.sig, EC, false, ['sign']) };
  }

  // ---- joueur vers tour ----
  async function chiffrer(octets) {
    const brut = alea(32), iv = alea(12);
    const cle = await S().importKey('raw', brut, 'AES-GCM', false, ['encrypt']);
    return { cle: b64(brut), iv: b64(iv), ct: b64(await S().encrypt({ name: 'AES-GCM', iv }, cle, octets)) };
  }
  async function dechiffrerOctets(c) {
    const cle = await S().importKey('raw', oct(c.cle), 'AES-GCM', false, ['decrypt']);
    return new Uint8Array(await S().decrypt({ name: 'AES-GCM', iv: oct(c.iv) }, cle, oct(c.ct)));
  }
  async function sceller(pub, objet) {
    const c = await chiffrer(te.encode(JSON.stringify(objet)));
    return { w: b64(await S().encrypt({ name: 'RSA-OAEP' }, pub.enc, oct(c.cle))), iv: c.iv, ct: c.ct };
  }
  async function desceller(prive, e) {            // renvoie null si le message est illisible ou altéré
    try {
      const cle = b64(await S().decrypt({ name: 'RSA-OAEP' }, prive.enc, oct(e.w)));
      return JSON.parse(td.decode(await dechiffrerOctets({ cle, iv: e.iv, ct: e.ct })));
    } catch (x) { return null; }
  }

  // ---- tour vers joueurs ----
  async function signer(prive, objet) {
    const m = JSON.stringify(objet);
    return { m, s: b64(await S().sign(SIGN, prive.sig, te.encode(m))) };
  }
  async function verifier(pub, o) {               // renvoie l'objet signé, ou null si la signature est fausse
    try { return await S().verify(SIGN, pub.sig, oct(o.s), te.encode(o.m)) ? JSON.parse(o.m) : null; } catch (x) { return null; }
  }

  const api = { ITERATIONS, genererCles, verrouiller, clesPubliques, clesPrivees, chiffrer, dechiffrerOctets, sceller, desceller, signer, verifier, b64, oct };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { ENVELOPPE: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
