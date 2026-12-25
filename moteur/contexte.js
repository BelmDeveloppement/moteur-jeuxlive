/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Bouton « Contexte » : fiche de l'entreprise du fil rouge, sur un écran, chez le joueur, dans la tour et en projection.
   Le contenu est propre au jeu : { titre, intro, colonnes: [{ titre, lignes: [[mot, explication]] }], source }. */
(function (root) {
  'use strict';
  const valide = c => !!(c && c.titre && c.source && Array.isArray(c.colonnes) && c.colonnes.length && c.colonnes.every(x => x.titre && x.lignes.length && x.lignes.every(l => l.length === 2)));
  function dessiner(zone, c) {
    const E = (b, t, cl) => { const e = document.createElement(b); if (t) e.textContent = t; if (cl) e.className = cl; return e; };
    const g = E('div', '', 'ctx-grille');
    for (const col of c.colonnes) { const s = E('section'); s.append(E('h3', col.titre)); const d = E('dl'); for (const [a, b] of col.lignes) d.append(E('dt', a), E('dd', b)); s.append(d); g.append(s); }
    zone.replaceChildren(E('h2', c.titre), E('p', c.intro || ''), g, E('p', 'Source : ' + c.source, 'ctx-source'));
  }
  // Fenêtre ouverte par le bouton ; Échap ou « Fermer » la referme.
  function brancher(bouton, fenetre, zone, fermer, c) {
    dessiner(zone, c); bouton.onclick = () => (fenetre.open ? fenetre.close() : fenetre.showModal()); fermer.onclick = () => fenetre.close();
  }
  const api = { valide, dessiner, brancher };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { CTX: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
