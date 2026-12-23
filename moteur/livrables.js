/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Livrables individuels : modèle à télécharger, fichier à renvoyer, suivi TDC, note (convention « livrables-modèles »).
   Logique pure, sans accès réseau ni stockage : le transport et IndexedDB restent dans les écrans. */
(function (root) {
  const VALEURS_CRITERE = [0, 2, 3, 5];
  const STATUT = {
    NON_TELECHARGE: '● non téléchargé',
    TELECHARGE: '● téléchargé, non reçu',
    RECU: '✓ reçu',
  };

  // Déclaration d'un livrable (une par page « Livrable » du PowerPoint).
  // { id, page, exercice, titre, chapitre, item, competence, modeleUrl, nomFichier }
  function declarer(liste) {
    const m = new Map();
    for (const l of liste) {
      if (!l || !l.id) throw new Error('livrable sans identifiant');
      m.set(l.id, Object.assign({}, l));
    }
    return m;
  }

  // Suivi : Map pid -> { [id]: { telecharge, recu, nom, prenom, nomFichier, contenu, date } }
  function etat(suivi, pid, id) {
    if (!suivi.has(pid)) suivi.set(pid, {});
    const par = suivi.get(pid);
    if (!par[id]) par[id] = { telecharge: false, recu: false };
    return par[id];
  }

  // En-tête obligatoire : nom et prénom saisis par l'étudiant (évaluation individuelle).
  function enteteComplete(e) {
    return !!(e && String(e.nom || '').trim() && String(e.prenom || '').trim());
  }

  function telechargement(suivi, pid, id) {
    etat(suivi, pid, id).telecharge = true;
    return { ok: true };
  }

  // Envoi définitif : refusé si l'en-tête est incomplet, ou si un fichier a déjà été reçu.
  function envoyer(suivi, pid, id, envoi) {
    if (!enteteComplete(envoi)) return { ok: false, raison: 'en-tête incomplet : nom et prénom requis' };
    if (!envoi.contenu) return { ok: false, raison: 'fichier vide' };
    const e = etat(suivi, pid, id);
    if (e.recu) return { ok: false, raison: 'envoi déjà reçu : l\'envoi est définitif' };
    Object.assign(e, { recu: true, nom: envoi.nom.trim(), prenom: envoi.prenom.trim(), nomFichier: envoi.nomFichier, contenu: envoi.contenu, date: envoi.date });
    return { ok: true };
  }

  function statut(suivi, pid, id) {
    const e = (suivi.get(pid) || {})[id];
    if (e && e.recu) return STATUT.RECU;
    if (e && e.telecharge) return STATUT.TELECHARGE;
    return STATUT.NON_TELECHARGE;
  }

  // Lignes du tableau de suivi TDC : une par joueur et par livrable.
  function tableauSuivi(joueurs, suivi, livrables) {
    const lignes = [];
    for (const j of joueurs) {
      for (const l of livrables.values()) {
        const e = (suivi.get(j.pid) || {})[l.id] || {};
        lignes.push({
          pseudo: j.pseudo, nom: e.nom || j.nom || '', prenom: e.prenom || j.prenom || '',
          exercice: l.exercice, titre: l.titre, statut: statut(suivi, j.pid, l.id), date: e.date || '',
        });
      }
    }
    return lignes;
  }

  // Note d'un livrable : trois critères notés 0, 2, 3 ou 5 ; total sur 15 ramené sur 20.
  // Renvoie null si un critère manque ou a une valeur hors échelle.
  function noteLivrable(criteres) {
    if (!Array.isArray(criteres) || criteres.length !== 3) return null;
    if (!criteres.every(c => VALEURS_CRITERE.includes(c))) return null;
    const total = criteres.reduce((s, c) => s + c, 0);
    return Math.round((total * 20 / 15) * 10) / 10;
  }

  // Note « au fil de l'eau » : moyenne à égalité de la note des Questions et de la moyenne des livrables notés.
  // Sans livrable noté, la note reste celle des Questions.
  function noteFilEau(noteQuestions, notesLivrables) {
    const notes = (notesLivrables || []).filter(n => typeof n === 'number');
    if (!notes.length) return noteQuestions;
    const moyLiv = notes.reduce((s, n) => s + n, 0) / notes.length;
    return Math.round(((noteQuestions + moyLiv) / 2) * 10) / 10;
  }

  // ---- Réception des fichiers des joueurs : nom de fichier normalisé et suivi (règle commune aux jeux 28 à 31) ----
  // Nom imposé : NOM_Prenom_jeuNN_<livrable>_AAAA-MM-JJ.<ext> (lettres sans accent, chiffres, tirets ; jamais d'espace).
  function nettoyer(s, majuscules) {
    let r = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return majuscules ? r.toUpperCase() : r;
  }
  function dateCourte(date) {
    const d = date ? new Date(date) : new Date();
    if (isNaN(d.getTime())) return '0000-00-00';
    const z = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }
  // o : { nom, prenom, jeu ('28'), livrable (id déclaré), date (ISO), nomOriginal }
  function nomFichierEnvoi(o) {
    if (!enteteComplete(o)) return null;
    const ext = (/\.([A-Za-z0-9]{1,5})$/.exec(String(o.nomOriginal || '')) || [])[1];
    const code = nettoyer(String(o.livrable || '').replace(/^j\d+-/i, ''), false) || 'livrable';
    return [nettoyer(o.nom, true), nettoyer(o.prenom, false), 'jeu' + nettoyer(o.jeu, false), code, dateCourte(o.date)].join('_') + '.' + (ext ? ext.toLowerCase() : 'bin');
  }
  // Fichier bien reçu ou non, pour chaque joueur inscrit et chaque livrable : liste à afficher et à exporter.
  const RECEPTION = { RECU: '✓ reçu', NON_RECU: '✗ non reçu' };
  function suiviReception(joueurs, suivi, livrables) {
    const lignes = [];
    for (const j of joueurs) {
      for (const l of livrables.values()) {
        const e = (suivi.get(j.pid) || {})[l.id] || {};
        lignes.push({
          pid: j.pid, pseudo: j.pseudo || j.n || '', nom: e.nom || j.nom || '', prenom: e.prenom || j.prenom || '',
          livrable: l.id, exercice: l.exercice, titre: l.titre,
          reception: e.recu ? RECEPTION.RECU : RECEPTION.NON_RECU, nomFichier: e.recu ? (e.nomFichier || '') : '', date: e.recu ? (e.date || '') : '',
        });
      }
    }
    return lignes;
  }
  function bilanReception(lignes) {
    const par = new Map();
    for (const x of lignes) {
      const b = par.get(x.livrable) || { livrable: x.livrable, exercice: x.exercice, titre: x.titre, recus: 0, attendus: 0 };
      b.attendus++; if (x.reception === RECEPTION.RECU) b.recus++;
      par.set(x.livrable, b);
    }
    return [...par.values()];
  }


  // Découpage d'un fichier encodé (base64) en morceaux compatibles avec le transport :
  // AC.CH caractères (1 500) pour ntfy (message de 4 Ko au plus), AC.CHW en WebSocket.
  function decouper(contenu, taille) {
    const t = taille || (typeof AC !== 'undefined' && AC.CH) || 1500;
    const out = [];
    for (let i = 0; i < contenu.length; i += t) out.push(contenu.slice(i, i + t));
    return out.length ? out : [''];
  }
  // Réassemblage : tolère l'ordre quelconque et les doublons (relais et ntfy peuvent rejouer un message).
  // Renvoie le contenu complet dès que tous les morceaux sont reçus, sinon null.
  function reassembleur() {
    const parts = new Map(); let n = null;
    return {
      recevoir(o) {
        if (!o || typeof o.i !== 'number' || typeof o.n !== 'number' || typeof o.d !== 'string') return null;
        n = o.n;
        parts.set(o.i, o.d);
        if (parts.size < n) return null;
        let s = ''; for (let i = 0; i < n; i++) { if (!parts.has(i)) return null; s += parts.get(i); }
        return s;
      },
      manquants() { if (n == null) return []; const r = []; for (let i = 0; i < n; i++) if (!parts.has(i)) r.push(i); return r; },
    };
  }

  const api = { nomFichierEnvoi, suiviReception, bilanReception, RECEPTION, decouper, reassembleur, declarer, telechargement, envoyer, statut, tableauSuivi, noteLivrable, noteFilEau, enteteComplete, STATUT, VALEURS_CRITERE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { LIVRABLES: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
