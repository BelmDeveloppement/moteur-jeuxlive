/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
/* Moteur JeuxLive : exports de séance (règle 34). Logique pure : zip et xlsx écrits à la main, sans dépendance. */
/* Le numéro et le titre du jeu viennent de la configuration du jeu (CONFIG_JEU), jamais écrits en dur ici. */
(function (root) {
  'use strict';
  const LIVRABLES = (typeof module !== 'undefined' && module.exports) ? require('./livrables.js') : root.AC.LIVRABLES;
  const COPIE = '© 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.';
  const enc = new TextEncoder();

  // ---- zip (sans compression) ----
  const CRCT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRCT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function concat(parts) { let n = 0; parts.forEach(p => n += p.length); const o = new Uint8Array(n); let k = 0; parts.forEach(p => { o.set(p, k); k += p.length; }); return o; }
  function zipStore(files) {
    const parts = [], central = []; let off = 0;
    for (const f of files) {
      const nb = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nb.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), nb, f.data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nb.length, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), nb);
      off += 30 + nb.length + sz;
    }
    let csize = 0; central.forEach(p => csize += p.length);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csize, true); end.setUint32(16, off, true);
    return concat([...parts, ...central, new Uint8Array(end.buffer)]);
  }

  // ---- xlsx minimal, mis en forme : en-têtes figés et en gras, filtres, une décimale sur les notes ----
  function colName(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function xmlEsc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function sheetXml(sh, idx) {
    const rows = sh.rows, nc = Math.max(...rows.map(r => r.length), 1);
    let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"' + (idx === 0 ? ' tabSelected="1"' : '') + '><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
    x += '<cols>' + sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols><sheetData>';
    rows.forEach((r, ri) => {
      x += `<row r="${ri + 1}">`;
      r.forEach((v, ci) => {
        const ref = colName(ci) + (ri + 1), decLigne = sh.decRows ? sh.decRows.includes(ri) : true, st = ri === 0 ? 1 : ((sh.dec || []).includes(ci) && decLigne && typeof v === 'number' ? 2 : 0);
        if (v === null || v === undefined || v === '') x += `<c r="${ref}" s="${st}"/>`;
        else if (typeof v === 'number') x += `<c r="${ref}" s="${st}"><v>${v}</v></c>`;
        else x += `<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
      });
      x += '</row>';
    });
    x += '</sheetData>';
    if (sh.filter) x += `<autoFilter ref="A1:${colName(nc - 1)}${sh.last}"/>`;
    return x + '</worksheet>';
  }
  function xlsxBuild(sheets) {
    const H0 = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const files = [];
    files.push({ name: '[Content_Types].xml', data: enc.encode(H0 + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>') });
    files.push({ name: '_rels/.rels', data: enc.encode(H0 + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>') });
    files.push({ name: 'xl/workbook.xml', data: enc.encode(H0 + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, i) => `<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets><definedNames>' + sheets.map((s, i) => s.filter ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xmlEsc(s.name)}'!$A$1:$${colName(Math.max(...s.rows.map(r => r.length)) - 1)}$${s.last}</definedName>` : '').join('') + '</definedNames></workbook>') });
    files.push({ name: 'xl/_rels/workbook.xml.rels', data: enc.encode(H0 + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`) });
    files.push({ name: 'xl/styles.xml', data: enc.encode(H0 + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>') });
    sheets.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: enc.encode(sheetXml(s, i)) }));
    return zipStore(files);
  }

  // ---- export d'une séance du test final (règle 34) ----
  // cfg : { numero, titre, date (AAAA-MM-JJ), seuil }   d : { qs, joueurs, score(joueur) -> {note, b, m, s}, cours? }
  // d.cours (facultatif, note « au fil de l’eau », règle 34) : { n (réponses exactes possibles pour les Questions de cours posées),
  //   lignes(joueur) -> [{ num, serie, reponse, bonne, ok (réponses exactes obtenues), max (réponses exactes attendues, 1 par défaut), pts }] }
  // Règle 26 : une Question à plusieurs réponses rapporte un point par réponse exacte.
  // Note cours /20 = 20 × (réponses exactes ÷ réponses possibles), une décimale ; une Question non répondue compte 0.
  function coursDe(C, p) {
    // x.ok est un nombre de réponses exactes obtenues sur la ligne (1 par défaut pour une Question
    // à une seule réponse ; davantage pour une Question à plusieurs réponses, règle 26) : on les additionne,
    // on ne compte pas 1 par ligne répondue (une Question partiellement juste ne vaut pas une Question entière).
    const l = C ? (C.lignes(p) || []) : [], j = l.reduce((a, x) => a + (Number(x.ok) || 0), 0);
    return { l, j, note: C && C.n ? Math.round(200 * j / C.n) / 10 : 0 };
  }
  // Livrables (convention « livrables-modèles ») : une note par livrable noté, ou null si non noté
  // (« en attente », exclu du calcul, règle « convention-livrables-modeles »).
  // L : { items: [{ id, titre }], noteDe(p, id) -> note /20 ou null }
  function livrablesDe(L, p) {
    const lignes = (L ? (L.items || []) : []).map(it => {
      const n = L.noteDe(p, it.id);
      return { id: it.id, titre: it.titre, note: (typeof n === 'number') ? n : null };
    });
    const notes = lignes.filter(x => x.note != null).map(x => x.note);
    return { lignes, notes };
  }
  // Note « au fil de l'eau » combinée (règle commune du moteur, AC.LIVRABLES.noteFilEau) : moyenne à
  // égalité de la note des Questions (coursDe) et de la moyenne des livrables notés. Sans livrable
  // déclaré ou sans livrable noté, la note reste celle des Questions (comportement inchangé).
  function noteCoursCombinee(C, L, p) {
    const c = coursDe(C, p);
    if (!L) return c.note;
    return LIVRABLES.noteFilEau(c.note, livrablesDe(L, p).notes);
  }
  // Renvoie { nomZip, fichiers } : nomZip = « numéro-date.zip » ; chaque fichier porte le numéro du jeu en préfixe.
  function exporterTestFinal(cfg, d) {
    if (!cfg || !String(cfg.numero || '').trim()) throw new Error('Numéro de jeu manquant (AC.CONFIG.numero)');
    const num = String(cfg.numero).trim(), seuil = cfg.seuil == null ? 10 : cfg.seuil, date = cfg.date;
    const pre = num + '_';
    const fin = d.joueurs.filter(p => p.fin).map(p => ({ p, r: d.score(p) }));
    const enCours = d.joueurs.filter(p => !p.fin);
    const ok = fin.filter(x => x.r.note >= seuil).length;
    const notes = fin.map(x => x.r.note).sort((a, b) => a - b);
    const moy = notes.length ? notes.reduce((a, b) => a + b, 0) / notes.length : 0;
    const med = notes.length ? (notes.length % 2 ? notes[(notes.length - 1) / 2] : (notes[notes.length / 2 - 1] + notes[notes.length / 2]) / 2) : 0;
    const C = d.cours || null, L = d.livrables || null, cn = d.joueurs.map(p => noteCoursCombinee(C, L, p));
    const moyC = C && cn.length ? Math.round(10 * cn.reduce((a, b) => a + b, 0) / cn.length) / 10 : 0;
    const livStats = (() => {
      if (!L) return null;
      let notes = 0, total = 0;
      d.joueurs.forEach(p => { const lg = livrablesDe(L, p); total += lg.lignes.length; notes += lg.notes.length; });
      return { notes, total };
    })();
    const synth = [['Indicateur', 'Valeur'],
      ['Jeu', num + ' · ' + cfg.titre],
      ['Test final', 'Tirage de ' + d.qs.length + ' questions' + (d.qs.some(q => q.neu) ? ' dont ' + d.qs.filter(q => q.neu).length + ' neutralisée(s) (non comptées)' : '')],
      ['Étudiants inscrits', d.joueurs.length],
      ['Tests validés', fin.length],
      ['Moyenne /20', Math.round(moy * 10) / 10],
      ['Médiane /20', Math.round(med * 10) / 10],
      ['Réussite (≥ ' + seuil + '/20)', fin.length ? '✓ ' + ok + ' réussi(s) / ✗ ' + (fin.length - ok) + ' non réussi(s) sur ' + fin.length : '—'],
      ['Seuil de réussite', seuil + '/20']]
      .concat(C ? [['Questions de cours posées', C.n], ['Moyenne cours /20 (au fil de l’eau)', moyC]] : [])
      .concat(L ? [['Livrables notés', livStats.notes + ' / ' + livStats.total]] : [])
      .concat([['Date d’export', date], [COPIE]]);
    const triees = fin.slice().sort((a, b) => b.r.note - a.r.note);
    const classement = [['Rang', 'Équipe', 'Nom', 'Prénom', 'Note /20', 'Résultat', 'Bonnes', 'Mauvaises', 'Sans réponse'].concat(C ? ['Note cours /20', 'Cours : justes'].concat(L ? ['Livrables notés'] : []) : [])];
    const cC = p => {
      if (!C) return [];
      const c = coursDe(C, p), combinee = noteCoursCombinee(C, L, p);
      const base = [combinee, c.j + ' / ' + C.n];
      if (!L) return base;
      const lg = livrablesDe(L, p);
      return base.concat([lg.notes.length + ' / ' + lg.lignes.length]);
    };
    triees.forEach((x, k) => classement.push([k + 1, x.p.equipe || '', x.p.eleve, x.p.prenom, Math.round(x.r.note * 10) / 10, x.r.note >= seuil ? '✓ Réussi' : '✗ Non réussi', x.r.b, x.r.m, x.r.s].concat(cC(x.p))));
    enCours.forEach(p => classement.push(['—', p.equipe || '', p.eleve, p.prenom, '', '● en cours', '', '', ''].slice(0, 9).concat(cC(p))));
    classement.push([]); classement.push([COPIE]);
    const fichiers = [
      { name: pre + '01_synthese.xlsx', data: xlsxBuild([{ name: 'Synthèse', rows: synth, widths: [30, 60], dec: [1], decRows: C ? [5, 6, 10] : [5, 6], filter: false }]) },
      { name: pre + '02_classement.xlsx', data: xlsxBuild([{ name: 'Classement', rows: classement, widths: (C ? [8, 18, 20, 18, 11, 16, 10, 11, 13, 15, 15] : [8, 18, 20, 18, 11, 16, 10, 11, 13]).concat(C && L ? [15] : []), dec: C ? [4, 9] : [4], filter: true, last: 1 + fin.length + enCours.length }]) }];
    fin.concat(enCours.map(p => ({ p, r: null, draft: true }))).forEach((x, k) => {
      const p = x.p, rows = [['N°', 'Identifiant', 'Thème', 'Page', 'Question', 'Réponse donnée', 'Bonne réponse', 'Résultat']];
      d.qs.forEach((q, qi) => {
        const a = p.rep[qi]; let donnee, res;
        if (a == null) { donnee = '— aucune réponse'; res = '– Sans réponse'; }
        else if (a === 4) { donnee = 'Je ne sais pas'; res = '– Je ne sais pas (0 point)'; }
        else { donnee = (a + 1) + '. ' + q.o[p.perm[qi][a]]; res = p.perm[qi][a] === q.ok ? '✓ Bonne' : '✗ Mauvaise'; }
        if (q.neu) res = '⊘ Neutralisée (non comptée)';
        rows.push([qi + 1, q.id, q.theme, q.page, q.q, donnee, q.o[q.ok], res]);
      });
      rows.push([]);
      rows.push(['Note /20', '', '', '', '', '', '', x.draft ? '● en cours' : Math.round(x.r.note * 10) / 10]);
      rows.push([COPIE]);
      const nom = (p.eleve + '_' + p.prenom).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('eleve' + (k + 1));
      const feuilles = [{ name: 'Détail', rows, widths: [6, 10, 22, 8, 60, 40, 40, 24], dec: [7], decRows: [rows.length - 2], filter: true, last: 1 + d.qs.length }];
      if (C) {
        const c = coursDe(C, p), cr = [['N°', 'Série', 'Réponse donnée', 'Bonne réponse', 'Résultat', 'Points']];
        c.l.forEach(x => cr.push([x.num, x.serie || '', x.reponse || '— aucune réponse', x.bonne || '', (x.max || 1) <= x.ok ? '✓ Juste' : x.ok > 0 ? '◐ Partielle (' + x.ok + ' / ' + x.max + ')' : '✗ Faux', x.pts == null ? '' : x.pts]));
        const nl = cr.length - 1;
        cr.push([]);
        const decRowsCours = [nl + 2];
        if (L) {
          const lg = livrablesDe(L, p);
          const moyLiv = lg.notes.length ? Math.round(10 * lg.notes.reduce((a, b) => a + b, 0) / lg.notes.length) / 10 : null;
          cr.push(['Note Questions /20', '', '', '', c.note, '']);
          cr.push(['Questions justes', '', '', '', c.j + ' / ' + C.n, '']);
          cr.push(['Note livrables (moyenne) /20', '', '', '', moyLiv == null ? '—' : moyLiv, '']);
          cr.push(['Note cours /20 (au fil de l’eau)', '', '', '', noteCoursCombinee(C, L, p), '']);
          decRowsCours.push(nl + 4, nl + 5);
        } else {
          cr.push(['Note cours /20', '', '', '', c.note, '']);
          cr.push(['Questions justes', '', '', '', c.j + ' / ' + C.n, '']);
        }
        cr.push([COPIE]);
        feuilles.push({ name: 'Cours', rows: cr, widths: [8, 40, 40, 30, 14, 10], dec: [4], decRows: decRowsCours, filter: true, last: 1 + nl });
      }
      if (L) {
        const lg = livrablesDe(L, p);
        const lrows = [['Exercice', 'Titre', 'Statut', 'Note /20']];
        lg.lignes.forEach(x => lrows.push([x.id, x.titre || '', x.note == null ? '● en attente' : '✓ noté', x.note == null ? '' : x.note]));
        const nlr = lrows.length - 1;
        const moyLiv = lg.notes.length ? Math.round(10 * lg.notes.reduce((a, b) => a + b, 0) / lg.notes.length) / 10 : null;
        lrows.push([]);
        lrows.push(['Moyenne livrables /20', '', '', moyLiv == null ? '—' : moyLiv]);
        lrows.push([COPIE]);
        feuilles.push({ name: 'Livrables', rows: lrows, widths: [14, 40, 16, 12], dec: [3], decRows: [nlr + 2], filter: true, last: 1 + nlr });
      }
      fichiers.push({ name: pre + '03_detail_' + String(k + 1).padStart(2, '0') + '_' + nom + '.xlsx', data: xlsxBuild(feuilles) });
    });
    return { nomZip: num + '-' + date + '.zip', fichiers };
  }

  // Export d'une séance sans test final (règle 34) : note « au fil de l'eau » (Questions et livrables), un fichier par étudiant.
  // cfg : { numero, titre, date (AAAA-MM-JJ), seance, seuil }
  // d : { joueurs : [{ pid, nom, prenom, pseudo }], cours : { n (points possibles), lignes(p) -> voir SEANCE.lignes }, livrables : comme exporterTestFinal }
  // Renvoie { nomZip, fichiers }. Sans Question posée, la note vient des livrables ; sans rien de noté, elle est « ● en attente ».
  function exporterCours(cfg, d) {
    if (!cfg || !String(cfg.numero || '').trim()) throw new Error('Numéro de jeu manquant');
    const num = String(cfg.numero).trim(), pre = num + '_', seuil = cfg.seuil == null ? 10 : cfg.seuil, C = d.cours, L = d.livrables || null;
    const moy = t => t.length ? Math.round(10 * t.reduce((a, b) => a + b, 0) / t.length) / 10 : null;
    const att = n => n == null ? '● en attente' : n, res = n => n == null ? '● en attente' : n >= seuil ? '✓ Réussi' : '✗ Non réussi';
    const etu = d.joueurs.map(p => {
      const c = coursDe(C, p), lg = livrablesDe(L, p), nq = C && C.n ? c.note : null, nl = moy(lg.notes);
      return { p, c, lg, nq, nl, note: nq == null ? nl : LIVRABLES.noteFilEau(nq, lg.notes) };
    });
    const fin = r => r.concat([[], [COPIE]]);
    const notees = etu.filter(x => x.note != null), ok = notees.filter(x => x.note >= seuil).length;
    const synth = [['Indicateur', 'Valeur'], ['Jeu', num + ' · ' + cfg.titre], ['Séance', cfg.seance || ''], ['Date de séance', cfg.date],
      ['Étudiants inscrits', etu.length], ['Points possibles (Questions posées)', C ? C.n : 0],
      ['Moyenne Questions /20', att(moy(etu.filter(x => x.nq != null).map(x => x.nq)))],
      ...(L ? [['Moyenne livrables /20', att(moy(etu.filter(x => x.nl != null).map(x => x.nl)))]] : []),
      ['Moyenne au fil de l’eau /20', att(moy(notees.map(x => x.note)))],
      ['Réussite (≥ ' + seuil + '/20)', notees.length ? '✓ ' + ok + ' réussi(s) / ✗ ' + (notees.length - ok) + ' non réussi(s) sur ' + notees.length : '● en attente'],
      ...(L ? [['Livrables notés', etu.reduce((a, x) => a + x.lg.notes.length, 0) + ' / ' + etu.reduce((a, x) => a + x.lg.lignes.length, 0)]] : [])];
    // Sans livrable déclaré par le jeu, les colonnes, lignes et feuilles « Livrables » sont omises.
    const sansL = (t, i) => L ? t : t.filter((v, k) => k !== i);
    const tri = etu.slice().sort((a, b) => (b.note == null ? -1 : b.note) - (a.note == null ? -1 : a.note) || String(a.p.nom).localeCompare(String(b.p.nom), 'fr'));
    let rang = 0, avant;
    const cl = [sansL(['Rang', 'Pseudo', 'Nom', 'Prénom', 'Points Questions', 'Note Questions /20', 'Note livrables /20', 'Note au fil de l’eau /20', 'Résultat'], 6)];
    tri.forEach((x, i) => { if (x.note !== avant) { rang = i + 1; avant = x.note; } cl.push(sansL([x.note == null ? '—' : rang, x.p.pseudo, x.p.nom, x.p.prenom, x.c.j + ' / ' + (C ? C.n : 0), att(x.nq), att(x.nl), att(x.note), res(x.note)], 6)); });
    const resultat = x => !x.reponse ? '– Sans réponse' : x.ok >= x.max ? '✓ Juste' : x.ok > 0 ? '◐ Partielle (' + x.ok + ' / ' + x.max + ')' : '✗ Faux';
    const det = [['Nom', 'Prénom', 'Pseudo', 'Question', 'Page', 'Énoncé', 'Réponse donnée', 'Bonne réponse', 'Résultat', 'Points']];
    etu.forEach(x => x.c.l.forEach(q => det.push([x.p.nom, x.p.prenom, x.p.pseudo, q.num, q.page || '', q.serie || '', q.reponse || '— aucune réponse', q.bonne, resultat(q), q.pts])));
    const fichiers = [
      { name: pre + 'Synthese_classe.xlsx', data: xlsxBuild([
        { name: 'Synthèse', rows: fin(synth), widths: [38, 60], dec: [1], decRows: L ? [6, 7, 8] : [6, 7], filter: false },
        { name: 'Classement', rows: fin(cl), widths: sansL([8, 20, 20, 18, 18, 20, 20, 24, 18], 6), dec: L ? [5, 6, 7] : [5, 6], filter: true, last: cl.length }]) },
      { name: pre + 'Detail_seance.xlsx', data: xlsxBuild([{ name: 'Détail', rows: fin(det), widths: [20, 18, 18, 11, 8, 60, 50, 50, 18, 9], filter: true, last: det.length }]) }];
    const vus = new Set();
    etu.forEach(x => {
      const net = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
      let nom = net(x.p.nom).toUpperCase() + '_' + net(x.p.prenom), k = 2; const base = nom;
      while (vus.has(nom)) nom = base + '_' + k++; vus.add(nom);
      const q = [['Question', 'Page', 'Énoncé', 'Réponse donnée', 'Bonne réponse', 'Résultat', 'Points', 'Explication']];
      x.c.l.forEach(l => q.push([l.num, l.page || '', l.serie || '', l.reponse || '— aucune réponse', l.bonne, resultat(l), l.pts, l.expl]));
      const lv = [['Exercice', 'Titre', 'Statut', 'Note /20']];
      x.lg.lignes.forEach(l => lv.push([l.id, l.titre || '', l.note == null ? '● en attente' : '✓ noté', l.note == null ? '' : l.note]));
      const s = [['Indicateur', 'Valeur'], ['Nom', x.p.nom], ['Prénom', x.p.prenom], ['Séance', (cfg.seance || '') + ' · ' + cfg.date], ['Points Questions', x.c.j + ' / ' + (C ? C.n : 0)],
        ['Note Questions /20', att(x.nq)], ...(L ? [['Note livrables /20', att(x.nl)]] : []), ['Note au fil de l’eau /20', att(x.note)], ['Résultat', res(x.note)]];
      fichiers.push({ name: 'Detail_etudiants/' + pre + 'Detail_' + nom + '.xlsx', data: xlsxBuild([
        { name: 'Synthèse', rows: fin(s), widths: [30, 40], dec: [1], decRows: L ? [5, 6, 7] : [5, 6], filter: false },
        { name: 'Questions', rows: fin(q), widths: [11, 8, 60, 50, 50, 18, 9, 80], filter: true, last: q.length },
        ...(L ? [{ name: 'Livrables', rows: fin(lv), widths: [14, 44, 16, 12], dec: [3], filter: true, last: lv.length }] : [])]) });
    });
    return { nomZip: num + '-' + cfg.date + '.zip', fichiers };
  }

  // Garde commune (règle 34) : aucun export sans clé de la tour déchiffrée. Renvoie un message, ou null si l'export est possible.
  const MSG_CLE = 'Chargez la clé (code de la tour) avant l’export : aucun fichier créé.';
  function exportPossible(cle, banque) { return cle && banque ? null : MSG_CLE; }

  // Paquet complet d'un test final pour un jeu (règle 34), à partir des données de la tour.
  // o : { numero, titre, date, seuil, qs (tirage commun : { num, theme, enonce, propositions }),
  //       banque, cle (cle[num] = [indice de la bonne réponse, …]), joueurs : [{ pid, n, nom, prenom, statut, rep }],
  //       tirageDe(pid) -> choix de l'étudiant (num, perm, …), corriger(joueur) -> { r, erreurs },
  //       cours (facultatif) : { n, lignes(pid) -> [{ num, serie, reponse, bonne, ok, pts }] },
  //       livrables (facultatif, convention « livrables-modèles ») : { items: [{ id, titre }], noteDe(pid, id) -> note /20 ou null },
  //       neutralisees (facultatif) : numéros retirés du calcul, extras (facultatif) : [{ name, data }] fichiers ajoutés au ZIP }
  // Renvoie { erreur } (clé absente, ou correction incomplète : aucun fichier) ou { nomZip, zip (octets), fichiers (pour les ranger dans un ZIP plus large) }.
  function paquetTestFinal(o) {
    const refus = exportPossible(o.cle, o.banque);
    if (refus) return { erreur: refus };
    const qs = o.qs.slice().sort((a, b) => a.num - b.num).map(q => ({
      id: String(q.num), theme: q.theme || '', page: '—', q: q.enonce, o: q.propositions, ok: o.cle[String(q.num)][0],
      neu: (o.neutralisees || []).map(Number).includes(Number(q.num)) }));
    const manquantes = [], joueurs = [];
    for (const j of o.joueurs) {
      const res = o.corriger(j);
      if (res.erreurs && res.erreurs.length) { manquantes.push(j.n + ' (' + res.erreurs.join(', ') + ')'); continue; }
      const choix = o.tirageDe(j.pid);
      const parNum = new Map(choix.map(c => [String(c.num), c]));
      const perm = qs.map(q => (parNum.get(q.id) || {}).perm || []);
      const rep = qs.map(q => { const v = j.rep ? j.rep[q.id] : undefined; return v === undefined ? null : v === 'nsp' ? 4 : v; });
      joueurs.push({ eleve: j.nom || j.n, prenom: j.prenom || '', equipe: '', fin: j.statut === 'terminé', rep, perm,
        score: res.score, pid: j.pid });
    }
    if (manquantes.length) return { erreur: 'Correction incomplète, aucun fichier créé : ' + manquantes.join(' ; ') };
    const pack = exporterTestFinal({ numero: o.numero, titre: o.titre, date: o.date, seuil: o.seuil }, { qs, joueurs, score: p => p.score,
      cours: o.cours ? { n: o.cours.n, lignes: p => o.cours.lignes(p.pid) } : null,
      livrables: o.livrables ? { items: o.livrables.items, noteDe: (p, id) => o.livrables.noteDe(p.pid, id) } : null });
    const zip = zipStore(pack.fichiers.concat(o.extras || []).map(f => ({ name: f.name, data: f.data })));
    return { nomZip: pack.nomZip, zip, fichiers: pack.fichiers };
  }

  const api = { COPIE, crc32, zipStore, colName, xlsxBuild, exporterTestFinal, exporterCours, exportPossible, MSG_CLE, paquetTestFinal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.JeuxLiveExport = api;
})(typeof window !== 'undefined' ? window : globalThis);
