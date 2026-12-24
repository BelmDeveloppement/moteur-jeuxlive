/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Remise de documents avec échéance : l'étudiant peut remplacer son fichier jusqu'à l'échéance ; la dernière version compte.
   Après l'échéance, une première remise est acceptée et signalée en retard ; un remplacement est refusé.
   Logique pure : ni écran, ni réseau, ni stockage. L'heure retenue est celle du relais, pas celle du PC de l'étudiant. */
(function (root) {
  'use strict';
  const ETAT = { RECU: '✓ reçu', RETARD: '▲ reçu en retard', NON_RECU: '✗ non reçu' };
  // versions : fichiers reçus d'un même étudiant pour un même document, [{ fid, ts }], dans un ordre quelconque.
  const courante = versions => (versions || []).reduce((a, b) => (!a || b.ts > a.ts || (b.ts === a.ts && b.fid > a.fid) ? b : a), null);
  // Décision pour un nouvel envoi : { ok, deja } ou { ok: false, raison }.
  function accepter(versions, envoi, echeance) {
    const v = versions || [];
    if (v.some(x => x.fid === envoi.fid)) return { ok: true, deja: true };
    if (envoi.ts > echeance && v.some(x => x.ts < envoi.ts)) return { ok: false, raison: 'échéance dépassée : la version déjà reçue est conservée' };
    return { ok: true, deja: false };
  }
  function etat(versions, echeance) {
    const c = courante(versions); if (!c) return ETAT.NON_RECU;
    return c.ts > echeance ? ETAT.RETARD : ETAT.RECU;
  }
  const api = { ETAT, courante, accepter, etat };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { REMISES: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
