/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
/* Moteur de jeu, lot 3 : création d'une séance et remise à zéro (« Nouvelle partie »). */
/* Charger après : const AC = {}; et AC.rid (transport/relais.js). */

// Crée l'état d'une séance. Génération = horodatage de création : les inscriptions
// d'une génération antérieure sont ignorées (voir inscriptions.js).
AC.creerSeance = function (o) {
  const fixed = o.fixed === undefined ? !o.test : o.fixed;   // vraie séance : adresse joueur fixe (celle du PowerPoint)
  const t = o.now, sec = Math.floor(t / 1000);
  return {
    gen: t, reports: [], v: sec, kseq: sec, rescue: !!o.test, test: !!o.test,
    sid: (o.sidBase || '') + (fixed ? '' : o.rid(6)),
    relay: o.rl || o.relayDefaut, pl: {}, moved: {}, cur: null, played: {}, qdone: {}, auto: 'direct',
    pend: null, slideSeen: 0, lastSlide: null, ended: false, autoRev: false, t0: t
  };
};

// « Nouvelle partie » : remet à zéro joueurs, points et Questions jouées, et change la génération.
// Les signalements sont conservés. Modifie G et le renvoie.
AC.remettreAZero = function (G, now) {
  G.T = null; G.pl = {}; G.moved = {}; G.cur = null; G.played = {}; G.qdone = {}; G.ended = false; G.pend = null; G.lastSlide = null; G.gen = now;
  return G;
};
