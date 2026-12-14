/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
/* Moteur de jeu, lot 1 : inscriptions des joueurs côté TDC (génération de séance, noms uniques, plafond). */
/* Charger après : const AC = {}; et les constantes de regles.js. */

// Nom affiché unique : ajoute « 2 », « 3 »… si le nom est déjà pris par un autre joueur.
AC.uniqName = function (G, n, pid) {
  let m = n, k = 2; const used = () => Object.keys(G.pl).some(p => p !== pid && G.pl[p].n.toLowerCase() === m.toLowerCase());
  while (used()) m = n + ' ' + k++; return m;
};

// Traite un message « J » (inscription) reçu du relais. Modifie G.pl. Renvoie {ch, imm} :
//  ch  : l'état a changé (à enregistrer) ; imm : publier tout de suite.
// Une inscription sans génération, ou d'une génération antérieure à la séance, est ignorée
// (le relais rejoue l'historique de la salle pendant 24 h).
AC.inscrire = function (G, o, opts) {
  const aucun = {ch: false, imm: false};
  if (!o || o.k !== 'J' || !o.pid) return aucun;
  if (!o.g || (G.gen && o.g !== G.gen)) return aucun;
  const n = String(o.n || '?').trim().slice(0, 16) || '?';
  const av = String(o.av || '').slice(0, 4);
  const P = G.pl[o.pid];
  // identifiant abandonné par une reprise : l'ancien appareil, encore ouvert, ne doit pas recréer une ligne
  if (!P && G.moved && G.moved[o.pid]) return aucun;
  if (!P) {
    // reprise sur un autre appareil (cochée « Je reprends ma partie ») : même joueur, pas compté deux fois
    const old = o.re ? Object.keys(G.pl).find(p => p !== o.pid && G.pl[p].n.toLowerCase() === n.toLowerCase()) : null;
    if (old) {
      G.moved = G.moved || {}; G.moved[old] = o.pid;
      G.pl[o.pid] = G.pl[old]; delete G.pl[old];
      if (G.T && G.T.res && G.T.res[old]) { G.T.res[o.pid] = G.T.res[old]; delete G.T.res[old]; }
      const c = G.cur;
      if (c) {
        if (c.ans && c.ans[old]) { c.ans[o.pid] = c.ans[old]; delete c.ans[old]; }
        if (c.res && c.res[old]) { c.res[o.pid] = c.res[old]; delete c.res[old]; }
      }
      if (av) G.pl[o.pid].av = av;
      Object.assign(G.pl[o.pid], AC.identite(o));
      return {ch: true, imm: true};
    }
    if (Object.keys(G.pl).length >= (opts.max || 40)) return aucun;
    G.pl[o.pid] = Object.assign({n: AC.uniqName(G, n, o.pid), av: av, pts: 0, tt: 0, ok: 0, streak: 0, res: {}, j: opts.now}, AC.identite(o));
    return {ch: true, imm: true};
  }
  const id = AC.identite(o);
  const idChange = id.nom !== P.nom || id.prenom !== P.prenom;
  if (idChange) Object.assign(P, id);
  if (P.n.replace(/ \d+$/, '') !== n) { P.n = AC.uniqName(G, n, o.pid); return {ch: true, imm: true}; }
  if (av && P.av !== av) { P.av = av; return {ch: true, imm: false}; }
  return idChange ? {ch: true, imm: false} : aucun;
};
