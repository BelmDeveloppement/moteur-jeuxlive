# moteur-jeuxlive

Briques communes des jeux en direct (JeuxLive). Le dépôt sépare deux couches :

- **Transport** (`transport/`) : la connexion entre les écrans. Relais Cloudflare en WebSocket (principal), ntfy (secours). Fournit l'état de la liaison (voyant de synchro).
- **Moteur de jeu** (`moteur/`) : les règles et le comportement (scores, Nouvelle partie, test final, exports). Référence : le jeu 22 (lan-live).

Chaque jeu charge ces fichiers après `const AC = {};`.

Statut : `transport/relais.js` est extrait à l'identique de lan-live et testé (deux postes via un relais de test). `moteur/moteur.js` est l'ancienne version PeerJS, conservée tant que « Briser la chaîne » n'a pas migré.

© 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés.
Voir le fichier LICENSE.
