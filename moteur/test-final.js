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
  // Tirage : répartition par thème (±1 de la proportion), puis équilibre par niveau dans chaque thème.
  function tirer(banque, graine, total) {
    total = total || TOTAL;
    const rnd = prng('tirage|' + graine);
    const parTheme = {};
    for (const q of banque) (parTheme[q.theme] = parTheme[q.theme] || []).push(q);
    const effectifs = {}; for (const t of Object.keys(parTheme)) effectifs[t] = parTheme[t].length;
    const cibles = repartir(effectifs, total);
    let choisies = [];
    for (const t of Object.keys(parTheme)) {
      const pool = parTheme[t], k = cibles[t] || 0;
      const niveaux = {};
      for (const q of pool) (niveaux[q.niveau] = niveaux[q.niveau] || []).push(q);
      const parNiveau = {}; for (const n of Object.keys(niveaux)) parNiveau[n] = niveaux[n].length;
      const cibleNiveau = repartir(parNiveau, k);
      const pris = [];
      for (const n of Object.keys(niveaux)) {
        pris.push(...melanger(niveaux[n], rnd).slice(0, cibleNiveau[n] || 0));
      }
      // Complément si un niveau était trop petit
      if (pris.length < k) {
        const reste = melanger(pool.filter(q => !pris.includes(q)), rnd);
        pris.push(...reste.slice(0, k - pris.length));
      }
      choisies.push(...pris);
    }
    choisies = melanger(choisies, rnd);
    return choisies.slice(0, total);
  }
  // Ordre propre à chaque étudiant : questions et réponses mélangées (la lettre attribuée reste traçable).
  function ordreEtudiant(questions, graine) {
    const rnd = prng('etudiant|' + graine);
    return melanger(questions, rnd).map(q => {
      const bonne = q.propositions['ABCD'.indexOf(q.bonne_lettre)];
      const ordre = melanger(q.propositions.map((t, i) => i), rnd);
      return { num: q.num, enonce: q.enonce, choix: ordre.map(i => q.propositions[i]), bonneIndex: ordre.indexOf('ABCD'.indexOf(q.bonne_lettre)), bonne };
    });
  }
  // Barème (règle 33) : bonne +1, mauvaise −1/3, « Je ne sais pas » 0 ; note sur 20, plancher 0.
  function noter(bonnes, mauvaises) {
    const brut = 0.4 * (bonnes - mauvaises / 3);
    const note = Math.max(0, Math.round(brut * 10) / 10);
    return { note, reussite: note >= SEUIL, bonnes, mauvaises, blanches: TOTAL - bonnes - mauvaises };
  }
  // Réponses : { num: indexChoisi | 'nsp' }. Corrige contre la clé (bonneIndex) de l'ordre de l'étudiant.
  function corriger(ordre, reponses) {
    let bonnes = 0, mauvaises = 0;
    for (const q of ordre) {
      const r = reponses[q.num];
      if (r === undefined || r === 'nsp') continue;
      if (r === q.bonneIndex) bonnes++; else mauvaises++;
    }
    return noter(bonnes, mauvaises);
  }
  // Validation définitive : après ce point, plus de modification.
  function valider(etat) {
    if (etat.valide) return etat;
    return Object.assign({}, etat, { valide: true });
  }
  const api = { TOTAL, SEUIL, prng, repartir, tirer, ordreEtudiant, noter, corriger, valider };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { TEST: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
