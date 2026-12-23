'use strict';
/* SOLSTICE — les touches, réglables par chaque joueur. On retient la place de la touche sur le clavier (code) et ce qui est écrit dessus (nom). */
const Touches = (() => {
  const G = {                                         // groupe → [action, ce qu'elle fait, code d'origine, nom sur un clavier français]
    'Sorts': [['s0', 'Premier sort', 'KeyQ', 'A'], ['s1', 'Deuxième sort', 'KeyW', 'Z'], ['s2', 'Troisième sort', 'KeyE', 'E'], ['s3', 'Sort ultime', 'KeyR', 'R'], ['i0', 'Sort d’invocateur de gauche', 'KeyD', 'D'], ['i1', 'Sort d’invocateur de droite', 'KeyF', 'F']],
    'Actions': [['amv', 'Avancer en attaquant', 'KeyA', 'Q'], ['stop', 'S’arrêter', 'KeyS', 'S'], ['rappel', 'Retour à la fontaine', 'KeyB', 'B'], ['boutique', 'Boutique', 'KeyP', 'P'], ['balise', 'Poser une balise', 'KeyT', 'T'], ['scores', 'Voir les scores (maintenir)', 'Tab', 'Tab'], ['danse', 'Danser', 'KeyN', 'N']],
    'Caméra': [['cam', 'Libérer ou attacher la caméra', 'KeyY', 'Y'], ['centre', 'Recentrer (maintenir)', 'Space', 'Espace'], ['cHaut', 'Vers le haut', 'ArrowUp', '↑'], ['cBas', 'Vers le bas', 'ArrowDown', '↓'], ['cGauche', 'Vers la gauche', 'ArrowLeft', '←'], ['cDroite', 'Vers la droite', 'ArrowRight', '→']],
    'Objets': [0, 1, 2, 3, 4, 5].map(i => ['o' + i, 'Utiliser l’objet ' + (i + 1), 'Digit' + (i + 1), String(i + 1)]),
    'Signaux': [['pObj', 'On prend ça', 'KeyG', 'G'], ['pAide', 'À l’aide', 'KeyV', 'V'], ['pDanger', 'Danger', 'KeyH', 'H'], ['pRoute', 'J’arrive', 'KeyJ', 'J']],
  };
  const D = {}, NOMS = {}; for (const l of Object.values(G)) for (const [a, n, c, t] of l) { D[a] = [c, t]; NOMS[a] = n; }
  let M = {}, clavier = null;                         // M : seulement ce que le joueur a changé
  const code = a => (M[a] || D[a])[0];
  const nom = a => { if (M[a]) return M[a][1]; const [c, t] = D[a], k = clavier && /^Key/.test(c) && clavier.get(c); return k && k.length === 1 ? k.toUpperCase() : t; };
  const action = c => { for (const a in D) if (code(a) === c) return a; return null; };
  const INTERDITES = /^(Escape|Enter|NumpadEnter|Control|Alt|Meta|OS|F5|F11|F12|ContextMenu|Unidentified|$)/;
  const lisible = ev => { const c = ev.code, F = { Space: 'Espace', Tab: 'Tab', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Maj g.', ShiftRight: 'Maj d.', CapsLock: 'Verr.', Backspace: 'Effacer', Delete: 'Suppr', Insert: 'Inser', Home: 'Début', End: 'Fin', PageUp: 'Pg ↑', PageDown: 'Pg ↓' }; return F[c] || (/^Digit/.test(c) ? c[5] : /^Numpad\d/.test(c) ? 'Pavé ' + c[6] : ev.key && ev.key.length === 1 ? ev.key.toUpperCase() : /^Key/.test(c) ? c[3] : ev.key || c); };
  /* donne une touche à une action ; si elle servait déjà, les deux actions échangent leurs touches. Renvoie { err } ou { autre } */
  function change(a, ev) {
    if (INTERDITES.test(ev.code)) return { err: 'Cette touche est réservée. Choisissez-en une autre.' }; const autre = action(ev.code), av = [code(a), nom(a)]; if (autre === a) return {}; M[a] = [ev.code, lisible(ev)]; if (autre) M[autre] = av; for (const k in M) if (M[k][0] === D[k][0]) delete M[k]; return { autre };
  }
  function lit(o) { M = {}; if (o && typeof o === 'object') for (const a in o) if (D[a] && Array.isArray(o[a]) && typeof o[a][0] === 'string') M[a] = [o[a][0], String(o[a][1] || o[a][0]).slice(0, 8)]; const vus = new Set(); for (const a in D) { if (vus.has(code(a))) { M = {}; break; } vus.add(code(a)); } }   // deux actions sur la même touche : réglage abîmé, on repart de l'origine
  if (typeof navigator !== 'undefined' && navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { clavier = m; }).catch(() => { });
  return { G, NOMS, code, nom, action, change, lit, donnees: () => M, origine() { M = {}; }, k: a => `<kbd>${nom(a).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</kbd>` };
})();
