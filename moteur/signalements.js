/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Signalements (bouton « Signaler », règle 11) : logique pure, sans DOM ni réseau.
   Reprise de la logique du jeu 25 (joueur.html / enseignant.html), sans changement de comportement. */
(function (root) {
  'use strict';
  const STATUTS = ['à approuver', 'approuvé', 'rejeté'];
  const TYPES_JOUEUR = ['Erreur dans l’énoncé ou la correction', 'Réponse discutable', 'Énoncé ambigu ou incomplet', 'Problème d’affichage ou de connexion', 'Autre'];

  // Signalement créé côté joueur : statut « à approuver par l'enseignant » à la création.
  function signalementJoueur(o) {
    return {
      id: String(o.id || '').slice(0, 20),
      pid: o.pid,
      n: String(o.n || '?').slice(0, 16),
      qid: String(o.qid || '').slice(0, 8),
      page: +o.page || 0,
      type: String(o.type || '').slice(0, 60),
      txt: String(o.txt || '').slice(0, 500),
      ts: +o.ts || Date.now(),
      from: 'joueur',
      st: 'à approuver'
    };
  }

  // Ajout sans doublon (même id) : un signalement reçu deux fois ne compte qu'une fois.
  function ajouterSignalement(liste, rec) {
    if (!rec.id || liste.some(r => r.id === rec.id)) return liste;
    return liste.concat([rec]);
  }

  // Changement de statut : seuls les trois statuts prévus sont acceptés.
  function changerStatut(liste, id, st) {
    if (STATUTS.indexOf(st) < 0) return liste;
    return liste.map(r => (r.id === id ? Object.assign({}, r, { st }) : r));
  }

  // Nombre de signalements encore à approuver (revue de backlog en fin de séance).
  function aApprouver(liste) {
    return liste.filter(r => r.st === 'à approuver').length;
  }

  // Ligne CSV (séparateur « ; », guillemets doublés), format de la revue exportée.
  function cellule(v) {
    const s = String(v === undefined || v === null ? '' : v);
    return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function lignesCsv(liste, numeroQuestion) {
    const entete = 'Statut;Date;Auteur;Origine;Question;Page;Type;Texte';
    const lignes = liste.map(r => [
      r.st, new Date(r.ts).toLocaleString('fr-FR'), r.n, r.from,
      r.qid ? numeroQuestion(r.qid) : '', r.page || '', r.type, r.txt
    ].map(cellule).join(';'));
    return [entete].concat(lignes).join('\r\n');
  }

  const api = { STATUTS, TYPES_JOUEUR, signalementJoueur, ajouterSignalement, changerStatut, aApprouver, lignesCsv };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { SIG: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
