# moteur-jeuxlive

Briques communes des jeux en direct (JeuxLive). Le dépôt sépare deux couches :

- **Transport** (`transport/`) : la connexion entre les écrans. Relais Cloudflare en WebSocket (principal), ntfy (secours). Fournit l'état de la liaison (voyant de synchro).
- **Moteur de jeu** (`moteur/`) : les règles et le comportement (scores, Nouvelle partie, test final, exports). Tous les jeux en direct partent de ce moteur générique. Les règles (test final, exports, banque) restent à écrire ici ; le jeu 22 (lan-live) ne sert que de source à reprendre, pas de référence.

Chaque jeu charge ces fichiers après `const AC = {};`.

Statut : `transport/relais.js` est extrait à l'identique de lan-live et testé (deux postes via un relais de test). `moteur/moteur.js` est l'ancienne version PeerJS, conservée tant que « Briser la chaîne » n'a pas migré. Le jeu 26 (systèmes d'information) est le premier jeu à partir de ce moteur, sans dépendre du jeu 22.

## Questions de cours à plusieurs réponses (règle 26)
`moteur/points-cours.js` accepte deux formes de clé par question :
- une seule bonne réponse : `{ b: 'A' }` (comportement d'origine, inchangé) ;
- plusieurs bonnes réponses : `{ bs: ['A', 'C'] }` — un point par réponse exacte cochée (règle 26). La réponse du joueur est alors un tableau d'indices (`coursRep.get(pid)[q] = [0, 2]`), et non un indice seul.
`noteFilEau` ramène les points sur le total atteignable des Questions posées (`maxPointsCours`), et non sur leur nombre, pour qu'une Question à plusieurs réponses ne fausse pas la note. Premier jeu à utiliser cette extension : jeu 28 (Cybermenaces et risques).

© 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
Voir le fichier LICENSE.

## Exports de séance (règle 34)
- `moteur/export.js` : zip et xlsx écrits sans dépendance, et export du test final (`JeuxLiveExport.exporterTestFinal`).
- Chaque jeu doit définir `CONFIG_JEU` avant le chargement du moteur, par exemple `{ numero: '26', titre: 'Systèmes d’information', seuil: 10 }`. Le moteur ne contient aucun numéro ni titre de jeu.
- Nom du zip : « numéro-date.zip » (ex. `26-2026-12-14.zip`) ; fichiers préfixés par le numéro du jeu.
- Non fait : la note « au fil de l'eau » (règle 34) demande un journal des réponses par joueur, qui n'existe pas encore dans le moteur.

## Équipes (règle 13)
`moteur/equipes.js` : les 5 couleurs de jetons fixes de l'auteur (bleu, vert, orange, rouge, rose), dans cet ordre, chacune avec un nom complet et un symbole propre (règle 9 : jamais la couleur seule, même pour vert et rouge).
- `equipesActives(n)` : les équipes actives de la séance, n entre 2 et 5 (règle 13).
- `equipeAEquilibrer(joueurs, actives)` : à l'inscription, propose l'équipe la moins fournie parmi les actives.
- `classementEquipes(joueurs, CLASSEMENT, actives)` : score d'équipe = somme des points des joueurs qui la composent (un score par identifiant, règle 8), même mise en forme que `CLASSEMENT.classement` (rang, barre, texte).
Un jeu en mode individuel ignore simplement ce module. Premier jeu à l'utiliser : jeu 28 (Cybermenaces et risques).

## Livrables individuels (convention « livrables-modèles »)
`moteur/livrables.js` : modèle à télécharger, fichier à renvoyer, suivi TDC et notes. Logique pure, testée (`tests/livrables.test.js`).
- `declarer(liste)` : un livrable par page « Livrable » du PowerPoint (exercice, chapitre et item du syllabus, modèle).
- `telechargement` / `envoyer` : envoi définitif, refusé si nom ou prénom manquent, ou si un fichier est déjà reçu.
- `tableauSuivi` : une ligne par joueur et par livrable, avec les statuts « ● non téléchargé », « ● téléchargé, non reçu », « ✓ reçu ».
- `noteLivrable([c1, c2, c3])` : critères notés 0, 2, 3 ou 5, total sur 15 ramené sur 20.
- `noteFilEau(noteQuestions, notesLivrables)` : moyenne à égalité ; sans livrable noté, la note des Questions seule.
Le transport des fichiers et le stockage IndexedDB restent dans les écrans (non implémentés ici).

© 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.

## Enveloppe des échanges avec la tour (règles 34, 38 et 42)
`moteur/enveloppe.js` (à charger après `chiffrement.js`) : les joueurs scellent leurs messages et leurs fichiers avec la clé publique de la tour ; la tour les lit avec sa clé privée, publiée chiffrée avec le code de la tour ; les ordres de la tour (accusé, Nouvelle partie) sont signés.
- `genererCles` / `verrouiller(code, prive)` : fabrication, hors séance. Le code n'est jamais écrit dans un dépôt.
- `sceller` / `desceller`, `chiffrer` / `dechiffrerOctets` : joueur vers tour. `signer` / `verifier` : tour vers joueurs.
- Exige une page en https (Web Crypto). Premier jeu à l'utiliser : jeu 29.

## Questions de cours en direct (règles 8, 23, 26 et 42)
`moteur/seance-cours.js` (à charger après `classement.js` et `points-cours.js`) : inscriptions sans double comptage (même nom et même prénom), états non posée / ouverte / close, réponses modifiables jusqu'à la clôture, points des seules Questions closes, classement, lignes d'export. Une Question sans réponse n'est jamais close.
`moteur/export.js`, `exporterCours(cfg, d)` : export d'une séance sans test final (synthèse, classement, détail, un fichier par étudiant). Premier jeu à utiliser les deux : jeu 29.

## Clôture des envois et bouton « Signaler » (règle 11)
- `moteur/cloture-livrables.js` : la page de correction d'un exercice (étiquette `ex1:c`) ferme ses envois ; la tour peut rouvrir pour un retardataire. Un fichier parti avant la clôture reste accepté. Un livrable sans page de correction n'est jamais clos.
- `moteur/signaler.js` : boutons « Signaler » (joueur et tour) et « Revue du backlog (n) » (tour) dans le bandeau du haut. La logique reste dans `signalements.js`. Premier jeu à utiliser les deux : jeu 28.
