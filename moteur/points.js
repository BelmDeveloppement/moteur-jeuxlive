/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
/* Moteur de jeu, lot 4 : calcul des points (barème). */
/* Charger après : const AC = {}; et les constantes de regles.js (BASE, SPEED, STREAK, STREAKMAX, LATE, GRACE). */

// Question à une réponse. ms : délai de réponse ; dur : durée du chrono (s) ;
// serie : bonnes réponses consécutives avant celle-ci ; mult : 2 pour la question finale.
// Réponse tardive (après le chrono + tolérance) : moitié des points de base, sans bonus ; la série continue.
AC.gainUneReponse = function (ms, dur, serie, mult) {
  const late = ms > dur * 1000 + AC.GRACE;
  const base = late ? Math.round(AC.BASE * AC.LATE) : AC.BASE;
  const speed = late ? 0 : Math.round(AC.SPEED * Math.max(0, 1 - ms / (dur * 1000)));
  const st = late ? 0 : AC.STREAK * Math.min(serie, AC.STREAKMAX);
  return {late: late, base: base, speed: speed, st: st, gain: (base + speed + st) * mult};
};

// Question à plusieurs réponses : un point par réponse exacte (BASE par bonne réponse), tardive = moitié.
AC.gainPlusieursReponses = function (nOK, ms, dur, mult) {
  const late = ms > dur * 1000 + AC.GRACE;
  return {late: late, gain: Math.round(nOK * AC.BASE * (late ? AC.LATE : 1)) * mult};
};
