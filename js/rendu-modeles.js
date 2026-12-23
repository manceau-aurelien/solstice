'use strict';
/* SOLSTICE — les modèles sortis de Blender : décodage, matière peinte (lumière de contour, métal, lueur, éclat quand on est touché, dissolution). */
const Modeles = (() => {
  const cache = {}, U = { uRim: { value: new THREE.Color(0.55, 0.7, 1.0) }, uRimF: { value: 0.3 }, uTemps: { value: 0 } };
  const b64 = s => { const t = atob(s), n = t.length, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = t.charCodeAt(i); return a.buffer; };
  function geo(nom) {
    if (cache[nom]) return cache[nom]; const d = MODELES[nom]; if (!d) throw new Error('modèle inconnu : ' + nom); const b = b64(d.d), n = d.nv; let o = 0;
    const p = new Uint16Array(b, o, n * 4); o += n * 8; const q = new Int8Array(b, o, n * 4); o += n * 4; const c = new Uint8Array(b, o, n * 4); o += n * 4; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), M = new Float32Array(n);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = d.min[k] + p[i * 4 + k] / 65535 * (d.max[k] - d.min[k]); N[i * 3 + k] = q[i * 4 + k] / 127; } M[i] = q[i * 4 + 3] / 127; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aMet', new THREE.BufferAttribute(M, 1));
    if (d.os) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, o, n * 4), 4)); o += n * 4; g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, o, n * 4), 4, true)); o += n * 4; }
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(b, o, d.ni) : new Uint32Array(b.slice(o)), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, d.max[1] / 2, 0), Math.max(3, d.max[1] * 1.4)); g.boundingBox = new THREE.Box3(new THREE.Vector3(...d.min), new THREE.Vector3(...d.max)); d.d = null; return cache[nom] = { g, os: d.os, h: d.max[1] };
  }
  function matiere(o = {}) {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, transparent: !!o.transparent, envMapIntensity: o.env ?? 0.9 }); const u = m.userData.u = { uFlash: { value: 0 }, uFlashC: { value: new THREE.Color(1, 1, 1) }, uMort: { value: 0 }, uTeinte: { value: new THREE.Color(1, 1, 1) }, uLum: { value: o.lum ?? 1.15 }, uOpa: { value: 1 }, uRimK: { value: o.rim ?? 1 }, uFant: { value: 0 }, uFantC: { value: new THREE.Color(0.4, 0.8, 1) }, uVent: { value: o.vent || 0 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCol; attribute float aMet; varying vec4 vCol; varying float vMet; varying vec3 vLoc; uniform float uTemps, uVent;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCol = aCol; vMet = aMet; vLoc = position;' + (o.vent ? `
        vec4 oo = vec4(0.,0.,0.,1.);
        #ifdef USE_INSTANCING
          oo = instanceMatrix * oo;
        #endif
        float vh = max(0., position.y) * uVent; transformed.x += sin(uTemps * 1.3 + oo.x * .35 + position.y * .6) * vh; transformed.z += cos(uTemps * 1.05 + oo.z * .3 + position.x) * vh * .7;` : ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCol; varying float vMet; varying vec3 vLoc; uniform float uFlash, uMort, uLum, uOpa, uRimF, uRimK, uFant, uTemps; uniform vec3 uFlashC, uTeinte, uRim, uFantC;\nfloat h31(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\nfloat br3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }')
        .replace('#include <color_fragment>', 'vec3 peint = pow(max(vCol.rgb, vec3(0.)), vec3(2.2)) * uTeinte; \n#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA) || defined(USE_INSTANCING_COLOR)\npeint *= vColor.rgb;\n#endif\ndiffuseColor.rgb = peint * (1. - clamp(vCol.a, 0., 1.) * .8); float dis = 0.; if (uMort > 0.) { float nb = br3(vLoc * 7.) * .75 + br3(vLoc * 19.) * .25; if (nb < uMort) discard; dis = smoothstep(uMort + .09, uMort, nb); }')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.84, .33, max(vMet, 0.));').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max(vMet, 0.) * .88;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += peint * max(vCol.a, 0.) * uLum * (1. + .12 * sin(uTemps * 3. + vLoc.y * 4.)); { float fr = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 3.2); if (vMet < -.02) fr = 0.; totalEmissiveRadiance += uRim * fr * uRimF * uRimK * (.35 + peint * 1.6); totalEmissiveRadiance += vec3(1., .55, .18) * dis * 5.; if (uFant > 0.) { diffuseColor.rgb = mix(diffuseColor.rgb, uFantC * .3, uFant); totalEmissiveRadiance = mix(totalEmissiveRadiance, uFantC * (fr * 2.2 + .22 + peint), uFant); } totalEmissiveRadiance = mix(totalEmissiveRadiance, uFlashC, uFlash); }')
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= uOpa;');
    };
    m.customProgramCacheKey = () => 'solstice' + (o.vent ? 'v' : ''); return m;
  }
  /* modèle articulé : { o (objet), os (nom → os), mat } */
  function anime(nom, op) {
    const M = geo(nom), mat = matiere(op), bones = [], par = {}; M.os.forEach(([n, p, x, y, z]) => { const b = new THREE.Bone(); b.name = n; const q = p >= 0 ? M.os[p] : [0, 0, 0, 0, 0]; b.position.set(x - q[2], y - q[3], z - q[4]); b.userData.p0 = b.position.clone(); if (p >= 0) bones[p].add(b); bones.push(b); par[n] = b; });
    const m = new THREE.SkinnedMesh(M.g, mat); m.add(bones[0]); m.bind(new THREE.Skeleton(bones)); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; const o = new THREE.Group(); o.add(m); return { o, m, os: par, mat, u: mat.userData.u, h: M.h, nom };
  }
  function fixe(nom, op) { const M = geo(nom), m = new THREE.Mesh(M.g, matiere(op)); m.castShadow = true; m.receiveShadow = true; return m; }
  return { geo, matiere, anime, fixe, U };
})();
