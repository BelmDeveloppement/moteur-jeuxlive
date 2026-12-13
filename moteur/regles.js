/* © 2026 SAS BELM DEVELOPPEMENT. Tous droits réservés. */
/* Moteur de jeu : constantes et fonctions pures (sans DOM ni réseau). Extrait à l'identique de lan-live (jeu 22). */
/* Charger après : const AC = {};  (et AC.PUB pour q() et grp()) */
AC.LET = ['A', 'B', 'C', 'D'];
AC.LCOL = ['#3B82F6', '#F0E442', '#E8710A', '#D946EF'];   // A à D : couleurs de VLAN 10, 20, 30, 40
AC.VLAN = [10, 20, 30, 40];
AC.BASE = 100; AC.SPEED = 50; AC.STREAK = 10; AC.STREAKMAX = 5;
AC.LATE = 0.5; AC.GRACE = 1500;   // réponse tardive (après le chrono) : moitié des points de base, sans bonus ; tolérance de 1,5 s pour le réseau
AC.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
AC.fmtT = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
AC.ms = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
AC.q = id => AC.PUB.qs[id];
AC.num = id => +String(id).slice(1);
AC.norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
AC.CLOUDPT = 50;   // points par mot attendu trouvé (nuage de mots)
AC.grp = id => AC.PUB.groups.find(g => g.id === id);
AC.rankList = pl => Object.keys(pl).map(p => Object.assign({pid:p}, pl[p])).sort((a, b) => (b.pts - a.pts) || (a.tt - b.tt) || a.n.localeCompare(b.n, 'fr'));
