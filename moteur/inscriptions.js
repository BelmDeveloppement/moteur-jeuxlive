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
  const max = opts.max || 40, n = String(o.n || '?').trim().slice(0, 16) || '?';
  const P = G.pl[o.pid];
  if (!P) {
    if (Object.keys(G.pl).length >= max) return aucun;
    G.pl[o.pid] = {n: AC.uniqName(G, n, o.pid), pts: 0, tt: 0, ok: 0, streak: 0, res: {}, j: opts.now};
    return {ch: true, imm: true};
  }
  if (P.n.replace(/ \d+$/, '') !== n) { P.n = AC.uniqName(G, n, o.pid); return {ch: true, imm: true}; }
  return aucun;
};
