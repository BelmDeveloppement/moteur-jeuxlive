/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
   Exports des jeux (règle 34) : ZIP sans compression, classeurs .xlsx minimaux, feuilles d'export.
   Logique pure, sans écran : utilisable par tous les jeux. Les tableaux viennent de chaque jeu. */
(function (root) {
  const COPYRIGHT_TOUS = '© 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.';
  function concat(parties) {
    const n = parties.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n);
    let o = 0; for (const p of parties) { out.set(p, o); o += p.length; }
    return out;
  }
  function crc32(octets) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < octets.length; i++) {
      let c = (crc ^ octets[i]) & 0xFF;
      for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1;
      crc = (crc >>> 8) ^ c;
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function fabriquerZip(fichiers) {
    const enc = new TextEncoder(), parties = [], centre = [];
    let decalage = 0;
    for (const f of fichiers) {
      const nom = enc.encode(f.nom), donnees = f.octets, crc = crc32(donnees);
      const en = new DataView(new ArrayBuffer(30));
      en.setUint32(0, 0x04034b50, true); en.setUint16(4, 20, true); en.setUint16(6, 0x0800, true);
      en.setUint16(8, 0, true); en.setUint16(10, 0, true); en.setUint16(12, 0x21, true);
      en.setUint32(14, crc, true); en.setUint32(18, donnees.length, true); en.setUint32(22, donnees.length, true);
      en.setUint16(26, nom.length, true); en.setUint16(28, 0, true);
      parties.push(new Uint8Array(en.buffer), nom, donnees);
      const cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true); cd.setUint16(4, 20, true); cd.setUint16(6, 20, true); cd.setUint16(8, 0x0800, true);
      cd.setUint16(10, 0, true); cd.setUint16(12, 0, true); cd.setUint16(14, 0x21, true);
      cd.setUint32(16, crc, true); cd.setUint32(20, donnees.length, true); cd.setUint32(24, donnees.length, true);
      cd.setUint16(28, nom.length, true); cd.setUint16(30, 0, true); cd.setUint16(32, 0, true); cd.setUint16(34, 0, true);
      cd.setUint16(36, 0, true); cd.setUint32(38, 0, true); cd.setUint32(42, decalage, true);
      centre.push(new Uint8Array(cd.buffer), nom);
      decalage += 30 + nom.length + donnees.length;
    }
    const taille = centre.reduce((a, b) => a + b.length, 0);
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, fichiers.length, true); fin.setUint16(10, fichiers.length, true);
    fin.setUint32(12, taille, true); fin.setUint32(16, decalage, true);
    return concat([...parties, ...centre, new Uint8Array(fin.buffer)]);
  }
  const encodeur = new TextEncoder();
  function xmlEchap(v) { return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function colonne(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function feuilleXml(f) {
    const lignes = [f.entetes].concat(f.lignes);
    let rows = '';
    lignes.forEach((ligne, r) => {
      let cells = '';
      ligne.forEach((v, c) => {
        const ref = colonne(c) + (r + 1);
        if (r === 0) cells += '<c r="' + ref + '" s="1" t="inlineStr"><is><t>' + xmlEchap(v) + '</t></is></c>';
        else if (typeof v === 'number') cells += '<c r="' + ref + '" s="' + (f.notes && f.notes.includes(c) ? 2 : 0) + '"><v>' + v + '</v></c>';
        else if (v !== '' && v !== undefined) cells += '<c r="' + ref + '" t="inlineStr"><is><t>' + xmlEchap(v) + '</t></is></c>';
      });
      rows += '<row r="' + (r + 1) + '">' + cells + '</row>';
    });
    const largeurs = f.entetes.map((h, c) => {
      const longueurs = [String(h).length].concat(f.lignes.map(l => String(l[c] == null ? '' : l[c]).length));
      return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + Math.min(48, Math.max(12, Math.max(...longueurs) + 2)) + '" customWidth="1"/>';
    }).join('');
    const fin = colonne(f.entetes.length - 1) + (f.lignes.length + 1);
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + largeurs + '</cols><sheetData>' + rows + '</sheetData><autoFilter ref="A1:' + fin + '"/></worksheet>';
  }
  async function classeur(feuilles) {
    const entete = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const ct = entete + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + feuilles.map((f, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>';
    const racine = entete + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + rel + '/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    const wb = entete + '<workbook xmlns="' + ns + '" xmlns:r="' + rel + '"><sheets>' + feuilles.map((f, i) => '<sheet name="' + xmlEchap(f.nom) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>';
    const wbRels = entete + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + feuilles.map((f, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + rel + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (feuilles.length + 1) + '" Type="' + rel + '/styles" Target="styles.xml"/></Relationships>';
    const styles = entete + '<styleSheet xmlns="' + ns + '"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCEBF7"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>';
    const parties = [
      { nom: '[Content_Types].xml', octets: encodeur.encode(ct) }, { nom: '_rels/.rels', octets: encodeur.encode(racine) },
      { nom: 'xl/workbook.xml', octets: encodeur.encode(wb) }, { nom: 'xl/_rels/workbook.xml.rels', octets: encodeur.encode(wbRels) },
      { nom: 'xl/styles.xml', octets: encodeur.encode(styles) }
    ];
    feuilles.forEach((f, i) => parties.push({ nom: 'xl/worksheets/sheet' + (i + 1) + '.xml', octets: encodeur.encode(feuilleXml(f)) }));
    return fabriquerZip(parties);
  }
  // Tableaux de l'export : synthèse (test final + note au fil de l'eau), détail du test, classement, signalements
  const COPYRIGHT_XLSX = '© 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.';
  function feuillesDe(t) {
    return {
      synthese: { nom: 'Synthèse', entetes: ['Pseudo', 'Nom', 'Prénom', 'Bonnes', 'Mauvaises', 'Blanches', 'Note test /20', 'Réussite', 'Points de cours', 'Note au fil de l’eau /20', 'Statut', 'Remarque'], lignes: t.synthese.concat([[], [COPYRIGHT_XLSX]]), notes: [6, 9] },
      detail: { nom: 'Détail test', entetes: ['Pseudo', 'Nom', 'Prénom', 'Question', 'Énoncé', 'Réponse donnée', 'Bonne réponse', 'Résultat', 'Statut'], lignes: t.detail.concat([[], [COPYRIGHT_XLSX]]) },
      classement: { nom: 'Classement', entetes: ['Rang', 'Pseudo', 'Points de cours', 'Progression (%)'], lignes: t.classementL.concat([[], [COPYRIGHT_XLSX]]) },
      signaux: { nom: 'Signalements', entetes: ['Pseudo', 'Origine', 'Type', 'Texte', 'Statut', 'Question'], lignes: t.signaux.concat([[], [COPYRIGHT_XLSX]]) }
    };
  }
  // Garde commune (règle 34) : aucun export sans clé de la tour déchiffrée. Renvoie un message, ou null si l'export est possible.
  const MSG_CLE = 'Chargez la clé (code de la tour) avant l’export : aucun fichier créé.';
  function exportPossible(cle, banque) { return cle && banque ? null : MSG_CLE; }
  // Export complet du test final : quatre classeurs dans un ZIP « numéro-AAAA-MM-JJ.zip ». Renvoie { erreur } ou { zip, nom }.
  async function exporterTest(o) {
    const refus = exportPossible(o.cle, o.banque);
    if (refus) return { erreur: refus };
    const p = o.prefixe, f = feuillesDe(o.t);
    const fichiers = [
      { nom: p + '_Test-final_Synthese_classe.xlsx', octets: await classeur([f.synthese]) },
      { nom: p + '_Test-final_Detail.xlsx', octets: await classeur([f.detail]) },
      { nom: p + '_Classement_seance.xlsx', octets: await classeur([f.classement]) },
      { nom: p + '_Signalements.xlsx', octets: await classeur([f.signaux]) }
    ];
    return { zip: fabriquerZip(fichiers), nom: p + '-' + o.date + '.zip' };
  }
  // Synthèse seule (bouton « Exporter (xlsx) »). Renvoie { erreur } ou { xlsx, nom }.
  async function exporterSynthese(o) {
    const refus = exportPossible(o.cle, o.banque);
    if (refus) return { erreur: refus };
    const f = feuillesDe(o.t);
    return { xlsx: await classeur([f.synthese, f.classement]), nom: o.prefixe + '_resultats_' + o.date + '.xlsx' };
  }
  const api = { crc32, fabriquerZip, classeur, feuillesDe, colonne, feuilleXml, COPYRIGHT_XLSX, exportPossible, exporterTest, exporterSynthese, MSG_CLE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AC = Object.assign(root.AC || {}, { EXPORT: api });
})(typeof globalThis !== 'undefined' ? globalThis : this);
