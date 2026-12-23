'use strict';
/* SOLSTICE — la partie elle-même, calculée 30 fois par seconde, à l'identique chez chaque joueur.
   S : tout l'état (enregistrable en JSON). W : raccourcis et évènements pour l'affichage (jamais lus pour décider).
   Un champ dont le nom commence par « _ » se recalcule et n'est pas transmis. */
let S = null;
const W = { m: new Map(), ev: [], ch: [] };
const E = id => id ? W.m.get(id) : undefined;
const ev = o => { W.ev.push(o); };
const PROJ = {}, ZONE = {}, DASH = {}, INVO = {}, CHAMPS = {}, ACT = {};

function alea() { S.rng = (S.rng + 0x6D2B79F5) | 0; let t = Math.imul(S.rng ^ S.rng >>> 15, 1 | S.rng); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const estCh = e => e.t === 'c', estStr = e => e.t === 't' || e.t === 'i' || e.t === 'n', minutes = () => S.tick / TPS / 60;
const vivant = e => e && !e.mort && e.pv > 0;

/* ---------- effets ---------- */
function eff(e, k) { for (const f of e.effs) if (f.k === k) return f; return null; }
const a = (e, k) => eff(e, k) !== null;
function pose(e, f) {                                 // remplace l'effet du même nom (ou du même nom et du même auteur si f.m)
  for (let i = 0; i < e.effs.length; i++) { const g = e.effs[i]; if (g.k === f.k && (!f.m || g.s === f.s)) { e.effs[i] = f; return f; } }
  e.effs.push(f); return f;
}
function ote(e, k) { for (let i = e.effs.length - 1; i >= 0; i--) if (e.effs[i].k === k) e.effs.splice(i, 1); }
const DURS = ['etourdi', 'projete', 'racine', 'peur', 'silence'];
function cc(src, c, k, d, v) {
  if (!vivant(c) || estStr(c) || c.t === 'b' || a(c, 'imparable') || a(c, 'intouchable') || a(c, 'stase') || a(c, 'invul')) return false;
  if (c.epique && k !== 'ralenti') return false; if (c.epique) v *= 0.4;
  if (k !== 'projete' && estCh(c)) d *= 1 - (c.st.ten || 0) / 100;
  const n = S.tick + sec(d), g = eff(c, k);
  if (g && k !== 'ralenti' && g.fin >= n) return true; if (g && k === 'ralenti' && g.v > v && g.fin > S.tick + 6) return true;
  pose(c, { k, fin: n, s: src ? src.id : 0, v: v || 0 });
  if (k === 'etourdi' || k === 'projete' || k === 'peur') { c.arme = 0; if (c.inc && !c.inc.tenace) finInc(c, true); }
  if (k === 'silence' && c.inc && !c.inc.tenace) finInc(c, true);
  if (src && maitre(src) && estCh(maitre(src)) && estCh(c)) credit(maitre(src), c);
  if (k !== 'ralenti') ev({ t: 'cc', c: c.id, k, d });
  return true;
}
const fige = e => a(e, 'etourdi') || a(e, 'projete') || a(e, 'stase');
const peutBouger = e => !fige(e) && !a(e, 'racine') && !a(e, 'peur');
const peutAgir = e => !fige(e) && !a(e, 'peur');
const visable = e => vivant(e) && !a(e, 'intouchable') && !a(e, 'stase');
const maitre = e => e && e.mai ? E(e.mai) : e;

/* ---------- caractéristiques ---------- */
function calcStats(e) {
  const b = e.b, s = {}; let vitP = 0, asP = 0, adP = 0, apP = 0, dr = 1, ral = 0, rv = 0;
  if (e.t === 'c') {
    const n = e.niv - 1, c = CHAMPS[e.ch].base;
    s.pvm = c.pv + c.pvn * n; s.manam = c.mana + c.manan * n; s.ad = c.ad + c.adn * n; s.adb = s.ad; s.ap = 0; s.arm = c.arm + c.armn * n; s.res = c.res + c.resn * n;
    s.as = c.as; asP = c.asn * n; s.asb = c.as; s.vit = c.vit; s.portee = c.portee; s.rpv = c.rpv + c.rpvn * n; s.rma = c.rma + c.rman * n;
  } else { s.pvm = b.pvm; s.manam = 0; s.ad = b.ad; s.adb = b.ad; s.ap = b.ap || 0; s.arm = b.arm; s.res = b.res; s.as = b.as; s.asb = b.as; s.vit = b.vit; s.portee = b.portee; s.rpv = b.rpv || 0; s.rma = 0; }
  s.crit = 0; s.vol = 0; s.omni = 0; s.penA = 0; s.let = 0; s.penR = 0; s.penRf = 0; s.hate = 0; s.ten = 0; s.soinP = 0; s.pvb = s.pvm;
  const ajoute = o => { for (const k in o) { const v = o[k]; if (k === 'vitP') vitP += v; else if (k === 'asP') asP += v; else if (k === 'adP') adP += v; else if (k === 'apP') apP += v; else if (k === 'dr') dr *= 1 - v / 100; else s[k] = (s[k] || 0) + v; } };
  const p = {}; if (e.objs) for (const o of e.objs) if (o) { const d = OBJ[o.o]; ajoute(d.s); if (d.p) p[d.p] = true; }
  if (e.t === 'c') { const q = S.eq[e.eq]; if (q.vouivre) { adP += 4 * q.vouivre; apP += 4 * q.vouivre; s.rpv += q.vouivre * 1.2; } if (p.couronne) apP += 28; }
  for (const f of e.effs) { if (f.mod) ajoute(f.mod); if (f.k === 'ralenti' && f.v > ral) ral = f.v; if (f.k === 'glace' ) rv += f.v; }
  s.ad *= 1 + adP / 100; s.ap *= 1 + apP / 100; s.as = Math.min(2.6, s.asb * (1 + asP / 100)) * (1 - rv / 100);
  s.vit = s.vit * (1 + vitP / 100) * (1 - ral / 100); if (s.vit > 4.3) s.vit = 4.3 + (s.vit - 4.3) * 0.7; if (s.vit < 1) s.vit = Math.max(0.6, s.vit);
  s.crit = Math.min(100, s.crit); s.dr = dr; s.pvs = s.pvm - s.pvb; s.cdr = 100 / (100 + s.hate);
  if (e.st && e.st.pvm && s.pvm !== e.st.pvm && e.pv > 0) { if (s.pvm > e.st.pvm) e.pv += s.pvm - e.st.pvm; else e.pv = Math.min(e.pv, s.pvm); }
  if (e.st && s.manam > e.st.manam) e.mana += s.manam - e.st.manam;
  e._p = p; e.st = s;
}

/* ---------- création ---------- */
const MOULE = () => ({ id: 0, t: '', k: '', ch: '', eq: 0, x: 0, y: 0, r: 0, fx: 0, fy: 1, pv: undefined, mana: 0, mort: 0, st: null, b: null, effs: null, vu: 0, cd: 0, arme: 0, armeC: 0, cible: 0, prep: .24, bouge: -9, bute: -99, dash: null, ordre: null, chm: null, inc: null, rev: 0, appel: 0, appelT: 0, mai: 0, fin: 0, epique: 0, maj: 0, retour: 0, colere: 0, voie: 0, et: 0, v: 0, g: 0, dvx: 0, dvy: 0, dvt: 0, nais: 0, _p: null, _sale: false, _att: false });
function ajoute(o) { const fy = o.fy, e = Object.assign(MOULE(), o); e.fy = fy; e.id = S.nid++; e.effs = e.effs || []; e.fx = e.fx || 0; e.fy = e.fy === undefined ? 1 : e.fy; e.vu = e.vu || 0; e.nais = S.tick; S.ents.push(e); W.m.set(e.id, e); calcStats(e); if (e.pv === undefined) e.pv = e.st.pvm; return e; }
function nouvellePartie(o) {                          // o : { graine, diff, places: [{ eq, role, ch, nom, humain, inv:[a,b] }] }
  S = { tick: 0, sel: o.graine & 65535, rng: o.graine | 0, nid: 1, ents: [], proj: [], zones: [], diff: o.diff | 0, vague: 0, fini: -1, sang: 0, eq: [0, 1].map(() => ({ kills: 0, tours: 0, vouivre: 0, vtot: 0, colosse: 0, dragons: 0, ping: null })), camps: [], stats: [] };
  W.m.clear(); W.ev = []; W.ch = [];
  for (const q of [0, 1]) for (const s0 of STRUCT) {
    const s = q ? { ...tourne(s0), v: s0.v < 0 ? s0.v : 2 - s0.v } : s0, T = s.k === 't' ? TOURS[s.g] : null;
    ajoute({ t: s.k, eq: q, x: s.x, y: s.y, r: s.k === 't' ? 1.0 : s.k === 'i' ? 1.5 : 2.1, v: s.v, g: s.g || 0, vu: 3, fx: q ? -.7071 : .7071, fy: q ? -.7071 : .7071,
      b: { pvm: T ? T.pv : s.k === 'i' ? 3200 : 5000, ad: T ? T.ad : 0, arm: 45, res: 45, as: T ? 0.83 : 0, vit: 0, portee: T ? PORTEE_TOUR : 0, rpv: s.k === 'i' ? 8 : s.k === 'n' ? 6 : 0 } });
  }
  for (const q of [0, 1]) for (const c0 of CAMPS) { const c = q ? tourne(c0) : c0; S.camps.push({ k: c.k, x: c.x, y: c.y, q, ids: [], rep: sec(MONSTRES[c.k].t1) }); }
  for (const k of ['vouivre', 'colosse']) S.camps.push({ k, x: FOSSES[k].x, y: FOSSES[k].y, q: 2, ids: [], rep: sec(MONSTRES[k].t1) });
  o.places.forEach((p, i) => {
    const f = FONTAINES[p.eq], n = i % 5, an = n * TAU / 5;
    const e = ajoute({ t: 'c', eq: p.eq, x: f.x + 2 * dCos(an), y: f.y + 2 * dSin(an), r: 0.6, ch: p.ch, nom: p.nom, role: p.role, hum: p.humain ? 1 : 0, niv: 1, xp: 0, or: OR_DEPART, orT: OR_DEPART, mana: 0, pts: 1,
      sorts: [0, 1, 2, 3].map(() => ({ n: 0, cd: 0 })), inv: (p.inv || ['eclair', 'soin']).map(k => ({ k, cd: 0 })), objs: [null, null, null, null, null, null], bal: { n: 2, t: 0 },
      k: 0, d: 0, as: 0, cs: 0, serie: 0, chute: 0, mort: 0, cd: 0, arme: 0, ass: {}, coup: -INF, ann: [], dmg: 0, sub: 0, soi: 0, pas: {}, ia: p.humain ? null : {}, fx: p.eq ? -.7071 : .7071, fy: p.eq ? -.7071 : .7071 });
    e.mana = e.st.manam; e.pv = e.st.pvm; W.ch.push(e);
  });
  majStruct(); majVision(); return S;
}
function charge(txt) { S = JSON.parse(txt); W.m.clear(); W.ev = []; W.ch = []; for (const e of S.ents) { W.m.set(e.id, e); if (e.t === 'c') W.ch.push(e); } for (const e of S.ents) { const g = e.pv, m = e.mana; calcStats(e); e.pv = g; e.mana = m; } majStruct(); }
const serialise = () => JSON.stringify(S, (k, v) => k.charCodeAt(0) === 95 ? undefined : v);
function empreinte() { let h = S.rng | 0; for (const e of S.ents) h = Math.imul(h ^ Math.floor(e.x * 512) ^ Math.imul(Math.floor(e.y * 512), 31) ^ Math.floor(e.pv * 8), 16777619); return (h ^ S.nid) >>> 0; }

/* ---------- recherche ---------- */
function ennemis(eq, x, y, r, o) {                    // unités ennemies touchées par un cercle (pas les bâtiments)
  const l = []; for (const e of S.ents) { if (e.eq === eq || !visable(e) || estStr(e) || e.t === 'b') continue; if (o === 'c' && e.t !== 'c') continue; const R = r + e.r * 0.7; if (d2(e.x, e.y, x, y) <= R * R) l.push(e); } return l;
}
function allies(eq, x, y, r) { const l = []; for (const e of W.ch) if (e.eq === eq && visable(e) && d2(e.x, e.y, x, y) <= r * r) l.push(e); return l; }
const voitEq = (eq, e) => e.eq === eq || (e.vu >> eq & 1) === 1;
const plusProche = (l, x, y) => { let b = null, m = 1e9; for (const e of l) { const q = d2(e.x, e.y, x, y); if (q < m) { m = q; b = e; } } return b; };

/* ---------- dégâts, soins ---------- */
function credit(s, c) { if (s.eq !== c.eq) c.ass[s.id] = S.tick; }
function degats(src0, c, v, ty, o) {
  if (!vivant(c) || a(c, 'invul') || a(c, 'stase') || a(c, 'intouchable') || v <= 0) return 0; o = o || {};
  const src = maitre(src0) || src0;
  if (c.t === 'b') { if (o.aa) { c.pv -= 1; if (c.pv <= 0) meurt(c, src); } return 0; }
  if (estStr(c)) { if (!attaquable(c)) return 0; if (!o.aa) return 0; if (!sbiresPres(c)) v *= 0.3; if (c.g === 1 && S.tick < sec(330)) v *= 0.5; if (src && src.t === 'c') v *= 0.85; if (S.tick > sec(840)) v *= 1 + (S.tick - sec(840)) / TPS / 60 * .07; if (src && src.t === 'c' && ty === 'p' && src.st.ap * 0.6 > src.st.ad - src.st.adb) v += src.st.ap * 0.35; }
  if (src && src.t === 'c') {
    const h = CHAMPS[src.ch].h; if (h.fait) v = h.fait(src, c, v, ty, o);
    if (c.t === 'm') { if (src._p.chasse) { v *= 1.25; if (!c._ch || S.tick - c._ch > 0) soigne(src, src, 2 + src.niv * 0.6, 1); src.mana = Math.min(src.st.manam, src.mana + 1.2); } v = Math.min(v, o.max || 1e9); }
    if (!src.hum && !c.hum) v *= 1; else if (!src.hum && c.t === 'c') v *= DIFFS[S.diff].deg;
  }
  if (o.sort && c.t === 'c' && c._p.manteau && src && src.t === 'c' && (c.pas.manteau || 0) <= S.tick) { c.pas.manteau = S.tick + sec(35); ev({ t: 'bloque', c: c.id }); return 0; }
  if (ty !== 'v') {
    const s = src ? src.st : null; let d = ty === 'p' ? c.st.arm : c.st.res;
    if (s && d > 0) d = ty === 'p' ? Math.max(0, d * (1 - s.penA / 100) - s.let) : Math.max(0, d * (1 - s.penR / 100) - s.penRf);
    v *= d >= 0 ? 100 / (100 + d) : 2 - 100 / (100 - d);
    v *= c.st.dr; if (c.t === 'c') { if (o.aa && c._p.jamb) v *= 0.9; if (src && src.t === 'c') { if (c._p.pavois) v *= 0.88; if (o.aa && c._p.ecu) v = Math.max(1, v - 6); const da = eff(src, 'danseur'); if (da && da.s === c.id) v *= 0.94; } }
  }
  if (c.t === 'c' && CHAMPS[c.ch].h.recu) v = CHAMPS[c.ch].h.recu(c, src, v, ty, o);
  const plein = v; let mange = 0;
  if (c.effs.length) for (let i = 0; i < c.effs.length && v > 0; i++) { const f = c.effs[i]; if (f.bou > 0) { const q = Math.min(f.bou, v); f.bou -= q; v -= q; mange += q; if (f.bou <= 0.01) { ev({ t: 'brise', c: c.id }); c.effs.splice(i--, 1); if (f.inst && src) INSTANT[f.inst](c, f); } } }
  c.pv -= v;
  if (c.t === 'c') {
    c.coup = S.tick; c.sub += plein; if (c.inc && c.inc.rappel && (!src || src.t !== 's')) finInc(c, true);
    if (src && src.t === 'c' && src.eq !== c.eq) { credit(src, c); src.combat = S.tick; src.dmg += plein; c.combat = S.tick; c.dern = { s: src.id, t: S.tick }; if (!o.per) appelAide(src, c); }
    else if (src && src.t === 't') c.parTour = S.tick;
  } else if (c.t === 'm' && src) reveilleCamp(c, src0);
  if (src && src.t === 'c') { src.vusT = S.tick; if (o.aa || o.sort) src.rev = S.tick + 30; if (src.st.omni && o.sort) soigne(src, src, plein * src.st.omni / 100, 1); if (o.sort && !o.per) procSort(src, c); if (ty === 'p' && src._p.hache && !estStr(c)) { const f = eff(c, 'broye'), n = Math.min(5, (f ? f.n : 0) + 1); pose(c, { k: 'broye', fin: S.tick + sec(6), s: src.id, n, mod: { arm: -c.st.arm / (1 - (f ? f.n : 0) * 0.05) * n * 0.05 } }); } }
  ev({ t: 'dg', c: c.id, s: src ? src.id : 0, v: plein, ty, cr: o.crit ? 1 : 0, per: o.per ? 1 : 0, m: mange });
  if (c.pv <= 0) meurt(c, src);
  else if (c.t === 'c' && c.pv < c.st.pvm * 0.3 && c._p.fauve && (c.pas.fauve || 0) <= S.tick) { c.pas.fauve = S.tick + sec(60); bouclier(c, c, 200 + 0.4 * c.st.pvs, 5, 'fauve', 1); }
  return plein;
}
const INSTANT = {};
function appelAide(src, c) {                          // sbires et tours viennent au secours d'un champion attaqué
  for (const e of S.ents) if (e.eq === c.eq && !e.mort && (e.t === 's' || e.t === 't') && dist(e, src) <= (e.t === 't' ? e.st.portee + src.r : 7)) { if (e.t === 't' && dist(e, c) > e.st.portee + 2) continue; e.appel = src.id; e.appelT = S.tick + sec(e.t === 't' ? 2 : 2.5); }
}
function procSort(s, c) {
  if (s._p.givre && !estStr(c)) cc(s, c, 'ralenti', 1, 25);
  if (s._p.cendre && !estStr(c)) pose(c, { k: 'cendre', m: 1, fin: S.tick + sec(3), s: s.id, pas: 15, v: Math.min(c.st.pvm * 0.05, c.t === 'c' ? 1e9 : 90) / 6, ty: 'm' });
  if (s._p.tonnerre && (s.pas.tonnerre || 0) <= S.tick && !estStr(c)) { s.pas.tonnerre = S.tick + sec(7); ev({ t: 'fx', k: 'tonnerre', x: c.x, y: c.y }); for (const e of ennemis(s.eq, c.x, c.y, 2)) degats(s, e, 100 + 0.15 * s.st.ap, 'm', { per: 1 }); }
}
function soigne(src, c, v, muet) {
  if (!vivant(c)) return 0; if (src && src.t === 'c') v *= 1 + src.st.soinP / 100; if (a(c, 'plaie')) v *= 0.6;
  const g = Math.min(v, c.st.pvm - c.pv); c.pv += g; if (src && src.t === 'c' && !muet) { src.soi += g; aideAllie(src, c); if (g > 4) ev({ t: 'so', c: c.id, v: g }); }
  return v - g;
}
function bouclier(src, c, v, d, k, muet) {
  if (!vivant(c)) return; if (src && src.t === 'c') v *= 1 + src.st.soinP / 100;
  pose(c, { k: 'bou_' + (k || 'x'), fin: S.tick + sec(d), s: src ? src.id : 0, bou: v, v0: v }); if (src && src !== c && src.t === 'c') { src.soi += v * 0.5; } if (!muet && src) aideAllie(src, c);
}
function aideAllie(src, c) {                          // soutenir quelqu'un qui se bat compte comme une assistance
  if (src === c || !estCh(c)) return; const v = c.dern && S.tick - c.dern.t < sec(5) ? E(c.dern.s) : null; if (v) credit(src, v);
  c.aide = { s: src.id, t: S.tick };
  if (src._p.encens) pose(c, { k: 'encens', fin: S.tick + sec(6), s: src.id, mod: { asP: 25 } });
}
const attaquable = c => c._att;
function majStruct() { const L = S.ents.filter(estStr); Carte.obstacles(L.filter(e => !e.mort)); for (const c of L) c._att = calcAtt(c); }
function calcAtt(c) {                                 // une tour ne tombe qu'après celle de devant
  const L = S.ents; if (c.t === 't' && c.g === 1) return true;
  if (c.t === 't' && c.g < 4) return !L.some(e => e.t === 't' && e.eq === c.eq && e.v === c.v && e.g === c.g - 1 && !e.mort);
  if (c.t === 'i') return !L.some(e => e.t === 't' && e.eq === c.eq && e.v === c.v && !e.mort);
  if (c.t === 't') return L.some(e => e.t === 'i' && e.eq === c.eq && e.mort);
  return !L.some(e => e.t === 't' && e.eq === c.eq && e.g === 4 && !e.mort);
}
const sbiresPres = c => { for (const e of S.ents) if (e.eq !== c.eq && e.t === 's' && !e.mort && d2(e.x, e.y, c.x, c.y) < 100) return true; return false; };

/* ---------- mort et récompenses ---------- */
function donneOr(e, v, muet) { if (!e.hum) v *= DIFFS[S.diff].or; e.or += v; e.orT += v; if (!muet && v >= 1) ev({ t: 'or', c: e.id, v: Math.round(v) }); }
function donneXp(e, v) {
  if (e.niv >= NIV_MAX || v <= 0) return; e.xp += v;
  while (e.niv < NIV_MAX && e.xp >= xpNiv(e.niv)) { e.xp -= xpNiv(e.niv); e.niv++; e.pts++; ev({ t: 'niv', c: e.id, n: e.niv }); calcStats(e); }
}
const RAYON_XP = 14;
function partageXp(c, v, eq) { const l = W.ch.filter(e => e.eq === eq && !e.mort && dist(e, c) < RAYON_XP); if (l.length) { const q = v * (l.length === 1 ? 1 : 1.25 + 0.05 * l.length) / l.length; for (const e of l) donneXp(e, q); } return l; }
function meurt(c, src) {
  if (c.mort) return; c.pv = 0;
  if (c.t === 'c') {
    if (c._p.plume && (c.pas.plume || 0) <= S.tick) { c.pas.plume = S.tick + sec(300); c.pv = c.st.pvm * 0.5; c.effs = c.effs.filter(f => f.dure); pose(c, { k: 'stase', fin: S.tick + sec(3.5), s: c.id, plume: 1 }); c.ordre = null; c.dash = null; c.inc = null; ev({ t: 'fx', k: 'plume', x: c.x, y: c.y, c: c.id }); return; }
    return meurtChamp(c, src);
  }
  c.mort = 1; const tueur = src && src.t === 'c' ? src : null;
  if (c.t === 's') {
    const T = SBIRES[c.k], xp = T.xp * (1 + 0.012 * minutes()), eq = 1 - c.eq; const pres = partageXp(c, xp, eq);
    if (tueur && tueur.eq === eq) { tueur.cs++; donneOr(tueur, (T.or + Math.floor(minutes() / 4)) * (tueur._p.obole && pres.length > 1 ? 0.5 : 1)); if (tueur._p.manacs) tueur.mana = Math.min(tueur.st.manam, tueur.mana + 6); const h = CHAMPS[tueur.ch].h; if (h.tue) h.tue(tueur, c); }
  } else if (c.t === 'm') {
    const T = BETES[c.k]; let who = tueur; if (!who) { who = plusProche(W.ch.filter(e => !e.mort && dist(e, c) < 12), c.x, c.y); }
    if (who) { who.cs += c.maj ? 3 : 1; donneOr(who, T.or); const mul = who._p.chasse ? 1.15 : 1; for (const e of W.ch) if (e.eq === who.eq && !e.mort && (e === who || dist(e, c) < 8)) donneXp(e, T.xp * (1 + 0.03 * minutes()) * (e === who ? mul : 0.4)); if (tueur) { const h = CHAMPS[who.ch].h; if (h.tue) h.tue(who, c); } recompense(c, who); }
  } else if (estStr(c)) {
    ev({ t: 'chute', c: c.id, k: c.t, eq: c.eq, x: c.x, y: c.y, s: tueur ? tueur.id : 0 }); const eq = 1 - c.eq;
    if (c.t === 't') { S.eq[eq].tours++; const T = TOURS[c.g]; for (const e of W.ch) if (e.eq === eq) donneOr(e, T.or + (dist(e, c) < 14 ? T.orl * 0.6 : 0)); for (const e of W.ch) if (e.eq === eq) donneXp(e, 60); }
    if (c.t === 'i') { c.rep = S.tick + sec(210); for (const e of W.ch) if (e.eq === eq) donneOr(e, 50); }
    if (c.t === 'n') { S.fini = eq; ev({ t: 'fin', eq }); }
    majStruct();
  } else if (c.t === 'v' && INVO[c.k].mort) INVO[c.k].mort(c, src);
  else if (c.t === 'b' && tueur) donneOr(tueur, 20);
  ev({ t: 'mort', c: c.id, k: c.k, tt: c.t, x: c.x, y: c.y, s: src ? src.id : 0 });
}
function recompense(c, who) {
  if (c.k === 'azur') { pose(who, { k: 'azur', dure: 1, fin: S.tick + sec(120), s: 0, mod: { hate: 12, rma: 3 } }); } else if (c.k === 'braise') { pose(who, { k: 'braiseB', dure: 1, fin: S.tick + sec(120), s: 0 }); }
  const q = S.eq[who.eq];
  if (c.k === 'vouivre') { q.vouivre = Math.min(4, q.vouivre + 1); q.vtot++; ev({ t: 'annonce', k: 'vouivre', eq: who.eq, n: q.vouivre }); for (const e of W.ch) if (e.eq === who.eq) { donneXp(e, 60); donneOr(e, 60); } }
  if (c.k === 'colosse') { q.colosse = S.tick + sec(150); ev({ t: 'annonce', k: 'colosse', eq: who.eq }); for (const e of W.ch) if (e.eq === who.eq) { donneOr(e, 250); if (!e.mort) pose(e, { k: 'colosse', dure: 1, fin: q.colosse, s: 0, mod: { ad: 20 + minutes(), ap: 35 + 1.6 * minutes() } }); } }
}
function meurtChamp(c, src) {
  c.effs = c.effs.filter(f => f.dure && f.k !== 'azur' && f.k !== 'braiseB'); c.d++; c.ordre = null; c.chm = null; c.dash = null; c.inc = null; c.arme = 0; c.mort = S.tick + sec(tempsMort(c.niv, minutes())); c.mortT = S.tick;
  const h = CHAMPS[c.ch].h; if (h.meurt) h.meurt(c);
  const parts = Object.keys(c.ass).map(Number).filter(i => S.tick - c.ass[i] < sec(10)).map(E).filter(Boolean); c.ass = {};
  let t = src && src.t === 'c' ? src : null; if (!t && parts.length) { t = parts.reduce((x, y) => (y.combat || 0) > (x.combat || 0) ? y : x); }
  const n = c.serie, prime = Math.round(Math.max(110, (n >= 3 ? 300 + Math.min(500, (n - 2) * 90) : 300) - Math.min(190, c.chute * 38)));
  c.serie = 0; c.chute++;
  if (t) {
    t.k++; t.serie++; t.chute = 0; S.eq[t.eq].kills++; const prem = !S.sang; S.sang = 1; donneOr(t, prime + (prem ? 100 : 0)); const ai = parts.filter(e => e !== t);
    t.multi = S.tick - (t.multiT || -INF) < sec(11) ? t.multi + 1 : 1; t.multiT = S.tick;
    for (const e of ai) { e.as++; donneOr(e, Math.max(50, prime * 0.5 / ai.length)); }
    const X = 70 + 40 * c.niv, l = [t, ...ai]; for (const e of l) donneXp(e, X * (l.length === 1 ? 1 : 1.35 / l.length) * borne(1 + (c.niv - e.niv) * 0.12, 0.4, 1.8));
    for (const e of l) if (e._p.crepuscule) { pose(e, { k: 'elan', fin: S.tick + sec(3), s: e.id, mod: { vitP: 20 } }); for (const s of e.sorts) if (s.cd > S.tick) s.cd = S.tick + Math.round((s.cd - S.tick) * 0.8); }
    for (const e of l) { const q = CHAMPS[e.ch].h; if (q.elimine) q.elimine(e, c); }
    ev({ t: 'kill', c: c.id, s: t.id, as: ai.map(e => e.id), prem, multi: t.multi, serie: t.serie, stop: n >= 3 ? n : 0, ace: W.ch.every(e => e.eq !== c.eq || e.mort) });
  } else ev({ t: 'kill', c: c.id, s: 0, as: [], src: src ? src.t : '', ace: W.ch.every(e => e.eq !== c.eq || e.mort) });
}

/* ---------- déplacements ---------- */
function glisse(e) {
  const R = 0.45; for (let k = 0; k < 3; k++) { const d = Carte.sdf(e.x, e.y); if (d >= R) break; const [gx, gy] = Carte.pente(e.x, e.y); e.x += gx * (R - d) * 0.8; e.y += gy * (R - d) * 0.8; }
  for (const o of Carte.obst) { const q = d2(e.x, e.y, o.x, o.y), r = o.r + 0.32; if (q < r * r) { const l = Math.sqrt(q) || 0.01; e.x = o.x + (e.x - o.x) / l * r + (l < 0.02 ? r : 0); e.y = o.y + (e.y - o.y) / l * r; } }
}
/* pres : clic d'un joueur sur le terrain ou sur une cible (voir Carte.clic). portM : portée, quand un jungler vise un monstre ; hors de portée depuis
   notre côté du mur, il fait alors le tour. Pour les autres rôles, un clic sur un camp derrière le mur est un clic raté. */
function va(e, x, y, pres, portM) {
  const c = e.chm, f = c && c.length ? c[c.length - 1] : null, tour = () => { const b = Carte.but(e.x, e.y, x, y); return Carte.chemin(e.x, e.y, b[0], b[1]); }; let n = null, mur = false;
  if (pres) {
    const [q, m] = Carte.clic(e.x, e.y, x, y, S.tick - e.bute < 12 ? -1 : f && d2(f[0], f[1], x, y) < 9 ? 1 : 0), g = q[q.length - 1]; n = q; mur = m;
    if (mur && (portM ? distP(g[0], g[1], x, y) >= portM - .1 : c && c.length > 1 && S.tick - e.bute >= 12 && d2(f[0], f[1], x, y) < 1.5 && Carte.posable(x, y))) { n = tour(); mur = false; }   // un tour déjà commencé vers ce même point se termine
  } else n = tour();
  const b = n[n.length - 1];
  // même but qu'avant : on garde le trajet commencé s'il vaut le nouveau, sinon deux chemins de même longueur (gauche ou droite d'une tour) feraient hésiter sur place
  if (c && c.length > 1 && n.length > 1) { const v = c[c.length - 2]; if (d2(f[0], f[1], b[0], b[1]) < 1.5 && Carte.ligneLibre(e.x, e.y, c[0][0], c[0][1]) && Carte.ligneLibre(v[0], v[1], b[0], b[1]) && Carte.longueur(e.x, e.y, c) < Carte.longueur(e.x, e.y, n) + 1.2) { c[c.length - 1] = b; return; } }
  if (mur) { e.bute = S.tick; if (d2(e.x, e.y, b[0], b[1]) < 1.5 && distP(b[0], b[1], x, y) > distP(e.x, e.y, x, y) - .3) { e.chm = [[e.x, e.y]]; return; } }   // déjà au pied du mur : on ne piétine pas
  e.chm = n;
}
const aPied = (e, x) => e.hum && !e.auto && !x.loin;    // loin : ordre donné sur la mini-carte
function vise(e, x, y) { const l = distP(e.x, e.y, x, y); if (l > 0.01) { e.fx = (x - e.x) / l; e.fy = (y - e.y) / l; } }
function suit(e, vit) {
  let r = vit * DT; const ax = e.x, ay = e.y;
  while (e.chm && e.chm.length && r > 1e-6) { const p = e.chm[0], l = distP(e.x, e.y, p[0], p[1]); if (l <= r) { e.x = p[0]; e.y = p[1]; r -= l; e.chm.shift(); } else { vise(e, p[0], p[1]); e.x += (p[0] - e.x) / l * r; e.y += (p[1] - e.y) / l * r; r = 0; } }
  glisse(e); if (e.chm && !e.chm.length) e.chm = null; e.bouge = d2(ax, ay, e.x, e.y) > 1e-6 ? S.tick : e.bouge || -9;
}
function droit(e, x, y, vit) { const l = distP(e.x, e.y, x, y); if (l < 0.05) return; vise(e, x, y); const r = Math.min(l, vit * DT); e.x += e.fx * r; e.y += e.fy * r; glisse(e); e.bouge = S.tick; }
function atterrit(x0, y0, x, y) {                     // fin d'un bond : si c'est un mur, le bord le plus proche
  if (Carte.sdf(x, y) > 0.45) return [x, y]; const l = distP(x0, y0, x, y) || 1, ux = (x - x0) / l, uy = (y - y0) / l;
  for (let d = 0.3; d < 2.1; d += 0.3) if (Carte.sdf(x + ux * d, y + uy * d) > 0.45) return [x + ux * d, y + uy * d];
  for (let d = 0; d < l; d += 0.3) if (Carte.sdf(x - ux * d, y - uy * d) > 0.45) return [x - ux * d, y - uy * d];
  return [x0, y0];
}
function bondit(e, x, y, v, k, o) { const [tx, ty] = atterrit(e.x, e.y, x, y); e.dash = { x: tx, y: ty, v, k, t: [], d: o || {} }; vise(e, tx, ty); e.arme = 0; if (e.inc) finInc(e, true); ev({ t: 'dash', c: e.id, k, x: tx, y: ty }); }
function pousse(src, c, x, y, v) {                    // déplacement forcé vers (x, y)
  if (estStr(c) || c.epique || a(c, 'imparable') || !visable(c) || c.t === 'b' || (c.t === 'v' && c.fixe)) return; const [tx, ty] = atterrit(c.x, c.y, x, y); c.dash = { x: tx, y: ty, v, k: '', force: 1, t: [], d: {} };
}
function majDash(e) {
  const D = e.dash; if (D.c) { const c = E(D.c); if (vivant(c)) { D.x = c.x; D.y = c.y; } }
  const l = distP(e.x, e.y, D.x, D.y), r = D.v * DT, ax = e.x, ay = e.y, K = DASH[D.k];
  if (!D.force) vise(e, D.x, D.y);
  const fin = l <= r + (D.c ? 1.0 : 0); if (fin && !D.c) { e.x = D.x; e.y = D.y; } else if (!fin) { e.x += (D.x - e.x) / l * r; e.y += (D.y - e.y) / l * r; }
  if (K && K.touche) for (const c of S.ents) { if (c.eq === e.eq || !visable(c) || estStr(c) || c.t === 'b' || D.t.includes(c.id)) continue; if (segD(c.x, c.y, ax, ay, e.x, e.y) < (K.r || 0.9) + c.r) { D.t.push(c.id); if (K.touche(e, c, D)) { if (e.dash === D) { e.dash = null; glisse(e); if (K.fin) K.fin(e, D, c); } return; } } }
  if (fin && e.dash === D) { e.dash = null; glisse(e); if (K && K.fin) K.fin(e, D, E(D.c)); }
}
function anneaux(e, ax, ay) {                         // cercles de pierre infranchissables à pied
  for (const z of S.zones) if (z.mur && z.eq !== e.eq && S.tick >= z.a) { const d0 = distP(ax, ay, z.x, z.y), d1 = distP(e.x, e.y, z.x, z.y); if (d0 < z.r && d1 > z.r - 0.5) { const k = (z.r - 0.5) / d1; e.x = z.x + (e.x - z.x) * k; e.y = z.y + (e.y - z.y) * k; } else if (d0 > z.r && d1 < z.r + 0.5) { const k = (z.r + 0.5) / (d1 || 1); e.x = z.x + (e.x - z.x) * k; e.y = z.y + (e.y - z.y) * k; } }
}

/* ---------- attaques ---------- */
const enPortee = (e, c, m = 0) => dist(e, c) <= e.st.portee + e.r * 0.5 + c.r + m;
function peutCibler(e, c) { return visable(c) && c.eq !== e.eq && (estStr(c) ? attaquable(c) : true) && voitEq(e.eq, c); }
function lanceAttaque(e, c) { e.arme = S.tick + Math.max(3, Math.round(TPS / e.st.as * (e.prep || 0.24))); e.armeC = c.id; e.cd = S.tick + Math.round(TPS / e.st.as); vise(e, c.x, c.y); ev({ t: 'aa0', c: e.id, v: c.id, d: e.arme - S.tick }); if (a(e, 'camoufle')) { ote(e, 'camoufle'); } }
function finAttaque(e) {
  const c = E(e.armeC); e.arme = 0; if (!c || !visable(c)) { e.cd = S.tick; return; }
  const x = { v: e.st.ad, ty: 'p', crit: 0, mag: 0, bonus: 0 };
  if (e.t === 'c') { if (e.st.crit && !estStr(c) && alea() * 100 < e.st.crit) { x.crit = 1; x.v *= e._p.solstice ? 2.1 : 1.75; } const h = CHAMPS[e.ch].h; if (h.avant) h.avant(e, c, x); e.rev = S.tick + 30; }
  const pr = e.t === 'c' ? CHAMPS[e.ch].proj : e.b.proj;
  if (pr) { S.proj.push({ id: S.nid++, k: 'aa', s: e.id, eq: e.eq, x: e.x + e.fx * 0.5, y: e.y + e.fy * 0.5, dx: e.fx, dy: e.fy, v: pr, c: c.id, d: x, t0: S.tick, viz: x.viz || (e.t === 'c' ? e.ch : e.k || e.t) }); ev({ t: 'aa', c: e.id, v: c.id }); } else { ev({ t: 'aa', c: e.id, v: c.id }); toucheAA(e, c, x); }
}
PROJ.aa = { touche(p, c) { const s = E(p.s); if (s) toucheAA(s, c, p.d); } };
function toucheAA(e, c, x) {
  let v = x.v + x.bonus; if (e.t === 's') v *= c.t === 'c' ? 0.75 : estStr(c) ? (e.k === 'siege' ? 1.5 : 0.5) : 1;
  if (e.t === 't') { v = tourDegats(e, c); }
  const f = degats(e, c, v, x.ty, { aa: 1, crit: x.crit }); if (e.t !== 'c') { if (e.apres) INVO[e.k].apres(e, c); return; }
  if (estStr(c)) return; let mag = x.mag;
  if (e._p.fil) { const q = c.pv * 0.06; degats(e, c, c.t === 'c' ? q : Math.min(80, q), 'p', { per: 1 }); }
  if (a(e, 'encens')) mag += 18; if (a(e, 'trident')) { ote(e, 'trident'); degats(e, c, e.st.adb * 1.8, 'p', { per: 1 }); }
  if (a(e, 'braiseB')) { pose(c, { k: 'brule', m: 1, fin: S.tick + sec(3), s: e.id, pas: 15, v: 2 + e.niv, ty: 'v' }); cc(e, c, 'ralenti', 1.2, e.st.portee > 3 ? 8 : 15); }
  if (mag > 0) degats(e, c, mag, 'm', { per: 1 });
  if (e._p.tempete) { e.pas.temp = (e.pas.temp || 0) + 1; if (e.pas.temp >= 5) { e.pas.temp = 0; let l = c; const vu = []; for (let i = 0; i < 4 && l; i++) { vu.push(l.id); ev({ t: 'eclair', a: i ? vu[i - 1] : e.id, b: l.id }); degats(e, l, 60 + 5 * e.niv, 'm', { per: 1 }); l = plusProche(ennemis(e.eq, l.x, l.y, 5).filter(q => !vu.includes(q.id) && voitEq(e.eq, q)), l.x, l.y); } } }
  if (e._p.cleave) for (const q of ennemis(e.eq, c.x, c.y, 2.4)) if (q !== c) degats(e, q, x.v * 0.4, 'p', { per: 1 });
  if (e._p.danse && c.t === 'c') { pose(e, { k: 'dansB', fin: S.tick + sec(2), s: e.id, mod: { vitP: 6 } }); pose(c, { k: 'danseur', fin: S.tick + sec(3), s: e.id }); }
  if (c.t === 'c' && c._p && c._p.epines) { degats(c, e, 20 + 0.12 * c.st.arm, 'm', { per: 1 }); pose(e, { k: 'plaie', fin: S.tick + sec(3), s: c.id }); }
  if (e.st.vol) { const r = soigne(e, e, f * e.st.vol / 100, 1); if (e._p.surplus && r > 0) { const g = eff(e, 'bou_surplus'); bouclier(e, e, Math.min(320, (g ? g.bou : 0) + r), 12, 'surplus', 1); } }
  const h = CHAMPS[e.ch].h; if (h.apres) h.apres(e, c, x, f);
}
function tourDegats(e, c) {
  let v = e.st.ad * (1 + 0.035 * minutes()); if (c.t === 's') return c.st.pvm * (c.k === 'melee' ? 0.46 : c.k === 'mage' ? 0.72 : c.k === 'siege' ? 0.16 : 0.08) / (100 / (100 + Math.max(0, c.st.arm)));
  if (c.t === 'c') { if (e.chauffe && e.chauffeC === c.id && S.tick - e.chauffeT < sec(4)) e.chauffe = Math.min(4, e.chauffe + 1); else e.chauffe = 1; e.chauffeC = c.id; e.chauffeT = S.tick; v *= 1 + 0.4 * (e.chauffe - 1); }
  return v;
}

/* ---------- sorts ---------- */
const CD = (e, s) => Math.round(sec(s) * e.st.cdr);
const defSort = (e, k) => CHAMPS[e.ch].sorts[k];
const rang = (t, n) => Array.isArray(t) ? t[Math.min(n, t.length) - 1] : t;
const cout = (e, k) => { const d = defSort(e, k); return e.sorts[k].re ? 0 : rang(d.cout, Math.max(1, e.sorts[k].n)); };
function refus(e, k) {                                // pourquoi le sort ne peut pas partir (texte vide : il peut)
  const s = e.sorts[k], d = defSort(e, k); if (!s.n) return 'pas appris'; if (e.mort) return 'mort'; if (s.re && s.re.fin >= S.tick) return s.re.des && s.re.des > S.tick ? 'attends' : ''; if (s.cd > S.tick) return 'en recharge';
  if (e.mana < cout(e, k)) return 'pas assez de mana'; if (d.peut && !d.peut(e)) return 'impossible'; return '';
}
function lanceSort(e, k, x, y, id) {                  // renvoie vrai si le sort part (ou se prépare)
  if (refus(e, k) || !peutAgir(e) || a(e, 'silence') || e.inc && !e.inc.libre || (e.dash && !defSort(e, k).endash)) return false;
  const s = e.sorts[k], d = defSort(e, k); let c = E(id);
  if (s.re && s.re.fin >= S.tick) { const re = s.re; if (d.relance(e, { x, y, id }, s.n, re) !== false) { ev({ t: 'sort', c: e.id, k, x, y, re: 1 }); } return true; }
  const v = d.vise; if (v === 'cible' || v === 'allie') { if (v === 'allie' && (!c || c.eq !== e.eq)) c = e; if (!visable(c)) return false; if (v === 'cible' && c.eq !== e.eq && !voitEq(e.eq, c)) return false; if (d.filtre && !d.filtre(e, c)) return false; if (dist(e, c) > d.port + c.r + 0.3) { e.ordre = { t: 'sort', k, id: c.id }; return true; } x = c.x; y = c.y; }
  if (v === 'zone') { const l = distP(e.x, e.y, x, y); if (l > d.port) { x = e.x + (x - e.x) / l * d.port; y = e.y + (y - e.y) / l * d.port; } }
  if (v !== 'soi' && !d.nvise) vise(e, x, y); if (v === 'dir') { const l = distP(e.x, e.y, x, y); if (l < 0.05) { x = e.x + e.fx; y = e.y + e.fy; } }
  e.mana -= cout(e, k); s.cd = S.tick + CD(e, rang(d.cd, s.n)); if (!d.furtif) ote(e, 'camoufle'); e.arme = 0;
  const cast = sec(d.inc || 0); const p = { k, x, y, id: c ? c.id : 0, t0: S.tick, fin: S.tick + cast, libre: d.mobile ? 1 : 0, tenace: d.tenace ? 1 : 0 };
  ev({ t: 'inc', c: e.id, k, x, y, d: cast }); if (cast) { e.inc = p; if (!d.mobile) e.bouge = -9; } else declenche(e, p); return true;
}
function declenche(e, p) {
  const d = defSort(e, p.k), n = e.sorts[p.k].n; ev({ t: 'sort', c: e.id, k: p.k, x: p.x, y: p.y, id: p.id }); e.rev = S.tick + 30; if (d.vise === 'dir' && d.mobile) vise(e, p.x, p.y);
  if (e._p.trident) pose(e, { k: 'trident', fin: S.tick + sec(8), s: e.id });
  const h = CHAMPS[e.ch].h; if (h.sort) h.sort(e, p.k); d.lance(e, { x: p.x, y: p.y, id: p.id, dx: e.fx, dy: e.fy }, n);
}
function finInc(e, coupe) { const p = e.inc; if (!p) return; e.inc = null; if (coupe) { if (p.k >= 0 && !p.rappel && !p.tele) e.sorts[p.k].cd = Math.min(e.sorts[p.k].cd, S.tick + sec(3)); ev({ t: 'coupe', c: e.id }); return; } if (p.rappel) { const f = FONTAINES[e.eq]; ev({ t: 'fx', k: 'rappel', x: e.x, y: e.y }); e.x = f.x + (alea() - .5) * 2; e.y = f.y + (alea() - .5) * 2; e.ordre = null; e.chm = null; ev({ t: 'fx', k: 'rappel', x: e.x, y: e.y }); ev({ t: 'tp', c: e.id }); } else if (p.tele) { const c = E(p.id); if (vivant(c)) { ev({ t: 'fx', k: 'rappel', x: e.x, y: e.y }); const [x, y] = Carte.proche(c.x - 1.6 * (c.eq ? -1 : 1), c.y); e.x = x; e.y = y; ev({ t: 'fx', k: 'rappel', x, y }); ev({ t: 'tp', c: e.id }); } } else declenche(e, p); }
function tir(e, k, dx, dy, o) { const p = { id: S.nid++, k, s: e.id, eq: e.eq, x: e.x + dx * 0.4, y: e.y + dy * 0.4, dx, dy, dist: 0, t: [], t0: S.tick, d: {}, ...o }; S.proj.push(p); return p; }
function zone(e, k, x, y, o) { const z = { id: S.nid++, k, s: e.id, eq: e.eq, x, y, fx: e.x, fy: e.y, t0: S.tick, a: S.tick, d: {}, ...o }; if (z.fin === undefined) z.fin = z.a; S.zones.push(z); ev({ t: 'zone', z: z.id }); return z; }

const INVOQUE = {
  eclair(e, x, y) { const l = distP(e.x, e.y, x, y), r = Math.min(l, 4.2); if (l < 0.1) return false; const [nx, ny] = atterrit(e.x, e.y, e.x + (x - e.x) / l * r, e.y + (y - e.y) / l * r); ev({ t: 'fx', k: 'eclair', x: e.x, y: e.y, eq: e.eq }); vise(e, x, y); e.x = nx; e.y = ny; e.dash = null; e.chm = null; if (e.ordre && e.ordre.t === 'mv') e.ordre = null; ev({ t: 'fx', k: 'eclair', x: nx, y: ny, eq: e.eq }); ev({ t: 'tp', c: e.id }); return true; },
  soin(e) { const l = allies(e.eq, e.x, e.y, 8).filter(c => c !== e).sort((p, q) => p.pv / p.st.pvm - q.pv / q.st.pvm || p.id - q.id), v = 90 + 15 * e.niv; for (const c of l[0] ? [e, l[0]] : [e]) { soigne(e, c, v); pose(c, { k: 'souffle', fin: S.tick + sec(1.5), s: e.id, mod: { vitP: 28 } }); ev({ t: 'fx', k: 'soin', x: c.x, y: c.y, c: c.id }); } return true; },
  brasier(e, x, y, c) { if (!c || !estCh(c) || c.eq === e.eq || !visable(c) || !voitEq(e.eq, c) || dist(e, c) > 6.8) return false; pose(c, { k: 'brasier', fin: S.tick + sec(5), s: e.id, pas: 30, v: (70 + 22 * e.niv) / 5, ty: 'v' }); pose(c, { k: 'plaie', fin: S.tick + sec(5), s: e.id }); ev({ t: 'fx', k: 'brasier', x: c.x, y: c.y, c: c.id }); return true; },
  chatiment(e, x, y, c) { if (!c || (c.t !== 'm' && c.t !== 's') || c.eq === e.eq || !visable(c) || dist(e, c) > 6.8) return false; ev({ t: 'fx', k: 'chatiment', x: c.x, y: c.y }); degats(e, c, 600 + 30 * e.niv, 'v', {}); soigne(e, e, 60 + 12 * e.niv); return true; },
  barriere(e) { bouclier(e, e, 105 + 21 * e.niv, 2.5, 'barriere', 1); ev({ t: 'fx', k: 'barriere', x: e.x, y: e.y, c: e.id }); return true; },
  retour(e, x, y) { const c = plusProche(S.ents.filter(q => q.eq === e.eq && !q.mort && (q.t === 't' || q.t === 's' && !q.jeune)), x, y); if (!c || dist(c, e) < 8) return false; e.inc = { k: -1, tele: 1, id: c.id, t0: S.tick, fin: S.tick + sec(3.5), x: c.x, y: c.y }; e.ordre = null; e.chm = null; e.arme = 0; ev({ t: 'inc', c: e.id, k: -2, x: c.x, y: c.y, d: sec(3.5) }); return true; },
};

/* ---------- champions ---------- */
function majChamp(e) {
  if (e.mort) { if (S.tick >= e.mort) { const f = FONTAINES[e.eq]; e.mort = 0; e.x = f.x; e.y = f.y; e.effs = e.effs.filter(q => q.dure); calcStats(e); e.pv = e.st.pvm; e.mana = e.st.manam; e.cd = S.tick; ev({ t: 'revit', c: e.id }); ev({ t: 'tp', c: e.id }); } return; }
  const h = CHAMPS[e.ch].h, F = FONTAINES[e.eq], G = FONTAINES[1 - e.eq], base = d2(e.x, e.y, F.x, F.y) < 64;
  if (base) { e.pv = Math.min(e.st.pvm, e.pv + e.st.pvm * 0.14 * DT); e.mana = Math.min(e.st.manam, e.mana + e.st.manam * 0.14 * DT); } else if (e.ann.length) e.ann = [];
  if (d2(e.x, e.y, G.x, G.y) < 60) degats(null, e, 1000 * DT, 'v', { per: 1 });
  if (e.mort) return;
  e.pv = Math.min(e.st.pvm, e.pv + e.st.rpv * DT * (a(e, 'plaie') ? 0.6 : 1)); e.mana = Math.min(e.st.manam, e.mana + e.st.rma * DT);
  if (e._p.montagne && S.tick - e.coup > sec(6)) e.pv = Math.min(e.st.pvm, e.pv + e.st.pvm * 0.05 * DT);
  if (e._p.cuirasse && S.tick % 15 === e.id % 15) for (const c of ennemis(e.eq, e.x, e.y, 3)) degats(e, c, (18 + 0.012 * e.st.pvm) * 0.5 * (c.t === 'c' ? 1 : 1.3), 'm', { per: 1 });
  if (e._p.glace && S.tick % 10 === 0) for (const c of ennemis(e.eq, e.x, e.y, 5.5, 'c')) pose(c, { k: 'glace', fin: S.tick + 15, s: e.id, v: 20 });
  if (S.tick >= VAGUE1 && S.tick % TPS === 0) { donneOr(e, OR_PASSIF, 1); if (e._p.obole && W.ch.some(c => c !== e && c.eq === e.eq && !c.mort && dist(c, e) < 12)) donneOr(e, 2, 1); }
  const bm = e._p.lanterne ? 4 : 2; if (e.bal.n < bm && S.tick >= e.bal.t) { e.bal.n++; e.bal.t = S.tick + sec(e._p.lanterne ? 45 : 90); }
  if (h.tick) h.tick(e);
  for (const s of e.sorts) if (s.re && s.re.fin < S.tick) s.re = null;
  if (e.dash) { majDash(e); return; }
  if (fige(e)) return;
  const pe = eff(e, 'peur'); if (pe) { const s = E(pe.s), ax = e.x, ay = e.y; if (s && !a(e, 'racine')) { const l = dist(s, e) || 1; droit(e, e.x + (e.x - s.x) / l * 3, e.y + (e.y - s.y) / l * 3, e.st.vit * 0.55); anneaux(e, ax, ay); } return; }
  if (e.inc) { if (S.tick >= e.inc.fin) finInc(e); else if (!e.inc.libre) return; }
  if (e.mort || e.dash) return;
  if (e.arme) { const c = E(e.armeC); if (!c || !visable(c)) { e.arme = 0; e.cd = S.tick; } else if (S.tick >= e.arme) finAttaque(e); else return; }
  const o = e.ordre, x0 = e.x, y0 = e.y;
  if (!o) { if (e.bouge < S.tick - 8 && S.tick % 6 === e.id % 6 && e.hum) { const c = ciblePres(e, e.st.portee + e.r); if (c) { e.ordre = { t: 'att', id: c.id, auto: 1 }; } } return; }
  if (o.t === 'mv') { if (!e.chm) { e.ordre = null; return; } if (peutBouger(e)) suit(e, e.st.vit); }
  else if (o.t === 'att' || o.t === 'sort') {
    const c = E(o.id); if (!c || !visable(c) || (c.eq !== e.eq && !voitEq(e.eq, c))) { e.ordre = o.suite || null; e.chm = null; if (e.ordre && e.ordre.t === 'amv') va(e, e.ordre.x, e.ordre.y); return; }
    if (o.t === 'sort') { const d = defSort(e, o.k); if (dist(e, c) <= d.port + c.r) { e.ordre = null; e.chm = null; lanceSort(e, o.k, c.x, c.y, c.id); return; } }
    else if (!peutCibler(e, c)) { e.ordre = null; e.chm = null; return; }
    else if (enPortee(e, c)) { e.chm = null; vise(e, c.x, c.y); if (S.tick >= e.cd && !a(e, 'desarme')) lanceAttaque(e, c); return; }
    else if (o.auto) { e.ordre = null; return; }
    if (!e.chm || S.tick % 9 === e.id % 9) va(e, c.x, c.y, e.hum && !e.auto, c.eq === 2 && e.role === 'jungle' ? (o.t === 'sort' ? defSort(e, o.k).port : e.st.portee + e.r * .5) + c.r : 0); if (peutBouger(e)) suit(e, e.st.vit);
  } else if (o.t === 'amv') {
    if (S.tick % 4 === e.id % 4) { const c = ciblePres(e, Math.max(e.st.portee + e.r, 4.5), o.c); if (c) { e.ordre = { t: 'att', id: c.id, suite: o }; return; } }
    if (!e.chm) { e.ordre = null; return; } if (peutBouger(e)) suit(e, e.st.vit);
  }
  if (S.zones.length) anneaux(e, x0, y0);
}
function ciblePres(e, R) {                            // champion d'abord s'il est à portée, sinon le plus proche
  let b = null, m = 1e9; for (const c of S.ents) { if (c.eq === e.eq || c.eq === 2 && !c.cible || !peutCibler(e, c)) continue; const d = dist(e, c) - c.r; if (d > R) continue; const q = d - (c.t === 'c' ? 6 : 0) + (estStr(c) ? 1 : 0); if (q < m) { m = q; b = c; } } return b;
}

/* ---------- sbires, tours, monstres ---------- */
function nouveauSbire(eq, v, k, n) {
  const T = SBIRES[k], m = minutes(), V = VOIES[NOMS_VOIES[v]], P = eq ? V.map((_, i) => V[V.length - 1 - i]) : V, p = P[0];
  const col = S.eq[eq].colosse > S.tick;
  return ajoute({ t: 's', k, eq, voie: v, x: p[0] + (n % 2 ? .5 : -.5) - (P[1][0] - p[0]) * 0.03 * n, y: p[1] - (P[1][1] - p[1]) * 0.03 * n, r: T.r, et: 1, ordreV: n, cd: 0, arme: 0, cible: 0, prep: 0.3, b: { pvm: T.pv + T.pvm * m * 1.4, ad: (T.ad + T.adm * m) * (col ? 1.5 : 1), arm: T.arm + (col ? 25 : 0), res: T.res + (col ? 25 : 0), as: T.as, vit: T.vit + Math.min(.9, m * 0.03), portee: T.portee, proj: T.pv_ || 0 } });
}
function majVagues() {
  if (S.tick >= VAGUE1 && (S.tick - VAGUE1) % VAGUE === 0) { S.vague++; S.file = S.file || []; for (const eq of [0, 1]) for (let v = 0; v < 3; v++) { const sup = S.ents.some(e => e.t === 'i' && e.eq === 1 - eq && e.v === v && e.mort); const l = [...(sup ? ['super'] : []), 'melee', 'melee', 'melee', ...(S.vague % 3 === 0 || minutes() > 20 && S.vague % 2 === 0 ? ['siege'] : []), 'mage', 'mage', 'mage']; l.forEach((k, i) => S.file.push([S.tick + i * 14, eq, v, k, i])); } if (S.vague === 1) ev({ t: 'annonce', k: 'vague' }); }
  if (S.file && S.file.length) S.file = S.file.filter(f => { if (f[0] > S.tick) return true; nouveauSbire(f[1], f[2], f[3], f[4]); return false; });
}
function cibleSbire(e) {
  const ex = e.x, ey = e.y;
  if (e.appel && e.appelT > S.tick) { const c = E(e.appel); if (c && peutCibler(e, c) && dist(e, c) < 8) return c.id; }
  let b = 0, m = 1e9; for (const c of S.ents) { if (c.eq === e.eq || c.eq === 2 || c.mort || c.t === 'b') continue; const dx = c.x - ex, dy = c.y - ey; if (dx > 9.2 || dx < -9.2 || dy > 9.2 || dy < -9.2) continue; const d = Math.sqrt(dx * dx + dy * dy) - c.r; if (d > 7 || !peutCibler(e, c)) continue; const q = d + (c.t === 'c' ? 4.5 : estStr(c) ? 2 : 0); if (q < m) { m = q; b = c.id; } } return b;
}
function majSbire(e) {
  if (e.dash) { majDash(e); return; } if (fige(e)) return; const ax = e.x, ay = e.y, pe = eff(e, 'peur'); if (pe) { const s = E(pe.s); if (s) droit(e, 2 * e.x - s.x, 2 * e.y - s.y, e.st.vit * 0.5); return; }
  if (e.arme) { if (S.tick >= e.arme) finAttaque(e); return; }
  let c = E(e.cible); if (c && !visable(c)) { c = null; e.cible = 0; } if ((S.tick + e.id) % (c ? 9 : 5) === 0) { e.cible = cibleSbire(e); c = E(e.cible); }
  if (c && c.t !== 'c' && !estStr(c) && dist(e, c) > 8.5) { e.cible = 0; c = null; }
  if (c) { if (enPortee(e, c)) { if (S.tick >= e.cd) lanceAttaque(e, c); else vise(e, c.x, c.y); } else if (!a(e, 'racine')) { droit(e, c.x, c.y, e.st.vit); anneaux(e, ax, ay); } return; }
  const V = VOIES[NOMS_VOIES[e.voie]], n = V.length, P = i => e.eq ? V[n - 1 - i] : V[i]; let p = P(e.et); if (d2(e.x, e.y, p[0], p[1]) < 5 && e.et < n - 1) { e.et++; p = P(e.et); }
  // reprendre la voie au bon endroit si on en a été écarté
  if (S.tick % 30 === e.id % 30 && e.et < n - 1) { const q = P(e.et + 1); if (d2(e.x, e.y, q[0], q[1]) < d2(p[0], p[1], q[0], q[1])) { e.et++; p = q; } }
  let tx = p[0], ty = p[1]; if (e.et >= n - 1) { const N = S.ents.find(q => q.t === 'n' && q.eq !== e.eq); if (N) { tx = N.x; ty = N.y; } }
  if (!a(e, 'racine')) { droit(e, tx, ty, e.st.vit); anneaux(e, ax, ay); }
}
function majTour(e) {
  if (e.arme) { if (S.tick >= e.arme) finAttaque(e); return; }
  let c = E(e.cible); const bon = q => q && peutCibler(e, q) && dist(e, q) <= e.st.portee + q.r;
  if (e.appel && e.appelT > S.tick) { const q = E(e.appel); if (bon(q) && (!c || c.t !== 'c')) { c = q; e.cible = q.id; } }
  if (!bon(c)) { c = null; if ((S.tick + e.id) % 4) { e.cible = 0; return; } let m = 1e9; for (const q of S.ents) { if (q.eq === e.eq || q.eq === 2 || q.t === 'b' || !bon(q)) continue; const d = dist(e, q) + (q.t === 'c' ? 100 : q.t === 'v' ? 50 : 0); if (d < m) { m = d; c = q; } } const av = e.cible; e.cible = c ? c.id : 0; if (c && c.t === 'c' && av !== c.id) ev({ t: 'vise', c: e.id, v: c.id }); }
  if (c && S.tick >= e.cd) { e.b.proj = 18; e.prep = 0.12; lanceAttaque(e, c); }
}
function naitCamp(k) {
  const M = MONSTRES[k.k]; k.ids = M.gr.map(([b, dx, dy], i) => { const B = BETES[b], s = k.q === 1 ? -1 : 1, m = minutes(); return ajoute({ t: 'm', k: b, eq: 2, maj: i === 0 ? 1 : 0, epique: M.epique ? 1 : 0, camp: S.camps.indexOf(k), x: k.x + dx * s, y: k.y + dy * s, ox: k.x + dx * s, oy: k.y + dy * s, r: B.r, cd: 0, arme: 0, cible: 0, prep: 0.3, colere: 0, fx: 0, fy: k.q === 1 ? 1 : -1, b: { pvm: B.pv + B.pvn * m, ad: B.ad + B.adn * m, arm: B.arm, res: B.res, as: B.as, vit: B.vit, portee: B.portee, proj: B.pv_ || 0 } }).id; }); k.rep = 0;
  if (M.epique) ev({ t: 'annonce', k: k.k + '_nait' });
}
function majCamps() { for (const k of S.camps) { if (k.rep) { if (S.tick >= k.rep) naitCamp(k); } else if (!k.ids.some(i => vivant(E(i)))) k.rep = S.tick + sec(MONSTRES[k.k].rep); } }
function reveilleCamp(c, src) { const k = S.camps[c.camp]; for (const i of k.ids) { const e = E(i); if (vivant(e) && !e.retour) { if (!e.cible || !vivant(E(e.cible))) e.cible = src.id; e.colere = S.tick; } } }
function majMonstre(e) {
  if (e.dash) { majDash(e); return; } if (fige(e)) return; const pe = eff(e, 'peur'); if (pe) return;
  if (e.retour) { droit(e, e.ox, e.oy, 5); e.pv = Math.min(e.st.pvm, e.pv + e.st.pvm * 0.25 * DT); if (d2(e.x, e.y, e.ox, e.oy) < .3) { e.retour = 0; e.cible = 0; e.arme = 0; } return; }
  if (!e.cible) { if (e.pv < e.st.pvm && S.tick - e.colere > 90) e.pv = Math.min(e.st.pvm, e.pv + e.st.pvm * 0.1 * DT); return; }
  if (e.arme) { if (S.tick >= e.arme) finAttaque(e); return; }
  let c = E(e.cible); const k = S.camps[e.camp], R = e.epique ? 9.5 : 8.5;
  if (!c || !visable(c) || distP(c.x, c.y, k.x, k.y) > R + 2 || distP(e.x, e.y, k.x, k.y) > R || S.tick - e.colere > sec(9)) { const l = W.ch.filter(q => visable(q) && distP(q.x, q.y, k.x, k.y) < R && S.tick - e.colere < sec(6)); c = plusProche(l, e.x, e.y); if (!c) { for (const i of k.ids) { const q = E(i); if (vivant(q)) q.retour = 1; } return; } e.cible = c.id; }
  if (e.k === 'colosse' && S.tick % sec(7) === 0) { zone(e, 'fracas', c.x, c.y, { r: 3, a: S.tick + sec(1.1), fin: S.tick + sec(1.1) }); }
  if (e.k === 'vouivre' && S.tick % sec(8) === 0) { zone(e, 'souffle', c.x, c.y, { r: 2.6, a: S.tick + sec(.9), fin: S.tick + sec(3.4), pas: 15 }); }
  if (enPortee(e, c)) { if (S.tick >= e.cd) lanceAttaque(e, c); else vise(e, c.x, c.y); } else if (!a(e, 'racine')) { if (Carte.ligneLibre(e.x, e.y, c.x, c.y, 0.4)) droit(e, c.x, c.y, e.st.vit); else { if (!e.chm || S.tick % 12 === 0) va(e, c.x, c.y); suit(e, e.st.vit); } }
}
ZONE.fracas = { boum(z, s) { for (const c of W.ch) if (visable(c) && distP(c.x, c.y, z.x, z.y) < z.r + 0.4) { degats(s, c, 160 + 8 * minutes(), 'm'); cc(s, c, 'projete', 0.8); } } };
ZONE.souffle = { tick(z, s) { for (const c of W.ch) if (visable(c) && distP(c.x, c.y, z.x, z.y) < z.r + 0.4) { degats(s, c, 26 + 3 * minutes(), 'm', { per: 1 }); cc(s, c, 'ralenti', .7, 25); } } };
INVO.balise = { pv: 3 };
function balise(e, x, y) { if (e.bal.n <= 0 || e.mort || !peutAgir(e)) return false; const l = distP(e.x, e.y, x, y); if (l > 6) { x = e.x + (x - e.x) / l * 6; y = e.y + (y - e.y) / l * 6; } if (Carte.sdf(x, y) < 0.3) [x, y] = Carte.proche(x, y); if (e.bal.n === (e._p.lanterne ? 4 : 2)) e.bal.t = S.tick + sec(e._p.lanterne ? 45 : 90); e.bal.n--; const l0 = S.ents.filter(q => q.t === 'b' && q.mai === e.id && !q.mort); if (l0.length >= (e._p.lanterne ? 5 : 3)) l0[0].mort = 1; const w = ajoute({ t: 'b', k: 'balise', eq: e.eq, mai: e.id, x, y, r: 0.35, fin: S.tick + sec(120), effs: [{ k: 'camoufle', fin: INF, s: 0 }], b: { pvm: 3, ad: 0, arm: 0, res: 0, as: 0, vit: 0, portee: 0 } }); ev({ t: 'balise', c: w.id }); return true; }

/* ---------- vision ---------- */
const portVue = (e, nuit) => e.t === 'c' ? (a(e, 'aveugle') ? 4 : nuit ? 10.5 : 12.5) : e.t === 's' ? 9.5 : e.t === 't' ? 11.5 : e.t === 'b' ? 9 : e.t === 'v' ? (INVO[e.k].vue || 6) : 9;
function majVision() {
  const nuit = estNuit(S.tick), V = [[], []]; for (const e of S.ents) if (e.eq < 2 && !e.mort && (e.t !== 'v' || INVO[e.k].vue)) { const R = portVue(e, nuit); V[e.eq].push([e, R * R, Carte.herbe(e.x, e.y)]); }
  for (const c of S.ents) {
    if (estStr(c)) { c.vu = 3; continue; } if (c.mort && c.t === 'c') { c.vu = 1 << c.eq; continue; } let m = c.eq < 2 ? 1 << c.eq : 0; const h = Carte.herbe(c.x, c.y), cam = a(c, 'camoufle');
    for (const q of [0, 1]) { if (m >> q & 1) continue; if (!cam && c.rev > S.tick && c.t === 'c') { m |= 1 << q; } else for (const [e, R, he] of V[q]) { const D = d2(e.x, e.y, c.x, c.y); if (D > R) continue; if (cam && D > (e.t === 'c' ? (c.t === 'b' ? 12 : 6) : e.t === 't' && c.t === 'c' ? 49 : 0)) continue; if (h >= 0 && he !== h && D > 1.6) continue; if (!Carte.voit(e.x, e.y, c.x, c.y)) continue; m |= 1 << q; break; } if (m >> q & 1) { c.dvx = c.x; c.dvy = c.y; c.dvt = S.tick; } }
    c.vu = m;
  }
}

/* ---------- projectiles et zones ---------- */
function majProj() {
  const L = S.proj; let n = 0;
  for (let i = 0; i < L.length; i++) { const p = L[i]; if (!avanceProj(p)) L[n++] = p; else ev({ t: 'finp', p: p.id, x: p.x, y: p.y }); } L.length = n;
}
function avanceProj(p) {                              // vrai : terminé
  const K = PROJ[p.k], s = E(p.s), r = p.v * DT;
  if (K.tick && K.tick(p, s)) return true;
  if (p.c) { const c = E(p.c); if (!c || !vivant(c) || a(c, 'intouchable')) return true; const l = distP(p.x, p.y, c.x, c.y); if (l <= r + c.r * 0.6) { p.x = c.x; p.y = c.y; K.touche(p, c, s); return true; } p.dx = (c.x - p.x) / l; p.dy = (c.y - p.y) / l; p.x += p.dx * r; p.y += p.dy * r; return false; }
  const ax = p.x, ay = p.y; p.x += p.dx * r; p.y += p.dy * r; p.dist += r;
  if (K.touche) for (const c of S.ents) { if (c.eq === p.eq || !visable(c) || estStr(c) || c.t === 'b' || p.t.includes(c.id)) continue; if (segD(c.x, c.y, ax, ay, p.x, p.y) < p.r + c.r * 0.8) { p.t.push(c.id); if (K.touche(p, c, s)) { p.x = c.x; p.y = c.y; return true; } } }
  if (p.dist >= p.max) { if (K.fin) return K.fin(p, s) !== false; return true; } return false;
}
function majZones() {
  const L = S.zones.slice(); for (const z of L) { const K = ZONE[z.k], s = E(z.s); if (z.suit) { const c = E(z.suit); if (vivant(c)) { z.x = c.x; z.y = c.y; } else z.fin = 0; } if (S.tick === z.a && K.boum) K.boum(z, s); if (S.tick >= z.a && K.tick && z.pas && (S.tick - z.a) % z.pas === 0) K.tick(z, s); if (S.tick >= z.fin) { z.fini = 1; if (K.fin) K.fin(z, s); ev({ t: 'finz', z: z.id }); } } if (S.zones.length) S.zones = S.zones.filter(z => !z.fini);
}
function majEffets(e) {
  const L = e.effs; if (!L.length) return; let n = 0;
  for (let i = 0; i < L.length; i++) { const f = L[i]; if (f.pas && (f.fin - S.tick) % f.pas === 0 && f.fin >= S.tick && vivant(e)) degats(E(f.s), e, f.v, f.ty, { per: 1 }); if (e.effs !== L) return; }
  for (let i = 0; i < L.length; i++) { const f = L[i]; if (f.fin > S.tick) L[n++] = f; else if (f.expire) INSTANT[f.expire](e, f); } L.length = n;
}
function separe() {                                   // les corps ne se superposent pas (un pas sur deux)
  if (S.tick & 1) return;
  const L = S.ents.filter(e => !e.mort && (e.t === 's' || e.t === 'c' || e.t === 'm' && e.cible || e.k === 'loupS') && !e.dash && !a(e, 'intouchable'));
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const p = L[i], q = L[j], cp = p.t === 'c', cq = q.t === 'c'; if (cp !== cq) continue; const R = (p.r + q.r) * (cp ? 0.85 : 0.92), dx = q.x - p.x; if (dx > R || dx < -R) continue; const dy = q.y - p.y; if (dy > R || dy < -R) continue; const D = dx * dx + dy * dy; if (D >= R * R) continue;
    const l = Math.sqrt(D), f = (R - l) * (cp ? 0.2 : 0.36), ux = l > 0.001 ? dx / l : (i & 1 ? 1 : -1), uy = l > 0.001 ? dy / l : 0.5; const mp = p.arme || p.epique ? 0.3 : 1, mq = q.arme || q.epique ? 0.3 : 1;
    p.x -= ux * f * mp; p.y -= uy * f * mp; q.x += ux * f * mq; q.y += uy * f * mq; glisse(p); glisse(q);
  }
}

/* ---------- un pas ---------- */
function pas(actions) {
  W.ev = []; if (S.fini >= 0) { S.tick++; return; }
  S.tick++;
  for (const x of actions || []) { const e = E(x.c); if (e && e.t === 'c' && Object.hasOwn(ACT, x.a)) { if (e.auto && x.a !== 'auto') e.auto = 0; ACT[x.a](e, x); } }   // un joueur qui agit reprend toujours la main
  majVagues(); majCamps();
  /* équité : qui agit en premier est tiré au sort à chaque pas. Surtout pas un pas sur deux : les cadences d'attaque sont souvent paires,
     et le même camp frapperait alors toujours le premier. */
  const inverse = hash2(S.tick, S.sel) < .5; if (typeof pense === 'function') for (let i = 0; i < W.ch.length; i++) { const e = W.ch[inverse ? W.ch.length - 1 - i : i]; if (!e.hum || e.auto) pense(e); }
  for (const e of S.ents) { if (e.mort && e.t !== 'c') { if (e.t === 'i' && S.tick >= e.rep) { e.mort = 0; e.pv = e.st.pvm; majStruct(); ev({ t: 'annonce', k: 'sanctuaire', eq: e.eq }); } continue; } majEffets(e); if (e.t === 'c' || e.effs.length || e._sale || S.tick % 30 === e.id % 30) { e._sale = e.effs.length > 0; calcStats(e); } }
  const L = S.ents.slice(); if (inverse) L.reverse();
  for (const e of L) {
    if (e.t === 'c') majChamp(e); else if (e.mort) continue; else if (e.t === 's') majSbire(e); else if (e.t === 't') majTour(e); else if (e.t === 'm') majMonstre(e);
    else if (e.t === 'v') { if (S.tick >= e.fin) { e.mort = 1; ev({ t: 'mort', c: e.id, k: e.k, tt: 'v', x: e.x, y: e.y }); } else INVO[e.k].tick(e); } else if (e.t === 'b') { if (S.tick >= e.fin) e.mort = 1; } else if (e.b.rpv) e.pv = Math.min(e.st.pvm, e.pv + e.b.rpv * DT);
  }
  majProj(); majZones(); separe();
  let n = 0; for (const e of S.ents) { if (e.mort && e.t !== 'c' && !estStr(e)) W.m.delete(e.id); else S.ents[n++] = e; } S.ents.length = n;
  if (S.tick % 5 === 0) majVision();
  if (S.tick % sec(30) === 0) S.stats.push([S.tick, ...[0, 1].map(q => Math.round(W.ch.reduce((t, e) => t + (e.eq === q ? e.orT : 0), 0))), S.eq[0].kills, S.eq[1].kills]);
}

/* ---------- actions des joueurs ---------- */
const nb = v => typeof v === 'number' && isFinite(v) ? borne(v, -200, 400) : 0;
const libere = e => { if (e.inc && (e.inc.rappel || e.inc.tele)) finInc(e, true); };
ACT.mv = (e, x) => { if (e.mort) return; libere(e); e.arme = 0; if (e.cd > S.tick && e.armeN !== e.cd) { /* attaque annulée avant le coup */ } va(e, nb(x.x), nb(x.y), aPied(e, x)); e.ordre = { t: 'mv' }; };
ACT.att = (e, x) => { const c = E(x.id); if (e.mort || !c || c.eq === e.eq || !peutCibler(e, c)) return; libere(e); if (e.arme && e.armeC === c.id) { e.ordre = { t: 'att', id: c.id }; return; } e.arme = 0; e.chm = null; e.bute = -99; e.ordre = { t: 'att', id: c.id }; };
ACT.amv = (e, x) => { if (e.mort) return; libere(e); va(e, nb(x.x), nb(x.y), aPied(e, x)); const f = e.chm[e.chm.length - 1]; e.ordre = { t: 'amv', x: f[0], y: f[1] }; };
ACT.stop = e => { if (e.mort) return; libere(e); e.ordre = null; e.chm = null; e.arme = 0; };
ACT.s = (e, x) => { const k = x.k | 0; if (k < 0 || k > 3 || e.mort) return; libere(e); lanceSort(e, k, nb(x.x), nb(x.y), x.id | 0); };
ACT.inv = (e, x) => { const s = e.inv[x.k ? 1 : 0]; if (e.mort || s.cd > S.tick || a(e, 'etourdi') || a(e, 'projete') || a(e, 'stase') || a(e, 'silence')) return; if (INVOQUE[s.k](e, nb(x.x), nb(x.y), E(x.id))) { s.cd = S.tick + sec(INVOC[s.k].cd); ev({ t: 'inv', c: e.id, k: s.k }); } };
ACT.up = (e, x) => { const k = x.k | 0; if (k < 0 || k > 3 || !peutMonter(e, k)) return; e.sorts[k].n++; e.pts--; ev({ t: 'up', c: e.id, k }); };
function peutMonter(e, k) { const n = e.sorts[k].n; return e.pts > 0 && (k === 3 ? n < 3 && e.niv >= [6, 11, 16][n] : n < 5 && n < Math.ceil(e.niv / 2)); }
ACT.rappel = e => { if (e.mort || e.inc || !peutAgir(e) || e.dash) return; e.ordre = null; e.chm = null; e.arme = 0; const col = a(e, 'colosse'); const d = sec(col ? 4 : 6.5); e.inc = { k: -1, rappel: 1, t0: S.tick, fin: S.tick + d }; ev({ t: 'inc', c: e.id, k: -1, d }); };
const enBase = e => !!e.mort || d2(e.x, e.y, FONTAINES[e.eq].x, FONTAINES[e.eq].y) < 100;
function prixObj(e, o) {                              // ce qu'il reste à payer, en comptant les composants déjà en poche
  const pris = []; const cher = k => { let p = OBJ[k].prix; for (const r of OBJ[k].r) { const i = e.objs.findIndex((q, j) => q && q.o === r && !pris.includes(j)); if (i >= 0) { pris.push(i); p -= OBJ[r].prix; } else p -= OBJ[r].prix - cher(r); } return p; };
  return { prix: cher(o), pris };
}
function refusAchat(e, o) {
  const d = OBJ[o]; if (!d) return 'inconnu'; if (!enBase(e)) return 'Il faut être à la fontaine'; const { prix, pris } = prixObj(e, o); if (e.or < prix) return 'Pas assez d’or';
  if (d.empile) { const q = e.objs.find(p => p && p.o === o); if (q) return q.n >= d.empile ? 'Vous en avez déjà ' + d.empile : ''; } else if (d.c !== 'base' && e.objs.some(q => q && q.o === o)) return 'Déjà dans votre sac';
  if (d.unique && e.objs.some((q, i) => q && !pris.includes(i) && OBJ[q.o].unique === d.unique)) return d.unique === 'bot' ? 'Une seule paire de bottes' : 'Un seul objet de départ';
  if (!pris.length && !e.objs.includes(null)) return 'Sac plein'; return '';
}
ACT.achat = (e, x) => {
  const o = String(x.o); if (!Object.hasOwn(OBJ, o) || refusAchat(e, o)) return; const { prix, pris } = prixObj(e, o); e.ann.push([e.or, JSON.stringify(e.objs)]); if (e.ann.length > 12) e.ann.shift();
  e.or -= prix; if (OBJ[o].empile) { const q = e.objs.find(p => p && p.o === o); if (q) { q.n++; return; } } for (const i of pris) e.objs[i] = null; const i = pris.length ? Math.min(...pris) : e.objs.indexOf(null); e.objs[i] = { o, n: 1, cd: 0 }; calcStats(e); ev({ t: 'achat', c: e.id, o });
};
ACT.vente = (e, x) => { const q = e.objs[x.i | 0]; if (!q || !enBase(e)) return; e.ann.push([e.or, JSON.stringify(e.objs)]); e.or += Math.round(OBJ[q.o].prix * q.n * 0.7); e.objs[x.i | 0] = null; calcStats(e); };
ACT.annule = e => { if (!enBase(e) || !e.ann.length) return; const [o, l] = e.ann.pop(); e.or = o + Math.max(0, 0); e.objs = JSON.parse(l); calcStats(e); };
ACT.objet = (e, x) => {
  const q = e.objs[x.i | 0]; if (!q || e.mort || q.cd > S.tick) return; const k = OBJ[q.o].a; if (!k) return;
  if (k === 'potion') { if (a(e, 'potion')) return; pose(e, { k: 'potion', fin: S.tick + sec(12), s: e.id, mod: { rpv: 130 / 12 } }); if (--q.n <= 0) e.objs[x.i | 0] = null; ev({ t: 'fx', k: 'potion', x: e.x, y: e.y, c: e.id }); }
  if (k === 'stase') { if (a(e, 'etourdi') || a(e, 'projete')) return; e.dash = null; e.inc = null; e.arme = 0; pose(e, { k: 'stase', fin: S.tick + sec(2.5), s: e.id }); q.cd = S.tick + sec(100); ev({ t: 'fx', k: 'stase', x: e.x, y: e.y, c: e.id }); }
  if (k === 'etendard') { for (const c of allies(e.eq, e.x, e.y, 7)) bouclier(e, c, 170 + 10 * e.niv, 2.5, 'etendard'); q.cd = S.tick + sec(90); ev({ t: 'fx', k: 'etendard', x: e.x, y: e.y, c: e.id }); }
};
ACT.range = (e, x) => { const i = x.i | 0, j = x.j | 0; if (i < 0 || j < 0 || i > 5 || j > 5) return; const q = e.objs[i]; e.objs[i] = e.objs[j]; e.objs[j] = q; };
ACT.balise = (e, x) => { balise(e, nb(x.x), nb(x.y)); };
ACT.ping = (e, x) => { const k = ['aide', 'danger', 'route', 'objectif', 'absent'].includes(x.k) ? x.k : 'route'; S.eq[e.eq].ping = { k, x: nb(x.x), y: nb(x.y), id: x.id | 0, t: S.tick, c: e.id }; ev({ t: 'ping', c: e.id, eq: e.eq, k, x: nb(x.x), y: nb(x.y) }); };
ACT.mot = (e, x) => { ev({ t: 'mot', c: e.id, m: String(x.m || '').slice(0, 140) }); };
ACT.danse = e => { if (!e.mort && !e.inc) { ev({ t: 'danse', c: e.id }); e.ordre = null; e.chm = null; } };
ACT.invs = e => { e.inv.reverse(); ev({ t: 'invs', c: e.id }); };   // échanger les deux sorts d'invocateur
ACT.auto = (e, x) => { e.auto = x.v ? 1 : 0; if (e.auto && !e.ia) e.ia = {}; };   // un joueur parti : l'ordinateur reprend son champion
