const test = require('node:test');
const assert = require('node:assert');
const X = require('../moteur/export.js');

test('pas d’export sans clé de la tour', () => {
  assert.strictEqual(X.exportPossible(null, null), X.MSG_CLE);
  assert.strictEqual(X.exportPossible({ 1: [0] }, null), X.MSG_CLE);
  assert.strictEqual(X.exportPossible({ 1: [0] }, [{ num: 1 }]), null);
});
