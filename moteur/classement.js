/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Avatars, classement et barres de progression (règle 26). Logique pure. */
(function (root) {
  'use strict';
  // Figurines communes à tous les jeux (liste du jeu 25). Affichées en emoji, toujours avec un ✓ pour le choix.
  const AVATARS = ['🦊', '🐼', '🦉', '🐙', '🦁', '🐢', '🦄', '🐧', '🐝', '🦅', '🐬', '🦋'];
  // Avatars encore libres parmi ceux proposés au moment de la saisie du pseudo.
  function avatarsLibres(utilises) {
    const pris = new Set(utilises || []);
    return AVATARS.filter(a => !pris.has(a));
  }
  // Un joueur qui change d'appareil garde son identifiant : il n'est compté qu'une fois (règle 8).
  // On garde, pour chaque identifiant, le meilleur score.
  function unJoueurParIdentifiant(joueurs) {
    const parId = new Map();
    for (const j of joueurs || []) {
      const cle = j.pid;
      const deja = parId.get(cle);
      if (!deja || (j.pts || 0) > (deja.pts || 0)) parId.set(cle, j);
    }
    return [...parId.values()];
  }
  // Classement : tri par points décroissants, égalités à même rang (1, 2, 2, 4).
  // Barre : pourcentage par rapport au meilleur score ; le texte donne toujours le nombre de points.
  // total : nombre de questions du test (ex. 50 pour le jeu 26). Si fourni, la progression
  // est la part de bonnes réponses sur ce total (pts ÷ total). Sinon, repli sur le meilleur joueur.
  function classement(joueurs, total) {
    const liste = unJoueurParIdentifiant(joueurs)
      .map(j => ({ pid: j.pid, n: j.n, av: j.av || '', pts: Math.max(0, j.pts || 0) }))
      .sort((a, b) => b.pts - a.pts || a.n.localeCompare(b.n, 'fr'));
    const max = liste.length ? liste[0].pts : 0;
    const base = total > 0 ? total : max;
    let rang = 0, dernier = null;
    return liste.map((j, i) => {
      if (j.pts !== dernier) { rang = i + 1; dernier = j.pts; }
      const pct = base > 0 ? Math.min(100, Math.round((j.pts / base) * 100)) : 0;
      return Object.assign({}, j, { rang, pct, barre: barre(pct), texte: rang + '. ' + j.n + ' · ' + j.pts + ' pt' + (j.pts > 1 ? 's' : '') });
    });
  }
  // Barre textuelle de 10 cases : ■ pour une case pleine, □ pour une case vide (pas de couleur seule).
  function barre(pct) {
    const pleines = Math.round(Math.max(0, Math.min(100, pct)) / 10);
    return '■'.repeat(pleines) + '□'.repeat(10 - pleines);
  }
  // Points d'une question à plusieurs réponses : un point par réponse exacte (règle 26).
  function pointsQuestionMultiple(reponsesDonnees, reponsesExactes) {
    const bonnes = new Set(reponsesExactes || []);
    return (reponsesDonnees || []).filter(r => bonnes.has(r)).length;
  }
  const api = { AVATARS, avatarsLibres, unJoueurParIdentifiant, classement, barre, pointsQuestionMultiple };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { CLASSEMENT: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
