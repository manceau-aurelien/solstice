'use strict';
/* SOLSTICE — le Val. Repère : x vers l'est, y vers le nord, 1 unité ≈ 1 m. Camp de l'Aube (0) au sud-ouest, camp du Crépuscule (1) au nord-est.
   Tout est décrit pour l'Aube, puis tourné d'un demi-tour (x, y) → (120 - x, 120 - y) : la carte est équitable. */
const COTE = 120, CEL = 0.5, NC = 240;
const tourne = p => ({ ...p, x: COTE - p.x, y: COTE - p.y });
const rot = l => l.map(([x, y]) => [COTE - x, COTE - y]);

const VOIE_HAUT = [[9, 16], [8.6, 30], [8.5, 60], [8.8, 84], [10, 98], [14, 106.4], [22, 110.2], [36, 111.2], [60, 111.5], [90, 111.4], [104, 111]];
const VOIES = { haut: VOIE_HAUT, milieu: [[16, 16], [30, 30], [60, 60], [90, 90], [104, 104]], bas: rot(VOIE_HAUT).reverse() };
const NOMS_VOIES = ['haut', 'milieu', 'bas'];
const RIVIERE = [[15, 104], [24, 97], [33, 88.5], [45, 75], [60, 60], [75, 45], [87, 31.5], [96, 23], [105, 16]];

const CAMPS = [                                       // camps de l'Aube ; ceux du Crépuscule sont ajoutés par symétrie
  { k: 'azur', x: 30, y: 61, r: 3.8 }, { k: 'loups', x: 29, y: 48, r: 3.5 }, { k: 'crapaud', x: 18.8, y: 69, r: 3.0 },
  { k: 'braise', x: 62, y: 29, r: 3.8 }, { k: 'harpies', x: 57.3, y: 41, r: 3.5 }, { k: 'golems', x: 72, y: 20.2, r: 3.4 },
];
const FOSSES = { vouivre: { x: 78.5, y: 31.5, r: 5.4 }, colosse: { x: 41.5, y: 88.5, r: 5.4 } };
const SENTIERS = [
  [[36, 40], [29, 48]], [[29, 48], [30, 61]], [[30, 61], [24.5, 71], [24, 84], [31, 91]], [[18.8, 69], [24.5, 71]], [[24, 84], [11, 88]],
  [[11, 43], [20, 44], [29, 48]], [[30, 61], [40, 63], [50, 70]], [[40, 63], [42, 54], [48, 49]],
  [[39, 35], [49, 29], [57.3, 41]], [[49, 29], [62, 29]], [[39, 10], [45, 20], [49, 29]], [[57.3, 41], [62, 29]], [[57.3, 41], [68, 51]],
  [[62, 29], [72, 20.2]], [[72, 20.2], [69, 9]], [[72, 20.2], [86, 18], [94, 25]], [[86, 18], [88.5, 9]],
];
const STRUCT = [                                      // k : tour, sanctuaire, coeur ; v : voie ; g : rang (1 extérieure, 2 intérieure, 3 du sanctuaire, 4 du cœur)
  { k: 't', v: 0, g: 1, x: 6.9, y: 83 }, { k: 't', v: 0, g: 2, x: 6.9, y: 57 }, { k: 't', v: 0, g: 3, x: 7.2, y: 34 }, { k: 'i', v: 0, x: 8.8, y: 28 },
  { k: 't', v: 1, g: 1, x: 47.6, y: 49.6 }, { k: 't', v: 1, g: 2, x: 38.2, y: 36.4 }, { k: 't', v: 1, g: 3, x: 28.2, y: 30 }, { k: 'i', v: 1, x: 24.4, y: 24.4 },
  { k: 't', v: 2, g: 1, x: 83, y: 6.9 }, { k: 't', v: 2, g: 2, x: 57, y: 6.9 }, { k: 't', v: 2, g: 3, x: 34, y: 7.2 }, { k: 'i', v: 2, x: 28, y: 8.8 },
  { k: 't', v: -1, g: 4, x: 18, y: 12.8 }, { k: 't', v: -1, g: 4, x: 12.8, y: 18 }, { k: 'n', v: -1, x: 13, y: 13 },
];
const FONTAINES = [{ x: 5.6, y: 5.6 }, { x: COTE - 5.6, y: COTE - 5.6 }];
const HERBES_A = [
  [4.8, 48, 4.8, 52, 1.4], [4.8, 68, 4.8, 73, 1.4], [12.6, 92, 13.2, 95, 1.3], [48, 4.8, 52, 4.8, 1.4], [68, 4.8, 73, 4.8, 1.4], [92, 12.6, 95, 13.2, 1.3],
  [7.4, 109.4, 9.2, 111.4, 1.5], [52.2, 70.3, 54, 68.6, 1.5], [24.2, 77, 24.2, 79.5, 1.5], [35.4, 62.2, 37.2, 62.5, 1.5], [41.4, 57.5, 41.7, 59, 1.4],
  [17.5, 86.4, 20, 85.6, 1.5], [52.7, 34.3, 53.7, 35.8, 1.5], [66.5, 25, 67.6, 24, 1.4], [79, 19.2, 81.2, 18.8, 1.5], [85.6, 38, 87.2, 36.2, 1.5],
  [46.3, 23, 47.2, 25, 1.4], [16.4, 43.4, 18, 43.7, 1.4], [30, 54, 30, 55.4, 1.4],
];
const HERBES = HERBES_A.concat(HERBES_A.map(([a, b, c, d, r]) => [COTE - a, COTE - b, COTE - c, COTE - d, r]));

const Carte = (() => {
  // distance signée au bord de la zone praticable (positif = on peut marcher)
  const caps = [], ronds = [];
  const ligne = (l, w) => { for (let i = 1; i < l.length; i++) caps.push([l[i - 1][0], l[i - 1][1], l[i][0], l[i][1], w]); };
  for (const l of [VOIES.haut, VOIES.bas]) ligne(l, 5.2);
  ligne(VOIES.milieu, 4.9); ligne(RIVIERE, 4.7);
  for (const s of SENTIERS) { ligne(s, 2.75); ligne(rot(s), 2.75); }
  for (const c of CAMPS) { ronds.push([c.x, c.y, c.r + 0.5]); ronds.push([COTE - c.x, COTE - c.y, c.r + 0.5]); }
  for (const f of Object.values(FOSSES)) ronds.push([f.x, f.y, f.r]);
  ronds.push([11, 11, 21.5], [COTE - 11, COTE - 11, 21.5]);
  function brut(x, y) {
    let m = -99;
    const u = v => { const h = borne(0.5 + (v - m) / 2.4, 0, 1); m = mel(m, v, h) + 1.2 * h * (1 - h); };   // réunion douce : angles arrondis
    for (const c of caps) { const v = c[4] - segD(x, y, c[0], c[1], c[2], c[3]); if (v > m - 3) u(v); }
    for (const r of ronds) { const v = r[2] - distP(x, y, r[0], r[1]); if (v > m - 3) u(v); }
    const n = (bruit(x * 0.42, y * 0.42) + bruit((COTE - x) * 0.42, (COTE - y) * 0.42) - 1) * 1.5 + (bruit(x * 1.1 + 9, y * 1.1) + bruit((COTE - x) * 1.1 + 9, (COTE - y) * 1.1) - 1) * 0.5;
    m += n * borne((3.4 - (m < 0 ? -m : m)) / 2, 0.15, 1);
    const b = Math.min(x - 3, y - 3, COTE - 3 - x, COTE - 3 - y);                                              // bord du monde
    return Math.min(m, b);
  }
  const G = new Float32Array((NC + 1) * (NC + 1));
  for (let j = 0; j <= NC; j++) for (let i = 0; i <= NC; i++) G[j * (NC + 1) + i] = Math.fround(brut(i * CEL, j * CEL));
  function sdf(x, y) {
    let u = x / CEL, v = y / CEL; if (u < 0) u = 0; if (v < 0) v = 0; if (u > NC - 0.001) u = NC - 0.001; if (v > NC - 0.001) v = NC - 0.001;
    const i = u | 0, j = v | 0, a = j * (NC + 1) + i; u -= i; v -= j;
    return (G[a] * (1 - u) + G[a + 1] * u) * (1 - v) + (G[a + NC + 1] * (1 - u) + G[a + NC + 2] * u) * v;
  }
  function pente(x, y) { const e = 0.3; let gx = sdf(x + e, y) - sdf(x - e, y), gy = sdf(x, y + e) - sdf(x, y - e); const l = Math.sqrt(gx * gx + gy * gy) || 1; return [gx / l, gy / l]; }
  // hautes herbes : numéro de la touffe, ou -1
  const H = new Int8Array(NC * NC).fill(-1);
  HERBES.forEach((h, n) => { for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) { const x = (i + .5) * CEL, y = (j + .5) * CEL; if (segD(x, y, h[0], h[1], h[2], h[3]) < h[4] && sdf(x, y) > 0.1) H[j * NC + i] = n; } });
  const herbe = (x, y) => { const i = (x / CEL) | 0, j = (y / CEL) | 0; return i < 0 || j < 0 || i >= NC || j >= NC ? -1 : H[j * NC + i]; };
  const riviereD = (x, y) => { let m = 99; for (let i = 1; i < RIVIERE.length; i++) m = Math.min(m, segD(x, y, RIVIERE[i - 1][0], RIVIERE[i - 1][1], RIVIERE[i][0], RIVIERE[i][1])); return m; };

  /* --- chemins --- grille de 1 m, A*, puis lignes droites */
  const N = COTE, bloc = new Uint8Array(N * N), libre = new Uint8Array(N * N), obst = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) libre[j * N + i] = sdf(i + .5, j + .5) > 0.72 ? 1 : 0;
  function obstacles(liste) {                          // tours et bâtiments debout : { x, y, r }
    obst.length = 0; bloc.fill(0);
    for (const o of liste) {
      obst.push(o); const R = o.r + 0.55;
      for (let j = Math.floor(o.y - R); j <= o.y + R; j++) for (let i = Math.floor(o.x - R); i <= o.x + R; i++) if (i >= 0 && j >= 0 && i < N && j < N && d2(i + .5, j + .5, o.x, o.y) < R * R) bloc[j * N + i] = 1;
    }
  }
  const ok = c => libre[c] === 1 && bloc[c] === 0;
  function ligneLibre(x0, y0, x1, y1, r = 0.36) {
    const l = distP(x0, y0, x1, y1); if (l < 1e-6) return true; const ux = (x1 - x0) / l, uy = (y1 - y0) / l; let t = 0;
    while (t < l) { const d = sdf(x0 + ux * t, y0 + uy * t) - r; if (d < 0) return false; t += d > 0.35 ? d : 0.35; }
    if (sdf(x1, y1) < r) return false;
    for (const o of obst) if (segD(o.x, o.y, x0, y0, x1, y1) < o.r + r * 0.8) return false;
    return true;
  }
  function voit(x0, y0, x1, y1) {                      // le mur arrête le regard, avec un peu de marge au bord
    const l = distP(x0, y0, x1, y1); if (l < 0.6) return true; const ux = (x1 - x0) / l, uy = (y1 - y0) / l; let t = 0;
    while (t < l) { const d = sdf(x0 + ux * t, y0 + uy * t); if (d < -0.35) return false; t += d > 0.5 ? d : 0.5; }
    return true;
  }
  /* MARGE du calcul de trajet : toujours plus petite que celle où le mur repousse le personnage (0,45 dans glisse), sinon un personnage
     qui frôle un mur se croit dedans et repart en arrière à chaque nouveau clic. */
  const MARGE = 0.36;
  function posable(x, y) { if (sdf(x, y) < 0.42) return false; for (const o of obst) if (d2(x, y, o.x, o.y) < (o.r + 0.32) * (o.r + 0.32)) return false; return true; }
  function cellule(x, y) {                             // case praticable la plus proche
    const c = (y | 0) * N + (x | 0); if (ok(c)) return c;
    for (let R = 1; R < 40; R++) {
      let m = 1e9, b = -1;
      for (let j = (y | 0) - R; j <= (y | 0) + R; j++) for (let i = (x | 0) - R; i <= (x | 0) + R; i++) {
        if (i < 0 || j < 0 || i >= N || j >= N) continue; if (j !== (y | 0) - R && j !== (y | 0) + R && i !== (x | 0) - R && i !== (x | 0) + R) continue;
        if (!ok(j * N + i)) continue; const q = d2(i + .5, j + .5, x, y); if (q < m) { m = q; b = j * N + i; }
      }
      if (b >= 0) return b;
    }
    return (N >> 1) * N + (N >> 1);
  }
  function proche(x, y) {                              // point praticable le plus proche
    x = borne(x, 1, COTE - 1); y = borne(y, 1, COTE - 1); if (posable(x, y)) return [x, y]; const c = cellule(x, y); return [c % N + .5, ((c / N) | 0) + .5];
  }
  /* où aller quand on clique en (x, y) depuis (x0, y0) : sur un mur, on reste du côté du personnage au lieu d'en faire le tour,
     sauf si le clic touche presque l'autre bord */
  function but(x0, y0, x, y) {
    x = borne(x, 1, COTE - 1); y = borne(y, 1, COTE - 1); if (posable(x, y)) return [x, y];
    for (const o of obst) if (d2(x, y, o.x, o.y) < (o.r + 0.32) * (o.r + 0.32)) { const l = distP(x0, y0, o.x, o.y); if (l > 0.1) { const k = (o.r + 0.4) / l, px = o.x + (x0 - o.x) * k, py = o.y + (y0 - o.y) * k; if (posable(px, py)) return [px, py]; } }   // clic sur un bâtiment : on s'arrête devant, de son côté
    const A = proche(x, y); if (sdf(x, y) > -0.45) return A;
    const l = distP(x0, y0, x, y); let B = null; for (let t = 0.25; t < l; t += 0.25) { const px = x + (x0 - x) * t / l, py = y + (y0 - y) * t / l; if (posable(px, py) && sdf(px, py) > 0.5) { B = [px, py]; break; } }
    if (!B || d2(A[0], A[1], B[0], B[1]) < 2) return A; const a = longueur(x0, y0, chemin(x0, y0, A[0], A[1])), b = longueur(x0, y0, chemin(x0, y0, B[0], B[1])); return a > b * 1.2 + 2 ? B : A;
  }
  const g = new Float64Array(N * N), par = new Int32Array(N * N), vuN = new Int32Array(N * N), ferme = new Int32Array(N * N); let marque = 0;
  const tasC = new Int32Array(N * N * 4), tasF = new Float64Array(N * N * 4); let nT = 0;
  function pousse(c, f) { let i = nT++; while (i > 0) { const p = (i - 1) >> 1; if (tasF[p] <= f) break; tasF[i] = tasF[p]; tasC[i] = tasC[p]; i = p; } tasF[i] = f; tasC[i] = c; }
  function tire() {
    const r = tasC[0], f = tasF[--nT], c = tasC[nT]; let i = 0;
    for (;;) { let k = 2 * i + 1; if (k >= nT) break; if (k + 1 < nT && tasF[k + 1] < tasF[k]) k++; if (tasF[k] >= f) break; tasF[i] = tasF[k]; tasC[i] = tasC[k]; i = k; }
    tasF[i] = f; tasC[i] = c; return r;
  }
  const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1], R2 = 1.4142135623730951;
  function chemin(x0, y0, x1, y1, r = MARGE) {
    [x1, y1] = proche(x1, y1);
    if (ligneLibre(x0, y0, x1, y1, r)) return [[x1, y1]];
    const dep = cellule(x0, y0), arr = cellule(x1, y1), ai = arr % N, aj = (arr / N) | 0;
    marque++; nT = 0; g[dep] = 0; par[dep] = -1; vuN[dep] = marque; pousse(dep, 0); let trouve = false;
    while (nT) {
      const c = tire(); if (ferme[c] === marque) continue; ferme[c] = marque; if (c === arr) { trouve = true; break; }
      const ci = c % N, cj = (c / N) | 0;
      for (let d = 0; d < 8; d++) {
        const i = ci + DI[d], j = cj + DJ[d]; if (i < 0 || j < 0 || i >= N || j >= N) continue; const n = j * N + i;
        if (!ok(n) || ferme[n] === marque) continue; if (d > 3 && (!ok(cj * N + i) || !ok(j * N + ci))) continue;
        const q = g[c] + (d > 3 ? R2 : 1); if (vuN[n] === marque && q >= g[n]) continue;
        g[n] = q; par[n] = c; vuN[n] = marque; const dx = i > ai ? i - ai : ai - i, dy = j > aj ? j - aj : aj - j;
        pousse(n, q + (dx > dy ? dx + 0.4142 * dy : dy + 0.4142 * dx));
      }
    }
    if (!trouve) return [[x1, y1]];
    const pts = []; for (let c = arr; c !== -1; c = par[c]) pts.push([c % N + .5, ((c / N) | 0) + .5]); pts.reverse(); pts[pts.length - 1] = [x1, y1];
    const out = []; let cx = x0, cy = y0, i = 0;
    while (i < pts.length) { let k = i; for (let j = Math.min(pts.length - 1, i + 34); j > i; j--) if (ligneLibre(cx, cy, pts[j][0], pts[j][1], r)) { k = j; break; } out.push(pts[k]); cx = pts[k][0]; cy = pts[k][1]; i = k + 1; }
    return tend(x0, y0, tend(x0, y0, out, r), r);
  }
  /* tend la corde : le trajet de la grille passe trop large autour des tours et des angles, on le coupe au plus court */
  /* un point de passage doit être plus loin du mur que la distance où celui-ci repousse (0,45), sinon il n'est jamais atteint et on reste collé */
  const aise = (x, y) => { if (sdf(x, y) < 0.5) return false; for (const o of obst) if (d2(x, y, o.x, o.y) < (o.r + 0.36) * (o.r + 0.36)) return false; return true; };
  function tend(x0, y0, ch, r) {
    if (!ligneLibre(x0, y0, ch[0][0], ch[0][1], r)) return ch;   // départ coincé (un sanctuaire renaît sur lui) : garder le premier point, qui est dehors
    const p = []; let ax = x0, ay = y0; for (const [bx, by] of ch) { const l = distP(ax, ay, bx, by), n = Math.max(1, Math.ceil(l / 0.5)); for (let k = 1; k < n; k++) p.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]); p.push([bx, by]); ax = bx; ay = by; }
    const out = []; let cx = x0, cy = y0, i = 0; while (i < p.length) { let k = -1; for (let j = Math.min(p.length - 1, i + 40); j >= i; j--) if ((j === p.length - 1 || aise(p[j][0], p[j][1])) && ligneLibre(cx, cy, p[j][0], p[j][1], r)) { k = j; break; } if (k < 0) return ch; out.push(p[k]); cx = p[k][0]; cy = p[k][1]; i = k + 1; }
    return longueur(x0, y0, out) <= longueur(x0, y0, ch) + 1e-9 ? out : ch;
  }
  /* ---- Clic d'un joueur ---- (retours d'Aurélien des 23/12) Le vrai trajet vers un point derrière un mur peut faire un grand tour (jusqu'à 28 m au
     milieu), et le point libre le plus proche du clic est souvent de l'autre côté du mur : dans les deux cas le personnage semble ne pas obéir.
     Règle : il va tout droit vers le clic et s'arrête au mur, sans jamais glisser le long. Au-delà de 18 m, ou depuis la mini-carte, trajet complet.
     avis : 1 il fait déjà ce tour, -1 il est arrêté contre le mur ; on ne change pas d'avis pour un rien, sinon il hésite. */
  function grandTour(x0, y0, ch, avis) { const f = ch[ch.length - 1], D = distP(x0, y0, f[0], f[1]); return D < 18 && longueur(x0, y0, ch) > (avis > 0 ? 1.6 * D + 6 : avis < 0 ? 1.15 * D + 2 : 1.3 * D + 3); }
  function serre(px, py, x, y) { const l = distP(px, py, x, y) || 1, ux = (x - px) / l * .2, uy = (y - py) / l * .2; for (let k = 0; k < 10 && k * .2 < l - .2 && posable(px + ux, py + uy); k++) { px += ux; py += uy; } return [px, py]; }   // jusqu'au pied du mur, vers le clic
  function toutDroit(x0, y0, x, y) {                   // sur la ligne personnage → clic : le point libre le plus loin qu'on atteint sans détour
    const l = distP(x0, y0, x, y); let avant = false; for (let t = 0; t < l; t += 0.25) { const px = x + (x0 - x) * t / l, py = y + (y0 - y) * t / l, ici = aise(px, py); if (ici && !avant) { const d = distP(x0, y0, px, py); if (d < 0.3) break; const ch = chemin(x0, y0, px, py); if (longueur(x0, y0, ch) <= 1.12 * d + 1) return ch; } avant = ici; }
    return [[x0, y0]];                                 // déjà contre le mur : on ne bouge pas
  }
  function clic(x0, y0, x, y, avis) {                  // → [trajet, arrêté par un mur ou un bâtiment ?]
    x = borne(x, 1, COTE - 1); y = borne(y, 1, COTE - 1); const sol = posable(x, y); let b = sol || distP(x0, y0, x, y) >= 18 ? but(x0, y0, x, y) : null;
    if (!b && obst.some(o => d2(x, y, o.x, o.y) < (o.r + 0.32) * (o.r + 0.32))) b = but(x0, y0, x, y);
    if (!b) { const a = proche(x, y), q = serre(a[0], a[1], x, y); if (distP(q[0], q[1], x, y) < 1.3) b = q; }   // clic au ras d'un mur : le bord juste à côté
    if (b) { const ch = chemin(x0, y0, b[0], b[1]); if (!grandTour(x0, y0, ch, avis)) return [ch, !sol]; }
    const ch = toutDroit(x0, y0, x, y), f = ch[ch.length - 1], D = distP(x0, y0, x, y);
    if (!sol && distP(x0, y0, f[0], f[1]) < D * 0.4) {   // on longe un mur et le clic tombe plus loin sur sa face : on avance, si c'est presque tout droit
      const a = proche(x, y), q = serre(a[0], a[1], x, y), d = distP(x0, y0, q[0], q[1]), de = (x - x0) * (q[1] - y0) - (y - y0) * (q[0] - x0);
      if ((de < 0 ? -de : de) < D * D * 0.2 && distP(q[0], q[1], x, y) < 3) { const c = chemin(x0, y0, q[0], q[1]); if (longueur(x0, y0, c) < d * 1.03 + 0.3) return [c, true]; }
    }
    return [ch, true];
  }
  function longueur(x0, y0, ch) { let l = 0; for (const p of ch) { l += distP(x0, y0, p[0], p[1]); x0 = p[0]; y0 = p[1]; } return l; }
  return { G, sdf, pente, herbe, H, riviereD, obstacles, obst, ligneLibre, voit, proche, but, chemin, longueur, posable, clic };
})();
