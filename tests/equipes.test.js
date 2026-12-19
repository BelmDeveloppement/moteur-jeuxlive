/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
const test = require('node:test');
const assert = require('node:assert/strict');
const EQ = require('../moteur/equipes.js');
const CLASSEMENT = require('../moteur/classement.js');

test('equipesActives borne entre 2 et 5, dans l\'ordre fixe', () => {
  assert.deepEqual(EQ.equipesActives(1).map(e => e.id), ['bleu', 'vert']);
  assert.deepEqual(EQ.equipesActives(3).map(e => e.id), ['bleu', 'vert', 'orange']);
  assert.deepEqual(EQ.equipesActives(8).map(e => e.id), ['bleu', 'vert', 'orange', 'rouge', 'rose']);
});

test('equipeAEquilibrer choisit la moins fournie', () => {
  const actives = EQ.equipesActives(3);
  const joueurs = [{ pid: 'a', equipe: 'bleu' }, { pid: 'b', equipe: 'bleu' }, { pid: 'c', equipe: 'vert' }];
  assert.equal(EQ.equipeAEquilibrer(joueurs, actives).id, 'orange'); // 0 joueur
});

test('equipeAEquilibrer : égalité résolue par la première équipe active', () => {
  const actives = EQ.equipesActives(2);
  assert.equal(EQ.equipeAEquilibrer([], actives).id, 'bleu');
});

test('classementEquipes additionne les points des joueurs par équipe (un score par identifiant)', () => {
  const actives = EQ.equipesActives(2);
  const joueurs = [
    { pid: 'a', n: 'Alice', equipe: 'bleu', pts: 5 },
    { pid: 'a', n: 'Alice', equipe: 'bleu', pts: 3 }, // reprise sur un autre appareil : ne compte qu'une fois, meilleur score
    { pid: 'b', n: 'Bob', equipe: 'bleu', pts: 2 },
    { pid: 'c', n: 'Carla', equipe: 'vert', pts: 4 },
  ];
  const rc = EQ.classementEquipes(joueurs, CLASSEMENT, actives);
  const bleu = rc.find(e => e.id === 'bleu');
  const vert = rc.find(e => e.id === 'vert');
  assert.equal(bleu.pts, 7); // 5 (meilleur de a) + 2 (b)
  assert.equal(vert.pts, 4);
  assert.equal(bleu.rang, 1);
  assert.equal(vert.rang, 2);
  assert.match(bleu.texte, /Équipe Bleue/);
});

test('classementEquipes : égalité à même rang, équipe sans joueur à 0 point', () => {
  const actives = EQ.equipesActives(3);
  const joueurs = [{ pid: 'a', equipe: 'bleu', pts: 5 }, { pid: 'b', equipe: 'vert', pts: 5 }];
  const rc = EQ.classementEquipes(joueurs, CLASSEMENT, actives);
  assert.equal(rc.find(e => e.id === 'bleu').rang, 1);
  assert.equal(rc.find(e => e.id === 'vert').rang, 1);
  assert.equal(rc.find(e => e.id === 'orange').pts, 0);
  assert.equal(rc.find(e => e.id === 'orange').rang, 3);
});
