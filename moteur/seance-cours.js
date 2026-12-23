/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Questions de cours en direct, côté tour (règles 8, 23, 26, 34 et 42). Logique pure : ni écran, ni réseau, ni stockage.
   Une Question passe par trois états : non posée, ouverte, close. Seule la tour connaît la clé ; elle corrige après la clôture.
   Charger après classement.js et points-cours.js. Réponse : un indice (0 = A) ou, pour plusieurs réponses, un tableau d'indices. */
(function (root) {
  'use strict';
  const PC = (typeof module !== 'undefined' && module.exports) ? require('./points-cours.js') : root.AC.POINTS_COURS;
  const LETTRES = 'ABCDEF';
  const cleIdentite = j => [j.nom, j.prenom].map(s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()).join('|');

  // questions : [{ num, n (nombre de propositions), multi }]
  function creer(questions) {
    return { gen: 0, defs: new Map(questions.map(q => [q.num, q])), joueurs: new Map(), alias: new Map(), rep: new Map(), etats: new Map() };
  }
  // Identifiant compté : un étudiant qui change d'appareil garde le même (même nom et même prénom, règle 8).
  const canon = (s, pid) => s.alias.get(pid) || pid;

  // Inscription. Renvoie le joueur compté, ou null si le nom, le prénom ou le pseudo manque.
  function inscrire(s, j) {
    if (!j || !j.pid || !String(j.nom || '').trim() || !String(j.prenom || '').trim() || !String(j.pseudo || '').trim()) return null;
    const net = (t, n) => String(t).replace(/\s+/g, ' ').trim().slice(0, n);
    const id = cleIdentite(j), autre = [...s.joueurs.values()].find(x => x.pid !== j.pid && cleIdentite(x) === id);
    let pid = canon(s, j.pid);
    if (pid === j.pid && autre && !s.joueurs.has(j.pid)) { s.alias.set(j.pid, autre.pid); pid = autre.pid; }
    let pseudo = net(j.pseudo, 20), k = 2;
    const pris = p => [...s.joueurs.values()].some(x => x.pid !== pid && x.pseudo.toLowerCase() === p.toLowerCase());
    while (pris(pseudo)) pseudo = net(j.pseudo, 16) + ' (' + (k++) + ')';
    const deja = s.joueurs.get(pid), memes = deja && cleIdentite(deja) === id;   // même étudiant : la première écriture du nom est gardée
    const rec = { pid, nom: memes ? deja.nom : net(j.nom, 60), prenom: memes ? deja.prenom : net(j.prenom, 60), pseudo, av: String(j.av || '').slice(0, 8) };
    s.joueurs.set(pid, rec);
    return rec;
  }

  const etat = (s, q) => (s.etats.get(q) || {}).e || 'non posée';
  function ouvrir(s, q) {
    if (!s.defs.has(q) || etat(s, q) !== 'non posée') return false;
    s.etats.set(q, { e: 'ouverte' }); return true;
  }
  // Une Question sans aucune réponse n'est pas close : elle ne compte pas (répétition du cours, page passée).
  function clore(s, q) {
    if (!s.defs.has(q) || etat(s, q) === 'close' || !nbReponses(s, q)) return false;
    s.etats.set(q, { e: 'close' }); return true;
  }
  function rouvrir(s, q) {                          // efface les réponses : personne ne rejoue en connaissant la correction
    if (!s.defs.has(q)) return false;
    for (const m of s.rep.values()) delete m[q];
    s.etats.set(q, { e: 'ouverte' }); return true;
  }

  function reponseValide(d, r) {
    const ok = i => Number.isInteger(i) && i >= 0 && i < (d.n || 4);
    return d.multi ? Array.isArray(r) && r.every(ok) && new Set(r).size === r.length : ok(r);
  }
  // La dernière réponse reçue avant la clôture compte. o : { pid, q, r, ts }. Renvoie 'ok', 'close', 'ancienne' ou 'refus'.
  function repondre(s, o) {
    const pid = canon(s, o.pid), d = s.defs.get(o.q);
    if (!d || !s.joueurs.has(pid) || !reponseValide(d, o.r)) return 'refus';
    if (!s.rep.has(pid)) s.rep.set(pid, {});
    const m = s.rep.get(pid), deja = m[o.q];
    if (deja && deja.ts === o.ts) return 'ok';       // message rejoué par le relais
    if (etat(s, o.q) === 'close') return 'close';
    if (deja && deja.ts > o.ts) return 'ancienne';
    m[o.q] = { r: o.r, ts: o.ts };
    return 'ok';
  }
  function nbReponses(s, q) { let n = 0; for (const [p, m] of s.rep) if (s.joueurs.has(p) && m[q]) n++; return n; }
  const sansReponse = (s, q) => [...s.joueurs.values()].filter(j => !(s.rep.get(j.pid) || {})[q]);
  function repartition(s, q) {
    const d = s.defs.get(q), t = new Array((d && d.n) || 4).fill(0);
    for (const [p, m] of s.rep) if (s.joueurs.has(p) && m[q]) [].concat(m[q].r).forEach(i => t[i]++);
    return t;
  }

  // Seules les Questions closes comptent.
  const closes = s => [...s.defs.keys()].filter(q => etat(s, q) === 'close');
  function repClos(s) {
    const out = new Map(), c = closes(s);
    for (const pid of s.joueurs.keys()) { const m = s.rep.get(pid) || {}, o = {}; for (const q of c) if (m[q]) o[q] = m[q].r; out.set(pid, o); }
    return out;
  }
  const maximum = (s, cle) => PC.maxPointsCours(repClos(s), cle);
  const points = (s, cle, pid) => PC.pointsCours(repClos(s), cle, canon(s, pid));
  const note = (s, cle, pid) => PC.noteFilEau(repClos(s), cle, canon(s, pid));
  function classement(s, cle) {
    const CL = (typeof module !== 'undefined' && module.exports) ? require('./classement.js') : root.AC.CLASSEMENT;
    return CL.classement([...s.joueurs.values()].map(j => ({ pid: j.pid, n: j.pseudo, av: j.av, pts: points(s, cle, j.pid) })), maximum(s, cle));
  }
  // Lignes du détail d'un étudiant (export, règle 34) : une par Question close, sans réponse comprise.
  // textes(q) -> { serie, o: [propositions], page, expl }
  function lignes(s, cle, pid, textes) {
    const m = repClos(s).get(canon(s, pid)) || {};
    return closes(s).map(q => {
      const t = textes(q), c = cle[q], bon = c.bs || [c.b], r = m[q], ecrit = l => l + '. ' + t.o[LETTRES.indexOf(l)];
      const pts = r === undefined ? 0 : PC.pointsQuestion(c, r);
      return { num: q, serie: t.serie, page: t.page, reponse: r === undefined ? '' : [].concat(r).map(i => ecrit(LETTRES[i])).join(' ; '),
        bonne: bon.map(ecrit).join(' ; '), ok: pts, max: bon.length, pts, expl: t.expl || '' };
    });
  }

  const api = { LETTRES, creer, canon, inscrire, etat, ouvrir, clore, rouvrir, repondre, nbReponses, sansReponse, repartition, closes, maximum, points, note, classement, lignes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { SEANCE: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
