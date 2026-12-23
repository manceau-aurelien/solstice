'use strict';
/* SOLSTICE — calculs identiques chez tous les joueurs.
   La partie est calculée en même temps sur chaque ordinateur : ici, que des opérations dont le résultat est le même partout
   (+ - * / et racine carrée). Jamais Math.sin, Math.cos, Math.atan2, Math.pow ni Math.random dans la simulation. */
const PI = 3.141592653589793, TAU = 6.283185307179586;
function dSin(x) {
  x = x - TAU * Math.floor((x + PI) / TAU);
  if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;
  const c = x * x;
  return x * (1 + c * (-1 / 6 + c * (1 / 120 + c * (-1 / 5040 + c * (1 / 362880 - c / 39916800)))));
}
const dCos = x => dSin(x + PI / 2);
function dAtan2(y, x) {
  const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y; if (ax === 0 && ay === 0) return 0;
  let t = ax > ay ? ay / ax : ax / ay, off = 0;
  if (t > 0.4142135623730951) { t = (t - 1) / (t + 1); off = PI / 4; }
  const c = t * t; let r = off + t * (1 + c * (-1 / 3 + c * (1 / 5 + c * (-1 / 7 + c * (1 / 9 - c / 11)))));
  if (ay >= ax) r = PI / 2 - r; if (x < 0) r = PI - r; return y < 0 ? -r : r;
}
const borne = (v, a, b) => v < a ? a : v > b ? b : v;
const mel = (a, b, t) => a + (b - a) * t;
const lisse = t => { t = borne(t, 0, 1); return t * t * (3 - 2 * t); };
const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const dist = (a, b) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));
const distP = (ax, ay, bx, by) => Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
function segD(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy, t = l ? borne(((px - ax) * vx + (py - ay) * vy) / l, 0, 1) : 0;
  return distP(px, py, ax + vx * t, ay + vy * t);
}
// bruit lisse, pour les bords de la forêt
function hash2(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function bruit(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = lisse(x - xi), v = lisse(y - yi);
  return mel(mel(hash2(xi, yi), hash2(xi + 1, yi), u), mel(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
