/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Bouton « Signaler » toujours visible dans le bandeau du haut (règle 11), chez le joueur et dans la tour.
   Dans la tour, un second bouton ouvre la revue du backlog et rappelle le nombre de signalements à approuver.
   Affichage seulement : la logique est dans signalements.js. */
(function (root) {
  'use strict';
  const libelleRevue = n => 'Revue du backlog (' + (+n || 0) + ')';
  /* o : { apres : bouton du bandeau après lequel se placer ; types : liste proposée (vide : pas de choix) ;
           envoyer(type, texte) -> message à afficher (commence par ✗ si le signalement est refusé) ; revue : fonction, tour seulement } */
  function monter(o) {
    const E = (b, t, cl, id) => { const e = document.createElement(b); if (t) e.textContent = t; if (cl) e.className = cl; if (id) e.id = id; return e; };
    const B = (t, id, second) => { const b = E('button', t, 'action' + (second ? ' second' : ''), id); b.type = 'button'; return b; };
    const ouvrir = B('Signaler', 'btn-signal-ouvrir', true), fen = E('dialog', '', '', 'fen-signal'); fen.setAttribute('aria-label', 'Signaler un problème');
    const type = E('select', '', '', 'signal-type'), lt = E('label', 'Type de problème'); lt.htmlFor = 'signal-type'; (o.types || []).forEach(t => type.add(new Option(t, t)));
    const texte = E('textarea', '', '', 'signal-texte'), lx = E('label', 'Décrivez le problème'); lx.htmlFor = 'signal-texte'; texte.maxLength = 500;
    const envoi = B('Envoyer le signalement', 'btn-signaler'), fermer = B('Fermer', 'signal-fermer', true), etat = E('p', '', 'statut', 'statut-signal'), l = E('div', '', 'ligne'); etat.setAttribute('role', 'status'); l.append(envoi, fermer);
    fen.append(E('h2', 'Signaler un problème'), E('p', 'Un signalement n\'est pas anonyme. L\'enseignant l\'approuve ou le rejette.'));
    if ((o.types || []).length) fen.append(lt, type);
    fen.append(lx, texte, etat, l); document.body.append(fen); o.apres.after(ouvrir);
    ouvrir.onclick = () => { etat.textContent = ''; if (!fen.open) fen.showModal(); texte.focus(); };
    fermer.onclick = () => fen.close();
    envoi.onclick = () => {
      const t = texte.value.trim(); if (!t) { etat.textContent = '✗ Décrivez le problème avant d\'envoyer.'; return; }
      const m = o.envoyer(type.value, t); etat.textContent = m; if (!/^✗/.test(m)) texte.value = '';
    };
    let revue = null; if (o.revue) { revue = B(libelleRevue(0), 'btn-revue', true); revue.onclick = o.revue; ouvrir.after(revue); }
    return { compter(n) { if (revue) revue.textContent = libelleRevue(n); }, vider() { texte.value = ''; etat.textContent = ''; if (fen.open) fen.close(); }, bloquer() { ouvrir.disabled = true; } };
  }
  const api = { libelleRevue, monter };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { SIGNALER: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
