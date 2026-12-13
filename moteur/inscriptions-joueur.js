/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
/* Moteur de jeu, lot 2 : inscription côté joueur (changement de génération, message d'inscription, réinscription). */
/* Charger après : const AC = {}; et AC.AV (liste des avatars). */

// Au changement de génération de séance (« Nouvelle partie »), le joueur repart à zéro :
// s'il avait déjà une génération, on crée un nouvel identifiant. Renvoie {me, changed}.
AC.nouvelleGeneration = function (me, gen, rid) {
  if (!gen || me.gen === gen) return {me: me, changed: false};
  let m = me;
  if (me.gen !== undefined) m = {pid: 'p' + rid(8)};
  m.gen = gen;
  return {me: m, changed: true};
};

// Message d'inscription envoyé à la TDC. Met à jour le joueur (pseudo, avatar).
AC.messageInscription = function (me, n, re) {
  me.n = n; me.av = me.av || AC.AV[0];
  return {k: 'J', n: n, av: me.av, re: re ? 1 : 0, g: me.gen};
};

// Réinscription automatique : si le joueur a un pseudo, que la TDC ne le connaît pas encore
// et que la dernière inscription date de plus de 6 s. Renvoie le message ou null.
AC.messageReinscription = function (me, pub, dejaInscrit, lastJoin, now) {
  if (!(me.n && pub && !dejaInscrit && now - lastJoin > 6000)) return null;
  return {k: 'J', n: me.n, av: me.av || '', g: me.gen};
};
