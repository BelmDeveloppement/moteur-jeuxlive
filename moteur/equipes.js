/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Équipes (règle 13) : 5 couleurs de jetons fixes de l'auteur, 2 à 5 équipes actives par séance,
   attribuées à l'inscription. Règle 9 (daltonisme) : chaque équipe porte toujours son nom en toutes
   lettres et un symbole propre, jamais la couleur seule — y compris pour les deux équipes qui
   reprennent un bleu/vert/orange/rouge/rose proche de rouge ou de vert. Logique pure. */
(function (root) {
  'use strict';
  // Les 5 couleurs de jetons de l'auteur, dans cet ordre fixe (règle 13). Ne pas ajouter d'autre couleur.
  const EQUIPES = [
    { id: 'bleu', nom: 'Équipe Bleue', coul: '#3B82F6', sym: '●' },
    { id: 'vert', nom: 'Équipe Verte', coul: '#2E7D32', sym: '■' },
    { id: 'orange', nom: 'Équipe Orange', coul: '#FF8A3D', sym: '▲' },
    { id: 'rouge', nom: 'Équipe Rouge', coul: '#C62828', sym: '◆' },
    { id: 'rose', nom: 'Équipe Rose', coul: '#EC4899', sym: '★' },
  ];
  function parId(id) { return EQUIPES.find(e => e.id === id) || null; }
  // Équipes actives pour la séance : les n premières de la liste fixe, n entre 2 et 5 (règle 13).
  function equipesActives(n) {
    const k = Math.max(2, Math.min(5, n | 0 || 2));
    return EQUIPES.slice(0, k);
  }
  // Équipe la moins fournie parmi les actives, pour répartir les inscriptions (en cas d'égalité : la première).
  function equipeAEquilibrer(joueurs, actives) {
    const comptes = new Map(actives.map(e => [e.id, 0]));
    for (const j of joueurs || []) if (comptes.has(j.equipe)) comptes.set(j.equipe, comptes.get(j.equipe) + 1);
    let meilleure = actives[0], min = Infinity;
    for (const e of actives) { const c = comptes.get(e.id); if (c < min) { min = c; meilleure = e; } }
    return meilleure;
  }
  // Classement par équipe (score additionné des joueurs de l'équipe, un seul score par identifiant, règle 8).
  function classementEquipes(joueurs, CLASSEMENT, actives) {
    const uns = CLASSEMENT.unJoueurParIdentifiant(joueurs);
    const base = (actives && actives.length ? actives : EQUIPES);
    const sommes = new Map(base.map(e => [e.id, 0]));
    for (const j of uns) if (sommes.has(j.equipe)) sommes.set(j.equipe, sommes.get(j.equipe) + Math.max(0, j.pts || 0));
    const liste = base
      .map(e => ({ id: e.id, nom: e.nom, coul: e.coul, sym: e.sym, pts: sommes.get(e.id) || 0 }))
      .sort((a, b) => b.pts - a.pts || a.nom.localeCompare(b.nom, 'fr'));
    const max = liste.length ? liste[0].pts : 0;
    let rang = 0, dernier = null;
    return liste.map((e, i) => {
      if (e.pts !== dernier) { rang = i + 1; dernier = e.pts; }
      const pct = max > 0 ? Math.round((e.pts / max) * 100) : 0;
      return Object.assign({}, e, { rang, pct, barre: CLASSEMENT.barre(pct), texte: rang + '. ' + e.sym + ' ' + e.nom + ' · ' + e.pts + ' pt' + (e.pts > 1 ? 's' : '') });
    });
  }
  const api = { EQUIPES, parId, equipesActives, equipeAEquilibrer, classementEquipes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { EQUIPES: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
