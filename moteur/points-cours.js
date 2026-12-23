/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Points des Questions de cours (règle 26) et note « au fil de l’eau » (règle 34). Logique pure. */
(function (root) {
  const CLASSEMENT = (typeof module !== 'undefined' && module.exports) ? require('./classement.js') : root.AC.CLASSEMENT;

  // coursRep : Map pid -> { numeroQuestion: indice | [indices] }.
  // coursCle : { numeroQuestion: { b: lettre } } pour une seule bonne réponse,
  //            ou { numeroQuestion: { bs: [lettres] } } pour plusieurs bonnes réponses
  //            (règle 26 : un point par réponse exacte).
  // Points maximaux d'une question : 1 pour une seule réponse, nombre de lettres pour plusieurs réponses.
  function maxQuestion(c) {
    if (!c) return 0;
    if (Array.isArray(c.bs)) return c.bs.length;
    return c.b ? 1 : 0;
  }
  function pointsQuestion(c, r) {
    if (!c) return 0;
    if (Array.isArray(c.bs)) {
      const donnees = Array.isArray(r) ? r.map(i => 'ABCDEF'[+i]) : [];
      return CLASSEMENT.pointsQuestionMultiple(donnees, c.bs);
    }
    return c.b && 'ABCDEF'[+r] === c.b ? 1 : 0;
  }
  function pointsCours(coursRep, coursCle, pid) {
    let pts = 0;
    const m = (coursRep && coursRep.get(pid)) || {};
    if (coursCle) for (const [q, r] of Object.entries(m)) pts += pointsQuestion(coursCle[q], r);
    return pts;
  }
  // Nombre de Questions de cours posées pendant la séance (toutes réponses confondues).
  function nbQuestionsCours(coursRep) {
    const s = new Set();
    for (const m of (coursRep ? coursRep.values() : [])) Object.keys(m).forEach(q => s.add(q));
    return s.size;
  }
  // Points maximaux atteignables sur les Questions effectivement posées (toutes réponses confondues),
  // selon la clé : une Question à plusieurs réponses compte pour son nombre de réponses exactes (règle 26).
  function maxPointsCours(coursRep, coursCle) {
    let max = 0;
    const vus = new Set();
    for (const m of (coursRep ? coursRep.values() : [])) for (const q of Object.keys(m)) vus.add(q);
    if (coursCle) for (const q of vus) max += maxQuestion(coursCle[q]);
    return max;
  }
  // Note « au fil de l’eau » sur 20 : points ramenés sur le total atteignable des Questions posées
  // (et non sur leur nombre, pour qu'une Question à plusieurs réponses ne fausse pas la note).
  function noteFilEau(coursRep, coursCle, pid) {
    const max = maxPointsCours(coursRep, coursCle);
    return max ? Math.round(20 * pointsCours(coursRep, coursCle, pid) / max * 10) / 10 : 0;
  }
  // Met à jour les points des joueurs et renvoie le classement (rang, pct, barre).
  function classementCours(joueurs, coursRep, coursCle) {
    const liste = [...joueurs];
    for (const j of liste) j.pts = pointsCours(coursRep, coursCle, j.pid);
    return CLASSEMENT.classement(liste);
  }

  const api = { pointsQuestion, maxQuestion, pointsCours, nbQuestionsCours, maxPointsCours, noteFilEau, classementCours };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { POINTS_COURS: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
