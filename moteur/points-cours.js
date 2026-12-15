/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Points des Questions de cours (règle 26) et note « au fil de l’eau » (règle 34). Logique pure. */
(function (root) {
  const CLASSEMENT = (typeof module !== 'undefined' && module.exports) ? require('./classement.js') : root.AC.CLASSEMENT;

  // coursRep : Map pid -> { numeroQuestion: indice }. coursCle : { numeroQuestion: { b: lettre } }.
  function pointsCours(coursRep, coursCle, pid) {
    let pts = 0;
    const m = (coursRep && coursRep.get(pid)) || {};
    if (coursCle) for (const [q, r] of Object.entries(m)) { const b = coursCle[q] && coursCle[q].b; if (b && 'ABCD'[+r] === b) pts++; }
    return pts;
  }
  // Nombre de Questions de cours posées pendant la séance (toutes réponses confondues).
  function nbQuestionsCours(coursRep) {
    const s = new Set();
    for (const m of (coursRep ? coursRep.values() : [])) Object.keys(m).forEach(q => s.add(q));
    return s.size;
  }
  // Note « au fil de l’eau » sur 20 : points ramenés sur les Questions posées.
  function noteFilEau(coursRep, coursCle, pid) {
    const n = nbQuestionsCours(coursRep);
    return n ? Math.round(20 * pointsCours(coursRep, coursCle, pid) / n * 10) / 10 : 0;
  }
  // Met à jour les points des joueurs et renvoie le classement (rang, pct, barre).
  function classementCours(joueurs, coursRep, coursCle) {
    const liste = [...joueurs];
    for (const j of liste) j.pts = pointsCours(coursRep, coursCle, j.pid);
    return CLASSEMENT.classement(liste);
  }

  const api = { pointsCours, nbQuestionsCours, noteFilEau, classementCours };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { POINTS_COURS: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
