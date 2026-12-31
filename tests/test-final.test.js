const test = require('node:test');
const assert = require('node:assert');
const T = require('../moteur/test-final.js');

// Banque synthétique (la vraie banque n'est jamais publiée, règle 38)
function banqueFictive() {
  const out = []; let num = 1;
  const tailles = { 1: 50, 2: 66, 3: 50, 4: 50, 5: 52, 6: 50, 7: 46, 8: 45, 9: 43, 10: 50, 11: 49, 12: 49 };
  for (const th of Object.keys(tailles)) for (let i = 0; i < tailles[th]; i++) {
    const niveau = i % 5 === 0 ? 1 : (i % 15 === 0 ? 3 : 2);
    out.push({ num, theme: Number(th), niveau, enonce: 'Question ' + num, propositions: ['a' + num, 'b' + num, 'c' + num, 'd' + num], bonne_lettre: 'ABCD'[num % 4] });
    num++;
  }
  return out;
}

test('répartition : somme exacte de 50 et ±1 autour de la proportion', () => {
  const eff = { 1: 50, 2: 66, 3: 50 };
  const r = T.repartir(eff, 50);
  assert.strictEqual(r[1] + r[2] + r[3], 50);
  for (const k of Object.keys(eff)) assert.ok(Math.abs(r[k] - 50 * eff[k] / 166) <= 1);
});

test('tirage : 50 questions, uniques, reproductibles par session', () => {
  const b = banqueFictive();
  const t1 = T.tirer(b, 'S1|etudiantA');
  const t2 = T.tirer(b, 'S1|etudiantA');
  assert.strictEqual(t1.length, 50);
  assert.strictEqual(new Set(t1.map(q => q.num)).size, 50);
  assert.deepStrictEqual(t1.map(q => q.num), t2.map(q => q.num));
  const t3 = T.tirer(b, 'S2|etudiantA');
  assert.notDeepStrictEqual(t1.map(q => q.num), t3.map(q => q.num));
});

test('tirage : chaque thème reste à ±1 de sa proportion', () => {
  const b = banqueFictive();
  const t = T.tirer(b, 'S1');
  const par = {}; t.forEach(q => par[q.theme] = (par[q.theme] || 0) + 1);
  const taille = {}; b.forEach(q => taille[q.theme] = (taille[q.theme] || 0) + 1);
  for (const th of Object.keys(taille)) {
    assert.ok(Math.abs((par[th] || 0) - 50 * taille[th] / b.length) <= 1.01, 'thème ' + th);
  }
});

test('ordre étudiant : bonne réponse retrouvée après mélange', () => {
  const b = banqueFictive().slice(0, 5);
  const ord = T.ordreEtudiant(b, 'S1|etudiantA');
  for (const q of ord) assert.strictEqual(q.choix[q.bonneIndex], q.bonne);
});

test('barème : +1 bonne, −1/3 mauvaise, 0 « Je ne sais pas », note sur 20', () => {
  assert.strictEqual(T.noter(50, 0).note, 20);
  assert.strictEqual(T.noter(25, 0).note, 10);
  assert.strictEqual(T.noter(25, 0).reussite, true);
  assert.strictEqual(T.noter(24, 0).reussite, false);
  // 30 bonnes, 15 mauvaises : 0,4 × (30 − 5) = 10 ; 3 mauvaises = −1 bonne
  assert.strictEqual(T.noter(30, 15).note, 10);
  assert.strictEqual(T.noter(0, 50).note, 0, 'plancher à 0');
  assert.strictEqual(T.noter(10, 0).blanches, 40);
});

test('correction : « Je ne sais pas » ne compte pas, mauvaise réponse pénalisée', () => {
  const b = banqueFictive().slice(0, 3);
  const ord = T.ordreEtudiant(b, 'S1');
  const r = {};
  r[ord[0].num] = ord[0].bonneIndex;               // bonne
  r[ord[1].num] = (ord[1].bonneIndex + 1) % 4;     // mauvaise
  r[ord[2].num] = 'nsp';                           // je ne sais pas
  const res = T.corriger(ord, r);
  assert.strictEqual(res.bonnes, 1);
  assert.strictEqual(res.mauvaises, 1);
  assert.strictEqual(res.blanches, 48); // 50 − 1 bonne − 1 mauvaise (« Je ne sais pas » et questions non tirées comptent comme blanches)
});

test('validation : définitive, aucune modification ensuite', () => {
  const e = T.valider({ reponses: {}, valide: false });
  assert.strictEqual(e.valide, true);
  assert.strictEqual(T.valider(e), e);
});

test('choix : même ordre pour le joueur et pour la tour, bonne réponse retrouvée', () => {
  const b = banqueFictive();
  const t = T.tirer(b, 'S9');
  const pour = T.choixEtudiant(t, 'S9|pidA');
  const pourTour = T.choixEtudiant(t, 'S9|pidA');
  assert.deepStrictEqual(pour, pourTour);
  const parNum = {}; t.forEach(q => parNum[q.num] = q);
  for (const c of pour) {
    const q = parNum[c.num];
    const pos = T.positionBonne(c, q.bonne_lettre);
    assert.strictEqual(c.propositions[c.perm[pos]], q.propositions['ABCD'.indexOf(q.bonne_lettre)]);
  }
  assert.notDeepStrictEqual(T.choixEtudiant(t, 'S9|pidB').map(c => c.num), pour.map(c => c.num));
});

test('depaqueter : format publiable compact -> objets {num, theme, niveau, enonce, propositions}', () => {
  const pub = {
    themes: [['Thème A', ''], ['Thème B', '']],
    q: [
      [1, 0, 2, 'Énoncé 1 ?', ['a', 'b', 'c', 'd']],
      [2, 1, 1, 'Énoncé 2 ?', ['e', 'f', 'g', 'h']],
    ],
  };
  const out = T.depaqueter(pub);
  assert.deepStrictEqual(out, [
    { num: 1, theme: 'Thème A', niveau: 2, enonce: 'Énoncé 1 ?', propositions: ['a', 'b', 'c', 'd'] },
    { num: 2, theme: 'Thème B', niveau: 1, enonce: 'Énoncé 2 ?', propositions: ['e', 'f', 'g', 'h'] },
  ]);
});

test('depaqueter : entrée vide ne plante pas', () => {
  assert.deepStrictEqual(T.depaqueter({ themes: [], q: [] }), []);
});

test('depaqueter : un test par journée, sans question commune', () => {
  const pub = { themes: [['T']], seances: { J1: [[1, 2], [5, 5]], J2: [[3, 4]] }, q: [1, 2, 3, 4, 5].map(n => [n, 0, 1, 'q' + n, ['a', 'b', 'c', 'd']]) };
  const n = s => T.depaqueter(pub, s).map(q => q.num);
  assert.deepStrictEqual(n('J1'), [1, 2, 5]); assert.deepStrictEqual(n('J2'), [3, 4]);
  assert.deepStrictEqual(n('AUTRE'), []); assert.deepStrictEqual(n(), [1, 2, 3, 4, 5]);
  assert.strictEqual(T.depaqueter({ themes: [['T']], q: pub.q }, 'J1').length, 5);
});
