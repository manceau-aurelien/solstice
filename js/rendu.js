'use strict';
/* SOLSTICE — l'image : relief, rivière, forêt, lumière, brouillard de guerre, halo et couleurs. Le point (x, y) de la partie est (x, hauteur, -y) à l'écran. */
const Monde = (() => {
  const R = {}; let rd, sc, cam, sol, soleil, ciel, bloom, final, rtA, eau; const V2 = THREE.Vector2, V3 = THREE.Vector3;
  const QUAL = [{ nom: 'Légère', dpr: .8, msaa: 0, ombre: 1024, bloom: false, veg: .45, touffes: .25 }, { nom: 'Moyenne', dpr: 1, msaa: 2, ombre: 2048, bloom: true, veg: .8, touffes: .7 }, { nom: 'Belle', dpr: 1.25, msaa: 4, ombre: 3072, bloom: true, veg: 1, touffes: 1 }];
  let q = QUAL[2]; const tex = {}, charge = [];
  const image = (k, rep, srgb = true) => { const t = new THREE.Texture(); const i = new Image(); charge.push(new Promise(ok => { i.onload = () => { t.image = i; t.needsUpdate = true; ok(); }; i.onerror = ok; })); i.src = IMG[k]; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  /* ---------- hauteurs ---------- */
  const cote = (x, y) => lisse((x + y - 78) / 84);     // 0 : terres de l'Aube, 1 : terres du Crépuscule
  function relief(x, y) {
    const dedans = Math.min(x, y, COTE - x, COTE - y), X = borne(x, 0, COTE), Y = borne(y, 0, COTE); let d = Carte.sdf(X, Y); if (dedans < 3) d = Math.min(d, dedans - 3); const n = bruit(x * .3 + 40, y * .3 + 40), n2 = bruit(x * .9, y * .9);
    if (d > 0) { const r = lisse((4.7 - Carte.riviereD(X, Y)) / 2.6); return (n2 - .5) * .09 * lisse(d) - .5 * r * lisse(d * 1.5); }
    const k = lisse(-d / .95); return k * (1.25 + n * .95 + (n2 - .5) * .35) + Math.max(0, -d - 1) * .06 + (dedans < 1 ? lisse((1 - dedans) / 9) * (3.5 + n * 5) : 0);
  }
  const h = (x, y) => { const r = lisse((4.7 - Carte.riviereD(x, y)) / 2.6); return -.5 * r + (bruit(x * .9, y * .9) - .5) * .09; };
  const SL = [...Object.values(VOIES)], voieD = (x, y) => { let m = 99; for (const l of SL) for (let i = 1; i < l.length; i++) m = Math.min(m, segD(x, y, l[i - 1][0], l[i - 1][1], l[i][0], l[i][1])); return m; };
  const sentD = (x, y) => { let m = 99; for (const l of SENTIERS) for (let i = 1; i < l.length; i++) { m = Math.min(m, segD(x, y, l[i - 1][0], l[i - 1][1], l[i][0], l[i][1]), segD(COTE - x, COTE - y, l[i - 1][0], l[i - 1][1], l[i][0], l[i][1])); } return m; };
  function poids(x, y, d) {                           // [terre, roche, dalles, sous-bois], [rivière, ombre au pied des murs]
    const n = bruit(x * .55, y * .55), n2 = bruit(x * 1.7, y * 1.7); let t = 0, r = 0, da = 0, sb = 0, ri = 0, om = 1;
    if (d <= .05) {                                   // les murs se lisent de tous les côtés : vus de dos, leur face est cachée, l'arête claire passe donc sur le dessus
      const dos = d < -.2 ? borne(Carte.pente(borne(x, 1, COTE - 1), borne(y, 1, COTE - 1))[1] * 1.6, 0, 1) : 0, D = d + dos * .85;
      r = lisse((1.5 + D) / .9); sb = 1 - r; if (D < -1.2) { r = 0; sb = lisse(.35 + n); } om = D > -.3 && !dos ? mel(.62, 1, lisse((-d + .05) / .3)) : D > -.95 ? 1.22 + dos * .5 : mel(1.22 + dos * .5, .34, lisse((-D - .95) / .7));
    }
    else {
      const b = Math.min(distP(x, y, 11, 11), distP(COTE - x, COTE - y, 11, 11)); da = lisse((20.5 - b + (n - .5) * 5) / 2.5) * lisse(d * 1.2 - .3); t = lisse((3.5 - voieD(x, y) + (n - .5) * 2.6) / 1.6) * .96; t = Math.max(t, lisse((1.75 - sentD(x, y) + (n - .5) * 2) / 1.3) * .78);
      for (const c of S0) { const k = distP(x, y, c.x, c.y); da = Math.max(da, lisse((2.8 - k + (n2 - .5) * 1.2) / .9) * .95); } for (const c of CAMPS) { const k = Math.min(distP(x, y, c.x, c.y), distP(COTE - x, COTE - y, c.x, c.y)); t = Math.max(t, lisse((c.r - .4 - k + (n - .5) * 2) / 1.4) * .85); } for (const f of Object.values(FOSSES)) t = Math.max(t, lisse((f.r - distP(x, y, f.x, f.y) + n) / 1.2));
      ri = lisse((4.5 - Carte.riviereD(x, y) + (n - .5) * 1.4) / 1.3); t *= 1 - da; t *= 1 - ri; da *= 1 - ri; sb = lisse((.75 - d + (n - .5)) / .8) * .55 * (1 - ri) * (1 - da); om = .5 + .5 * lisse(d / 1.5);
    }
    return [t, r, da, sb, ri, om];
  }
  let S0 = [], HT = null; const HG = -15, HP = .5, HN = Math.round((COTE + 30) / HP);   // hauteurs du relief affiché
  const hauteurA = (x, y) => { const u = borne((x - HG) / HP, 0, HN - .001), v = borne((y - HG) / HP, 0, HN - .001), i = u | 0, j = v | 0, a = j * (HN + 1) + i, p = u - i, q = v - j; return (HT[a] * (1 - p) + HT[a + 1] * p) * (1 - q) + (HT[a + HN + 1] * (1 - p) + HT[a + HN + 2] * p) * q; };
  function terrain() {
    S0 = STRUCT.concat(STRUCT.map(tourne)).filter(s => s.k === 't' && s.g < 4); const g0 = -15, g1 = COTE + 15, pas = .5, N = Math.round((g1 - g0) / pas), H = new Float32Array((N + 1) * (N + 1)); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = relief(g0 + i * pas, g0 + j * pas); HT = H;
    const T = {}; for (const n of ['herbe', 'terre', 'roche', 'dalles', 'sousbois', 'riviere']) T[n] = { value: image('sol_' + n, true) };
    const m = new THREE.MeshStandardMaterial({ roughness: .93, metalness: 0, envMapIntensity: .5 });
    m.onBeforeCompile = s => {
      for (const n in T) s.uniforms['t_' + n] = T[n];
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; attribute vec3 aX; varying vec4 vW; varying vec3 vX; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = aW; vX = aX; vP = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vW; varying vec3 vX; varying vec3 vP; uniform sampler2D t_herbe, t_terre, t_roche, t_dalles, t_sousbois, t_riviere; float hh(vec2 p){ return fract(sin(dot(p, vec2(12.7, 78.2))) * 4375.5); } float bb(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
        vec4 melange(vec4 a, vec4 b, float w){ float la = dot(a.rgb, vec3(.33)), lb = dot(b.rgb, vec3(.33)); float k = clamp((w * 2.4 - .7) + (lb - la) * 1.6 * (1. - abs(w * 2. - 1.)) , 0., 1.); return mix(a, b, w <= .001 ? 0. : w >= .999 ? 1. : k); }`)
        .replace('#include <map_fragment>', `
        vec2 u = vP.xz * .17, u2 = mat2(.8, -.6, .6, .8) * vP.xz * .061; vec4 c = texture2D(t_herbe, u) * .65 + texture2D(t_herbe, u2) * .35; float g = bb(vP.xz * .22) , cr = vX.z; float gr = bb(vP.xz * .9);
        c.rgb *= mix(vec3(1.18, 1.12, .82), vec3(.92, .98, .9), g); c.rgb = mix(c.rgb, c.rgb * vec3(.62, .72, 1.25) + vec3(.02, .008, .05), cr);
        c = melange(c, texture2D(t_sousbois, u * 1.1) * vec4(mix(vec3(1.25, 1.2, .9), vec3(.85, .8, 1.35), cr), 1.), vW.w);
        c = melange(c, texture2D(t_terre, u * .9) * vec4(mix(vec3(1.02, .96, .84), vec3(.66, .62, .82), cr) * (.86 + .22 * gr), 1.), vW.x);
        c = melange(c, texture2D(t_dalles, u * .95) * vec4(mix(vec3(.72, .66, .56), vec3(.42, .38, .56), cr) * (.84 + .2 * g), 1.), vW.z);
        c = melange(c, texture2D(t_riviere, u * 1.05) * vec4(mix(vec3(.9, .95, .8), vec3(.6, .66, .95), cr), 1.), vX.x);
        vec3 wn = normalize(vNormal); vec2 ur = abs(dFdx(vP.y)) + abs(dFdy(vP.y)) > 0. ? vec2(vP.x * .8 + vP.z * .6, vP.y * 1.2 + vP.z * .25) * .22 : u; vec4 ro = texture2D(t_roche, ur) * vec4(mix(vec3(1.02, .94, .82), vec3(.62, .56, .86), cr), 1.); ro.rgb *= .72 + .32 * smoothstep(0., 1.6, vP.y);
        c = mix(c, ro, smoothstep(.25, .75, vW.y)); c.rgb *= vX.y; float gg = dot(c.rgb, vec3(.33)); diffuseColor.rgb = mix(vec3(gg), c.rgb, 1.06) * .74;`);
    };
    const C = 4, n = N / C; sol = new THREE.Group();
    for (let cj = 0; cj < C; cj++) for (let ci = 0; ci < C; ci++) {
      const i0 = Math.round(ci * n), i1 = Math.round((ci + 1) * n), j0 = Math.round(cj * n), j1 = Math.round((cj + 1) * n), w = i1 - i0 + 1, hh = j1 - j0 + 1, P = new Float32Array(w * hh * 3), Nn = new Float32Array(w * hh * 3), W4 = new Float32Array(w * hh * 4), X = new Float32Array(w * hh * 3), I = [];
      for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) {
        const k = j * w + i, a = i0 + i, b = j0 + j, x = g0 + a * pas, y = g0 + b * pas, z = H[b * (N + 1) + a], hx = H[b * (N + 1) + Math.min(N, a + 1)] - H[b * (N + 1) + Math.max(0, a - 1)], hy = H[Math.min(N, b + 1) * (N + 1) + a] - H[Math.max(0, b - 1) * (N + 1) + a], l = Math.hypot(hx, 1, hy);
        P[k * 3] = x; P[k * 3 + 1] = z; P[k * 3 + 2] = -y; Nn[k * 3] = -hx / l; Nn[k * 3 + 1] = 1 / l; Nn[k * 3 + 2] = hy / l; const de = Math.min(x, y, COTE - x, COTE - y), d = Math.min(Carte.sdf(borne(x, 0, COTE), borne(y, 0, COTE)), de < 3 ? de - 3 : 99), p = poids(x, y, d); W4.set(p.slice(0, 4), k * 4); X[k * 3] = p[4]; X[k * 3 + 1] = p[5]; X[k * 3 + 2] = cote(x, y);
        if (i < w - 1 && j < hh - 1) I.push(k, k + 1, k + w + 1, k, k + w + 1, k + w);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('aW', new THREE.BufferAttribute(W4, 4)); g.setAttribute('aX', new THREE.BufferAttribute(X, 3)); g.setIndex(I); g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = true; sol.add(o);
    }
    sc.add(sol);
  }
  function riviere() {
    const g = new THREE.BufferGeometry(), P = [], A = [], I = [], L = courbeL([[9, 109], ...RIVIERE.slice(1, -1), [111, 11]], 90), w = 6.2, m = 9; L.forEach(([x, y, tx, ty], i) => { for (let k = 0; k < m; k++) { const s = (k / (m - 1) - .5) * 2, X = x - ty * s * w, Y = y + tx * s * w; P.push(X, -.17, -Y); A.push(i / 6, s, Math.max(0, -.17 - relief(X, Y)), cote(X, Y)); if (i < L.length - 1 && k < m - 1) { const a = i * m + k; I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } } });
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I);
    eau = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: Modeles.U.uTemps, uSol: { value: new V3(.5, .7, .4) }, uCiel: { value: new THREE.Color(.5, .7, .9) }, uK: { value: 1 } }, vertexShader: 'attribute vec4 aA; varying vec4 vA; varying vec3 vP; void main(){ vA = aA; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec4 vA; varying vec3 vP; uniform float uT, uK; uniform vec3 uSol, uCiel; float hh(vec2 p){ return fract(sin(dot(p, vec2(12.7, 78.2))) * 4375.5); } float bb(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
        float vag(vec2 p){ return bb(p * 1.3 + uT * vec2(.25, .5)) * .6 + bb(p * 2.9 - uT * vec2(.5, .2)) * .4; }
        void main(){ vec2 p = vP.xz; float e = .12, a = vag(p), dx = vag(p + vec2(e, 0.)) - a, dz = vag(p + vec2(0., e)) - a; vec3 n = normalize(vec3(-dx * 2.6, 1., -dz * 2.6)), v = normalize(cameraPosition - vP); float fr = pow(1. - max(dot(n, v), 0.), 3.); vec3 prof = mix(vec3(.01, .16, .22), vec3(.06, .03, .24), vA.w), clair = mix(vec3(.05, .42, .40), vec3(.24, .12, .56), vA.w); vec3 c = mix(clair, prof, smoothstep(.02, .34, vA.z)); c = mix(c, uCiel, fr * .4 + .02); float sp = pow(max(dot(reflect(-normalize(uSol), n), v), 0.), 90.); c += vec3(1., .93, .75) * sp * 1.8 * uK;
        float bord = smoothstep(.13, .0, vA.z + (a - .5) * .1), li = smoothstep(.5, .56, sin(vA.z * 46. - uT * 1.6 + a * 5.)) * smoothstep(.2, .04, vA.z); c = mix(c, vec3(.85, .95, 1.), clamp(bord * .55 + li * .16, 0., 1.)); float veine = smoothstep(.55, .9, bb(p * vec2(1.6) + vec2(uT * .35, -uT * .3))) * .1; c += veine * mix(vec3(.6, .9, .7), vec3(.8, .5, 1.), vA.w);
        gl_FragColor = vec4(c, clamp(smoothstep(.0, .05, vA.z) * .88, 0., .9) * smoothstep(.0, .75, vA.x) * smoothstep(15., 14.25, vA.x)); }` });
    const o = new THREE.Mesh(g, eau); o.renderOrder = 1; o.frustumCulled = false; sc.add(o);
  }
  function courbeL(p, n) { const c = new THREE.CatmullRomCurve3(p.map(([x, y]) => new V3(x, y, 0))); const r = []; for (let i = 0; i <= n; i++) { const a = c.getPointAt(i / n), t = c.getTangentAt(i / n); r.push([a.x, a.y, t.x, t.y]); } return r; }

  /* ---------- végétation : instances rangées par carrés de 24 m ---------- */
  const herbesM = [];
  function vegetation() {
    const L = {}, al = (i, j, k) => hash2(i * 13 + k * 71, j * 17 + k * 131), put = (n, x, y, s, r, t, z, inc) => { const c = Math.floor((x + 24) / 24) + ',' + Math.floor((y + 24) / 24); ((L[n] = L[n] || {})[c] = L[n][c] || []).push([x, y, s, r, t, z, inc]); };
    const libre = (x, y, r) => { for (const o of [...STRUCT, ...STRUCT.map(tourne)]) if (distP(x, y, o.x, o.y) < r + 2) return false; return true; };
    for (let j = -7; j < 73; j++) for (let i = -7; i < 73; i++) {
      const x = i * 1.85 + (al(i, j, 1) - .5) * 1.5, y = j * 1.85 + (al(i, j, 2) - .5) * 1.5, de = Math.min(x, y, COTE - x, COTE - y), d = de < 3 ? Math.min(de - 3, de < 0 ? -9 : Carte.sdf(x, y)) : Carte.sdf(x, y), a = al(i, j, 3), b = al(i, j, 4), cr = cote(x, y) + (al(i, j, 5) - .5) * .3, z = relief(x, y), ry = al(i, j, 6) * 6.28, foret = bruit(x * .12 + 7, y * .12);
      if (d < -1.0) {
        let gene = de < 0 && y < 1; if (!gene) for (let k = .8; k < 4.4; k += .6) if (y + k < COTE - 3 && de > -1 && Carte.sdf(x + (k * .0), y + k) > .1) { gene = true; break; }
        if (al(i, j, 7) > q.veg && !(de < 2)) continue;
        if (!gene && d < -1.3) { const s = .56 + a * .3 + (de < 0 ? .3 : 0); if (b < .78) put(cr > .5 ? (foret > .52 ? 'arbre4' : 'sapin2') : foret > .56 ? 'sapin1' : b < .16 ? 'arbre3' : b < .5 ? 'arbre1' : 'arbre2', x, y, s, ry, .9 + a * .2, z - .05); else put(b < .88 ? 'rocher2' : 'fougere', x, y, .9 + a * .7, ry, 1, z); }
        else { if (b < .3) put('rocher1', x, y, .5 + a * .55, ry, 1, z - .1); else if (b < .52) put('fougere', x, y, .9 + a * .7, ry, 1, z); else if (b < .62) put(cr > .5 ? 'eclats_1' : 'champi', x, y, .7 + a * .6, ry, 1, z); else if (b < .7) put('souche', x, y, .7 + a * .4, ry, 1, z); else if (b < .85) put(cr > .5 ? 'sapin2' : 'sapin1', x, y, .32 + a * .14, ry, 1, z); }
      } else if (d < -.25 && a < .3 * q.veg) put(b < .5 ? 'rocher3' : 'rocher1', x, y, .5 + b * .5, ry, 1, z - .12);
    }
    /* parapet : blocs bas sur l'arête des murs vus de dos (la voie est derrière eux), pour qu'on ne clique pas dessus en croyant voir de l'herbe */
    for (let j = 8; j < COTE * 2 - 8; j++) for (let i = 8; i < COTE * 2 - 8; i++) { const x = i * .5 + (al(i, j, 21) - .5) * .3, y = j * .5 + (al(i, j, 22) - .5) * .3, d = Carte.sdf(x, y); if (d > -.62 || d < -1.02 || Carte.pente(x, y)[1] < .3 || al(i, j, 23) > .62) continue; const b = al(i, j, 24); put(b < .5 ? 'rocher3' : 'rocher1', x, y, b < .5 ? .6 + b * .6 : .16 + b * .12, al(i, j, 25) * 6.28, 1.75 + b * .5, relief(x, y) - .1); }
    const NT = Math.round(COTE / .62); for (let j = 5; j < NT - 4; j++) for (let i = 5; i < NT - 4; i++) {
      const x = i * .62 + (al(i, j, 11) - .5) * .7, y = j * .62 + (al(i, j, 12) - .5) * .7, d = Carte.sdf(x, y); if (d < .08) continue; const rv = Carte.riviereD(x, y), a = al(i, j, 13), b = al(i, j, 14), z = relief(x, y), ry = b * 6.28, cr = cote(x, y);
      if (rv < 4.9) { if (rv < 3.7 && rv > 1.6 && a < .018) put('nenuphar', x, y, .7 + b * .7, ry, 1, -.15); else if (rv > 3.6 && a < .075 && d < 1.8) put('roseau', x, y, .55 + b * .35, ry, 1, z); else if (a > .985) put('rocher3', x, y, .5 + b * .5, ry, 1, z - .05); continue; }
      const p = poids(x, y, d); if (p[0] + p[2] > .3) { if (d < .7 && a < .05 && p[2] < .5) put('rocher3', x, y, .3 + b * .4, ry, 1, z - .05); continue; } const pr = (d < 1.2 ? .8 : .42) * q.touffes; if (a < pr) put('touffe', x, y, .55 + b * .65, ry, .85 + a * .4, z - .02); else if (a > .982) put('fleurs', x, y, .8 + b * .6, ry, 1, z); else if (a > .974 && d < 1.3) put(cr > .5 ? 'eclats_1' : 'champi', x, y, .3 + b * .35, ry, 1, z); else if (a > .955 && d < .8) put('fougere', x, y, .5 + b * .4, ry, 1, z);
    }
    for (const c of CAMPS) for (const s of [0, 1]) for (let k = 0; k < 3; k++) { const an = k * 2.4 + c.x, x0 = c.x + Math.cos(an) * (c.r + .35), y0 = c.y + Math.sin(an) * (c.r + .35), x = s ? COTE - x0 : x0, y = s ? COTE - y0 : y0; if (Carte.sdf(x, y) < .9) put('colonne', x, y, .75 + k * .12, an, 1, relief(x, y) - .1); }
    for (const l of [VOIES.haut, VOIES.milieu, VOIES.bas]) { const g = courbeL(l, 16); g.forEach(([x, y, tx, ty], i) => { for (const s of i % 2 ? [1] : [-1]) { const w = 4.4, X = x - ty * w * s, Y = y + tx * w * s; if (Carte.sdf(X, Y) > -.2 && Carte.sdf(X, Y) < 1.5 && libre(X, Y, 1) && Carte.riviereD(X, Y) > 5) put('lanterne', X, Y, 1, Math.atan2(tx, ty) + (s > 0 ? 3.14 : 0), 1, relief(X, Y)); } }); }
    for (let k = 0; k < 26; k++) { const an = k / 26 * 6.28, r = 17.5 + (k % 3); for (const s of [0, 1]) { const x0 = 11 + Math.cos(an) * r, y0 = 11 + Math.sin(an) * r, x = s ? COTE - x0 : x0, y = s ? COTE - y0 : y0; if (Carte.sdf(x, y) < .8 && Math.min(x, y, COTE - x, COTE - y) > 1) put('eclats_' + s, x, y, .7 + (k % 4) * .2, an, 1, relief(x, y) - .1); } }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), P = new V3(), Z = new V3(), C = new THREE.Color(), mats = {}, VENT = { arbre1: .012, arbre2: .012, arbre3: .012, arbre4: .012, sapin1: .009, sapin2: .009, touffe: .12, fougere: .05, fleurs: .08, roseau: .05 }; let nb = 0;
    for (const n in L) { const G = Modeles.geo(n), mt = mats[n] = Modeles.matiere({ vent: VENT[n], env: .5, rim: .35 }); for (const c in L[n]) { const l = L[n][c], im = new THREE.InstancedMesh(G.g, mt, l.length); l.forEach(([x, y, s, r, t, z], i) => { E3.set(0, r, 0); M.compose(P.set(x, z, -y), Q.setFromEuler(E3), Z.set(s, s * (n.startsWith('arbre') ? .92 : 1), s)); im.setMatrixAt(i, M); const cr = cote(x, y); if (n.startsWith('rocher')) t *= .42; C.setRGB(t * (1 - .24 * cr), t * (1 - .22 * cr), t * (1 + (n.startsWith('rocher') ? .08 : .22) * cr)); if (n.startsWith('eclats') || n === 'arbre4' || n === 'lanterne') C.setRGB(t, t, t); if (n === 'eclats_0') C.setRGB(.55, .5, .42); im.setColorAt(i, C); }); im.castShadow = !['touffe', 'fleurs', 'nenuphar', 'fougere', 'roseau'].includes(n); im.receiveShadow = true; im.computeBoundingSphere(); sc.add(im); nb += l.length; } }
    HERBES.forEach((b, k) => { const mt = Modeles.matiere({ vent: .07, env: .5, rim: .3, transparent: true }), G = Modeles.geo('hautes'), l = []; for (let y = Math.min(b[1], b[3]) - b[4]; y <= Math.max(b[1], b[3]) + b[4]; y += .52) for (let x = Math.min(b[0], b[2]) - b[4]; x <= Math.max(b[0], b[2]) + b[4]; x += .52) { const X = x + (hash2(x * 50 | 0, y * 50 | 0) - .5) * .4, Y = y + (hash2(y * 50 | 0, x * 50 | 0) - .5) * .4; if (Carte.herbe(X, Y) === k) l.push([X, Y]); } if (!l.length) { herbesM.push(mt); return; } const im = new THREE.InstancedMesh(G.g, mt, l.length || 1); l.forEach(([x, y], i) => { const s = .75 + hash2(i, k) * .4; E3.set(0, hash2(k, i) * 6.28, 0); M.compose(P.set(x, relief(x, y) - .03, -y), Q.setFromEuler(E3), Z.set(s, s, s)); im.setMatrixAt(i, M); const cr = cote(x, y); C.setRGB(1 - .35 * cr, 1 - .22 * cr, 1 + .35 * cr); im.setColorAt(i, C); }); im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); sc.add(im); herbesM.push(mt); });
    return nb;
  }

  /* ---------- brouillard de guerre ---------- */
  const NF = 160, KF = COTE / NF, vis = new Float32Array(NF * NF), but = new Float32Array(NF * NF), tmp = new Float32Array(NF * NF), oct = new Uint8Array(NF * NF * 4); let texF; const murs = new Float32Array(NF * NF);
  function brouillard(eq, dt, tout) {
    if (dt < 0 || (brouillard.t = (brouillard.t || 0) + dt) > .11) {
      brouillard.t = 0; const nuit = estNuit(S.tick); but.fill(tout ? 1 : 0); if (!tout) for (const e of S.ents) { if (e.eq !== eq || e.mort || (e.t === 'v' && !INVO[e.k].vue) || e.t === 'i' || e.t === 'n' && 0) continue; const r = portVue(e, nuit), he = Carte.herbe(e.x, e.y), i0 = Math.max(0, ((e.x - r) / KF) | 0), i1 = Math.min(NF - 1, ((e.x + r) / KF) | 0), j0 = Math.max(0, ((e.y - r) / KF) | 0), j1 = Math.min(NF - 1, ((e.y + r) / KF) | 0); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = j * NF + i; if (but[a] >= 1) continue; const x = (i + .5) * KF, y = (j + .5) * KF, d = distP(x, y, e.x, e.y); if (d > r) continue; const hb = Carte.herbe(x, y); if (hb >= 0 && hb !== he && d > 1.2) continue; if (voitR(e.x, e.y, x, y, d)) but[a] = Math.max(but[a], Math.min(1, (r - d) * .8)); } }
      for (let p = 0; p < 2; p++) { const s = p ? tmp : but, o = p ? but : tmp; for (let j = 0; j < NF; j++) for (let i = 0; i < NF; i++) { const a = j * NF + i, k = p ? NF : 1, u = p ? j : i; o[a] = s[a] * .4 + (u > 0 ? s[a - k] : s[a]) * .3 + (u < NF - 1 ? s[a + k] : s[a]) * .3; } }
    }
    const k = dt < 0 ? 1 : Math.min(1, dt * 7); for (let a = 0; a < vis.length; a++) { vis[a] += (but[a] - vis[a]) * k; oct[a * 4] = vis[a] * 255; oct[a * 4 + 3] = 255; } texF.needsUpdate = true;
  }
  function voitR(x0, y0, x1, y1, l) { const ux = (x1 - x0) / l, uy = (y1 - y0) / l; let t = 0; while (t < l) { const d = Carte.sdf(x0 + ux * t, y0 + uy * t); if (d < -.4 && l - t > 2.6) return false; t += d > .6 ? d : .6; } return true; }

  /* ---------- mise en place ---------- */
  function init(toile, qual) {
    q = QUAL[qual]; rd = new THREE.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance', stencil: false }); rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFSoftShadowMap; rd.info.autoReset = false; sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(36, 1, 1, 120); R.sc = sc; R.cam = cam; R.rd = rd;
    const e = new THREE.Scene(); e.add(new THREE.Mesh(new THREE.SphereGeometry(20), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main(){ float h = normalize(p).y; gl_FragColor = vec4(mix(vec3(.16, .15, .11), mix(vec3(.62, .60, .55), vec3(.30, .46, .74), smoothstep(0., .8, h)), smoothstep(-.12, .12, h)), 1.); }' }))); const l0 = new THREE.Mesh(new THREE.BoxGeometry(8, 1, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(11, 9.5, 7) })); l0.position.set(5, 11, 6); e.add(l0); const pm = new THREE.PMREMGenerator(rd); sc.environment = pm.fromScene(e, .04).texture; pm.dispose();
    ciel = new THREE.HemisphereLight('#bcd4ff', '#5d5236', 1); sc.add(ciel); soleil = new THREE.DirectionalLight('#fff0d0', 3); soleil.castShadow = true; soleil.shadow.mapSize.set(q.ombre, q.ombre); soleil.shadow.bias = -.0007; soleil.shadow.normalBias = .045; Object.assign(soleil.shadow.camera, { near: 5, far: 90 }); sc.add(soleil, soleil.target);
    texF = new THREE.DataTexture(oct, NF, NF, THREE.RGBAFormat); texF.magFilter = texF.minFilter = THREE.LinearFilter; R.texF = texF;
    final = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tD: { value: null }, tF: { value: texF }, uInv: { value: new THREE.Matrix4() }, uExpo: { value: 1 }, uTeinte: { value: new V3(1, 1, 1) }, uOmbre: { value: new V3(0, 0, 0) }, uGris: { value: 0 }, uVig: { value: 0 }, uSang: { value: 0 }, uEcl: { value: 0 }, uFog: { value: 1 }, uT: Modeles.U.uTemps }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D tC, tD, tF; uniform mat4 uInv; uniform float uExpo, uGris, uVig, uSang, uEcl, uFog, uT; uniform vec3 uTeinte, uOmbre; vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); } float hh(vec2 p){ return fract(sin(dot(p, vec2(12.7, 78.2))) * 4375.5); } float bb(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
        void main(){ vec3 c = texture2D(tC, vUv).rgb; float z = texture2D(tD, vUv).r; vec4 w = uInv * vec4(vUv * 2. - 1., z * 2. - 1., 1.); w /= w.w; vec2 m = vec2(w.x, -w.z) / 120.; float f = texture2D(tF, clamp(m, 0.002, .998)).r; float dehors = max(max(-m.x, m.x - 1.), max(-m.y, m.y - 1.)) * 120.; f = mix(f, 0., smoothstep(-1., 5., dehors)); f = mix(1., f, uFog);
          float br = bb(w.xz * .16 + uT * .06) * .5 + bb(w.xz * .4 - uT * .09) * .3; float g = dot(c, vec3(.3, .59, .11)); vec3 nuit = mix(vec3(g), c, .45) * vec3(.27, .31, .42) + vec3(.006, .009, .02) * (1. + br * 2.); c = mix(nuit, c, f);
          c *= uExpo * uTeinte; c += uOmbre * (1. - smoothstep(0., .35, g)); c = aces(c); float s = dot(c, vec3(.3, .59, .11)); c = mix(vec3(s), c, mix(1.2, .12, uGris)); c = mix(c, c * c * (3. - 2. * c), .5); c = pow(c, vec3(1. / 2.2)); vec2 v = vUv - .5; float vg = dot(v, v); c *= 1. - vg * (.55 + uVig); c = mix(c, vec3(.55, .02, .03), clamp(uSang * smoothstep(.12, .5, vg), 0., .8)); c = mix(c, c * vec3(.35, .3, .6), uEcl); c += (hh(vUv * 900. + uT) - .5) * .012; gl_FragColor = vec4(c, 1.); }` });
    R.quad = new THREE.FullScreenQuad(final); terrain(); riviere(); R.nbVeg = vegetation(); taille(); return Promise.all(charge).then(() => { for (const t in tex) tex[t].needsUpdate = true; });
  }
  function taille() { const W = innerWidth, H = innerHeight, d = Math.min(q.dpr, Math.max(.6, devicePixelRatio * (q.dpr >= 1 ? 1 : .8))); rd.setPixelRatio(d); rd.setSize(W, H, false); const w = Math.round(W * d), hh = Math.round(H * d); if (rtA) rtA.dispose(); rtA = new THREE.WebGLRenderTarget(w, hh, { type: THREE.HalfFloatType, samples: q.msaa, depthTexture: new THREE.DepthTexture(w, hh, THREE.UnsignedIntType) }); if (q.bloom) { if (bloom) bloom.dispose(); bloom = new THREE.UnrealBloomPass(new V2(w / 2, hh / 2), .42, .55, 1.02); } final.uniforms.tC.value = rtA.texture; final.uniforms.tD.value = rtA.depthTexture; cam.aspect = W / H; cam.updateProjectionMatrix(); }
  /* caméra : cible (x, y), distance */
  const C = { x: 20, y: 20, d: 21, vx: 0, vy: 0, sec: 0 }; let am = 0;
  function cadre(x, y, d) { const p = 57 * Math.PI / 180, s = C.sec > .001 ? (Math.random() - .5) * C.sec : 0; C.x = x; C.y = y; C.d = d; cam.position.set(x + s, d * Math.sin(p) + s, -y + d * Math.cos(p)); cam.lookAt(x + s * .6, .6, -y - .6); cam.updateMatrixWorld(); const e = Math.max(15, d * 1.05), o = soleil.shadow.camera; if (o.right !== e) { o.left = -e; o.right = e; o.top = e * .92; o.bottom = -e * .92; o.updateProjectionMatrix(); } const pas = 2 * e / q.ombre * 4, X = Math.round(x / pas) * pas, Z = Math.round(-y / pas) * pas; soleil.target.position.set(X, 0, Z); soleil.position.set(X + dirS.x * 40, dirS.y * 40, Z + dirS.z * 40); }
  const dirS = new V3(.5, .82, .42).normalize(), J = { s: new THREE.Color('#ffeccb'), h: new THREE.Color('#c3d8ff'), g: new THREE.Color('#6b6040') }, N = { s: new THREE.Color('#b9aaff'), h: new THREE.Color('#7f7ac0'), g: new THREE.Color('#3a2f52') };
  function ambiance(nuit, dt) { am += (nuit - am) * Math.min(1, dt * .5); const k = lisse(am); soleil.color.copy(J.s).lerp(N.s, k); soleil.intensity = mel(4.1, 2.2, k); ciel.color.copy(J.h).lerp(N.h, k); ciel.groundColor.copy(J.g).lerp(N.g, k); ciel.intensity = mel(.62, .8, k); sc.environmentIntensity = mel(.3, .24, k); final.uniforms.uTeinte.value.set(mel(1.03, .99, k), mel(1, .94, k), mel(.95, 1.04, k)); final.uniforms.uExpo.value = mel(.94, 1.05, k); final.uniforms.uOmbre.value.set(mel(.004, .012, k), .003, mel(.01, .03, k)); Modeles.U.uRim.value.setRGB(mel(.75, .62, k), mel(.8, .5, k), 1); Modeles.U.uRimF.value = mel(.36, .6, k); eau.uniforms.uCiel.value.setRGB(mel(.62, .36, k), mel(.76, .3, k), mel(.86, .68, k)); eau.uniforms.uK.value = mel(1, .5, k); eau.uniforms.uSol.value.copy(dirS); R.nuit = k; return k; }
  function dessine(dt) { Modeles.U.uTemps.value += dt; C.sec = Math.max(0, C.sec - dt * 1.4); rd.info.reset(); rd.setRenderTarget(rtA); rd.clear(); rd.render(sc, cam); if (q.bloom) bloom.render(rd, null, rtA, dt, false); final.uniforms.uInv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse); rd.setRenderTarget(null); R.quad.render(rd); }
  const ray = new THREE.Raycaster(), pl = new THREE.Plane(new V3(0, 1, 0), 0), pI = new V3();
  function auSol(px, py) { ray.setFromCamera(new V2(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), cam); return ray.ray.intersectPlane(pl, pI) ? [pI.x, -pI.z] : null; }
  function vise(px, py) {                              // point du relief sous la souris : [x, y]
    ray.setFromCamera(new V2(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), cam); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -.05) return null; let t = (3.4 - o.y) / d.y; const fin = (-.6 - o.y) / d.y; if (t < 0) t = 0; for (; t < fin; t += .12) { const x = o.x + d.x * t, y = -(o.z + d.z * t), z = o.y + d.y * t; if (z <= Math.max(0, hauteurA(x, y))) return [x, y]; } return auSol(px, py);
  }
  const pE = new V3(); function ecran(x, y, z) { pE.set(x, z, -y).project(cam); return [(pE.x + 1) / 2 * innerWidth, (1 - pE.y) / 2 * innerHeight, pE.z]; }
  function secoue(v) { C.sec = Math.min(.55, Math.max(C.sec, v)); }
  return Object.assign(R, { init, taille, cadre, ambiance, dessine, brouillard, auSol, vise, ecran, h, relief, cote, poids, secoue, QUAL, C, herbesM, vis, NF }), Object.defineProperty(R, 'final', { get: () => final.uniforms });
})();
