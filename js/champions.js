'use strict';
/* SOLSTICE — les dix champions : caractéristiques, sorts, textes. Les nombres des textes sont ceux de la simulation (fonctions « f »).
   vise : dir (direction), zone (point au sol), cible (ennemi), allie, soi. n : rang du sort. */
const V = (b, p, r = {}, x = {}) => Object.assign((e, n) => b + p * (n - 1) + (r.ap || 0) * e.st.ap + (r.ad || 0) * e.st.ad + (r.bad || 0) * (e.st.ad - e.st.adb) + (r.pv || 0) * e.st.pvs, { b, p, r, ...x });
const B = (pv, pvn, mana, manan, ad, adn, arm, armn, res, resn, as, asn, vit, portee, rpv, rpvn, rma, rman) => ({ pv, pvn, mana, manan, ad, adn, arm, armn, res, resn, as, asn, vit, portee, rpv, rpvn, rma, rman });
const f$ = (e, k) => CHAMPS[e.ch].sorts[k].f, nS = (e, k) => e.sorts[k].n;
const perp = (e, dx, dy, an) => { const c = dCos(an), s = dSin(an); return [dx * c - dy * s, dx * s + dy * c]; };
const cone = (e, dx, dy, r, cos) => ennemis(e.eq, e.x, e.y, r).filter(c => { const l = dist(e, c); return l < 1 || ((c.x - e.x) * dx + (c.y - e.y) * dy) / l > cos; });

/* ================= BRANNOC ================= */
CHAMPS.brannoc = {
  nom: 'Brannoc', titre: 'le Rempart de granit', roles: ['haut', 'soutien'], classe: 'Protecteur', diff: 1, coul: '#e9a23b', prep: .26,
  histoire: 'Quand la montagne a cédé, il est resté debout. Depuis, il ne recule plus.',
  base: B(670, 118, 300, 45, 63, 3.6, 40, 5, 34, 2.2, .64, 2.4, 3.35, 1.6, 1.7, .13, 1.5, .1),
  passif: { nom: 'Peau de granit', txt: 'Après 9 s sans recevoir de dégâts, Brannoc regagne un bouclier égal à 12 % de ses PV max.' },
  h: { tick(e) { if (S.tick % 15 === 0 && S.tick - e.coup > sec(9) && !(eff(e, 'bou_peau') && eff(e, 'bou_peau').bou > e.st.pvm * .11)) pose(e, { k: 'bou_peau', dure: 1, fin: INF, s: e.id, bou: e.st.pvm * .12, v0: e.st.pvm * .12 }); },
    avant(e, c, x) { if (a(e, 'carapace')) x.mag += f$(e, 1).b(e, nS(e, 1)) + (c.t === 'c' ? c.st.pvm * .025 : 0); } },
  sorts: [
    { nom: 'Fracture', vise: 'dir', port: 7.5, larg: 1.8, cout: [45, 48, 51, 54, 57], cd: [8, 7.5, 7, 6.5, 6], inc: .25, f: { d: V(70, 45, { ap: .6, pv: .05 }), r: V(30, 4) }, txt: 'Fend le sol devant lui : {d} dégâts magiques à tous les ennemis de la ligne, ralentis de {r} % pendant 1,5 s.',
      lance(e, c, n) { tir(e, 'fracture', c.dx, c.dy, { v: 17, r: .9, max: 7.5, n }); } },
    { nom: 'Carapace', vise: 'soi', port: 0, cout: 40, cd: [14, 13, 12, 11, 10], f: { r: V(25, 5), b: V(22, 12, { ap: .25 }) }, txt: 'Pendant 4 s, réduit de {r} % les dégâts reçus ; ses attaques font {b} dégâts magiques en plus, et 2,5 % des PV max d’un champion.',
      lance(e, c, n) { pose(e, { k: 'carapace', fin: S.tick + sec(4), s: e.id, mod: { dr: f$(e, 1).r(e, n) } }); } },
    { nom: 'Charge du bélier', vise: 'dir', port: 6.2, larg: 1.8, cout: 60, cd: [16, 15, 14, 13, 12], f: { d: V(60, 40, { ap: .5, pv: .04 }), s: V(.8, .1) }, txt: 'Charge tout droit. Bouscule les sbires, s’arrête sur le premier champion : {d} dégâts magiques, repoussé et étourdi pendant {s} s.',
      lance(e, c, n) { bondit(e, e.x + c.dx * 6.2, e.y + c.dy * 6.2, 14, 'belier', { n }); } },
    { nom: 'Cirque de pierre', vise: 'soi', port: 0, ray: 5, cout: 100, cd: [110, 95, 80], inc: .3, tenace: 1, f: { d: V(150, 100, { ap: .7, pv: .06 }) }, txt: 'Dresse un anneau de rochers autour de lui pendant 4,5 s : {d} dégâts magiques, ennemis projetés en l’air 0,75 s puis enfermés. On n’en sort que par un bond.',
      lance(e, c, n) { zone(e, 'cirque', e.x, e.y, { r: 5, a: S.tick + 6, fin: S.tick + sec(4.7), mur: 1, n, pas: 10 }); } },
  ],
};
PROJ.fracture = { touche(p, c, s) { degats(s, c, f$(s, 0).d(s, p.n), 'm', { sort: 1 }); cc(s, c, 'ralenti', 1.5, f$(s, 0).r(s, p.n)); } };
DASH.belier = { r: .9, touche(e, c, D) { degats(e, c, f$(e, 2).d(e, D.d.n), 'm', { sort: 1 }); if (c.t === 'c' || c.epique) { pousse(e, c, c.x + e.fx * 2.4, c.y + e.fy * 2.4, 14); cc(e, c, 'etourdi', f$(e, 2).s(e, D.d.n)); ev({ t: 'fx', k: 'choc', x: c.x, y: c.y }); return true; } pousse(e, c, c.x + e.fx * 1.5 - e.fy, c.y + e.fy * 1.5 + e.fx, 12); return false; } };
ZONE.cirque = { boum(z, s) { for (const c of ennemis(z.eq, z.x, z.y, z.r)) { degats(s, c, f$(s, 3).d(s, z.n), 'm', { sort: 1 }); cc(s, c, 'projete', .75); } }, tick(z, s) { for (const c of ennemis(z.eq, z.x, z.y, z.r)) cc(s, c, 'ralenti', .5, 25); } };

/* ================= YSALINE ================= */
const ardeur = e => { const g = eff(e, 'ardeur'), n = Math.min(5, (g ? g.n : 0) + 1); pose(e, { k: 'ardeur', fin: S.tick + sec(6), s: e.id, n, mod: { asP: 6 * n } }); };
CHAMPS.ysaline = {
  nom: 'Ysaline', titre: 'la Lame du zénith', roles: ['haut', 'jungle'], classe: 'Combattante', diff: 2, coul: '#ffc94d', prep: .2,
  histoire: 'Elle ne se bat qu’en plein jour. Alors, où elle passe, il fait midi.',
  base: B(620, 104, 280, 42, 66, 3.7, 33, 4.3, 32, 2, .67, 3, 3.45, 1.85, 1.6, .13, 1.5, .1),
  passif: { nom: 'Ardeur', txt: 'Chaque coup ou sort qui touche donne une Ardeur (5 max, 6 s) : + 6 % de vitesse d’attaque. À 5, ses attaques font 10 à 80 dégâts magiques en plus et la soignent d’autant contre un champion.' },
  h: { avant(e, c, x) { const g = eff(e, 'ardeur'); if (g && g.n >= 5) x.mag += 6 + 4 * e.niv; }, apres(e, c) { const g = eff(e, 'ardeur'); if (g && g.n >= 5) soigne(e, e, (6 + 4 * e.niv) * (c.t === 'c' ? 1 : .4), 1); ardeur(e); } },
  sorts: [
    { nom: 'Percée', vise: 'dir', port: 4.2, larg: 1.8, cout: 32, cd: [10, 9.2, 8.4, 7.6, 6.8], f: { d: V(38, 25, { ad: .58 }) }, txt: 'Traverse les ennemis d’un trait : {d} dégâts physiques. Si un champion ou un grand monstre est touché, Percée peut être relancée dans les 3,5 s.',
      lance(e, c, n) { bondit(e, e.x + c.dx * 4.2, e.y + c.dy * 4.2, 18, 'percee', { n }); }, relance(e, c, n) { vise(e, c.x, c.y); e.sorts[0].re = null; bondit(e, e.x + e.fx * 4.2, e.y + e.fy * 4.2, 18, 'percee', { n, der: 1 }); } },
    { nom: 'Couronne solaire', vise: 'soi', port: 0, ray: 4.3, cout: 45, cd: [9, 8.5, 8, 7.5, 7], inc: .45, mobile: 1, tenace: 1, f: { d: V(50, 34, { ad: .75 }), h: V(9, 1) }, txt: 'Grand moulinet : {d} dégâts physiques autour d’elle. Le bord de la lame fait 50 % de plus et rend {h} % de ses PV manquants par champion touché (3 au plus).',
      lance(e, c, n) { let k = 0; ev({ t: 'fx', k: 'couronne', x: e.x, y: e.y, c: e.id }); const v = f$(e, 1).d(e, n), h = f$(e, 1).h(e, n); for (const q of ennemis(e.eq, e.x, e.y, 4.3)) { const b = dist(e, q) > 2.3; degats(e, q, v * (b ? 1.5 : 1), 'p', { sort: 1 }); if (b && q.t === 'c') k++; } if (k) { ardeur(e); soigne(e, e, (e.st.pvm - e.pv) * h / 100 * Math.min(3, k)); } } },
    { nom: 'Lancer du glaive', vise: 'zone', port: 8, ray: 1.9, cout: 50, cd: [15, 14, 13, 12, 11], inc: .2, f: { d: V(50, 34, { ad: .6 }) }, txt: 'Plante son glaive au loin : {d} dégâts physiques et 35 % de ralentissement pendant 1,5 s. Relancer dans les 3,5 s : elle bondit jusqu’au glaive et frappe à nouveau, à moitié.',
      lance(e, c, n) { const d = 4 + Math.round(distP(e.x, e.y, c.x, c.y) * 1.3), z = zone(e, 'glaive', c.x, c.y, { r: 1.9, a: S.tick + d, fin: S.tick + d + sec(3.5), n }); e.sorts[2].re = { fin: S.tick + d + sec(3.5), des: S.tick + d, x: c.x, y: c.y, z: z.id }; }, relance(e, c, n, re) { e.sorts[2].re = null; const z = S.zones.find(q => q.id === re.z); if (z) z.fin = S.tick; bondit(e, re.x, re.y, 24, 'glaive', { n }); } },
    { nom: 'Zénith', vise: 'zone', port: 7.5, ray: 3.6, cout: 100, cd: [110, 92, 74], f: { d: V(200, 125, { bad: 1.1 }), b: V(30, 20, { bad: .15 }) }, txt: 'Disparaît dans le ciel, puis s’abat comme un soleil : {d} dégâts physiques, projection 0,6 s, et le sol brûle 4 s ({b} dégâts magiques par seconde).',
      lance(e, c, n) { e.dash = null; pose(e, { k: 'intouchable', fin: S.tick + sec(.95), s: e.id }); pose(e, { k: 'zenith', fin: S.tick + sec(.95), s: e.id }); e.inc = { k: 3, t0: S.tick, fin: S.tick + sec(.95), x: c.x, y: c.y, tenace: 1, vol: 1 }; zone(e, 'zenith', c.x, c.y, { r: 3.6, a: S.tick + sec(.9), fin: S.tick + sec(4.9), pas: 15, n }); } },
  ],
};
DASH.percee = { r: .9, touche(e, c, D) { degats(e, c, f$(e, 0).d(e, D.d.n), 'p', { sort: 1 }); if (!D.d.a) { D.d.a = 1; ardeur(e); } if ((c.t === 'c' || c.maj) && !D.d.der) e.sorts[0].re = { fin: S.tick + sec(3.5), des: S.tick + 8 }; } };
DASH.glaive = { fin(e, D) { ev({ t: 'fx', k: 'choc', x: e.x, y: e.y }); for (const c of ennemis(e.eq, e.x, e.y, 2)) degats(e, c, f$(e, 2).d(e, D.d.n) * .5, 'p', { sort: 1 }); } };
ZONE.glaive = { boum(z, s) { let k = 0; for (const c of ennemis(z.eq, z.x, z.y, z.r)) { degats(s, c, f$(s, 2).d(s, z.n), 'p', { sort: 1 }); cc(s, c, 'ralenti', 1.5, 35); k++; } if (k) ardeur(s); } };
ZONE.zenith = { boum(z, s) { s.inc = null; ote(s, 'intouchable'); ote(s, 'zenith'); const [x, y] = Carte.proche(z.x, z.y); s.x = x; s.y = y; ev({ t: 'tp', c: s.id }); for (const c of ennemis(z.eq, z.x, z.y, z.r)) { degats(s, c, f$(s, 3).d(s, z.n), 'p', { sort: 1 }); cc(s, c, 'projete', .6); } }, tick(z, s) { if (S.tick > z.a) for (const c of ennemis(z.eq, z.x, z.y, z.r)) degats(s, c, f$(s, 3).b(s, z.n) * .5, 'm', { per: 1, sort: 1 }); } };

/* ================= FENRAK ================= */
CHAMPS.fenrak = {
  nom: 'Fenrak', titre: 'le Croc des brumes', roles: ['jungle', 'haut'], classe: 'Combattant', diff: 1, coul: '#4fe0c8', prep: .2,
  histoire: 'On entend d’abord le brouillard. Puis plus rien. C’est là qu’il est derrière vous.',
  base: B(625, 106, 280, 40, 65, 3.8, 35, 4.6, 32, 2, .68, 3, 3.5, 1.5, 1.7, .13, 1.5, .1),
  passif: { nom: 'Flair', txt: 'Court 18 % plus vite vers les champions ennemis visibles sous 45 % de PV. Ses attaques sur les monstres le soignent de 8 à 40 PV.' },
  h: { tick(e) { if (S.tick % 8 === e.id % 8) { const c = W.ch.find(q => q.eq !== e.eq && visable(q) && voitEq(e.eq, q) && q.pv < q.st.pvm * .45 && dist(e, q) < 14 && (q.x - e.x) * e.fx + (q.y - e.y) * e.fy > 0); if (c) pose(e, { k: 'flair', fin: S.tick + 15, s: e.id, mod: { vitP: 18 } }); } },
    avant(e, c, x) { const g = eff(e, 'lacere'); if (g) { x.bonus += f$(e, 0).d(e, g.n) + (estStr(c) ? 0 : Math.min(c.t === 'c' ? 1e9 : 120, (c.st.pvm - c.pv) * .08)); x.fx = 'lacere'; ote(e, 'lacere'); ev({ t: 'fx', k: 'lacere', x: c.x, y: c.y, c: c.id }); } },
    apres(e, c) { if (c.t === 'm') soigne(e, e, 6 + 2 * e.niv, 1); } },
  sorts: [
    { nom: 'Lacération', vise: 'soi', port: 0, cout: 28, cd: [7, 6.4, 5.8, 5.2, 4.6], f: { d: V(22, 22, { ad: .4 }) }, txt: 'Sa prochaine attaque part aussitôt et fait {d} dégâts physiques en plus, ainsi que 8 % des PV manquants de la cible.',
      lance(e, c, n) { pose(e, { k: 'lacere', fin: S.tick + sec(5), s: e.id, n, mod: { portee: .5 } }); e.cd = S.tick; } },
    { nom: 'Hurlement', vise: 'soi', port: 0, ray: 4.6, cout: 45, cd: [12, 11, 10, 9, 8], inc: .2, f: { d: V(45, 32, { bad: .6, ap: .5 }), h: V(30, 20, { bad: .4, ap: .3 }) }, txt: 'Un cri qui glace : {d} dégâts magiques autour de lui et 30 % de ralentissement pendant 1,5 s. Le soigne de {h} par champion touché (un tiers par autre cible).',
      lance(e, c, n) { ev({ t: 'fx', k: 'hurlement', x: e.x, y: e.y, c: e.id }); let h = 0; for (const q of ennemis(e.eq, e.x, e.y, 4.6)) { degats(e, q, f$(e, 1).d(e, n), 'm', { sort: 1 }); cc(e, q, 'ralenti', 1.5, 30); h += q.t === 'c' ? 1 : q.maj ? .8 : .33; } if (h) soigne(e, e, f$(e, 1).h(e, n) * Math.min(3, h)); } },
    { nom: 'Bond', vise: 'cible', port: 6.5, cout: 50, cd: [14, 13, 12, 11, 10], f: { d: V(45, 34, { bad: .7 }) }, txt: 'Bondit sur un ennemi, même par-dessus un mur : {d} dégâts physiques et 45 % de ralentissement pendant 1 s.', filtre: (e, c) => !estStr(c) && c.t !== 'b' && c.eq !== e.eq,
      lance(e, c, n) { bondit(e, e.x, e.y, 19, 'bond', { n }); const q = E(c.id); e.dash.c = c.id; e.dash.x = q.x; e.dash.y = q.y; } },
    { nom: 'Nuit de la meute', vise: 'soi', port: 0, ray: 5, cout: 100, cd: [110, 95, 80], inc: .3, tenace: 1, f: { v: V(250, 175, { bad: .6 }), d: V(24, 14, { bad: .25 }) }, txt: 'Les ennemis proches fuient, terrifiés, pendant 1,1 s. Pendant 10 s : + {v} PV, + 30 % de vitesse d’attaque, + 18 % de vitesse, 12 % de vol de vie, et deux loups spectraux ({d} dégâts par morsure).',
      lance(e, c, n) { ev({ t: 'fx', k: 'meute', x: e.x, y: e.y, c: e.id }); for (const q of ennemis(e.eq, e.x, e.y, 5)) cc(e, q, 'peur', 1.1); pose(e, { k: 'meute', fin: S.tick + sec(10), s: e.id, mod: { pvm: f$(e, 3).v(e, n), asP: 30, vitP: 18, vol: 12 } }); for (const s of [-1, 1]) ajoute({ t: 'v', k: 'loupS', eq: e.eq, mai: e.id, x: e.x - e.fy * 1.6 * s, y: e.y + e.fx * 1.6 * s, r: .6, cd: 0, arme: 0, cible: 0, cote: s, fin: S.tick + sec(10), fx: e.fx, fy: e.fy, b: { pvm: 300 + 60 * e.niv, ad: f$(e, 3).d(e, n), arm: 40, res: 40, as: 1.1, vit: 4.6, portee: 1.3 } }); } },
  ],
};
DASH.bond = { fin(e, D, c) { if (c && visable(c)) { ev({ t: 'fx', k: 'choc', x: c.x, y: c.y }); degats(e, c, f$(e, 2).d(e, D.d.n), 'p', { sort: 1 }); cc(e, c, 'ralenti', 1, 45); if (!e.mort) e.ordre = { t: 'att', id: c.id }; } } };
INVO.loupS = { vue: 7, tick(e) { const m = maitre(e); if (!m || m.mort) { e.fin = 0; return; } if (fige(e)) return; if (e.arme) { if (S.tick >= e.arme) finAttaque(e); return; } if (S.tick % 8 === e.id % 8 || !E(e.cible)) { const o = m.ordre && m.ordre.t === 'att' ? E(m.ordre.id) : null; const c = o && peutCibler(e, o) && dist(o, m) < 9 ? o : ciblePres(e, 6); e.cible = c ? c.id : 0; } const c = E(e.cible); if (c && peutCibler(e, c)) { if (enPortee(e, c)) { if (S.tick >= e.cd) lanceAttaque(e, c); } else if (peutBouger(e)) droit(e, c.x, c.y, e.st.vit); } else { const x = m.x - m.fx * 1.4 - m.fy * 1.6 * e.cote, y = m.y - m.fy * 1.4 + m.fx * 1.6 * e.cote; if (distP(x, y, e.x, e.y) > .4) droit(e, x, y, e.st.vit); } } };

/* ================= ORME ================= */
const seve = (e, c) => { pose(c, { k: 'seve', fin: S.tick + sec(3), s: e.id }); };
CHAMPS.orme = {
  nom: 'Orme', titre: 'le Vieux Gardien', roles: ['soutien', 'jungle'], classe: 'Protecteur', diff: 1, coul: '#8fd14f', prep: .28,
  histoire: 'Il a planté chaque arbre du Val. Il se souvient aussi de chaque hache.',
  base: B(640, 108, 330, 50, 60, 3.4, 36, 4.6, 32, 2, .63, 2.2, 3.35, 1.7, 1.7, .13, 1.9, .14),
  passif: { nom: 'Sève partagée', txt: 'Ses sorts marquent les ennemis de sève pendant 3 s. Un allié qui attaque une cible marquée récupère 12 PV + 6 par niveau d’Orme (une fois par seconde).' },
  h: {},
  sorts: [
    { nom: 'Ronces', vise: 'dir', port: 9.5, larg: 1.4, cout: [55, 60, 65, 70, 75], cd: [12, 11, 10, 9, 8], inc: .25, f: { d: V(60, 40, { ap: .6, pv: .03 }), s: V(1.2, .2) }, txt: 'Un trait de ronces. Le premier ennemi touché subit {d} dégâts magiques et reste enraciné {s} s.',
      lance(e, c, n) { tir(e, 'ronces', c.dx, c.dy, { v: 13.5, r: .7, max: 9.5, n }); } },
    { nom: 'Jeune pousse', vise: 'zone', port: 6.5, ray: 2.3, cout: 45, cd: [9, 8.5, 8, 7.5, 7], inc: .15, f: { d: V(45, 30, { ap: .45, pv: .03 }) }, txt: 'Plante une pousse qui guette 35 s (3 au plus) et donne la vision. Un ennemi approche : elle court vers lui et éclate, {d} dégâts magiques et 45 % de ralentissement pendant 1,5 s.',
      lance(e, c, n) { const l = S.ents.filter(q => q.k === 'pousse' && q.mai === e.id && !q.mort); if (l.length >= 3) l[0].fin = 0; const [x, y] = Carte.proche(c.x, c.y); ajoute({ t: 'v', k: 'pousse', eq: e.eq, mai: e.id, x, y, r: .4, cd: 0, arme: 0, n, fin: S.tick + sec(35), b: { pvm: 60 + 20 * n, ad: 0, arm: 0, res: 0, as: 0, vit: 5.2, portee: 1 } }); } },
    { nom: 'Écorce', vise: 'allie', port: 8, cout: 60, cd: [12, 11, 10, 9, 8], f: { b: V(65, 42, { ap: .55, pv: .07 }) }, txt: 'Couvre un allié (ou lui-même) d’écorce : bouclier de {b} pendant 3 s et 22 % de vitesse pendant 1,5 s.', filtre: (e, c) => estCh(c),
      lance(e, c, n) { const q = E(c.id) || e; bouclier(e, q, f$(e, 2).b(e, n), 3, 'ecorce'); pose(q, { k: 'souffle', fin: S.tick + sec(1.5), s: e.id, mod: { vitP: 22 } }); ev({ t: 'fx', k: 'ecorce', x: q.x, y: q.y, c: q.id }); } },
    { nom: 'Marée de racines', vise: 'dir', port: 20, larg: 6, cout: 100, cd: [120, 105, 90], inc: .4, f: { d: V(150, 85, { ap: .5 }), s: V(1.4, .4) }, txt: 'Une vague de racines avance lentement sur 20 m. Chaque champion touché subit {d} dégâts magiques et reste enraciné {s} s.',
      lance(e, c, n) { tir(e, 'maree', c.dx, c.dy, { v: 7.5, r: 2.8, max: 20, n }); } },
  ],
};
PROJ.ronces = { touche(p, c, s) { degats(s, c, f$(s, 0).d(s, p.n), 'm', { sort: 1 }); cc(s, c, 'racine', f$(s, 0).s(s, p.n)); seve(s, c); return true; } };
PROJ.maree = { touche(p, c, s) { degats(s, c, f$(s, 3).d(s, p.n), 'm', { sort: 1 }); cc(s, c, 'racine', f$(s, 3).s(s, p.n)); seve(s, c); } };
INVO.pousse = { vue: 5.5, tick(e) { const m = maitre(e); if (!e.eveil) { if (S.tick % 4 === e.id % 4 && S.tick - e.nais > 20) { const c = plusProche(ennemis(e.eq, e.x, e.y, 3), e.x, e.y); if (c) { e.eveil = S.tick; e.cible = c.id; ev({ t: 'fx', k: 'pousse', x: e.x, y: e.y, c: e.id }); } } return; } const c = E(e.cible); if (c && visable(c) && S.tick - e.eveil < 45 && dist(e, c) > 1) { droit(e, c.x, c.y, e.st.vit); return; } ev({ t: 'fx', k: 'eclatPousse', x: e.x, y: e.y }); for (const q of ennemis(e.eq, e.x, e.y, 2.3)) { degats(m, q, f$(m, 1).d(m, e.n), 'm', { sort: 1 }); cc(m, q, 'ralenti', 1.5, 45); seve(m, q); } e.fin = 0; } };

/* ================= NUVIA ================= */
CHAMPS.nuvia = {
  nom: 'Nuvia', titre: 'la Tisse-lune', roles: ['milieu'], classe: 'Mage', diff: 2, coul: '#9db8ff', prep: .22, proj: 15,
  histoire: 'Elle a cousu la nuit au ciel. Il lui arrive de tirer sur le fil.',
  base: B(560, 96, 440, 45, 52, 3, 22, 4.2, 30, 1.3, .63, 1.8, 3.35, 5.5, 1.2, .1, 2.2, .16),
  passif: { nom: 'Marée lunaire', txt: 'Après trois sorts, sa prochaine attaque fait 30 à 200 dégâts magiques en plus (+ 35 % de la puissance) et lui rend 8 % de son mana.' },
  h: { sort(e) { e.pas.lune = (e.pas.lune || 0) + 1; if (e.pas.lune >= 3) pose(e, { k: 'maree', fin: S.tick + sec(12), s: e.id }); }, avant(e, c, x) { if (a(e, 'maree')) { ote(e, 'maree'); e.pas.lune = 0; x.mag += 20 + 10 * e.niv + .35 * e.st.ap; x.viz = 'lune'; e.mana = Math.min(e.st.manam, e.mana + e.st.manam * .08); } } },
  sorts: [
    { nom: 'Croissant', vise: 'dir', port: 9, larg: 1.7, cout: [50, 54, 58, 62, 66], cd: [7, 6.5, 6, 5.5, 5], inc: .22, f: { d: V(45, 21, { ap: .33 }) }, txt: 'Un croissant de lune qui part, puis revient : {d} dégâts magiques à chaque passage.',
      lance(e, c, n) { tir(e, 'croissant', c.dx, c.dy, { v: 17, r: .85, max: 9, n }); } },
    { nom: 'Lunes en orbite', vise: 'soi', port: 0, ray: 2.3, cout: 60, cd: [13, 12, 11, 10, 9], f: { d: V(12, 7, { ap: .09 }), l: V(28, 15, { ap: .22 }) }, txt: 'Trois lunes tournent autour d’elle pendant 6 s ({d} dégâts magiques par contact). Relancer : chacune fond sur un ennemi proche, {l} dégâts.',
      lance(e, c, n) { zone(e, 'lunes', e.x, e.y, { r: 2.3, suit: e.id, fin: S.tick + sec(6), pas: 2, n }); e.sorts[1].re = { fin: S.tick + sec(6), des: S.tick + 15 }; }, relance(e, c, n) { const l = ennemis(e.eq, e.x, e.y, 8).filter(q => voitEq(e.eq, q)).sort((p, q) => (q.t === 'c') - (p.t === 'c') || dist(e, p) - dist(e, q) || p.id - q.id); if (!l.length) return false; e.sorts[1].re = null; for (const z of S.zones) if (z.k === 'lunes' && z.s === e.id) z.fin = S.tick; const ch = l.filter(q => q.t === 'c'), u = ch.length ? ch : l; for (let i = 0; i < 3; i++) { const an = i * TAU / 3; S.proj.push({ id: S.nid++, k: 'luneT', s: e.id, eq: e.eq, x: e.x + 2 * dCos(an), y: e.y + 2 * dSin(an), dx: 0, dy: 1, v: 15, r: .4, c: u[i % u.length].id, n, d: {}, t: [], t0: S.tick }); } } },
    { nom: 'Gravité', vise: 'zone', port: 8.5, ray: 2.9, cout: 75, cd: [15, 14, 13, 12, 11], inc: .2, f: { d: V(65, 40, { ap: .6 }), s: V(.7, .12) }, txt: 'Après 0,7 s, la gravité s’effondre : {d} dégâts magiques, ennemis attirés au centre et étourdis {s} s.',
      lance(e, c, n) { zone(e, 'gravite', c.x, c.y, { r: 2.9, a: S.tick + sec(.7), fin: S.tick + sec(.8), n }); } },
    { nom: 'Éclipse', vise: 'zone', port: 10, ray: 4.6, cout: 100, cd: [110, 95, 80], inc: .3, f: { d: V(220, 120, { ap: .75 }) }, txt: 'La lune cache le soleil, puis tombe : {d} dégâts magiques après 1,1 s, 30 % de plus au centre. Les ennemis touchés sont ralentis de 40 % et ne voient plus rien pendant 2,5 s.',
      lance(e, c, n) { zone(e, 'eclipse', c.x, c.y, { r: 4.6, a: S.tick + sec(1.1), fin: S.tick + sec(1.3), n }); } },
  ],
};
PROJ.croissant = { tick(p, s) { if (p.ret) { if (!vivant(s)) return true; const l = distP(p.x, p.y, s.x, s.y); if (l < .7) return true; p.dx = (s.x - p.x) / l; p.dy = (s.y - p.y) / l; } }, touche(p, c, s) { degats(s, c, f$(s, 0).d(s, p.n) * (c.t === 's' ? .85 : 1), 'm', { sort: 1 }); }, fin(p) { if (p.ret) return true; p.ret = 1; p.t = []; p.max = 60; p.dist = 0; return false; } };
PROJ.luneT = { touche(p, c, s) { degats(s, c, f$(s, 1).l(s, p.n), 'm', { sort: 1 }); } };
ZONE.lunes = { tick(z, s) { const an = (S.tick - z.t0) * .16; for (let i = 0; i < 3; i++) { const x = z.x + 2 * dCos(an + i * TAU / 3), y = z.y + 2 * dSin(an + i * TAU / 3); for (const c of ennemis(z.eq, x, y, .75)) if ((z.d[c.id] || 0) <= S.tick) { z.d[c.id] = S.tick + 16; degats(s, c, f$(s, 1).d(s, z.n), 'm', { sort: 1 }); } } } };
ZONE.gravite = { boum(z, s) { for (const c of ennemis(z.eq, z.x, z.y, z.r)) { degats(s, c, f$(s, 2).d(s, z.n), 'm', { sort: 1 }); pousse(s, c, z.x + (c.x - z.x) * .2, z.y + (c.y - z.y) * .2, 11); cc(s, c, 'etourdi', f$(s, 2).s(s, z.n)); } } };
ZONE.eclipse = { boum(z, s) { for (const c of ennemis(z.eq, z.x, z.y, z.r)) { degats(s, c, f$(s, 3).d(s, z.n) * (distP(c.x, c.y, z.x, z.y) < 1.9 ? 1.3 : 1), 'm', { sort: 1 }); cc(s, c, 'ralenti', 2.5, 40); if (c.t === 'c') pose(c, { k: 'aveugle', fin: S.tick + sec(2.5), s: z.s }); } } };

/* ================= IGNAR ================= */
const braise = (s, c) => { if (estStr(c)) return; const g = eff(c, 'braises'), n = (g && g.s === s.id ? g.n : 0) + 1; if (n >= 3) { ote(c, 'braises'); ev({ t: 'fx', k: 'explose', x: c.x, y: c.y }); for (const q of ennemis(s.eq, c.x, c.y, 2.5)) degats(s, q, Math.min(q.t === 'c' ? 1e9 : 220, q.st.pvm * (.085 + .0002 * s.st.ap)) * (q === c ? 1 : .6), 'm', { per: 1 }); } else pose(c, { k: 'braises', fin: S.tick + sec(4), s: s.id, n, pas: 15, v: Math.min(c.t === 'c' ? 1e9 : 30, c.st.pvm * .005 * n), ty: 'm' }); };
CHAMPS.ignar = {
  nom: 'Ignar', titre: 'le Porte-braise', roles: ['milieu', 'soutien'], classe: 'Mage', diff: 2, coul: '#ff6a2b', prep: .22, proj: 16,
  histoire: 'Il a volé une plume au phénix. Le phénix n’est jamais reparti.',
  base: B(590, 102, 450, 42, 52, 3, 23, 4.1, 30, 1.3, .62, 1.7, 3.35, 5.5, 1.2, .1, 2.3, .16),
  passif: { nom: 'Braises', txt: 'Ses sorts posent des braises (4 s) qui brûlent la cible. À la troisième, tout explose : 8,5 % des PV max en dégâts magiques, les voisins en prennent 60 %.' },
  h: {},
  sorts: [
    { nom: 'Boule de braise', vise: 'dir', port: 10.5, larg: 1.3, cout: [45, 50, 55, 60, 65], cd: [6.5, 6, 5.5, 5, 4.5], inc: .24, f: { d: V(75, 36, { ap: .7 }) }, txt: 'Une boule de feu rapide : {d} dégâts magiques au premier ennemi touché, moitié moins autour de lui.',
      lance(e, c, n) { tir(e, 'boule', c.dx, c.dy, { v: 19, r: .65, max: 10.5, n }); } },
    { nom: 'Colonne de feu', vise: 'zone', port: 9, ray: 2.5, cout: [60, 65, 70, 75, 80], cd: [10, 9.5, 9, 8.5, 8], inc: .22, f: { d: V(75, 42, { ap: .6 }) }, txt: 'Après 0,75 s, une colonne jaillit : {d} dégâts magiques, 25 % de plus sur une cible qui brûle déjà.',
      lance(e, c, n) { zone(e, 'colonne', c.x, c.y, { r: 2.5, a: S.tick + sec(.75), fin: S.tick + sec(.85), n }); } },
    { nom: 'Sillage ardent', vise: 'soi', port: 0, cout: 50, cd: [15, 14, 13, 12, 11], f: { v: V(32, 5), d: V(18, 11, { ap: .13 }) }, txt: 'Court {v} % plus vite pendant 2,5 s et laisse des flammes derrière lui ({d} dégâts magiques par demi-seconde).',
      lance(e, c, n) { pose(e, { k: 'sillage', fin: S.tick + sec(2.5), s: e.id, n, mod: { vitP: f$(e, 2).v(e, n) } }); } },
    { nom: 'Envol du phénix', vise: 'dir', port: 22, larg: 4.4, cout: 100, cd: [105, 90, 75], inc: .45, f: { d: V(200, 115, { ap: .75 }), b: V(40, 20, { ap: .1 }) }, txt: 'Libère le phénix, qui traverse le champ de bataille : {d} dégâts magiques à tous, puis une traînée de feu pendant 3 s ({b} dégâts par seconde).',
      lance(e, c, n) { tir(e, 'phenix', c.dx, c.dy, { v: 16, r: 2.1, max: 22, n }); } },
  ],
};
CHAMPS.ignar.h.tick = e => { const g = eff(e, 'sillage'); if (g && S.tick % 7 === 0 && !e.dash) zone(e, 'flammes', e.x, e.y, { r: 1.15, fin: S.tick + sec(2.4), pas: 15, n: g.n, w: 'e' }); };
PROJ.boule = { touche(p, c, s) { const v = f$(s, 0).d(s, p.n); ev({ t: 'fx', k: 'explose', x: c.x, y: c.y, p: 1 }); degats(s, c, v, 'm', { sort: 1 }); braise(s, c); for (const q of ennemis(p.eq, c.x, c.y, 1.9)) if (q !== c) degats(s, q, v * .5, 'm', { sort: 1 }); return true; } };
ZONE.colonne = { boum(z, s) { for (const c of ennemis(z.eq, z.x, z.y, z.r)) { degats(s, c, f$(s, 1).d(s, z.n) * (a(c, 'braises') ? 1.25 : 1), 'm', { sort: 1 }); braise(s, c); } } };
ZONE.flammes = { tick(z, s) { for (const c of ennemis(z.eq, z.x, z.y, z.r)) { const k = 'fl' + z.s; if (c._fl === S.tick) continue; c._fl = S.tick; if ((c.pasF || 0) > S.tick) continue; c.pasF = S.tick + 14; if (z.w === 'e') { degats(s, c, f$(s, 2).d(s, z.n), 'm', { sort: 1, per: 1 }); if (!a(c, 'braises')) braise(s, c); } else degats(s, c, f$(s, 3).b(s, z.n) * .5, 'm', { sort: 1, per: 1 }); } } };
PROJ.phenix = { tick(p, s) { if (S.tick % 4 === 0 && s) { zone(s, 'flammes', p.x, p.y, { r: 1.7, fin: S.tick + sec(3), pas: 15, n: p.n, w: 'r' }); } }, touche(p, c, s) { degats(s, c, f$(s, 3).d(s, p.n), 'm', { sort: 1 }); braise(s, c); } };

/* ================= VESPER ================= */
CHAMPS.vesper = {
  nom: 'Vesper', titre: 'l’Ombre du crépuscule', roles: ['milieu', 'jungle'], classe: 'Assassin', diff: 3, coul: '#c86bff', prep: .18,
  histoire: 'Son ombre a disparu une nuit. Elle est revenue, avec des dagues.',
  base: B(630, 106, 300, 40, 66, 3.8, 33, 4.6, 33, 2, .69, 2.8, 3.5, 1.4, 1.5, .12, 1.8, .12),
  passif: { nom: 'Dans le dos', txt: 'Frapper un ennemi par derrière fait 16 % de dégâts en plus, et 1 % de plus tous les deux niveaux.' },
  h: { fait(e, c, v, ty, o) { if (estStr(c) || o.per) return v; if ((c.x - e.x) * c.fx + (c.y - e.y) * c.fy > 0) { v *= 1.16 + .005 * e.niv; if (!o.per) ev({ t: 'dos', c: c.id }); } const m = eff(c, 'sentence'); if (m && m.s === e.id) m.v += v; return v; },
    avant(e, c, x) { const g = eff(e, 'embuscade'); if (g) { x.bonus += f$(e, 2).d(e, g.n); ote(e, 'embuscade'); ote(e, 'camoufle'); cc(e, c, 'ralenti', 1.5, 40); ev({ t: 'fx', k: 'lacere', x: c.x, y: c.y, c: c.id }); } },
    elimine(e, c) { if (e.sorts[3].cd > S.tick) e.sorts[3].cd = S.tick + Math.round((e.sorts[3].cd - S.tick) * .6); } },
  sorts: [
    { nom: 'Éventail de dagues', vise: 'dir', port: 8, larg: 1.2, cout: 40, cd: [7, 6.5, 6, 5.5, 5], inc: .16, f: { d: V(62, 32, { bad: .85 }) }, txt: 'Lance trois dagues : {d} dégâts physiques. Une même cible subit 35 % des dagues suivantes.',
      lance(e, c, n) { const g = S.tick; for (const an of [-.2, 0, .2]) { const [x, y] = perp(e, c.dx, c.dy, an); tir(e, 'dague', x, y, { v: 20, r: .45, max: 8, n, g }); } } },
    { nom: 'Pas de l’ombre', vise: 'zone', port: 5.5, cout: 45, cd: [16, 15, 14, 13, 12], endash: 0, f: { d: V(35, 25, { bad: .5 }) }, txt: 'Glisse jusqu’au point visé, même à travers un mur, et fait {d} dégâts physiques sur son passage. Son ombre reste au départ : relancer dans les 4 s pour y retourner.',
      lance(e, c, n) { zone(e, 'ombre', e.x, e.y, { r: .6, fin: S.tick + sec(4) }); e.sorts[1].re = { fin: S.tick + sec(4), des: S.tick + 12, x: e.x, y: e.y }; bondit(e, c.x, c.y, 24, 'ombre', { n }); }, relance(e, c, n, re) { e.sorts[1].re = null; ev({ t: 'fx', k: 'ombre', x: e.x, y: e.y }); e.x = re.x; e.y = re.y; e.dash = null; e.chm = null; if (e.ordre && e.ordre.t !== 'att') e.ordre = null; glisse(e); ev({ t: 'fx', k: 'ombre', x: e.x, y: e.y }); ev({ t: 'tp', c: e.id }); for (const z of S.zones) if (z.k === 'ombre' && z.s === e.id) z.fin = S.tick; } },
    { nom: 'Voile du soir', vise: 'soi', port: 0, cout: 55, cd: [18, 17, 16, 15, 14], furtif: 1, f: { t: V(1.6, .25), d: V(45, 36, { bad: .75 }) }, txt: 'Devient invisible pendant {t} s, + 25 % de vitesse. Sa prochaine attaque fait {d} dégâts physiques en plus et ralentit de 40 %.',
      lance(e, c, n) { const t = f$(e, 2).t(e, n); ev({ t: 'fx', k: 'ombre', x: e.x, y: e.y }); pose(e, { k: 'camoufle', fin: S.tick + sec(t), s: e.id, mod: { vitP: 25 } }); pose(e, { k: 'embuscade', fin: S.tick + sec(t + 2.5), s: e.id, n, mod: { portee: .4 } }); e.rev = 0; } },
    { nom: 'Sentence', vise: 'cible', port: 6, cout: 80, cd: [100, 85, 70], inc: .15, f: { d: V(130, 85, { bad: 1 }), p: V(28, 8) }, txt: 'Surgit derrière un champion et le marque pendant 3 s. Puis la sentence tombe : {d} dégâts physiques + {p} % des dégâts infligés entre-temps. Une élimination rend 40 % du délai.', filtre: (e, c) => estCh(c) && c.eq !== e.eq,
      lance(e, c, n) { const q = E(c.id); if (!q || !visable(q)) return; ev({ t: 'fx', k: 'ombre', x: e.x, y: e.y }); const [x, y] = atterrit(q.x, q.y, q.x - q.fx * 1.4, q.y - q.fy * 1.4); e.x = x; e.y = y; e.chm = null; vise(e, q.x, q.y); ev({ t: 'fx', k: 'ombre', x, y }); ev({ t: 'tp', c: e.id }); pose(q, { k: 'sentence', fin: S.tick + sec(3), s: e.id, n, v: 0, expire: 'sentence' }); e.ordre = { t: 'att', id: q.id }; e.cd = Math.min(e.cd, S.tick + 3); } },
  ],
};
PROJ.dague = { touche(p, c, s) { const k = 'dg' + p.g, d = c.dgT === p.g; c.dgT = p.g; degats(s, c, f$(s, 0).d(s, p.n) * (d ? .35 : 1), 'p', { sort: 1 }); return true; } };
DASH.ombre = { r: .8, touche(e, c, D) { degats(e, c, f$(e, 1).d(e, D.d.n), 'p', { sort: 1 }); } };
ZONE.ombre = {};
INSTANT.sentence = (c, m) => { const s = E(m.s); ev({ t: 'fx', k: 'sentence', x: c.x, y: c.y, c: c.id }); if (s) { const v = m.v; m.v = 0; degats(s, c, f$(s, 3).d(s, m.n) + v * f$(s, 3).p(s, m.n) / 100, 'p', { sort: 1, per: 1 }); } };

/* ================= LIORA ================= */
CHAMPS.liora = {
  nom: 'Liora', titre: 'l’Archère d’aurore', roles: ['bas'], classe: 'Tireuse', diff: 1, coul: '#5ff0d0', prep: .2, proj: 24,
  histoire: 'Elle n’a jamais manqué une cible. Une fois, elle a attendu trois jours.',
  base: B(580, 100, 290, 38, 61, 3.4, 24, 4.2, 30, 1.3, .66, 3, 3.3, 6, 1.1, .1, 1.6, .12),
  passif: { nom: 'Flèche d’aurore', txt: 'Une attaque sur quatre part en trait de lumière : elle fait 40 % de dégâts en plus, traverse les ennemis sur 3,5 m et ralentit de 25 %.' },
  h: { avant(e, c, x) { e.pas.aur = (e.pas.aur || 0) + 1; if (e.pas.aur >= 4 && !estStr(c)) { e.pas.aur = 0; x.v *= 1.4; x.aur = 1; x.viz = 'aurore'; } const g = eff(e, 'roulade'); if (g) { x.bonus += f$(e, 2).d(e, g.n); ote(e, 'roulade'); } },
    apres(e, c, x) { if (x.aur) { cc(e, c, 'ralenti', 1, 25); const l = dist(e, c) || 1, ux = (c.x - e.x) / l, uy = (c.y - e.y) / l; ev({ t: 'fx', k: 'aurore', x: c.x, y: c.y, dx: ux, dy: uy }); for (const q of S.ents) if (q !== c && q.eq !== e.eq && visable(q) && !estStr(q) && q.t !== 'b' && segD(q.x, q.y, c.x, c.y, c.x + ux * 3.5, c.y + uy * 3.5) < .7 + q.r * .7) degats(e, q, x.v * .7, 'p', { per: 1 }); } } },
  sorts: [
    { nom: 'Volée', vise: 'dir', port: 9, larg: 5, cone: .42, cout: [50, 52, 54, 56, 58], cd: [13, 11, 9, 7.5, 6], inc: .22, f: { d: V(30, 22, { ad: .9 }), r: V(20, 4) }, txt: 'Neuf flèches en éventail : {d} dégâts physiques (une seule fois par ennemi) et {r} % de ralentissement pendant 1,8 s.',
      lance(e, c, n) { const g = S.tick; for (let i = -4; i <= 4; i++) { const [x, y] = perp(e, c.dx, c.dy, i * .095); tir(e, 'volee', x, y, { v: 21, r: .35, max: 9, n, g }); } } },
    { nom: 'Vent portant', vise: 'soi', port: 0, cout: 40, cd: [18, 17, 16, 15, 14], f: { a: V(28, 9), v: V(12, 2) }, txt: 'Pendant 5 s : + {a} % de vitesse d’attaque, + {v} % de vitesse et 0,75 m de portée.',
      lance(e, c, n) { pose(e, { k: 'vent', fin: S.tick + sec(5), s: e.id, mod: { asP: f$(e, 1).a(e, n), vitP: f$(e, 1).v(e, n), portee: .75 } }); ev({ t: 'fx', k: 'vent', x: e.x, y: e.y, c: e.id }); } },
    { nom: 'Pirouette', vise: 'dir', port: 3.6, cout: 35, cd: [14, 12.5, 11, 9.5, 8], f: { d: V(22, 16, { ad: .25 }) }, txt: 'Une roulade de 3,6 m. Sa prochaine attaque part aussitôt et fait {d} dégâts physiques en plus.',
      lance(e, c, n) { pose(e, { k: 'roulade', fin: S.tick + sec(4), s: e.id, n }); bondit(e, e.x + c.dx * 3.6, e.y + c.dy * 3.6, 13, 'pirouette'); e.cd = S.tick; } },
    { nom: 'Aube perforante', vise: 'dir', port: 170, larg: 2.6, cout: 100, cd: [100, 85, 70], inc: .7, f: { d: V(200, 125, { bad: 1 , ap: .6 }) }, txt: 'Bande son arc pendant 0,7 s puis tire un rayon qui traverse toute la carte : {d} dégâts physiques à tous ceux qu’il touche, jusqu’à 50 % de plus de loin. Il révèle ce qu’il survole.',
      lance(e, c, n) { tir(e, 'aube', c.dx, c.dy, { v: 30, r: 1.3, max: 170, n }); } },
  ],
};
DASH.pirouette = {};
PROJ.volee = { touche(p, c, s) { if (c.voT === p.g) return true; c.voT = p.g; degats(s, c, f$(s, 0).d(s, p.n), 'p', { sort: 1 }); cc(s, c, 'ralenti', 1.8, f$(s, 0).r(s, p.n)); return true; } };
PROJ.aube = { tick(p) { return p.x < 0 || p.y < 0 || p.x > COTE || p.y > COTE; }, touche(p, c, s) { c.rev = S.tick + 45; degats(s, c, f$(s, 3).d(s, p.n) * (1 + Math.min(.5, p.dist * .01)) * (c.t === 's' ? .7 : 1), 'p', { sort: 1 }); } };

/* ================= KORR ================= */
CHAMPS.korr = {
  nom: 'Korr', titre: 'le Canonnier de cuivre', roles: ['bas'], classe: 'Tireur', diff: 2, coul: '#ff9a4a', prep: .24, proj: 20,
  histoire: 'Personne ne lui a demandé de construire ce canon. Personne n’ose lui demander de l’arrêter.',
  base: B(600, 102, 300, 38, 62, 3.4, 27, 4.4, 30, 1.3, .64, 2.6, 3.25, 5.6, 1.3, .11, 1.6, .12),
  passif: { nom: 'Surchauffe', txt: 'Chaque attaque fait monter la pression. À 8, le canon s’emballe 4 s : + 60 % de vitesse d’attaque, et chaque tir éclabousse les ennemis proches à 35 %.' },
  h: { apres(e, c, x) { if (a(e, 'surchauffe')) { ev({ t: 'fx', k: 'petitboum', x: c.x, y: c.y }); for (const q of ennemis(e.eq, c.x, c.y, 2)) if (q !== c) degats(e, q, x.v * .35, 'p', { per: 1 }); } else { const g = eff(e, 'pression'), n = (g ? g.n : 0) + 1; if (n >= 8) { ote(e, 'pression'); pose(e, { k: 'surchauffe', fin: S.tick + sec(4), s: e.id, mod: { asP: 60 } }); } else pose(e, { k: 'pression', fin: S.tick + sec(8), s: e.id, n }); } } },
  sorts: [
    { nom: 'Obus de cuivre', vise: 'zone', port: 9.5, ray: 2.4, cout: [50, 54, 58, 62, 66], cd: [9, 8.3, 7.6, 6.9, 6.2], inc: .2, f: { d: V(65, 38, { ad: .8 }) }, txt: 'Tire un obus en cloche : {d} dégâts physiques à l’arrivée, dans un rayon de 2,4 m.',
      lance(e, c, n) { zone(e, 'obus', c.x, c.y, { r: 2.4, a: S.tick + 11 + Math.round(distP(e.x, e.y, c.x, c.y) * 1.5), n }); } },
    { nom: 'Tourelle de poche', vise: 'zone', port: 4.5, cout: 60, cd: [20, 18.5, 17, 15.5, 14], inc: .15, f: { d: V(12, 8, { ad: .22, ap: .2 }), v: V(180, 80) }, txt: 'Pose une tourelle ({v} PV, 30 s, 2 au plus) qui tire toute seule : {d} dégâts physiques par tir.',
      lance(e, c, n) { const l = S.ents.filter(q => q.k === 'tourelle' && q.mai === e.id && !q.mort); if (l.length >= 2) l[0].fin = 0; const [x, y] = Carte.proche(c.x, c.y); ajoute({ t: 'v', k: 'tourelle', eq: e.eq, mai: e.id, fixe: 1, x, y, r: .5, cd: S.tick + 20, arme: 0, cible: 0, prep: .1, fin: S.tick + sec(30), fx: e.fx, fy: e.fy, b: { pvm: f$(e, 1).v(e, n) + 12 * e.niv, ad: f$(e, 1).d(e, n), arm: 30, res: 30, as: 1.15, vit: 0, portee: 6.5, proj: 20 } }); } },
    { nom: 'Recul', vise: 'dir', port: 4.6, cone: .6, cout: 60, cd: [18, 16.5, 15, 13.5, 12], f: { d: V(60, 36, { bad: .7, ap: .5 }) }, txt: 'Tire à bout portant : {d} dégâts physiques, ennemis repoussés de 2,5 m, et Korr est projeté 4,2 m en arrière.',
      lance(e, c, n) { ev({ t: 'fx', k: 'recul', x: e.x, y: e.y, dx: c.dx, dy: c.dy }); for (const q of cone(e, c.dx, c.dy, 4.6, .78)) { degats(e, q, f$(e, 2).d(e, n), 'p', { sort: 1 }); const l = dist(e, q) || 1; pousse(e, q, q.x + (q.x - e.x) / l * 2.5, q.y + (q.y - e.y) / l * 2.5, 13); if (q.t === 'c') cc(e, q, 'ralenti', 1, 30); } const fx = e.fx, fy = e.fy; bondit(e, e.x - c.dx * 4.2, e.y - c.dy * 4.2, 13, 'recul'); e.dash.recule = 1; e.fx = fx; e.fy = fy; } },
    { nom: 'Barrage', vise: 'zone', port: 15, ray: 5, cout: 100, cd: [120, 100, 80], inc: .5, f: { d: V(90, 42, { bad: .45 }) }, txt: 'Quatorze obus pleuvent sur la zone en 3,2 s. Chacun fait {d} dégâts physiques et ralentit de 20 %.',
      lance(e, c, n) { zone(e, 'barrage', c.x, c.y, { r: 5, a: S.tick + sec(.5), fin: S.tick + sec(3.7), pas: 7, n }); } },
  ],
};
DASH.recul = {};
ZONE.obus = { boum(z, s) { for (const c of ennemis(z.eq, z.x, z.y, z.r)) degats(s, c, f$(s, 0).d(s, z.n), 'p', { sort: 1 }); } };
ZONE.barrage = { tick(z, s) { if (S.tick >= z.fin - 5) return; const an = alea() * TAU, r = Math.sqrt(alea()) * (z.r - 1), x = z.x + r * dCos(an), y = z.y + r * dSin(an); zone(s, 'obusR', x, y, { r: 1.9, a: S.tick + 14, n: z.n, fx: x - 2, fy: y - 2 }); } };
ZONE.obusR = { boum(z, s) { for (const c of ennemis(z.eq, z.x, z.y, z.r)) { degats(s, c, f$(s, 3).d(s, z.n), 'p', { sort: 1 }); cc(s, c, 'ralenti', 1, 20); } } };
INVO.tourelle = { vue: 7, tick(e) { const m = maitre(e); if (e.arme) { if (S.tick >= e.arme) finAttaque(e); return; } let c = E(e.cible); const o = m && m.ordre && m.ordre.t === 'att' ? E(m.ordre.id) : null; if (o && peutCibler(e, o) && enPortee(e, o)) c = o; if (!c || !peutCibler(e, c) || !enPortee(e, c)) { c = S.tick % 6 === e.id % 6 ? ciblePres(e, 6.5) : null; } e.cible = c ? c.id : 0; if (c) { vise(e, c.x, c.y); if (S.tick >= e.cd) lanceAttaque(e, c); } } };

/* ================= NAIA ================= */
const rosee = (e, c) => { if (c.t === 'c') pose(c, { k: 'rosee', fin: S.tick + sec(1.5), s: e.id, mod: { vitP: 12 } }); };
CHAMPS.naia = {
  nom: 'Naïa', titre: 'la Voix des sources', roles: ['soutien', 'milieu'], classe: 'Enchanteresse', diff: 2, coul: '#53d8ff', prep: .22, proj: 15,
  histoire: 'L’eau se souvient de tout ce qu’elle a traversé. Elle, elle choisit de pardonner.',
  base: B(560, 94, 420, 50, 50, 3, 24, 4.2, 30, 1.3, .63, 2, 3.35, 5.5, 1.2, .1, 2.5, .18),
  passif: { nom: 'Rosée', txt: 'Les alliés qu’elle soigne ou protège courent 12 % plus vite pendant 1,5 s.' }, h: {},
  sorts: [
    { nom: 'Orbe de source', vise: 'dir', port: 9.5, larg: 1.5, cout: [55, 60, 65, 70, 75], cd: [8, 7.5, 7, 6.5, 6], inc: .22, f: { d: V(60, 36, { ap: .55 }), h: V(35, 22, { ap: .32 }) }, txt: 'Un orbe d’eau : {d} dégâts magiques et 25 % de ralentissement au premier ennemi, puis l’eau rejaillit vers l’allié proche le plus blessé et le soigne de {h}.',
      lance(e, c, n) { tir(e, 'orbe', c.dx, c.dy, { v: 15, r: .75, max: 9.5, n }); } },
    { nom: 'Cercle de pluie', vise: 'zone', port: 7.5, ray: 3.2, cout: [70, 75, 80, 85, 90], cd: [15, 14, 13, 12, 11], inc: .15, f: { h: V(11, 6, { ap: .08 }), r: V(25, 3) }, txt: 'Une averse pendant 4 s : soigne les alliés de {h} par demi-seconde et ralentit les ennemis de {r} %.',
      lance(e, c, n) { zone(e, 'pluie', c.x, c.y, { r: 3.2, fin: S.tick + sec(4), pas: 15, n }); } },
    { nom: 'Bulle', vise: 'cible', port: 7.5, cout: 65, cd: [15, 14, 13, 12, 11], f: { b: V(65, 40, { ap: .5 }), s: V(.9, .14) }, txt: 'Sur un allié : bouclier de {b} pendant 3 s. Sur un ennemi : l’enferme dans une bulle, en l’air, pendant {s} s.', filtre: (e, c) => !estStr(c) && c.t !== 'b' && (c.eq !== e.eq || estCh(c)),
      lance(e, c, n) { const q = E(c.id); if (!q) return; if (q.eq === e.eq) { bouclier(e, q, f$(e, 2).b(e, n), 3, 'bulle'); rosee(e, q); ev({ t: 'fx', k: 'bulle', x: q.x, y: q.y, c: q.id }); } else S.proj.push({ id: S.nid++, k: 'bulle', s: e.id, eq: e.eq, x: e.x, y: e.y, dx: e.fx, dy: e.fy, v: 14, r: .5, c: q.id, n, d: {}, t: [], t0: S.tick }); } },
    { nom: 'Grand jaillissement', vise: 'soi', port: 14, ray: 14, cout: 100, cd: [130, 115, 100], inc: .25, tenace: 1, f: { h: V(150, 100, { ap: .55 }), d: V(100, 60, { ap: .4 }) }, txt: 'Un geyser jaillit sous chaque champion allié à moins de 14 m : soigne de {h}, libère des entraves, et projette en l’air 1 s les ennemis proches ({d} dégâts magiques).',
      lance(e, c, n) { for (const q of allies(e.eq, e.x, e.y, 14)) zone(e, 'geyser', q.x, q.y, { r: 2.7, suit: q.id, a: S.tick + sec(.5), fin: S.tick + sec(.6), n, c: q.id }); } },
  ],
};
PROJ.orbe = { touche(p, c, s) { degats(s, c, f$(s, 0).d(s, p.n), 'm', { sort: 1 }); cc(s, c, 'ralenti', 1.2, 25); const l = allies(p.eq, c.x, c.y, 9).filter(q => q.pv < q.st.pvm).sort((x, y) => x.pv / x.st.pvm - y.pv / y.st.pvm || x.id - y.id)[0]; if (l) S.proj.push({ id: S.nid++, k: 'orbeS', s: p.s, eq: p.eq, x: c.x, y: c.y, dx: 0, dy: 1, v: 16, r: .4, c: l.id, n: p.n, d: {}, t: [], t0: S.tick }); return true; } };
PROJ.orbeS = { touche(p, c, s) { soigne(s, c, f$(s, 0).h(s, p.n)); rosee(s, c); ev({ t: 'fx', k: 'soin', x: c.x, y: c.y, c: c.id }); } };
PROJ.bulle = { touche(p, c, s) { cc(s, c, 'projete', f$(s, 2).s(s, p.n) * (c.t === 'm' && !c.epique ? 1.3 : 1)); ev({ t: 'fx', k: 'bulleE', x: c.x, y: c.y, c: c.id, d: f$(s, 2).s(s, p.n) }); } };
ZONE.pluie = { tick(z, s) { for (const c of allies(z.eq, z.x, z.y, z.r + .4)) { soigne(s, c, f$(s, 1).h(s, z.n)); rosee(s, c); } for (const c of ennemis(z.eq, z.x, z.y, z.r)) cc(s, c, 'ralenti', .7, f$(s, 1).r(s, z.n)); } };
ZONE.geyser = { boum(z, s) { const q = E(z.c); if (vivant(q)) { q.effs = q.effs.filter(f => !DURS.includes(f.k) && f.k !== 'ralenti'); soigne(s, q, f$(s, 3).h(s, z.n)); rosee(s, q); } for (const c of ennemis(z.eq, z.x, z.y, z.r)) { if (c.geT === S.tick) continue; c.geT = S.tick; degats(s, c, f$(s, 3).d(s, z.n), 'm', { sort: 1 }); cc(s, c, 'projete', 1); } } };

/* la sève d'Orme : appelée par toutes les attaques */
{ const t0 = toucheAA; toucheAA = function (e, c, x) { const g = e.t === 'c' ? eff(c, 'seve') : null; t0(e, c, x); if (g && g.s !== e.id && (e.pas.seve || 0) <= S.tick) { const o = E(g.s); if (o && o.eq === e.eq) { e.pas.seve = S.tick + 30; soigne(o, e, 12 + 6 * o.niv); } } }; }

const CLES = Object.keys(CHAMPS);
/* ce que l'ordinateur achète, dans l'ordre (et ce que la boutique conseille) */
const CONSEILS = {
  brannoc: ['ecuA', 'bArm', 'cuirasse', 'egide', 'manteau', 'montagne', 'pavois'], ysaline: ['lameA', 'bArm', 'trident', 'hache', 'fauve', 'carnassier', 'plume'], fenrak: ['couteau', 'bRes', 'trident', 'hache', 'fauve', 'pavois', 'plume'],
  orme: ['piece', 'bHat', 'etendard', 'glace', 'manteau', 'montagne', 'egide'], nuvia: ['anneauA', 'bMage', 'tonnerre', 'couronne', 'pointe', 'sablier', 'cendre'], ignar: ['anneauA', 'bMage', 'cendre', 'tonnerre', 'couronne', 'pointe', 'sablier'],
  vesper: ['lameA', 'bHat', 'crepuscule', 'hache', 'carnassier', 'fauve', 'plume'], liora: ['lameA', 'bAtt', 'tempete', 'solstice', 'perce', 'croc', 'danse'], korr: ['lameA', 'bAtt', 'croc', 'solstice', 'tempete', 'perce', 'fil'], naia: ['piece', 'bHat', 'encens', 'calice', 'lanterne', 'sablier', 'givre'],
};
const CONSEIL_JUNGLE = { ysaline: ['couteau'], vesper: ['couteau'], orme: ['couteau', 'bArm', 'glace', 'manteau', 'montagne', 'egide', 'pavois'] };
const CONSEIL_SOUTIEN = { brannoc: ['piece', 'bArm', 'etendard', 'glace', 'manteau', 'egide', 'montagne'], ignar: ['piece', 'bMage', 'cendre', 'givre', 'pointe', 'couronne', 'sablier'] };
function conseil(ch, role) { const b = CONSEILS[ch]; const j = role === 'jungle' ? CONSEIL_JUNGLE[ch] : role === 'soutien' ? CONSEIL_SOUTIEN[ch] : null; return j ? j.concat(b.slice(j.length)) : role !== 'jungle' && b[0] === 'couteau' ? ['lameA', ...b.slice(1)] : role !== 'soutien' && b[0] === 'piece' ? ['anneauA', ...b.slice(1)] : b; }
const ORDRE_SORTS = { brannoc: [0, 2, 1], ysaline: [0, 1, 2], fenrak: [0, 1, 2], orme: [0, 2, 1], nuvia: [0, 1, 2], ignar: [0, 1, 2], vesper: [0, 2, 1], liora: [0, 1, 2], korr: [0, 1, 2], naia: [0, 2, 1] };
function sortsConseilles(role, ch) { return role === 'jungle' ? ['eclair', 'chatiment'] : role === 'soutien' ? ['eclair', ch === 'naia' ? 'soin' : 'brasier'] : role === 'bas' ? ['eclair', 'soin'] : role === 'haut' ? ['eclair', 'retour'] : ['eclair', ch === 'nuvia' ? 'barriere' : 'brasier']; }
