/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Test final noté (règle 33) : tirage, ordre par étudiant, barème, validation. Logique pure, sans banque. */
(function (root) {
  'use strict';
  const TOTAL = 50, SEUIL = 10;
  // Générateur pseudo-aléatoire reproductible (graine = session + étudiant).
  function prng(graine) {
    let s = 0; for (const c of String(graine)) s = (Math.imul(s, 31) + c.charCodeAt(0)) >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0; let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function melanger(liste, rnd) {
    const a = liste.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // Répartition proportionnelle par la méthode du plus fort reste : somme exacte = total.
  function repartir(effectifs, total) {
    const somme = Object.values(effectifs).reduce((x, y) => x + y, 0);
    const brut = {}; let base = 0;
    for (const k of Object.keys(effectifs)) {
      const exact = total * effectifs[k] / somme;
      brut[k] = { n: Math.floor(exact), reste: exact - Math.floor(exact) };
      base += brut[k].n;
    }
    let manque = total - base;
    for (const k of Object.keys(brut).sort((a, b) => brut[b].reste - brut[a].reste)) {
      if (manque <= 0) break;
      brut[k].n += 1; manque -= 1;
    }
    const out = {};
    for (const k of Object.keys(brut)) out[k] = Math.min(brut[k].n, effectifs[k]);
    return out;
  }
  // Dépaquette le format publiable compact (produit par les scripts de fabrication de banque) en
  // objets {num, theme, niveau, enonce, propositions} attendus par tirer()/choixEtudiant().
  // pub = { themes: [[label, ...] , ...], q: [[num, indexThème, niveau, enonce, propositions], ...] }
  // seance (facultatif) : un test par journée. pub.seances = { code : [[premier, dernier], ...] } donne les numéros de chaque séance ;
  // une séance absente de cette table, alors qu'elle existe, ne reçoit aucune question (jamais la banque entière par erreur).
  function depaqueter(pub, seance) {
    const labels = (pub.themes || []).map(t => t[0]);
    const plages = seance && pub.seances ? pub.seances[seance] || [] : null;
    return (pub.q || []).filter(q => !plages || plages.some(([a, b]) => q[0] >= a && q[0] <= b)).map(([num, ti, niveau, enonce, propositions]) =>
      ({ num, theme: labels[ti], niveau, enonce, propositions }));
  }
  function tirer(banque, graine, total) {
    total = total || TOTAL;
    const rnd = prng('tirage|' + graine);
    // 1) difficulté : répartition globale par niveau ; 2) thèmes : répartition dans chaque niveau.
    const parNiveau = {};
    for (const q of banque) (parNiveau[q.niveau] = parNiveau[q.niveau] || []).push(q);
    const effNiveau = {}; for (const n of Object.keys(parNiveau)) effNiveau[n] = parNiveau[n].length;
    const cibleNiveau = repartir(effNiveau, total);
    const choisies = [];
    for (const n of Object.keys(parNiveau)) {
      const pool = parNiveau[n];
      const parTheme = {};
      for (const q of pool) (parTheme[q.theme] = parTheme[q.theme] || []).push(q);
      const effTheme = {}; for (const t of Object.keys(parTheme)) effTheme[t] = parTheme[t].length;
      const cibleTheme = repartir(effTheme, cibleNiveau[n] || 0);
      for (const t of Object.keys(parTheme)) {
        choisies.push(...melanger(parTheme[t], rnd).slice(0, cibleTheme[t] || 0));
      }
    }
    return melanger(choisies, rnd).slice(0, total);
  }
  // Ordre propre à chaque étudiant : ordre des questions (celui du tirage) et ordre des réponses mélangés.
  // Ne dépend que de la session, de l'étudiant et du tirage : le joueur et la tour obtiennent le même résultat, sans clé.
  // Renvoie [{num, perm}] : perm[i] = position d'origine (0 à 3) de la proposition affichée en i.
  function choixEtudiant(tirage, graine) {
    const rnd = prng('etudiant|' + graine);
    const ordreQuestions = melanger(tirage.map(q => q.num), rnd);
    const parNum = {}; tirage.forEach(q => parNum[q.num] = q);
    return ordreQuestions.map(num => {
      const q = parNum[num];
      const n = q.propositions.length;
      return { num, perm: melanger([...Array(n).keys()], rnd), propositions: q.propositions, enonce: q.enonce };
    });
  }
  // Clé côté tour : position affichée de la bonne réponse pour un étudiant.
  function positionBonne(choix, bonneLettre) {
    const orig = 'ABCD'.indexOf(bonneLettre);
    return choix.perm.indexOf(orig);
  }
  // Compatibilité : ordre avec la bonne réponse repérée (utilisé par les tests et la tour).
  function ordreEtudiant(questions, graine) {
    return choixEtudiant(questions, graine).map(c => {
      const q = questions.find(x => x.num === c.num);
      return { num: c.num, enonce: c.enonce, choix: c.perm.map(i => q.propositions[i]), bonneIndex: positionBonne(c, q.bonne_lettre), bonne: q.propositions['ABCD'.indexOf(q.bonne_lettre)] };
    });
  }
  // Barème (règle 33) : bonne +1, mauvaise −1/3, « Je ne sais pas » 0 ; note sur 20, plancher 0.
  // total (facultatif) : nombre de questions comptées, inférieur à 50 si des questions sont neutralisées ; note = 20 × (b − m/3) ÷ total.
  function noter(bonnes, mauvaises, total) {
    total = total || TOTAL;
    const brut = (total === TOTAL ? 0.4 : 20 / total) * (bonnes - mauvaises / 3);
    const note = Math.max(0, Math.round(brut * 10) / 10);
    return { note, reussite: note >= SEUIL, bonnes, mauvaises, blanches: total - bonnes - mauvaises };
  }
  // Réponses : { num: indexChoisi | 'nsp' }. Corrige contre la clé (bonneIndex) de l'ordre de l'étudiant.
  function corriger(ordre, reponses, total) {
    let bonnes = 0, mauvaises = 0;
    for (const q of ordre) {
      const r = reponses[q.num];
      if (r === undefined || r === 'nsp') continue;
      if (r === q.bonneIndex) bonnes++; else mauvaises++;
    }
    return noter(bonnes, mauvaises, total);
  }
  // Validation définitive : après ce point, plus de modification.
  function valider(etat) {
    if (etat.valide) return etat;
    return Object.assign({}, etat, { valide: true });
  }
  const api = { TOTAL, SEUIL, prng, repartir, depaqueter, tirer, choixEtudiant, positionBonne, ordreEtudiant, noter, corriger, valider };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { TEST: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
