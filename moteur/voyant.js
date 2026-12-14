/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Voyant de synchro (règle 10) : OK / SECOURS / COUPÉE, avec symbole et mot (règle 9). Logique pure. */
(function (root) {
  'use strict';
  // Liaison Cloudflare (WebSocket) = OK ; ntfy = secours ; sinon coupée.
  // Entrée : l'état de liaison du transport : 'WebSocket', 'ntfy', 'reconnexion' ou autre (attente).
  function etatVoyant(liaison) {
    if (liaison === 'WebSocket') return 'ok';
    if (liaison === 'ntfy') return 'secours';
    return 'coupee';
  }
  const LIBELLES = {
    ok: { symbole: '●', mot: 'OK' },
    secours: { symbole: '▲', mot: 'SECOURS (ntfy)' },
    coupee: { symbole: '■', mot: 'COUPÉE' }
  };
  function libelleVoyant(etat) {
    const l = LIBELLES[etat] || LIBELLES.coupee;
    return l.symbole + ' ' + l.mot;
  }
  // Âge du dernier signal PowerPoint, en secondes puis en minutes (affichage du compteur).
  function ageSignal(dernierSignalMs, maintenantMs) {
    if (!dernierSignalMs) return 'aucun signal PowerPoint reçu';
    const sec = Math.max(0, Math.round((maintenantMs - dernierSignalMs) / 1000));
    return 'dernier signal il y a ' + (sec < 90 ? sec + ' s' : Math.round(sec / 60) + ' min');
  }
  // Ligne d'état complète affichée à l'enseignant.
  function texteSynchro(dernierePage, total, dernierSignalMs, maintenantMs) {
    const page = dernierePage ? 'page ' + dernierePage + ' / ' + total : 'aucune page reçue';
    return page + ' · ' + ageSignal(dernierSignalMs, maintenantMs);
  }
  // Resynchronisation : il faut relire la dernière page gardée par le relais.
  // Sur WebSocket on renvoie un abonnement depuis le début ; sinon on rouvre la connexion.
  function actionResync(wsOuvert) {
    return wsOuvert ? 'reabonner' : 'rouvrir';
  }
  const api = { etatVoyant, libelleVoyant, ageSignal, texteSynchro, actionResync };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { VOYANT: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
