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
    let s = String(v === undefined || v === null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;                           // jamais lu comme une formule par un tableur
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

  // File d'attente hors ligne (joueur) : gardée dans le stockage local, renvoyée quand la liaison revient.
  function lireFile(stockage, cle) { try { return JSON.parse(stockage.getItem(cle) || '[]'); } catch (e) { return []; } }
  function ecrireFile(stockage, cle, f) { try { stockage.setItem(cle, JSON.stringify(f)); } catch (e) {} }
  // poster(rec) -> Promise<boolean>. Renvoie ce qui n'a pas pu partir (gardé pour le prochain essai).
  async function envoyerFile(stockage, cle, poster) {
    const reste = [];
    for (const rec of lireFile(stockage, cle)) { const ok = await poster(rec); if (!ok) reste.push(rec); }
    ecrireFile(stockage, cle, reste);
    return reste;
  }
  const api = { STATUTS, TYPES_JOUEUR, signalementJoueur, ajouterSignalement, changerStatut, aApprouver, lignesCsv, lireFile, ecrireFile, envoyerFile };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { SIG: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
