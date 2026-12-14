/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Aperçu joueur (règle 39) : écran joueur en lecture seule, non compté. Logique pure. */
(function (root) {
  'use strict';
  const BANDEAU = 'Aperçu joueur · non compté';
  const TITRE_ONGLET = 'JOUEUR · Aperçu joueur (non compté)';
  const PID_APERCU = 'apercu';
  // Adresse de l'aperçu : même séance, avec le marqueur apercu=1 dans le fragment.
  function urlApercu(fragmentBase) {
    return fragmentBase + '&apercu=1';
  }
  // Lecture du marqueur dans le fragment de l'adresse.
  function estApercu(fragment) {
    return /(^|[#&])apercu=1(&|$)/.test(fragment || '');
  }
  // Un aperçu n'envoie jamais au relais, ne compte aucun point et n'a pas d'équipe.
  function peutEnvoyer(apercu) {
    return !apercu;
  }
  function joueurApercu() {
    return { pid: PID_APERCU, n: 'Aperçu joueur', av: '' };
  }
  const api = { BANDEAU, TITRE_ONGLET, urlApercu, estApercu, peutEnvoyer, joueurApercu };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { APERCU: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
