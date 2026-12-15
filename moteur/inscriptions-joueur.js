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

// Identité (règle 33) : nom et prénom saisis à l'inscription, transmis en clair avec le pseudo.
// Renvoie {nom, prenom} nettoyés (espaces retirés, 40 caractères au plus).
AC.identite = function (o) {
  const nettoie = v => String(v == null ? '' : v).trim().slice(0, 40);
  return {nom: nettoie(o && o.nom), prenom: nettoie(o && o.prenom)};
};

// Message d'inscription envoyé à la TDC. Met à jour le joueur (pseudo, avatar, identité).
AC.messageInscription = function (me, n, re, id) {
  me.n = n; me.av = me.av || AC.AV[0];
  const m = {k: 'J', n: n, av: me.av, re: re ? 1 : 0, g: me.gen};
  if (id) { Object.assign(me, AC.identite(id)); Object.assign(m, AC.identite(id)); }
  return m;
};

// Réinscription automatique : si le joueur a un pseudo, que la TDC ne le connaît pas encore
// et que la dernière inscription date de plus de 6 s. Renvoie le message ou null.
AC.messageReinscription = function (me, pub, dejaInscrit, lastJoin, now) {
  if (!(me.n && pub && !dejaInscrit && now - lastJoin > 6000)) return null;
  const m = {k: 'J', n: me.n, av: me.av || '', g: me.gen};
  if (me.nom !== undefined) { m.nom = me.nom; m.prenom = me.prenom; }
  return m;
};
