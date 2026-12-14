# moteur-jeuxlive

Briques communes des jeux en direct (JeuxLive). Le dépôt sépare deux couches :

- **Transport** (`transport/`) : la connexion entre les écrans. Relais Cloudflare en WebSocket (principal), ntfy (secours). Fournit l'état de la liaison (voyant de synchro).
- **Moteur de jeu** (`moteur/`) : les règles et le comportement (scores, Nouvelle partie, test final, exports). Tous les jeux en direct partent de ce moteur générique. Les règles (test final, exports, banque) restent à écrire ici ; le jeu 22 (lan-live) ne sert que de source à reprendre, pas de référence.

Chaque jeu charge ces fichiers après `const AC = {};`.

Statut : `transport/relais.js` est extrait à l'identique de lan-live et testé (deux postes via un relais de test). `moteur/moteur.js` est l'ancienne version PeerJS, conservée tant que « Briser la chaîne » n'a pas migré. Le jeu 26 (systèmes d'information) est le premier jeu à partir de ce moteur, sans dépendre du jeu 22.

© 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
Voir le fichier LICENSE.
