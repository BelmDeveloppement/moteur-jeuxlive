/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Bouton « Rappel » (règle 21) : choix du contenu utile page par page. Logique pure. */
(function (root) {
  'use strict';
  // Texte affiché par le rappel : le champ « rap » de la Question s'il existe, sinon son énoncé.
  // Retourne null si aucune Question n'est en cours (le rappel affiche alors un message d'attente).
  function texteRappel(question) {
    if (!question) return null;
    return question.rap || question.txt || '';
  }
  // Identifiant de la Question courante : celle de la publication, sinon la dernière mémorisée.
  function questionCourante(pub, moi) {
    if (pub && pub.cur && pub.cur.qid) return pub.cur.qid;
    return (moi && moi.lq) || '';
  }
  const api = { texteRappel, questionCourante };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { RAPPEL: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
