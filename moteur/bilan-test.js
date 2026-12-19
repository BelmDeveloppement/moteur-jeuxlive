/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Bilan du test final (règles 33 et 34) : réception des messages des joueurs, réponses en cours,
   validations arrivées avant l'inscription, correction sans perte silencieuse. Logique pure, sans écran. */
(function (root) {
  const TEST = (typeof module !== 'undefined' && module.exports) ? require('./test-final.js') : root.AC.TEST;

  // Ne garde que des réponses valides : numéro de question => indice 0 à 3 ou 'nsp'.
  function nettoyer(rep) {
    if (!rep || typeof rep !== 'object') return null;
    const out = {};
    for (const [k, v] of Object.entries(rep)) {
      if (!/^\d{1,4}$/.test(k)) continue;
      if (v === 'nsp' || (Number.isInteger(v) && v >= 0 && v <= 3)) out[k] = v;
    }
    return out;
  }

  // Rattache au joueur les messages reçus avant son inscription.
  function rattacher(etat, pid) {
    const p = etat.enAttente.get(pid);
    if (!p) return;
    etat.enAttente.delete(pid);
    if (p.type === 'V') { etat.valides.set(pid, p.rep); etat.enCours.delete(pid); }
    else if (!etat.valides.has(pid)) etat.enCours.set(pid, p.rep);
  }

  // etat = { joueurs: Map, valides: Map, enCours: Map, enAttente: Map }. Renvoie true si quelque chose a changé.
  function appliquer(etat, o, pid) {
    if (!o || !pid) return false;
    if (o.k === 'J') {
      if (!o.n || etat.joueurs.has(pid)) return false;
      etat.joueurs.set(pid, { pid, n: String(o.n).slice(0, 16), av: String(o.av || '').slice(0, 16), pts: 0,
        nom: String(o.nom || '').trim().slice(0, 40), prenom: String(o.prenom || '').trim().slice(0, 40) });
      rattacher(etat, pid);
      return true;
    }
    if (o.k === 'E' || o.k === 'V') {
      const rep = nettoyer(o.rep);
      if (!rep || etat.valides.has(pid)) return false;          // validation définitive, une seule fois
      if (etat.enAttente.get(pid) && etat.enAttente.get(pid).type === 'V' && o.k === 'E') return false;
      if (etat.joueurs.has(pid)) {
        if (o.k === 'V') { etat.valides.set(pid, rep); etat.enCours.delete(pid); }
        else etat.enCours.set(pid, rep);
      } else {
        etat.enAttente.set(pid, { type: o.k, rep });            // inscription pas encore reçue : on garde
      }
      return true;
    }
    return false;
  }

  // Correction d'un étudiant. Une question sans clé ou absente de la banque est signalée, jamais ignorée.
  // o = { rep, statut, tirage (choix de l'étudiant), cle, banque, neutralisees (facultatif : numéros retirés du calcul) }
  // Une question neutralisée est listée (« neutralisée ») mais ne compte pour personne ; la note est recalculée sur les questions restantes.
  function corrigerEtudiant(o) {
    const erreurs = [], lignes = [], ordre = [];
    const neu = new Set((o.neutralisees || []).map(Number));
    const parNum = new Map((o.banque || []).map(q => [q.num, q]));
    for (const c of o.tirage || []) {
      const q = parNum.get(c.num);
      const kc = o.cle && o.cle[String(c.num)];
      if (!q) { erreurs.push('question ' + c.num + ' absente de la banque'); continue; }
      if (!kc || typeof kc[0] !== 'number') { erreurs.push('question ' + c.num + ' : clé absente ou illisible'); continue; }
      const bonne = TEST.positionBonne(c, 'ABCD'[kc[0]]);
      const rep = o.rep ? o.rep[c.num] : undefined;
      if (neu.has(Number(c.num))) {
        lignes.push({ num: c.num, enonce: q.enonce, reponse: rep === undefined ? 'sans réponse' : rep === 'nsp' ? 'Je ne sais pas' : c.propositions[c.perm[rep]],
          bonne: c.propositions[c.perm[bonne]], resultat: 'neutralisée', neutralisee: true });
        continue;
      }
      ordre.push({ num: c.num, bonneIndex: bonne });
      lignes.push({
        num: c.num, enonce: q.enonce,
        reponse: rep === undefined ? 'sans réponse' : rep === 'nsp' ? 'Je ne sais pas' : c.propositions[c.perm[rep]],
        bonne: c.propositions[c.perm[bonne]],
        resultat: rep === undefined || rep === 'nsp' ? 'sans point' : rep === bonne ? '+1' : '−1/3'
      });
    }
    const r = erreurs.length === 0 && ordre.length ? TEST.corriger(ordre, o.rep || {}, neu.size ? ordre.length : undefined) : null;
    return { r, lignes, erreurs, statut: o.statut };
  }

  // Message d'inscription du joueur (règle 33) : pseudo obligatoire, nom et prénom obligatoires.
  // Renvoie { erreur } ou { message }.
  function preparerInscription(pid, o) {
    const nettoie = (v, l) => String(v == null ? '' : v).trim().slice(0, l);
    const n = nettoie(o && o.pseudo, 16), nom = nettoie(o && o.nom, 40), prenom = nettoie(o && o.prenom, 40);
    if (!n) return { erreur: 'Saisissez un pseudo.' };
    if (!nom || !prenom) return { erreur: 'Saisissez votre nom et votre prénom.' };
    // equipe (règle 13) : optionnelle, pour les jeux en mode équipes ; absente en mode individuel.
    const equipe = o && o.equipe ? nettoie(o.equipe, 10) : '';
    const message = { k: 'J', pid, n, av: nettoie(o.av, 16), nom, prenom };
    if (equipe) message.equipe = equipe;
    return { message };
  }

  const api = { nettoyer, appliquer, corrigerEtudiant, preparerInscription };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { BILAN: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
