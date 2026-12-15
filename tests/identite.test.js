/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Charge les scripts du moteur dans un même contexte, comme le fait une page (const AC = {}).
function charger() {
  const ctx = { AC: { AV: ['🐙', '🦊'] } };
  vm.createContext(ctx);
  for (const f of ['inscriptions-joueur.js', 'inscriptions.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'moteur', f), 'utf8'), ctx);
  }
  return ctx.AC;
}

const AC = charger();
const opts = { now: 1000, max: 40 };

test('identité : nom et prénom nettoyés, 40 caractères au plus', () => {
  const r = AC.identite({ nom: '  Dupont ', prenom: 'Léa'.padEnd(60, 'x') });
  assert.strictEqual(r.nom, 'Dupont');
  assert.strictEqual(r.prenom.length, 40);
});

test('inscription : le nom et le prénom sont stockés côté TDC', () => {
  const G = { pl: {}, gen: 'g1' };
  AC.inscrire(G, { k: 'J', pid: 'p1', n: 'Léa', av: '🐙', g: 'g1', nom: 'Dupont', prenom: 'Léa' }, opts);
  assert.strictEqual(G.pl.p1.nom, 'Dupont');
  assert.strictEqual(G.pl.p1.prenom, 'Léa');
});

test('inscription : un message sans identité (ancienne version) ne casse rien', () => {
  const G = { pl: {}, gen: 'g1' };
  const r = AC.inscrire(G, { k: 'J', pid: 'p2', n: 'Max', av: '🦊', g: 'g1' }, opts);
  assert.strictEqual(r.ch, true);
  assert.strictEqual(G.pl.p2.nom, '');
  assert.strictEqual(G.pl.p2.prenom, '');
});

test('reinscription : une identité modifiée est mise à jour sans changer le pseudo', () => {
  const G = { pl: {}, gen: 'g1' };
  AC.inscrire(G, { k: 'J', pid: 'p3', n: 'Ana', av: '🐙', g: 'g1', nom: 'Martin', prenom: 'Ana' }, opts);
  const r = AC.inscrire(G, { k: 'J', pid: 'p3', n: 'Ana', av: '🐙', g: 'g1', nom: 'Martin', prenom: 'Anaïs' }, opts);
  assert.strictEqual(r.ch, true);
  assert.strictEqual(G.pl.p3.prenom, 'Anaïs');
  assert.strictEqual(G.pl.p3.n, 'Ana');
});

test('message d’inscription : l’identité part avec le pseudo', () => {
  const me = {};
  const m = AC.messageInscription(me, 'Léa', false, { nom: 'Dupont', prenom: 'Léa' });
  assert.strictEqual(m.nom, 'Dupont');
  assert.strictEqual(m.prenom, 'Léa');
  assert.strictEqual(me.nom, 'Dupont');
});

test('réinscription automatique : l’identité est reprise', () => {
  const me = { n: 'Léa', av: '🐙', gen: 'g1', nom: 'Dupont', prenom: 'Léa' };
  const m = AC.messageReinscription(me, true, false, 0, 10000);
  assert.strictEqual(m.nom, 'Dupont');
  assert.strictEqual(m.prenom, 'Léa');
});
