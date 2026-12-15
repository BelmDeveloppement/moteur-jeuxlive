# moteur-jeuxlive

Briques communes des jeux en direct (JeuxLive). Le dépôt sépare deux couches :

- **Transport** (`transport/`) : la connexion entre les écrans. Relais Cloudflare en WebSocket (principal), ntfy (secours). Fournit l'état de la liaison (voyant de synchro).
- **Moteur de jeu** (`moteur/`) : les règles et le comportement (scores, Nouvelle partie, test final, exports). Tous les jeux en direct partent de ce moteur générique. Les règles (test final, exports, banque) restent à écrire ici ; le jeu 22 (lan-live) ne sert que de source à reprendre, pas de référence.

Chaque jeu charge ces fichiers après `const AC = {};`.

Statut : `transport/relais.js` est extrait à l'identique de lan-live et testé (deux postes via un relais de test). `moteur/moteur.js` est l'ancienne version PeerJS, conservée tant que « Briser la chaîne » n'a pas migré. Le jeu 26 (systèmes d'information) est le premier jeu à partir de ce moteur, sans dépendre du jeu 22.

© 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
Voir le fichier LICENSE.

## Exports de séance (règle 34)
- `moteur/export.js` : zip et xlsx écrits sans dépendance, et export du test final (`JeuxLiveExport.exporterTestFinal`).
- Chaque jeu doit définir `CONFIG_JEU` avant le chargement du moteur, par exemple `{ numero: '26', titre: 'Systèmes d’information', seuil: 10 }`. Le moteur ne contient aucun numéro ni titre de jeu.
- Nom du zip : « numéro-date.zip » (ex. `26-2026-12-14.zip`) ; fichiers préfixés par le numéro du jeu.
- Non fait : la note « au fil de l'eau » (règle 34) demande un journal des réponses par joueur, qui n'existe pas encore dans le moteur.
