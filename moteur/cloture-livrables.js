/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Clôture des envois d'un exercice quand sa correction est affichée : logique pure, sans DOM ni réseau.
   La page de correction porte l'étiquette de l'exercice suivie de « :c » (ex1:c, Ex1:c). La tour clôt, et peut rouvrir pour un retardataire.
   Un livrable sans page de correction (journal de bord, fiche) n'est jamais clos. */
(function (root) {
  'use strict';
  const TOLERANCE = 10000;                                                 // horloge de l'étudiant un peu en retard ou en avance
  const creer = () => new Map();                                           // id -> { e: 'clos' | 'rouvert', t }
  // « Ex1:c » -> « ex1 », si ce livrable existe dans la séance. Sinon vide.
  function exerciceCorrige(g, ids) {
    const m = /^(.+):c$/i.exec(g || ''); if (!m) return '';
    return [...ids].find(i => i.toLowerCase() === m[1].toLowerCase()) || '';
  }
  const clos = (C, id) => !!(C.get(id) && C.get(id).e === 'clos');
  // Correction affichée à l'instant t. Un signal plus ancien que la dernière décision (page rejouée) ne change rien.
  function clore(C, id, t) { const x = C.get(id); if (x && (x.e === 'clos' || t <= x.t)) return false; C.set(id, { e: 'clos', t }); return true; }
  function rouvrir(C, id, t) { if (!clos(C, id)) return false; C.set(id, { e: 'rouvert', t }); return true; }
  // Un fichier parti avant la clôture reste accepté, même s'il arrive après.
  const accepte = (C, id, parti) => !clos(C, id) || (+parti || 0) <= C.get(id).t + TOLERANCE;
  // Ce que la tour publie : { ex1: 'clos', ex2: 'rouvert' }.
  const publier = C => { const o = {}; for (const [k, x] of C) o[k] = x.e; return o; };
  // Chez le joueur : la page de correction ferme tout de suite ; la tour a le dernier mot si elle a rouvert.
  const closChezJoueur = (publie, id, correction) => { const e = (publie || {})[id]; return e === 'clos' || (!!correction && e !== 'rouvert'); };
  const api = { TOLERANCE, creer, exerciceCorrige, clos, clore, rouvrir, accepte, publier, closChezJoueur };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { CLOTURE: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
