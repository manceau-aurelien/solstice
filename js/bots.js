'use strict';
/* SOLSTICE — les joueurs de l'ordinateur. Ils passent par les mêmes actions que les humains et ne voient que ce que leur camp voit.
   Tout ce qu'un bot retient est dans e.ia (transmis avec l'état) ; le plan de chaque camp est dans S.eq[camp].plan. */
const diffDe = e => S.eq[e.eq].humains && !e.hum ? DIFFS[Math.max(1, Math.min(2, S.diff))] : DIFFS[S.diff];   // les alliés des joueurs restent toujours corrects
/* tirage propre à chaque partie (S.sel) : sans lui, chaque bot aurait les mêmes « coups de chance » aux mêmes minutes dans toutes les parties, et un camp serait favorisé */
const hasard = (a1, b1) => hash2((a1 | 0) + S.sel * 13, b1 + S.sel);
const VOIE_DE = { haut: 0, milieu: 1, bas: 2, soutien: 2, jungle: -1 };
const reducP = (e, c, v) => { const d = Math.max(0, c.st.arm * (1 - e.st.penA / 100) - e.st.let); return v * 100 / (100 + d) * c.st.dr; };
const reducM = (e, c, v) => { const d = Math.max(0, c.st.res * (1 - e.st.penR / 100) - e.st.penRf); return v * 100 / (100 + d) * c.st.dr; };
const MULT = { nuvia: [1.6, 2, 1, 1.1], vesper: [1.2, 1, 1, 1.4], korr: [1, .8, 1, 3.2], ysaline: [1.5, 1.3, 1.3, 1.2], ignar: [1, 1.1, .7, 1.15] };
const pret = (e, k) => e.sorts[k].n > 0 && !refus(e, k) && !e.sorts[k].re;
const relanc = (e, k) => { const r = e.sorts[k].re; return r && r.fin > S.tick && !(r.des > S.tick) ? r : null; };
function combo(e, c) {                                // dégâts que l'on peut espérer faire maintenant
  let v = reducP(e, c, e.st.ad * (1 + e.st.crit * .0075)) * (e.st.as > 1.1 ? 4 : 3), m = e.mana; const M = MULT[e.ch] || [1, 1, 1, 1];
  for (let k = 0; k < 4; k++) if (pret(e, k)) { const d = defSort(e, k), q = cout(e, k); if (!d.f.d || m < q) continue; m -= q; const b = d.f.d(e, e.sorts[k].n) * M[k]; v += /physique/.test(d.txt) ? reducP(e, c, b) : reducM(e, c, b); }
  for (const s of e.inv) if (s.k === 'brasier' && s.cd <= S.tick) v += 60 + 18 * e.niv; return v;
}
const vieEff = c => { let v = c.pv; for (const f of c.effs) if (f.bou) v += f.bou; return v; };
function force(c) { let v = 1500 + c.orT * .62 + c.niv * 330; v *= .25 + .75 * Math.sqrt(borne(vieEff(c) / c.st.pvm, 0, 1.2)); if (c.sorts[3].n && c.sorts[3].cd <= S.tick) v *= 1.14; if (fige(c)) v *= .7; return v; }
const tourE = (e, x, y, m = 0) => { for (const t of S.ents) if (t.t === 't' && t.eq !== e.eq && !t.mort && distP(x, y, t.x, t.y) < t.st.portee + .6 + m) return t; return null; };
const tourA = e => { let b = null, m = 1e9; for (const t of S.ents) if (t.eq === e.eq && t.t === 't' && !t.mort) { const F = FONTAINES[e.eq], d = dist(e, t) + (distP(t.x, t.y, F.x, F.y) > distP(e.x, e.y, F.x, F.y) + 3 ? 60 : 0); if (d < m) { m = d; b = t; } } return b; };
function abriTour(e, t) { let n = 0; for (const s of S.ents) if (s.t === 's' && s.eq === e.eq && !s.mort && dist(s, t) < t.st.portee + s.r) n++; const c = E(t.cible); return n >= 2 && c && c.t === 's' ? n : 0; }
function avance2(e, x, y, tol = 1) { const I = e.ia; if (e.ordre && e.ordre.t === 'mv' && I.mx !== undefined && distP(I.mx, I.my, x, y) < tol && e.chm) return; if (distP(e.x, e.y, x, y) < .5) { if (e.ordre && e.ordre.t !== 'sort') { e.ordre = null; e.chm = null; } return; } I.mx = x; I.my = y; ACT.mv(e, { x, y }); }
function tape(e, c) { if (e.ordre && e.ordre.t === 'att' && e.ordre.id === c.id) return; e.ordre = { t: 'att', id: c.id }; e.chm = null; }
function lead(e, c, v, inc) {                         // où viser : la cible bouge, le bot se trompe un peu
  const I = e.ia, D = diffDe(e); let x = c.x, y = c.y; const t = (inc || 0) + (v ? dist(e, c) / v : 0), mv = c.bouge > S.tick - 5 && !fige(c) && !a(c, 'racine');
  if (mv) { const k = S.diff ? .85 : .5; x += c.fx * c.st.vit * t * k; y += c.fy * c.st.vit * t * k; }
  const er = D.erreur * (mv ? 1 : .35) * (.4 + dist(e, c) * .09); return [x + (alea() - .5) * 2 * er, y + (alea() - .5) * 2 * er];
}
function lignePure(e, x, y, r) { for (const c of S.ents) if (c.eq !== e.eq && c.t !== 'c' && visable(c) && !estStr(c) && c.t !== 'b' && c.t !== 'v' && segD(c.x, c.y, e.x, e.y, x, y) < r + c.r * .8 && distP(c.x, c.y, x, y) > .8) return false; return true; }
function jette(e, k, x, y, id) { const I = e.ia; if ((I.gel || 0) > S.tick || !peutAgir(e) || a(e, 'silence')) return false; if (e.arme && k !== 0 && S.tick < e.arme - 3) return false; if (lanceSort(e, k, x, y, id)) { if (e.ordre && e.ordre.t === 'sort') return true; I.gel = S.tick + Math.round(TPS * (.12 + diffDe(e).reac * .7)); return true; } return false; }
const nbE = (e, x, y, r) => { let n = 0; for (const c of W.ch) if (c.eq !== e.eq && visable(c) && voitEq(e.eq, c) && distP(c.x, c.y, x, y) < r) n++; return n; };
function vers(e, c, k, v, max, larg, pur) { if (dist(e, c) > max + c.r) return false; const d = defSort(e, k), [x, y] = lead(e, c, v, d.inc); if (pur && !lignePure(e, x, y, larg)) return false; return jette(e, k, x, y, c.id); }
const surC = (e, c, k, dl, max) => { const [x, y] = lead(e, c, 0, dl); return distP(e.x, e.y, x, y) < max + 1 && jette(e, k, x, y, c.id); };

/* combats : c = cible, x = { d, tue, n (ennemis proches), eng (on veut aller au contact) } */
const COMBAT = {
  brannoc(e, c, x) { if (pret(e, 3) && (nbE(e, e.x, e.y, 4.3) >= 2 || x.tue && x.d < 3.6)) return jette(e, 3, e.x, e.y); if (pret(e, 2) && x.eng && x.d < 5.8 && x.d > 1.8) return vers(e, c, 2, 14, 5.8, .9); if (pret(e, 1) && x.d < 2.6) return jette(e, 1, e.x, e.y); if (pret(e, 0) && x.d < 7) return vers(e, c, 0, 17, 7, .9); },
  ysaline(e, c, x) { if (relanc(e, 0) && x.d > 1.4 && x.eng) return jette(e, 0, c.x, c.y); if (relanc(e, 2) && x.eng && !tourE(e, c.x, c.y) && distP(e.sorts[2].re.x, e.sorts[2].re.y, c.x, c.y) < 2.6) return jette(e, 2, c.x, c.y); if (pret(e, 3) && x.d < 8 && (x.tue || nbE(e, c.x, c.y, 3.6) >= 2 || e.pv < e.st.pvm * .35)) return surC(e, c, 3, .9, 7.5); if (pret(e, 1) && x.d < 3.9) return jette(e, 1, e.x, e.y); if (pret(e, 0) && x.eng && x.d < 5.6 && x.d > 1.2) return jette(e, 0, c.x, c.y); if (pret(e, 2) && x.d < 8) return surC(e, c, 2, .5, 8); },
  fenrak(e, c, x) { if (pret(e, 2) && x.eng && x.d < 6.8 && x.d > 2.2) return jette(e, 2, c.x, c.y, c.id); if (pret(e, 3) && x.d < 4.4 && (x.tue || x.n >= 2 || e.pv < e.st.pvm * .5)) return jette(e, 3, e.x, e.y); if (pret(e, 1) && x.d < 4.3) return jette(e, 1, e.x, e.y); if (pret(e, 0) && x.d < 2.9 && e.cd > S.tick + 6) return jette(e, 0, e.x, e.y); },
  orme(e, c, x) { if (soutient(e, 2, 'bou')) return true; if (pret(e, 3) && x.d < 13 && (nbE(e, c.x, c.y, 4) >= 2 || x.eng && x.nA >= 2)) return vers(e, c, 3, 7.5, 13, 2.8); if (pret(e, 0) && x.d < 9) { if (vers(e, c, 0, 13.5, 9, .7, true)) return true; } if (pret(e, 1) && x.d < 6.5) return surC(e, c, 1, .3, 6.5); },
  nuvia(e, c, x) { const pris = fige(c) || a(c, 'racine'); if (relanc(e, 1) && x.d < 7.6) return jette(e, 1, c.x, c.y); if (pret(e, 3) && x.d < 10 && (pris && (x.tue || c.pv < c.st.pvm * .6) || x.tue || nbE(e, c.x, c.y, 4.2) >= 2)) return surC(e, c, 3, pris ? .2 : 1.2, 10); if (pret(e, 2) && x.d < 8.6) return surC(e, c, 2, .85, 8.5); if (pret(e, 0) && x.d < 8.8) return vers(e, c, 0, 17, 8.8, .85); if (pret(e, 1) && x.d < 7) return jette(e, 1, e.x, e.y); },
  ignar(e, c, x) { if (pret(e, 3) && x.d < 15 && (x.tue || nbE(e, c.x, c.y, 4.5) >= 2)) return vers(e, c, 3, 16, 15, 2); if (pret(e, 0) && x.d < 10 && vers(e, c, 0, 19, 10, .65, true)) return true; if (pret(e, 1) && x.d < 9) return surC(e, c, 1, .9, 9); if (pret(e, 2) && x.eng && x.d < 9 && x.d > 5) return jette(e, 2, e.x, e.y); },
  vesper(e, c, x) { if (pret(e, 3) && x.d < 6.5 && x.tue) return jette(e, 3, c.x, c.y, c.id); if (pret(e, 0) && x.d < 7.6) return vers(e, c, 0, 20, 7.6, .45); if (pret(e, 2) && x.eng && x.d < 8.5 && x.d > 2.4) return jette(e, 2, e.x, e.y); if (pret(e, 1) && x.eng && x.d > 2.6 && x.d < 7.5) { const l = x.d || 1; return jette(e, 1, c.x + (c.x - e.x) / l * 1.2, c.y + (c.y - e.y) / l * 1.2); } },
  liora(e, c, x) { if (pret(e, 0) && x.d < 8.6) return vers(e, c, 0, 21, 8.6, .35); if (pret(e, 1) && x.d < 7) return jette(e, 1, e.x, e.y); if (pret(e, 2) && x.d < 3.6) { const [ux, uy] = fuiteDir(e, c); return jette(e, 2, e.x + ux * 4, e.y + uy * 4); } if (pret(e, 2) && x.tue && x.d > 6 && x.d < 9.5) return jette(e, 2, c.x, c.y); if (pret(e, 3) && x.d < 26 && (x.tue && x.d > 5 || c.pv < c.st.pvm * .35)) return vers(e, c, 3, 30, 26, 1.2); },
  korr(e, c, x) { if (pret(e, 2) && x.d < 3) return jette(e, 2, c.x, c.y); if (pret(e, 1) && x.d < 8) return jette(e, 1, e.x + (c.x - e.x) * .3, e.y + (c.y - e.y) * .3); if (pret(e, 0) && x.d < 9.5) return surC(e, c, 0, .75, 9.5); if (pret(e, 3) && x.d < 14 && (nbE(e, c.x, c.y, 4.5) >= 2 || c.pv < c.st.pvm * .5 || fige(c))) return surC(e, c, 3, .8, 15); },
  naia(e, c, x) { if (soutient(e, 2, 'bou')) return true; const l = allies(e.eq, e.x, e.y, 13); if (pret(e, 3) && l.length > 1 && (l.filter(q => q.pv < q.st.pvm * .45 && q.dern && S.tick - q.dern.t < 60).length >= 2 || l.some(q => q.pv < q.st.pvm * .25 && q.dern && S.tick - q.dern.t < 45) || x.n >= 3)) return jette(e, 3, e.x, e.y); if (pret(e, 1)) { const q = l.filter(q => q.pv < q.st.pvm * .7 && dist(e, q) < 8).sort((p, r) => p.pv / p.st.pvm - r.pv / r.st.pvm || p.id - r.id)[0]; if (q) return jette(e, 1, q.x, q.y); } if (pret(e, 0) && x.d < 9 && vers(e, c, 0, 15, 9, .75, true)) return true; if (pret(e, 2) && x.d < 7 && (x.eng || x.d < 4)) return jette(e, 2, c.x, c.y, c.id); },
};
function soutient(e, k) {                             // protège l'allié qui en a le plus besoin
  if (!pret(e, k)) return false; let b = null, m = .85; for (const q of allies(e.eq, e.x, e.y, 8.3)) { if (!q.dern || S.tick - q.dern.t > 40 || eff(q, 'bou_ecorce') || eff(q, 'bou_bulle')) continue; const v = q.pv / q.st.pvm + (q === e ? .12 : 0) - (q.hum ? .06 : 0); if (v < m) { m = v; b = q; } } return b ? jette(e, k, b.x, b.y, b.id) : false;
}
function fuiteDir(e, c) { const t = tourA(e) || FONTAINES[e.eq], lx = t.x - e.x, ly = t.y - e.y, l = Math.sqrt(lx * lx + ly * ly) || 1, d = dist(e, c) || 1; let x = lx / l * .6 + (e.x - c.x) / d, y = ly / l * .6 + (e.y - c.y) / d; const m = Math.sqrt(x * x + y * y) || 1; return [x / m, y / m]; }
const ECHAPPE = {
  brannoc(e, c, x, y) { return pret(e, 2) && jette(e, 2, x, y); }, ysaline(e, c, x, y) { return pret(e, 0) && jette(e, 0, x, y); }, fenrak(e, c) { return pret(e, 3) && dist(e, c) < 4.5 && e.pv < e.st.pvm * .3 && jette(e, 3, e.x, e.y) || pret(e, 1) && dist(e, c) < 4.2 && jette(e, 1, e.x, e.y); },
  orme(e, c) { return pret(e, 0) && dist(e, c) < 7 && vers(e, c, 0, 13.5, 8, .7, true) || pret(e, 2) && jette(e, 2, e.x, e.y, e.id); }, nuvia(e, c) { return pret(e, 2) && dist(e, c) < 7 && surC(e, c, 2, .85, 8.5); }, ignar(e) { return pret(e, 2) && jette(e, 2, e.x, e.y); },
  vesper(e, c, x, y) { const r = relanc(e, 1); if (r && distP(r.x, r.y, c.x, c.y) > dist(e, c) + 2) return jette(e, 1, x, y); return pret(e, 1) && jette(e, 1, x, y) || pret(e, 2) && jette(e, 2, e.x, e.y); }, liora(e, c, x, y) { return pret(e, 2) && jette(e, 2, x, y); }, korr(e, c) { return pret(e, 2) && dist(e, c) < 5 && jette(e, 2, 2 * e.x - (e.x * 2 - c.x), 2 * e.y - (e.y * 2 - c.y)); },
  naia(e, c) { return pret(e, 2) && (dist(e, c) < 6 ? jette(e, 2, c.x, c.y, c.id) : jette(e, 2, e.x, e.y, e.id)); },
};

/* ---------- achats et niveaux ---------- */
function progresse(e) {
  if (e.pts > 0) { const o = ORDRE_SORTS[e.ch]; if (peutMonter(e, 3)) ACT.up(e, { k: 3 }); else { const zero = [o[0], o[1], o[2]].find(k => !e.sorts[k].n && peutMonter(e, k)); const k = zero !== undefined && e.niv <= 3 ? zero : o.find(q => peutMonter(e, q)); if (k !== undefined) ACT.up(e, { k }); } }
  if (S.tick % 15 !== e.id % 15 || !enBase(e)) return;
  const L = conseil(e.ch, e.role); let prochain = null;
  for (const o of L) { if (e.objs.some(q => q && q.o === o)) continue; if (OBJ[o].c === 'depart' && minutes() > 3) continue; prochain = o; break; }
  if (!prochain) return; const T = e.objs.findIndex(q => q && OBJ[q.o].c === 'depart' && q.o !== 'potion');
  if (!e.objs.includes(null) && T >= 0) ACT.vente(e, { i: T }); if (!e.objs.includes(null)) { const p = e.objs.findIndex(q => q && q.o === 'potion'); if (p >= 0) ACT.vente(e, { i: p }); }
  if (!refusAchat(e, prochain)) { ACT.achat(e, { o: prochain }); return; }
  const essaie = o => { for (const r of OBJ[o].r) { const besoin = OBJ[o].r.filter(q => q === r).length, ai = e.objs.filter(q => q && q.o === r).length; if (ai < besoin && !refusAchat(e, r)) { ACT.achat(e, { o: r }); return true; } } return false; };
  if (OBJ[prochain].c === 'depart') return; if (essaie(prochain)) return;
  if (!e.objs.some(q => q && OBJ[q.o].c === 'bottes') && minutes() > 1 && !refusAchat(e, 'bottes')) { ACT.achat(e, { o: 'bottes' }); return; }
  if (minutes() < 9 && e.or >= 50 && e.or < 300 && e.objs.includes(null)) { const p = e.objs.find(q => q && q.o === 'potion'); if (!p || p.n < 2) ACT.achat(e, { o: 'potion' }); }
}

/* ---------- plan du camp : une réflexion toutes les deux secondes ---------- */
const LIEUX_BALISE = [[52.5, 69.4], [67.5, 50.6], [36.5, 82.5], [83.5, 37.5], [24, 78], [96, 42], [80, 19], [40, 101], [19, 86], [101, 34], [62, 47], [58, 73], [92, 24], [28, 96]];
function planCamp(q) {
  const T = S.eq[q], P = T.plan || (T.plan = { k: 'voies', t: 0, as: {} }), m = minutes(), nous = W.ch.filter(e => e.eq === q), eux = W.ch.filter(e => e.eq !== q), vie = nous.filter(e => !e.mort), leur = eux.filter(e => !e.mort);
  P.as = {}; P.k = 'voies'; T.humains = nous.some(e => e.hum) ? 1 : 0; const libres = () => vie.filter(e => !e.hum && P.as[e.id] === undefined && e.pv > e.st.pvm * .4);
  // défense : une tour ou un bâtiment menacé
  let pire = null, pv = 0; for (const s of S.ents) { if (!estStr(s) || s.eq !== q || s.mort || !attaquable(s)) continue; let n = 0; for (const c of S.ents) if (c.eq === 1 - q && !c.mort && (c.t === 'c' ? voitEq(q, c) : c.t === 's') && dist(c, s) < 13) n += c.t === 'c' ? 3 : c.k === 'super' ? 2.5 : c.k === 'siege' ? 1.5 : .8; const imp = s.t === 'n' ? 3 : s.g === 4 ? 2.2 : s.t === 'i' || s.g === 3 ? 1.6 : 1; if (n * imp > pv && n >= 2.4) { pv = n * imp; pire = s; } }
  const F0 = vie.reduce((t, e) => t + force(e), 0), F1 = leur.reduce((t, e) => t + force(e), 0), av = F0 / (F1 + 1);
  if (pire && m > 2) { const n = Math.min(4, Math.max(1, Math.round(pv / 4))); const l = libres().filter(e => e.role !== 'jungle' || m > 8).sort((x, y) => dist(x, pire) - dist(y, pire) || x.id - y.id).slice(0, m < 9 ? Math.min(n, 2) : n); for (const e of l) if (m > 9 || dist(e, pire) < 40) P.as[e.id] = { k: 'defend', id: pire.id, x: pire.x, y: pire.y }; }
  // objectifs neutres
  for (const k of ['colosse', 'vouivre']) { const c = S.camps.find(z => z.k === k); if (c.rep) continue; const b = E(c.ids[0]); if (!b) continue; const pres = vie.filter(e => distP(e.x, e.y, c.x, c.y) < 45), ep = leur.filter(e => voitEq(q, e) && distP(e.x, e.y, c.x, c.y) < 30).length, inc = leur.filter(e => !voitEq(q, e)).length;
    const deja = b.pv < b.st.pvm * .7 && pres.some(e => distP(e.x, e.y, c.x, c.y) < 9), min = k === 'colosse' ? (leur.length <= 2 ? 3 : 4) : m < 9 ? 2 : 3, niv = vie.length ? vie.reduce((t, e) => t + e.niv, 0) / vie.length : 0; if (niv < (k === 'colosse' ? 12 : 5)) continue;
    if (deja || pres.length >= min && pres.length >= ep + (inc > 3 ? 1 : 0) && av > (k === 'colosse' ? 1.15 : .9) && hasard(S.tick / sec(20) | 0, q + 5) < (k === 'colosse' ? .55 : .7)) { P.k = k; const l = libres().filter(e => distP(e.x, e.y, c.x, c.y) < 55 && e.pv > e.st.pvm * .5).sort((x, y) => distP(x.x, x.y, c.x, c.y) - distP(y.x, y.y, c.x, c.y) || x.id - y.id); for (const e of l.slice(0, k === 'colosse' ? 5 : 4)) P.as[e.id] = { k: 'epique', id: b.id, x: c.x, y: c.y }; break; } }
  // regroupement : passé la phase de voies, ou quand l'adversaire est diminué
  const ouvert = m > 13 || T.tours >= 4 || S.eq[1 - q].tours >= 4, sup = vie.length - leur.length;
  if (ouvert || sup >= 2 && m > 7) {
    let best = -1, bv = -1e9; for (let v = 0; v < 3; v++) { const st = cibleVoie(q, v); if (!st) continue; const pr = S.ents.reduce((t, c) => t + (c.t === 's' && c.voie === v && !c.mort && dist(c, st) < 24 ? (c.eq === q ? 1 : -.7) : 0), 0); const val = pr + (v === 1 ? 2.5 : 0) + (st.t === 'n' ? 14 : st.g === 4 ? 9 : st.t === 'i' ? 7 : st.g === 3 ? 4 : st.g === 1 ? 3 : 2) - (P.voie === v ? -3 : 0) - st.pv / st.st.pvm * 2; if (val > bv) { bv = val; best = v; } }
    P.voie = best; const g = libres(); const tot = m > 19 || sup >= 2; for (const e of g) { const split = e.role === 'haut' && !tot; P.as[e.id] = { k: 'pousse', voie: split ? (hasard(S.tick / sec(75) | 0, e.id) < .5 ? 0 : 2) : best, tous: tot ? 1 : 0 }; if (e.role === 'jungle' && !tot && hasard(S.tick / sec(40) | 0, e.id) < .5) delete P.as[e.id]; } P.presse = sup >= 2 || av > 1.5 ? 1 : 0;
  } else P.presse = 0;
  // les signaux des joueurs passent avant tout
  const g = T.ping; if (g && S.tick - g.t < sec(g.k === 'objectif' ? 28 : 12)) { const l = vie.filter(e => !e.hum && e.pv > e.st.pvm * .35).sort((x, y) => distP(x.x, x.y, g.x, g.y) - distP(y.x, y.y, g.x, g.y) || x.id - y.id);
    if (g.k === 'aide' || g.k === 'objectif') { const e0 = plusProche(S.ents.filter(c => c.eq !== q && !c.mort && (c.t === 'm' && c.maj || estStr(c) && attaquable(c)) && distP(c.x, c.y, g.x, g.y) < 9), g.x, g.y); let n = 0; for (const e of l) { if (distP(e.x, e.y, g.x, g.y) > (g.k === 'objectif' ? 90 : 48)) continue; P.as[e.id] = e0 && g.k === 'objectif' ? { k: e0.t === 'm' ? 'epique' : 'pousse', id: e0.id, x: e0.x, y: e0.y, voie: e0.v } : { k: 'rejoint', x: g.x, y: g.y }; if (g.dit !== 1 && n++ < 1) ev({ t: 'mot', c: e.id, m: g.k === 'aide' ? 'J’arrive !' : 'On y va.' }); } g.dit = 1; }
    if (g.k === 'danger') for (const e of l) if (distP(e.x, e.y, g.x, g.y) < 14 && S.tick - g.t < sec(6)) P.as[e.id] = { k: 'recule' }; }
}
function cibleVoie(q, v) { let b = null, m = 1e9; for (const s of S.ents) if (estStr(s) && s.eq !== q && !s.mort && attaquable(s) && (s.v === v || s.v === -1)) { const r = s.t === 't' ? (s.g < 4 ? s.g : 5) : s.t === 'i' ? 4 : 6; if (r < m) { m = r; b = s; } } return b; }

/* ---------- la pensée ---------- */
function pense(e) {
  if (S.tick % 60 === e.eq * 30 && !W.ch.some(c => c.eq === e.eq && c.id < e.id && (!c.hum || c.auto))) planCamp(e.eq);
  const I = e.ia; progresse(e); if (e.mort) { I.rep = 0; I.camp = undefined; I.fui = 0; return; }
  const D = diffDe(e); if ((S.tick + e.id) % 4) return; if (e.dash) return;
  if (e.inc && e.inc.rappel) { if (nbE(e, e.x, e.y, 9)) finInc(e, true); else return; } if (e.inc && !e.inc.libre) return; if (fige(e)) { reagitCC(e); return; }
  if (S.tick < sec(3)) return;
  const F = FONTAINES[e.eq], base = d2(e.x, e.y, F.x, F.y) < 64, pvR = e.pv / e.st.pvm, maR = e.mana / (e.st.manam || 1), P = (S.eq[e.eq].plan || { as: {} }), as = P.as[e.id];
  if (base && (pvR < .93 || maR < .8 && minutes() > 1.5)) { avance2(e, F.x + 1, F.y); I.fui = 0; return; }
  if (e.objs.some((q, i) => q && q.o === 'potion' && pvR < .55 && !base && !a(e, 'potion') && (ACT.objet(e, { i }), true))) { /* bue */ }
  if (esquive(e, D)) return;

  // autour de moi
  const en = [], al = []; let fE = 0, fA = 0; for (const c of W.ch) { if (c.mort) continue; const d = dist(e, c); if (c.eq === e.eq) { if (d < 13) { al.push(c); fA += force(c) * (d < 9 ? 1 : .7); } } else if (d < 14 && visable(c) && voitEq(e.eq, c)) { en.push(c); fE += force(c) * (d < 10 ? 1 : .65); } }
  for (const c of W.ch) if (c.eq !== e.eq && !c.mort && !voitEq(e.eq, c) && c.dvt && S.tick - c.dvt < sec(4) && distP(c.dvx, c.dvy, e.x, e.y) < 12) fE += force(c) * .5;
  const ta = tourA(e); if (ta && dist(e, ta) < 8) fA += 2600; const te = tourE(e, e.x, e.y); const couv = te && abriTour(e, te); if (te && !couv) fE += 2600;
  const rap = fA / (fE + 1), pres = plusProche(en, e.x, e.y), dP = pres ? dist(e, pres) : 99;

  // sauver sa peau
  let bas = pvR < .24 || pvR < .36 && en.length > 0 && rap < 1.25 || en.length > 0 && rap < .62 * (2 - D.agr) && dP < 10.5; if (P.presse && pvR > .3 && rap > .55) bas = false;
  if (as && as.k === 'recule') bas = true; if (e.parTour && S.tick - e.parTour < 30 && te && !(couv && pvR > .5) && !(I.plonge > S.tick)) bas = true;
  if (bas && pres && dP < 7 && combo(e, pres) > vieEff(pres) * 1.15 && pvR > .14 && !(te && pvR < .5)) bas = false;
  if (bas || I.fui > S.tick) {
    if (bas) I.fui = S.tick + sec(pvR < .24 ? 2.5 : 1); if (pres && dP < 9) { reagitDanger(e, pres, dP, pvR); const [ux, uy] = fuiteDir(e, pres); if (dP < 5.5 && pvR < .5 && S.tick - (e.combat || 0) < 60 && ECHAPPE[e.ch](e, pres, e.x + ux * 6, e.y + uy * 6)) return; }
    if (!en.length && pvR < .5 && !te && S.tick - e.coup > 60 && !(ta && dist(e, ta) > 22 && nbE(e, e.x, e.y, 20))) { I.rentre = 1; ACT.rappel(e); return; }
    const c = ta && dist(e, ta) > 4 && distP(e.x, e.y, F.x, F.y) > distP(ta.x, ta.y, F.x, F.y) ? { x: ta.x + (F.x - ta.x) * .06, y: ta.y + (F.y - ta.y) * .06 } : F; e.arme = 0; avance2(e, c.x, c.y, 2); return;
  }
  // rentrer acheter ou se soigner quand tout est calme
  if (!en.length && !te && !base && S.tick - e.coup > 90 && (!as || as.k === 'pousse')) { const riche = e.or > (minutes() < 10 ? 1300 : 2300) + (e.role === 'jungle' ? 100 : 0) && e.objs.filter(Boolean).length < 7 && objManque(e); if (pvR < .42 || maR < .14 && e.ch !== 'fenrak' && e.ch !== 'ysaline' || riche && !vagueProche(e)) { ACT.rappel(e); return; } }

  // se battre ?
  const cible = choisitCible(e, en); if (cible) {
    const d = dist(e, cible), tue = combo(e, cible) * (al.length > 1 ? 1.35 : 1) > vieEff(cible), tc = tourE(e, cible.x, cible.y), co = tc && abriTour(e, tc); let eng = rap > 1.18 / D.agr || tue && rap > .72;
    if (al.some(q => q !== e && q.hum && q.ordre && q.ordre.t === 'att' && q.ordre.id === cible.id) && rap > .85) eng = true;            // suivre le joueur qui engage
    if (tc && !co) { if (tue && pvR > .55 && vieEff(cible) < combo(e, cible) * .7 && S.diff > 1 && minutes() > 5) I.plonge = S.tick + 60; else if (!(I.plonge > S.tick)) { eng = false; } }
    if (e.ch === 'vesper' && !tue && rap < 1.4) eng = false;
    const x = { d, tue, n: en.length, nA: al.length, eng }; const bagarre = eng || e.dern && S.tick - e.dern.t < 45 && rap > .8;
    if (bagarre && d < Math.max(10, e.st.portee + 4)) { if (S.tick - (I.vuT || 0) > 90) I.vu0 = S.tick; I.vuT = S.tick; if (S.tick - I.vu0 >= D.reac * TPS) { combat(e, cible, x); return; } }
    else if (d < 10.5 && maR > .42 && !(tc && !co) && hasard(S.tick / 24 | 0, e.id) < .5 * D.agr) { if (COMBAT[e.ch](e, cible, { ...x, eng: false, tue: false })) return; }
    if (d < e.st.portee + 1.4 && e.st.portee > 3 && !tc && S.tick >= e.cd && !(e.role === 'bas' && sbireAPrendre(e)) && hasard(S.tick / 40 | 0, e.id + 7) < .55 * D.agr) { tape(e, cible); return; }
  }
  if (e.ch === 'liora' && pret(e, 3)) for (const c of W.ch) if (c.eq !== e.eq && !c.mort && voitEq(e.eq, c) && visable(c) && dist(e, c) < 60 && vieEff(c) < reducP(e, c, f$(e, 3).d(e, e.sorts[3].n) * 1.2) * .9) { const [x, y] = lead(e, c, 30, .75); if (jette(e, 3, x, y)) return; }
  if (e.ch === 'orme' || e.ch === 'naia') if (soutient(e, 2)) return; if (e.ch === 'naia' && pret(e, 1) && maR > .5) { const q = allies(e.eq, e.x, e.y, 8).find(q => q.pv < q.st.pvm * .55); if (q && jette(e, 1, q.x, q.y)) return; }
  if (e.bal.n > 0 && S.tick % 40 === e.id % 40 && (e.role === 'soutien' || e.role === 'jungle' || hasard(S.tick / 600 | 0, e.id) < .3)) for (const [x, y] of LIEUX_BALISE) if (distP(x, y, e.x, e.y) < 7 && !S.ents.some(b => b.t === 'b' && b.eq === e.eq && !b.mort && distP(b.x, b.y, x, y) < 9)) { balise(e, x, y); break; }

  // ce que demande le plan
  if (as) {
    if (as.k === 'defend') { const s = E(as.id); if (s && !s.mort) { const c = plusProche(S.ents.filter(c => c.eq === 1 - e.eq && c.t === 's' && !c.mort && voitEq(e.eq, c) && dist(c, s) < 14), e.x, e.y); if (c && dist(e, c) < 16 && rap > .7) { nettoie(e, c, maR); return; } const k = distP(F.x, F.y, s.x, s.y) || 1; avance2(e, s.x + (F.x - s.x) / k * 2.5, s.y + (F.y - s.y) / k * 2.5, 2); return; } }
    if (as.k === 'epique') { const b = E(as.id); if (vivant(b)) { const l = al.filter(q => distP(q.x, q.y, as.x, as.y) < 13).length; if (dist(e, b) < 12 && (l >= 2 || b.pv < b.st.pvm * .6)) { chasse(e, b, maR); return; } const an = (e.id % 5) * TAU / 5; avance2(e, as.x + (60 - as.x) * .22 + 1.5 * dCos(an), as.y + (60 - as.y) * .22 + 1.5 * dSin(an), 2.5); return; } }
    if (as.k === 'rejoint') { if (distP(e.x, e.y, as.x, as.y) > 3) { avance2(e, as.x, as.y, 2); return; } }
    if (as.k === 'pousse') { const v = as.voie >= 0 ? as.voie : 1; tientVoie(e, v, maR, rap, as.tous); return; }
  }
  if (e.role === 'jungle') { jungle(e, maR, pvR); return; }
  tientVoie(e, VOIE_DE[e.role], maR, rap, 0);
}
const objManque = e => conseil(e.ch, e.role).some(o => OBJ[o].c !== 'depart' && !e.objs.some(q => q && q.o === o));
const vagueProche = e => S.ents.some(c => c.t === 's' && c.eq !== e.eq && !c.mort && dist(c, e) < 9);
function choisitCible(e, en) { let b = null, m = 1e9; for (const c of en) { const d = dist(e, c); let q = vieEff(c) / (combo(e, c) + 60) * 5 + d * (e.st.portee > 3 ? .75 : .55); if (e.ia.cib === c.id) q -= 1.2; if (d > 11) q += 5; if (c.dern && S.tick - c.dern.t < 40) q -= .8; if (a(c, 'stase') || a(c, 'invul')) continue; if (q < m) { m = q; b = c; } } e.ia.cib = b ? b.id : 0; return b; }
function combat(e, c, x) {
  const I = e.ia; e.combat = Math.max(e.combat || 0, S.tick - 30); if (COMBAT[e.ch](e, c, x)) return;
  for (let i = 0; i < 2; i++) { const s = e.inv[i]; if (s.cd > S.tick) continue; if (s.k === 'brasier' && x.d < 6.3 && vieEff(c) < combo(e, c) * 1.05 && c.pv < c.st.pvm * .5) ACT.inv(e, { k: i, id: c.id }); if (s.k === 'eclair' && x.tue && S.diff && x.d > e.st.portee + 2.4 && x.d < e.st.portee + 5 && vieEff(c) < combo(e, c) * .55 && x.nA >= x.n) ACT.inv(e, { k: i, x: c.x, y: c.y }); }
  const i = e.objs.findIndex(q => q && q.o === 'etendard' && q.cd <= S.tick); if (i >= 0 && x.nA > 1 && x.d < 7) ACT.objet(e, { i });
  if (e.arme) return; const dist2 = e.st.portee > 3;
  if (dist2) {                                       // tirer, puis bouger entre deux tirs
    if (S.tick >= e.cd - 2 && x.d <= e.st.portee + 1.8) { tape(e, c); return; } const [ux, uy] = fuiteDir(e, c), pro = c.st.portee < 3; const veut = pro ? Math.min(e.st.portee, 5.4) : e.st.portee * .92;
    if (x.d < veut - .5) avance2(e, e.x + ux * 2.4, e.y + uy * 2.4, .4); else if (x.d > veut + .4 && x.eng) avance2(e, c.x, c.y, .6); else { const s = hasard(S.tick / 30 | 0, e.id) < .5 ? 1 : -1; avance2(e, e.x - uy * 1.6 * s, e.y + ux * 1.6 * s, .5); } return;
  }
  if (x.eng || x.d < e.st.portee + 1.6) tape(e, c); else { const [ux, uy] = fuiteDir(e, c); if (x.d < 5) avance2(e, e.x + ux * 3, e.y + uy * 3); }
}
function reagitCC(e) { }
function reagitDanger(e, c, d, pv) {
  for (let i = 0; i < 2; i++) { const s = e.inv[i]; if (s.cd > S.tick || S.tick - e.coup > 30) continue; if ((s.k === 'soin' || s.k === 'barriere') && pv < .3 && pv > .02) ACT.inv(e, { k: i }); if (s.k === 'eclair' && pv < .22 && d < 5 && S.diff > 0 && hasard(S.tick / 90 | 0, e.id) < .6) { const [ux, uy] = fuiteDir(e, c); ACT.inv(e, { k: i, x: e.x + ux * 5, y: e.y + uy * 5 }); } }
  const i = e.objs.findIndex(q => q && q.o === 'sablier' && q.cd <= S.tick); if (i >= 0 && pv < .3 && d < 6 && S.tick - e.coup < 20) ACT.objet(e, { i });
}
function esquive(e, D) {
  if (a(e, 'racine') || !D.esquive) return false; const I = e.ia; if (I.esq > S.tick) return true; let fx = 0, fy = 0;
  for (const p of S.proj) { if (p.eq === e.eq || p.c || p.k === 'aa' || !p.r) continue; const dx = e.x - p.x, dy = e.y - p.y, t = dx * p.dx + dy * p.dy; if (t < 0 || t > 9) continue; const s = dy * p.dx - dx * p.dy, R = p.r + .75; if (s > R || s < -R || hasard(p.id, e.id) > D.esquive || S.tick - p.t0 < D.reac * 12) continue; const c = s >= 0 ? 1 : -1; fx = -p.dy * c; fy = p.dx * c; break; }
  if (!fx && !fy) for (const z of S.zones) { if (z.eq === e.eq || z.k === 'ombre') continue; const fut = z.a > S.tick, d = distP(e.x, e.y, z.x, z.y); if (d > z.r + .4 || (!fut && !z.pas) || z.k === 'lunes' || z.k === 'cirque' && !fut) continue; if (hasard(z.id, e.id + 3) > D.esquive || fut && S.tick - z.t0 < D.reac * 12) continue; fx = d > .1 ? (e.x - z.x) / d : 1; fy = d > .1 ? (e.y - z.y) / d : 0; break; }
  if (!fx && !fy) return false; let x = e.x + fx * 2.6, y = e.y + fy * 2.6; if (Carte.sdf(x, y) < .4) { x = e.x - fx * 2.6; y = e.y - fy * 2.6; if (Carte.sdf(x, y) < .4) return false; } if (e.arme) return false; I.mx = undefined; avance2(e, x, y); I.esq = S.tick + 9; return true;
}

/* ---------- la voie ---------- */
function posVoie(v, x, y) { const V = VOIES[NOMS_VOIES[v]]; let b = 0, m = 1e9, s = 0; for (let i = 1; i < V.length; i++) { const [ax, ay] = V[i - 1], [bx, by] = V[i], l = distP(ax, ay, bx, by), t = borne(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l), 0, 1), d = distP(x, y, ax + (bx - ax) * t, ay + (by - ay) * t); if (d < m) { m = d; b = s + t * l; } s += l; } return [b, m, s]; }
function pointVoie(v, s) { const V = VOIES[NOMS_VOIES[v]]; for (let i = 1; i < V.length; i++) { const l = distP(V[i - 1][0], V[i - 1][1], V[i][0], V[i][1]); if (s <= l || i === V.length - 1) { const t = borne(s / l, 0, 1); return [mel(V[i - 1][0], V[i][0], t), mel(V[i - 1][1], V[i][1], t)]; } s -= l; } }
function degAA(e, c) { let v = reducP(e, c, e.st.ad); return c.t === 'm' && e._p.chasse ? v * 1.25 : v; }
function sbireAPrendre(e) {
  const D = diffDe(e); let b = null, m = 1e9; for (const c of S.ents) { if (c.t !== 's' || c.eq === e.eq || c.mort || !voitEq(e.eq, c)) continue; const d = dist(e, c); if (d > e.st.portee + 4) continue; if (hasard(c.id, e.id) > D.cs) continue;
    const t = e.st.portee > 3 ? .25 + d / 20 : .22 + Math.max(0, d - e.st.portee - 1) / e.st.vit; let dps = 0; for (const s of S.ents) if (s.cible === c.id && s.eq === e.eq) dps += s.t === 't' ? 140 : s.st.ad * s.st.as * .8; const pv = c.pv - dps * t; if (pv <= degAA(e, c) && pv > -30) { const q = d + (c.k === 'siege' ? -3 : 0); if (q < m) { m = q; b = c; } } } return b;
}
function nettoie(e, c, maR) {                         // vider une vague
  const g = S.ents.filter(q => q.t === 's' && q.eq !== e.eq && !q.mort && dist(q, c) < 3.4); if (g.length >= 3 && maR > .38 && (e.ia.gel || 0) <= S.tick) { const x = g.reduce((t, q) => t + q.x, 0) / g.length, y = g.reduce((t, q) => t + q.y, 0) / g.length, d = distP(e.x, e.y, x, y); const S1 = { brannoc: [0, 7], ysaline: [1, 3], fenrak: [1, 3], orme: [1, 6.5], nuvia: [0, 8.5], ignar: [1, 9], vesper: [0, 7], liora: [0, 8], korr: [0, 9.5], naia: null }[e.ch]; if (S1 && pret(e, S1[0]) && d < S1[1] && jette(e, S1[0], x, y)) return; if (e.ch === 'nuvia' && pret(e, 1) && d < 3 && maR > .6 && jette(e, 1, x, y)) return; if (e.ch === 'korr' && pret(e, 1) && maR > .5 && d < 8 && jette(e, 1, e.x + (x - e.x) * .3, e.y + (y - e.y) * .3)) return; }
  tape(e, c);
}
function tientVoie(e, v, maR, rap, tous) {
  const q = e.eq, I = e.ia, D = diffDe(e), sens = q ? -1 : 1, avt = s => q ? -s : s; let fA = null, fE = null, mA = -1e9, mE = 1e9, nA = 0, nE = 0;
  for (const c of S.ents) if (c.t === 's' && c.voie === v && !c.mort) { if (c.eq !== q && !voitEq(q, c)) continue; const [s] = posVoie(v, c.x, c.y), k = avt(s); if (c.eq === q) { nA++; if (k > mA) { mA = k; fA = c; } } else { nE++; if (k < mE) { mE = k; fE = c; } } }
  const st = cibleVoie(q, v), soutien = e.role === 'soutien' && minutes() < 14; const [monS, ec] = posVoie(v, e.x, e.y);
  // achever les sbires
  if (!soutien || !W.ch.some(c => c.eq === q && c !== e && !c.mort && dist(c, e) < 11 && c.role === 'bas')) { const c = sbireAPrendre(e); if (c) { const t = tourE(e, c.x, c.y); if (!t || abriTour(e, t) || dist(e, t) > t.st.portee + 1) { if (S.tick >= e.cd - 4 || dist(e, c) > e.st.portee + 1) tape(e, c); else if (!e.arme && !enPortee(e, c)) avance2(e, c.x, c.y); return; } } }
  // frapper un bâtiment
  if (st && dist(e, st) < 14) { const ab = st.t === 't' ? abriTour(e, st) : S.ents.some(c => c.t === 's' && c.eq === q && !c.mort && dist(c, st) < 9) || tous; const tr = tourE(e, st.x, st.y); if (ab && (rap > .85 || tous) && !(tr && tr !== st && !abriTour(e, tr)) && !(st.t === 't' && st.cible === e.id)) { tape(e, st); return; } }
  // pousser la vague quand on est en avance ou regroupés
  if (fE && dist(e, fE) < 12 && nA > 0) { const t = tourE(e, fE.x, fE.y); if ((!t || abriTour(e, t)) && (tous || I.pousse || minutes() > 12 || !soutien && rap > 1.6 || mE < avt(posVoie(v, (tourA(e) || e).x, (tourA(e) || e).y)[0]) + 9)) { if (S.tick >= e.cd - 3) { nettoie(e, fE, maR); return; } } }
  // se placer
  let but; if (fA && fE && Math.abs(mA - mE) < 14) but = Math.min(mA - (soutien ? .3 : .2), mE - Math.max(1.5, e.st.portee * .82)); else if (fA) but = mA - 2.2; else if (fE) but = mE - 7.5; else { const t = tourA2(e, v); but = t ? avt(posVoie(v, t.x, t.y)[0]) + 2.5 : avt(monS); }
  if (tous && fA) but = mA - 1.5; let [x, y] = pointVoie(v, avt(but)); for (let i = 0; i < 12; i++) { const t = tourE(e, x, y, .4); if (!t || abriTour(e, t)) break; but -= 1.2; [x, y] = pointVoie(v, avt(but)); }
  const n = (e.id % 5 - 2) * .75 + (soutien ? 1.4 : 0) + (hasard(S.tick / 70 | 0, e.id) - .5) * 1.8; const [x2, y2] = pointVoie(v, avt(but + 1)), dx = x2 - x, dy = y2 - y, l = Math.sqrt(dx * dx + dy * dy) || 1; x += -dy / l * n * sens; y += dx / l * n * sens; if (Carte.sdf(x, y) < .6) [x, y] = pointVoie(v, avt(but));
  if (e.arme) return; avance2(e, x, y, .9);
}
function tourA2(e, v) { let b = null, m = 9; for (const t of S.ents) if (t.t === 't' && t.eq === e.eq && !t.mort && (t.v === v || t.g === 4) && t.g < m) { m = t.g; b = t; } return b; }

/* ---------- la jungle ---------- */
function chasse(e, b, maR) {
  const i = e.inv.findIndex(s => s.k === 'chatiment' && s.cd <= S.tick); if (i >= 0 && b.maj && (b.pv < 600 + 30 * e.niv && (b.epique || b.pv > 250) || !b.epique && b.pv > 800 && minutes() < 3.2) && dist(e, b) < 6.4) ACT.inv(e, { k: i, x: b.x, y: b.y, id: b.id });
  const d = dist(e, b); if ((e.ia.gel || 0) <= S.tick && (maR > .25 || a(e, 'azur') || b.epique)) { const k = { fenrak: () => pret(e, 0) && d < 2.6 && e.cd > S.tick + 6 && jette(e, 0, e.x, e.y) || pret(e, 1) && d < 4 && jette(e, 1, e.x, e.y), vesper: () => pret(e, 0) && d < 6 && jette(e, 0, b.x, b.y), orme: () => pret(e, 1) && d < 6 && jette(e, 1, b.x, b.y) || pret(e, 0) && d < 8 && jette(e, 0, b.x, b.y), ysaline: () => pret(e, 1) && d < 3.5 && jette(e, 1, e.x, e.y) || relanc(e, 0) && jette(e, 0, b.x, b.y) || pret(e, 0) && d < 4 && jette(e, 0, b.x, b.y), nuvia: () => pret(e, 0) && d < 8 && jette(e, 0, b.x, b.y) || pret(e, 1) && d < 5 && jette(e, 1, b.x, b.y), ignar: () => pret(e, 0) && d < 9 && jette(e, 0, b.x, b.y) || pret(e, 1) && d < 8 && jette(e, 1, b.x, b.y), korr: () => pret(e, 1) && d < 7 && jette(e, 1, e.x, e.y) || pret(e, 0) && d < 9 && jette(e, 0, b.x, b.y), liora: () => pret(e, 1) && d < 6 && jette(e, 1, e.x, e.y) || pret(e, 0) && d < 8 && jette(e, 0, b.x, b.y), brannoc: () => pret(e, 1) && d < 2.6 && jette(e, 1, e.x, e.y) || pret(e, 0) && d < 6 && jette(e, 0, b.x, b.y), naia: () => pret(e, 0) && d < 9 && jette(e, 0, b.x, b.y) }[e.ch]; if (k && k()) return; }
  tape(e, b);
}
function jungle(e, maR, pvR) {
  const I = e.ia, q = e.eq, m = minutes();
  // surprendre une voie : l'ennemi est avancé, blessé ou seul
  if ((I.gank || 0) < S.tick && e.niv >= 3 && pvR > .6) { let b = null, bv = .9; for (const c of W.ch) { if (c.eq === q || c.mort || !voitEq(q, c)) continue; const d = dist(e, c); if (d > 38 || tourE(e, c.x, c.y, 1)) continue; const ami = W.ch.filter(z => z.eq === q && z !== e && !z.mort && dist(z, c) < 13), nE = W.ch.filter(z => z.eq !== q && !z.mort && voitEq(q, z) && dist(z, c) < 13).length; if (!ami.length || nE > ami.length + 1) continue; const tr = S.ents.find(t => t.t === 't' && t.eq === c.eq && !t.mort && dist(t, c) < 30); const val = (1 - c.pv / c.st.pvm) * 1.6 + (tr ? dist(tr, c) / 20 : 1.2) - d * .022 + ami.length * .15 + (ami.some(z => z.hum) ? .25 : 0); if (val > bv) { bv = val; b = c; } } if (b) { I.gk = b.id; I.gkT = S.tick + sec(13); I.gank = S.tick + sec(38); } }
  if (I.gk && I.gkT > S.tick) { const c = E(I.gk); if (c && !c.mort && voitEq(q, c) && !tourE(e, c.x, c.y, 1.5) && pvR > .45) { const t = FONTAINES[c.eq], l = distP(c.x, c.y, t.x, t.y) || 1; const k = dist(e, c) > 11 ? 5 : 0; avance2(e, c.x + (t.x - c.x) / l * k, c.y + (t.y - c.y) / l * k, 1.5); return; } I.gk = 0; }
  // le meilleur camp : proche et prêt (ou bientôt)
  let k = I.camp !== undefined ? S.camps[I.camp] : null; if (!k || k.rep && k.rep - S.tick > sec(8)) { let bv = 1e9, bi; S.camps.forEach((c, i) => { if (c.q !== q) return; const at = c.rep ? Math.max(0, (c.rep - S.tick) / TPS - distP(e.x, e.y, c.x, c.y) / 3.5) : 0; let v = distP(e.x, e.y, c.x, c.y) * 1.25 + at * 6 - (c.k === 'azur' || c.k === 'braise' ? 14 : 0) + (m < 1.5 && c.k !== 'braise' ? 60 : 0); if (v < bv) { bv = v; bi = i; } }); I.camp = bi; k = S.camps[bi]; }
  if (k) { const l = k.ids.map(E).filter(vivant); if (!l.length) { if (k.rep) { if (distP(e.x, e.y, k.x, k.y) > 3) avance2(e, k.x + (q ? 1.5 : -1.5), k.y - 1, 1.5); if (k.rep - S.tick > sec(10)) I.camp = undefined; } return; } const b = l.reduce((x, y) => (y.maj ? y.pv * .6 : y.pv * 1.1) < (x.maj ? x.pv * .6 : x.pv * 1.1) ? y : x); if (dist(e, b) < 9) chasse(e, b, maR); else avance2(e, k.x, k.y, 1.5); if (l.length === 1 && b.pv < 40) I.camp = undefined; return; }
  tientVoie(e, 1, maR, 1, 0);
}
