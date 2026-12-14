/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Libellés communs des jeux en direct (règles 8, 40). Logique pure. */
(function (root) {
  'use strict';
  // Règle 40 : au moins 6 caractères alphanumériques, sinon le relais refuse le code.
  function codeSeanceValide(code) {
    return /^[A-Za-z0-9]{6,}$/.test(String(code || ''));
  }
  // Règle 8 : le lien PC est d'abord ; le QR code est étiqueté « secours téléphone ».
  const LIBELLE_QR = 'secours téléphone';
  const LIBELLE_LIEN_PC = 'Lien PC (à utiliser en premier)';
  // Indicateur de relais affiché à l'enseignant (règle 40).
  function indicateurRelais(liaison) {
    if (liaison === 'WebSocket') return 'relais connecté (WebSocket)';
    if (liaison === 'ntfy') return 'relais de secours (ntfy)';
    return 'relais non connecté';
  }
  const api = { codeSeanceValide, LIBELLE_QR, LIBELLE_LIEN_PC, indicateurRelais };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { LIBELLES: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
