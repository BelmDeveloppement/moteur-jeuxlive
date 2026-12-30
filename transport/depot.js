/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Dépôt différé d'un fichier : l'étudiant dépose, la tour vient chercher plus tard, même si elle était fermée au moment de l'envoi.
   Le fichier, déjà chiffré, est découpé en parties. Une partie = un sujet du relais « ac<séance>f<fid>p<n>k » ; le suffixe « k » garde la
   dernière valeur de chaque clé et permet d'effacer. L'en-tête scellé part en dernier : s'il existe, le fichier est complet.
   Tout passe par WebSocket, avec accusé du relais pour chaque message ; jamais par ntfy (messages limités à 4 Ko).
   Limites du relais (hub.js) : 65 536 caractères par message, 900 000 par sujet, conservation 90 jours après la dernière activité. */
(function (root) {
  'use strict';
  const TAILLE = 48000, PAR_SUJET = 15, MAX_OCTETS = 10 * 1024 * 1024, ATTENTE = 15000, ESSAIS = 4;
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const sujetPartie = (sid, fid, p) => 'ac' + sid + 'f' + fid + 'p' + p + 'k';
  const sujetEntetes = sid => 'ac' + sid + 'fentete';          // ne pas finir par h, s ou k : le relais n'y garderait pas tout
  const nbSujets = n => Math.ceil(n / PAR_SUJET);
  const decouper = ct => { const o = []; for (let i = 0; i < ct.length; i += TAILLE) o.push(ct.slice(i, i + TAILLE)); return o; };
  const alea = () => Math.random().toString(36).slice(2, 12);

  // Liaison courte, ouverte pour un dépôt ou une lecture puis fermée : la tour ne cumule pas les abonnements.
  function ouvrir(base, sid, WS) {
    return new Promise((ok, ko) => {
      const w = new (WS || root.WebSocket)(base + (base.indexOf('?') > 0 ? '&' : '?') + 'room=' + encodeURIComponent(sid)), acc = new Map(), abo = new Map();
      const t = setTimeout(() => { ko(new Error('relais injoignable')); try { w.close(); } catch (e) { /* déjà fermé */ } }, ATTENTE);
      const l = {
        publier: (sujet, texte) => new Promise((o, k) => {
          const u = alea(), d = setTimeout(() => { acc.delete(u); k(new Error('pas d\'accusé du relais')); }, ATTENTE);
          acc.set(u, { o: () => { clearTimeout(d); o(); }, k: e => { clearTimeout(d); k(e); } });
          try { w.send(JSON.stringify({ a: 'pub', t: sujet, m: texte, u })); } catch (e) { acc.delete(u); clearTimeout(d); k(e); }
        }),
        abonner: (sujet, f) => { abo.set(sujet, f); w.send(JSON.stringify({ a: 'sub', t: sujet, since: 0 })); },
        fermer: () => { try { w.close(); } catch (e) { /* déjà fermé */ } },
      };
      w.onopen = () => { clearTimeout(t); ok(l); };
      w.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.a === 'ack' && acc.has(m.u)) { const a = acc.get(m.u); acc.delete(m.u); a.o(); }
        if (m.a === 'msg' && abo.has(m.t)) abo.get(m.t)(m.m);
      };
      w.onclose = w.onerror = () => { clearTimeout(t); const e = new Error('liaison coupée'); ko(e); for (const a of acc.values()) a.k(e); acc.clear(); };
    });
  }

  // o : { base, sid, fid, ct (base64 chiffré), entete (objet scellé), progres(fait, total), WS }. Rejette si le relais n'a pas tout confirmé.
  async function deposer(o) {
    const m = decouper(o.ct), total = m.length + 1; let l = null, echecs = 0;
    const envoi = async (sujet, texte) => {
      for (;;) {
        try { if (!l) l = await ouvrir(o.base, o.sid, o.WS); await l.publier(sujet, texte); return; }
        catch (e) { if (l) l.fermer(); l = null; if (++echecs >= ESSAIS) throw e; await pause((o.pause || 1500) * echecs); }
      }
    };
    try {
      for (let i = 0; i < m.length; i++) { await envoi(sujetPartie(o.sid, o.fid, Math.floor(i / PAR_SUJET)), JSON.stringify({ k: 'm' + i, v: m[i] })); if (o.progres) o.progres(i + 1, total); }
      await envoi(sujetEntetes(o.sid), JSON.stringify(o.entete)); if (o.progres) o.progres(total, total);
    } finally { if (l) l.fermer(); }
    return m.length;
  }

  // o : { base, sid, fid, n (nombre de morceaux), delai, WS }. Renvoie le base64 complet, ou null si un morceau manque.
  async function lire(o) {
    if (!(Number.isInteger(o.n) && o.n > 0 && o.n * TAILLE <= MAX_OCTETS * 1.4 + TAILLE)) return null;
    const l = await ouvrir(o.base, o.sid, o.WS), parts = new Map();
    try {
      return await new Promise(ok => {
        let t = setTimeout(() => ok(null), o.delai || 30000);
        const recu = texte => {
          let x; try { x = JSON.parse(texte); } catch (e) { return; }
          const i = +String(x.k).slice(1); if (typeof x.v !== 'string' || !(i >= 0 && i < o.n)) return;
          parts.set(i, x.v); clearTimeout(t); t = setTimeout(() => ok(null), o.delai || 30000);
          if (parts.size === o.n) { clearTimeout(t); let s = ''; for (let k = 0; k < o.n; k++) s += parts.get(k); ok(s); }
        };
        for (let p = 0; p < nbSujets(o.n); p++) l.abonner(sujetPartie(o.sid, o.fid, p), recu);
      });
    } finally { l.fermer(); }
  }

  // Efface du relais les fichiers donnés : liste de { fid, n }.
  async function effacer(o) {
    const l = await ouvrir(o.base, o.sid, o.WS);
    try { for (const f of o.fichiers) for (let i = 0; i < f.n; i++) await l.publier(sujetPartie(o.sid, f.fid, Math.floor(i / PAR_SUJET)), JSON.stringify({ k: 'm' + i, v: null })); }
    finally { l.fermer(); }
  }

  // Publie de petits messages (accusés, signalements) avec confirmation du relais : liste de [sujet, objet].
  async function publier(o) {
    const l = await ouvrir(o.base, o.sid, o.WS);
    try { for (const [s, x] of o.messages) await l.publier(s, JSON.stringify(x)); } finally { l.fermer(); }
  }

  const api = { publier, deposer, lire, effacer, sujetEntetes, sujetPartie, decouper, TAILLE, PAR_SUJET, MAX_OCTETS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { DEPOT: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
