/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
/* Allègement d'un fichier Word (.docx) avant envoi : les images sont réduites et recompressées sur une COPIE ;
   le texte et la mise en page ne changent pas (la taille affichée est fixée par le document, pas par l'image).
   La recompression d'une image est fournie par l'écran (canvas du navigateur) : recompresser(octets, type) → { octets, ext } ou null. */
(function (root) {
  'use strict';
  const te = new TextEncoder(), td = new TextDecoder();
  const CRCT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRCT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const flux = async (o, T) => new Uint8Array(await new Response(new Blob([o]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());

  async function lireZip(o) {
    const v = new DataView(o.buffer, o.byteOffset, o.byteLength);
    let f = -1;
    for (let i = o.length - 22; i >= 0 && i > o.length - 22 - 65536; i--) if (v.getUint32(i, true) === 0x06054b50) { f = i; break; }
    if (f < 0) throw new Error('fichier illisible');
    const n = v.getUint16(f + 10, true); let p = v.getUint32(f + 16, true);
    const out = [];
    for (let k = 0; k < n; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error('fichier illisible');
      const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), loc = v.getUint32(p + 42, true);
      const nom = td.decode(o.subarray(p + 46, p + 46 + ln));
      const d = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true);
      const brut = o.subarray(d, d + cs);
      if (m !== 0 && m !== 8) throw new Error('compression non prise en charge');
      out.push({ nom, data: m === 8 ? await flux(brut, DecompressionStream) : brut.slice() });
      p += 46 + ln + le + lc;
    }
    return out;
  }

  async function ecrireZip(fichiers) {
    const parts = [], central = []; let off = 0;
    for (const f of fichiers) {
      const nb = te.encode(f.nom), crc = crc32(f.data);
      let c = await flux(f.data, CompressionStream), m = 8;
      if (c.length >= f.data.length) { c = f.data; m = 0; }
      const l = new DataView(new ArrayBuffer(30));
      l.setUint32(0, 0x04034b50, true); l.setUint16(4, 20, true); l.setUint16(6, 0x0800, true); l.setUint16(8, m, true); l.setUint16(12, 0x21, true);
      l.setUint32(14, crc, true); l.setUint32(18, c.length, true); l.setUint32(22, f.data.length, true); l.setUint16(26, nb.length, true);
      parts.push(new Uint8Array(l.buffer), nb, c);
      const h = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x02014b50, true); h.setUint16(4, 20, true); h.setUint16(6, 20, true); h.setUint16(8, 0x0800, true); h.setUint16(10, m, true); h.setUint16(14, 0x21, true);
      h.setUint32(16, crc, true); h.setUint32(20, c.length, true); h.setUint32(24, f.data.length, true); h.setUint16(28, nb.length, true); h.setUint32(42, off, true);
      central.push(new Uint8Array(h.buffer), nb);
      off += 30 + nb.length + c.length;
    }
    const cs = central.reduce((s, x) => s + x.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, fichiers.length, true); e.setUint16(10, fichiers.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    return new Uint8Array(await new Blob([...parts, ...central, new Uint8Array(e.buffer)]).arrayBuffer());
  }

  const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', bmp: 'image/bmp' };

  // Renvoie { octets, avant, apres, images }. Si rien n'est gagné, octets est le fichier d'origine.
  async function alleger(octets, recompresser) {
    const z = await lireZip(octets);
    if (!z.some(f => f.nom === 'word/document.xml')) throw new Error('ce fichier n’est pas un document Word (.docx)');
    const noms = new Set(z.map(f => f.nom)), renommes = [];
    let images = 0;
    for (const f of z) {
      const m = /^word\/media\/([^/]+)\.([A-Za-z]+)$/.exec(f.nom); if (!m) continue;
      const type = TYPES[m[2].toLowerCase()]; if (!type) continue;
      const r = await recompresser(f.data, type);
      if (!r || r.octets.length >= f.data.length) continue;
      images++; f.data = r.octets;
      if (TYPES[r.ext] !== type) {
        let base = m[1] + '_' + m[2].toLowerCase(), nom = 'word/media/' + base + '.' + r.ext;
        while (noms.has(nom)) { base += 'x'; nom = 'word/media/' + base + '.' + r.ext; }
        noms.add(nom); renommes.push([f.nom, nom, r.ext]); f.nom = nom;
      }
    }
    if (!images) return { octets, avant: octets.length, apres: octets.length, images: 0 };
    if (renommes.length) {
      for (const f of z) {
        if (/^word\/(_rels\/.*|.*\/_rels\/.*)\.rels$/.test(f.nom)) {
          let t = td.decode(f.data);
          for (const [a, b] of renommes) t = t.split('media/' + a.slice(11) + '"').join('media/' + b.slice(11) + '"');
          f.data = te.encode(t);
        }
        if (f.nom === '[Content_Types].xml') {
          let t = td.decode(f.data);
          for (const ext of new Set(renommes.map(r => r[2]))) if (!new RegExp('Extension="' + ext + '"', 'i').test(t)) t = t.replace('</Types>', `<Default Extension="${ext}" ContentType="${TYPES[ext]}"/></Types>`);
          f.data = te.encode(t);
        }
      }
    }
    const res = await ecrireZip(z);
    return res.length < octets.length ? { octets: res, avant: octets.length, apres: res.length, images } : { octets, avant: octets.length, apres: octets.length, images: 0 };
  }

  const api = { alleger, lireZip, ecrireZip };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { ALLEGER: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
