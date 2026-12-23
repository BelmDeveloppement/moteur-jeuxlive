/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
const test = require('node:test'), assert = require('node:assert');
const S = require('../moteur/seance-cours.js'), X = require('../moteur/export.js');
const CLE = { 'J1-1': { b: 'B' }, 'J1-2': { bs: ['A', 'C'] }, 'J1-3': { b: 'D' } };
const neuf = () => { const s = S.creer([{ num: 'J1-1', n: 4 }, { num: 'J1-2', n: 4, multi: true }, { num: 'J1-3', n: 4 }]);
  S.inscrire(s, { pid: 'a', nom: 'Dupont', prenom: 'Zoé', pseudo: 'zoe', av: '🦊' }); S.inscrire(s, { pid: 'b', nom: 'Martin', prenom: 'Luc', pseudo: 'Zoe' }); return s; };
test('inscription : champs exigés, pseudo rendu unique, un seul compte par étudiant', () => {
  const s = neuf();
  assert.equal(S.inscrire(s, { pid: 'x', nom: 'Seul', prenom: '', pseudo: 'p' }), null);
  assert.equal(s.joueurs.get('b').pseudo, 'Zoe (2)');
  assert.equal(S.inscrire(s, { pid: 'tel', nom: ' DUPONT ', prenom: 'zoe', pseudo: 'zoe' }).pid, 'a');
  assert.equal(s.joueurs.size, 2); assert.equal(s.joueurs.get('a').pseudo, 'zoe'); assert.equal(s.joueurs.get('a').nom, 'Dupont');
  assert.equal(S.repondre(s, { pid: 'tel', q: 'J1-1', r: 1, ts: 1 }), 'ok'); assert.ok(s.rep.get('a')['J1-1']);
});
test('la dernière réponse avant la clôture compte ; rien après', () => {
  const s = neuf(); S.ouvrir(s, 'J1-1');
  S.repondre(s, { pid: 'a', q: 'J1-1', r: 0, ts: 1 }); S.repondre(s, { pid: 'a', q: 'J1-1', r: 1, ts: 5 });
  assert.equal(S.repondre(s, { pid: 'a', q: 'J1-1', r: 0, ts: 3 }), 'ancienne');
  assert.equal(S.points(s, CLE, 'a'), 0);                       // pas de point avant la clôture
  assert.ok(S.clore(s, 'J1-1')); assert.equal(S.points(s, CLE, 'a'), 1);
  assert.equal(S.repondre(s, { pid: 'b', q: 'J1-1', r: 1, ts: 9 }), 'close'); assert.equal(S.points(s, CLE, 'b'), 0);
  assert.equal(S.repondre(s, { pid: 'a', q: 'J1-1', r: 1, ts: 5 }), 'ok');
});
test('réponses invalides refusées ; Question sans réponse jamais close', () => {
  const s = neuf();
  for (const r of [4, -1, 'A', [1], null, 1.5]) assert.equal(S.repondre(s, { pid: 'a', q: 'J1-1', r, ts: 1 }), 'refus');
  assert.equal(S.repondre(s, { pid: 'inconnu', q: 'J1-1', r: 1, ts: 1 }), 'refus');
  assert.equal(S.repondre(s, { pid: 'a', q: 'J1-2', r: [0, 0], ts: 1 }), 'refus');
  assert.equal(S.clore(s, 'J1-1'), false); assert.equal(S.etat(s, 'J1-1'), 'non posée');
});
test('plusieurs réponses, note, classement, répartition, réouverture', () => {
  const s = neuf();
  S.repondre(s, { pid: 'a', q: 'J1-1', r: 1, ts: 1 }); S.repondre(s, { pid: 'a', q: 'J1-2', r: [0, 1], ts: 1 }); S.repondre(s, { pid: 'b', q: 'J1-2', r: [0, 2], ts: 1 });
  S.clore(s, 'J1-1'); S.clore(s, 'J1-2');
  assert.equal(S.maximum(s, CLE), 3); assert.equal(S.points(s, CLE, 'a'), 2); assert.equal(S.points(s, CLE, 'b'), 2); assert.equal(S.note(s, CLE, 'a'), 13.3);
  assert.deepEqual(S.repartition(s, 'J1-2'), [2, 1, 1, 0]); assert.deepEqual(S.classement(s, CLE).map(x => x.rang), [1, 1]);
  assert.deepEqual(S.sansReponse(s, 'J1-1').map(j => j.pid), ['b']);
  S.rouvrir(s, 'J1-1'); assert.equal(S.nbReponses(s, 'J1-1'), 0); assert.equal(S.maximum(s, CLE), 2);
});
test('export d’une séance : notes combinées, attente, un fichier par étudiant', () => {
  const s = neuf(); S.repondre(s, { pid: 'a', q: 'J1-1', r: 1, ts: 1 }); S.clore(s, 'J1-1');
  const t = () => ({ serie: 'Énoncé', o: ['un', 'deux', 'trois', 'quatre'], page: 3, expl: 'parce que' });
  const l = S.lignes(s, CLE, 'b', t); assert.deepEqual([l.length, l[0].reponse, l[0].bonne, l[0].pts], [1, '', 'B. deux', 0]);
  const p = X.exporterCours({ numero: '29', titre: 'T', date: '2027-01-18', seance: 'PSS29J1' }, { joueurs: [...s.joueurs.values()],
    cours: { n: S.maximum(s, CLE), lignes: j => S.lignes(s, CLE, j.pid, t) }, livrables: { items: [{ id: 'ex1', titre: 'L' }], noteDe: j => j.pid === 'a' ? 10 : null } });
  assert.equal(p.nomZip, '29-2027-01-18.zip');
  assert.deepEqual(p.fichiers.map(f => f.name), ['29_Synthese_classe.xlsx', '29_Detail_seance.xlsx', 'Detail_etudiants/29_Detail_DUPONT_Zoe.xlsx', 'Detail_etudiants/29_Detail_MARTIN_Luc.xlsx']);
  const x = Buffer.from(p.fichiers[0].data).toString('utf8');
  assert.ok(!/undefined|NaN/.test(x)); assert.ok(x.includes('<v>15</v>'));      // moyenne de 20 et 10
  assert.ok(x.includes('● en attente'));
});
