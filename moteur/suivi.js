/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Suivi élève par élève (règle 44) : qui a répondu, qui n'a pas encore répondu. Jamais la réponse choisie, ni son exactitude.
   Les noms passent de la tour à l'écran projeté par un canal interne au navigateur (BroadcastChannel) : ils ne circulent pas sur le relais.
   Conséquence : l'écran projeté doit être ouvert depuis la tour, sur le même PC et dans le même navigateur. */
(function (root) {
  'use strict';
  const MENTIONS = { question: ['● en attente', '✓ a répondu'], livrable: ['● en attente', '✓ reçu'], test: ['● en cours', '✓ terminé'] };
  const parNom = (a, b) => (a.nom + ' ' + a.prenom).localeCompare(b.nom + ' ' + b.prenom, 'fr');
  // joueurs : [{ pid, nom, prenom, pseudo, av }], déjà comptés une seule fois par étudiant (règle 8). fait(pid) -> booléen.
  function lignes(joueurs, fait, type) {
    const m = MENTIONS[type] || MENTIONS.question;
    return [...joueurs].sort(parNom).map(j => { const ok = !!fait(j.pid); return { av: j.av || '', prenom: j.prenom, nom: j.nom, pseudo: j.pseudo, ok, mention: m[ok ? 1 : 0] }; });
  }
  const attenteDabord = l => l.filter(x => !x.ok).concat(l.filter(x => x.ok));
  function total(l, type) {
    const n = l.filter(x => x.ok).length, s = n > 1 ? 's' : '';
    return (type === 'livrable' ? `${n} fichier${s} reçu${s}` : type === 'test' ? `${n} test${s} terminé${s}` : `${n} réponse${s}`) + ` sur ${l.length}`;
  }
  // Ce que l'écran projeté reçoit : ni pseudo (il servirait à relier un nom au classement), ni réponse.
  const pourProjection = l => l.map(x => ({ av: x.av, prenom: x.prenom, nom: x.nom, ok: x.ok, mention: x.mention }));

  const nomCanal = sid => 'jeuxlive-suivi-' + sid;
  function emetteur(sid, BC) {
    const C = BC || root.BroadcastChannel; if (!C) return { envoyer() {}, fermer() {} };
    const c = new C(nomCanal(sid)); let dernier = null;
    c.onmessage = e => { if (e.data && e.data.k === 'demande' && dernier) c.postMessage(dernier); };
    return { envoyer(o) { dernier = Object.assign({ k: 'suivi' }, o); c.postMessage(dernier); }, fermer() { c.close(); } };
  }
  function recepteur(sid, f, BC) {
    const C = BC || root.BroadcastChannel; if (!C) return { fermer() {} };
    const c = new C(nomCanal(sid)); c.onmessage = e => { if (e.data && e.data.k === 'suivi') f(e.data); };
    c.postMessage({ k: 'demande' }); return { demander() { c.postMessage({ k: 'demande' }); }, fermer() { c.close(); } };
  }
  // Une case par élève : mot et symbole, jamais la couleur seule (règle 9).
  function dessiner(zone, l) {
    zone.replaceChildren(...l.map(x => {
      const d = document.createElement('div'), a = document.createElement('span'), n = document.createElement('span'), m = document.createElement('strong');
      d.className = 'eleve' + (x.ok ? ' fait' : ''); a.className = 'av'; a.textContent = x.av; n.className = 'nom'; n.textContent = `${x.prenom} ${x.nom}`;
      if (x.pseudo) { const p = document.createElement('small'); p.textContent = x.pseudo; n.append(p); }
      m.textContent = x.mention; d.append(a, n, m); return d;
    }));
  }
  const api = { MENTIONS, lignes, attenteDabord, total, pourProjection, nomCanal, emetteur, recepteur, dessiner };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { SUIVI: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
