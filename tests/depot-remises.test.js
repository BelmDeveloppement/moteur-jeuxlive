// © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
const test = require('node:test'), assert = require('node:assert');
const D = require('../transport/depot.js'), R = require('../moteur/remises.js');

// Relais simulé : mêmes règles que hub.js (sujet « k » par clé, 900 000 caractères et 1 500 messages par sujet, 65 536 par message).
function relais(opt = {}) {
  const S = new Map(), etat = { S, coupures: opt.coupures || 0, max: 0 };
  etat.WS = class {
    constructor() { setTimeout(() => this.onopen && this.onopen(), 0); }
    close() { }
    dire(o) { setTimeout(() => this.onmessage && this.onmessage({ data: JSON.stringify(o) }), 0); }
    send(raw) {
      if (raw.length > 65536) return; const o = JSON.parse(raw); etat.max = Math.max(etat.max, raw.length);
      assert.match(o.t, /^[\w-]{1,60}$/);
      if (o.a === 'sub') { for (const x of S.get(o.t) || []) this.dire({ a: 'msg', t: o.t, m: x.m }); return; }
      if (etat.coupures > 0 && o.m.length > 1000) { etat.coupures--; setTimeout(() => this.onclose && this.onclose(), 0); return; }
      let l = S.get(o.t) || [];
      if (o.t.endsWith('k')) { const p = JSON.parse(o.m); l = l.filter(x => x.key !== p.k); if (p.v !== null) l.push({ key: p.k, m: o.m }); } else l.push({ m: o.m });
      while (l.length > 1500 || l.reduce((s, x) => s + x.m.length, 0) > 900000) l.shift();
      S.set(o.t, l); this.dire({ a: 'ack', u: o.u, n: 0 });
    }
  };
  return etat;
}
const ct = n => { let s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n); };

test('dépôt différé : un fichier de 5 Mo déposé tour fermée est relu intact, puis effacé', async () => {
  const r = relais(), c = ct(Math.ceil(D.MAX_OCTETS * 4 / 3)); let p = 0;
  const n = await D.deposer({ base: 'x', sid: 'ESSAI1', fid: 'abc', ct: c, entete: { e: 1 }, progres: a => { p = a; }, WS: r.WS });
  assert.strictEqual(p, n + 1); assert.ok(r.max < 65536);
  assert.strictEqual(await D.lire({ base: 'x', sid: 'ESSAI1', fid: 'abc', n, WS: r.WS }), c);
  await D.effacer({ base: 'x', sid: 'ESSAI1', fichiers: [{ fid: 'abc', n }], WS: r.WS });
  assert.strictEqual(await D.lire({ base: 'x', sid: 'ESSAI1', fid: 'abc', n, delai: 50, WS: r.WS }), null);
});
test('dépôt : reprise après une coupure, sans doublon', async () => {
  const r = relais({ coupures: 2 }), c = ct(200000);
  const n = await D.deposer({ base: 'x', sid: 'ESSAI1', fid: 'def', ct: c, entete: {}, pause: 5, WS: r.WS });
  assert.strictEqual(await D.lire({ base: 'x', sid: 'ESSAI1', fid: 'def', n, WS: r.WS }), c);
  assert.strictEqual(r.S.get(D.sujetEntetes('ESSAI1')).length, 1);
});
test('dépôt : relais coupé, aucun en-tête publié', async () => {
  const r = relais({ coupures: 99 });
  await assert.rejects(D.deposer({ base: 'x', sid: 'ESSAI1', fid: 'ghi', ct: ct(60000), entete: {}, pause: 5, WS: r.WS }));
  assert.ok(!r.S.has(D.sujetEntetes('ESSAI1')));
});
test('noms de sujets : aucun ne tombe dans un cas où le relais n\'en garde qu\'une partie', () => {
  assert.doesNotMatch(D.sujetEntetes('PSS29RF'), /[hsk]$/); assert.match(D.sujetPartie('PSS29RF', 'as', 0), /k$/);
});
test('remises : la dernière version avant l\'échéance compte, le retard est signalé, le remplacement tardif refusé', () => {
  const E = 1000, a = { fid: 'a', ts: 100 }, b = { fid: 'b', ts: 900 }, c = { fid: 'c', ts: 1100 };
  assert.strictEqual(R.etat([], E), '✗ non reçu');
  assert.strictEqual(R.courante([b, a]).fid, 'b'); assert.strictEqual(R.etat([a, b], E), '✓ reçu');
  assert.ok(R.accepter([a], b, E).ok); assert.ok(R.accepter([a], a, E).deja);
  assert.strictEqual(R.accepter([a, b], c, E).ok, false);
  assert.ok(R.accepter([], c, E).ok); assert.strictEqual(R.etat([c], E), '▲ reçu en retard');
});
