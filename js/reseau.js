'use strict';
/* SOLSTICE — liaison entre joueurs (PeerJS, pair à pair), reprise de Ferrugine.
   L'hôte numérote les pas et diffuse les actions ; chaque ordinateur calcule la même partie. Un seul canal, fiable et ordonné. */

const Net = (() => {
  const PREF = 'solstice-jeu-', ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX = 9;
  const h = {};                                   // arrive(lien), recoit(message, lien), part(lien)
  const liens = new Map(); let pair = null, role = null, code = null, num = 1;

  function creerLien(c) {
    const L = { id: num++, c, ouvert: false, bloque: false, file: [], rtt: 0, vu: performance.now(), morceaux: null, cle: null, oct: 0 };
    const fin = () => { if (!liens.has(L.id)) return; liens.delete(L.id); clearInterval(L.t); L.ouvert = false; h.part && h.part(L); };
    c.on('open', () => {
      L.ouvert = true; liens.set(L.id, L); L.vu = performance.now();
      L.t = setInterval(() => {
        const n = performance.now(); if (n - L.vu > 15000) { try { c.close(); } catch (e) { /* déjà fermé */ } fin(); return; }
        brut(L, JSON.stringify({ t: '_p', a: n }));
      }, 1500);
      h.arrive && h.arrive(L);
    });
    c.on('data', d => { L.vu = performance.now(); recoit(d, L); });
    c.on('close', fin); c.on('error', fin); return L;
  }
  function brut(L, d) { try { L.oct += d.length || d.byteLength || 0; L.c.send(d); return true; } catch (e) { return false; } }
  function recoit(d, L) {
    if (typeof d !== 'string') return;
    if (d.charCodeAt(0) === 35) {                 // long message coupé en morceaux : « #suite » ou « #fin »
      L.long = (L.long || '') + d.slice(2); if (d[1] === '1') return; d = L.long; L.long = '';
    }
    let m; try { m = JSON.parse(d); } catch (e) { return; }
    if (m.t === '_p') { brut(L, JSON.stringify({ t: '_q', a: m.a })); return; }
    if (m.t === '_q') { L.rtt = Math.round(performance.now() - m.a); return; }
    h.recoit && h.recoit(m, L);
  }
  function envoie(m, L) { const d = typeof m === 'string' ? m : JSON.stringify(m); for (const l of L ? [L] : liens.values()) { if (!l.ouvert) continue; if (d.length < 60000) brut(l, d); else for (let i = 0; i < d.length; i += 60000) brut(l, '#' + (i + 60000 < d.length ? 1 : 0) + d.slice(i, i + 60000)); } }
  const nouveauCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), v => ALPHA[v % ALPHA.length]).join('');
  async function heberge() {
    ferme(); role = 'hote';
    for (let k = 0; k < 4; k++) {
      const c = nouveauCode();
      try {
        await new Promise((ok, non) => {
          const p = new Peer(PREF + c); pair = p; const t = setTimeout(() => non({ type: 'delai' }), 12000);
          p.on('open', () => { clearTimeout(t); ok(); }); p.on('error', e => { clearTimeout(t); non(e); });
          p.on('connection', cn => { if (liens.size >= MAX) { cn.on('open', () => { cn.send(JSON.stringify({ t: 'refus', m: 'La partie est complète.' })); setTimeout(() => cn.close(), 400); }); return; } creerLien(cn); });
          p.on('disconnected', () => { if (pair === p && !p.destroyed) setTimeout(() => { if (pair === p && !p.destroyed) try { p.reconnect(); } catch (e) { /* on garde les liaisons en place */ } }, 2000); });
        });
        code = c; return c;
      } catch (e) { if (pair) pair.destroy(); pair = null; if (!e || e.type !== 'unavailable-id') { role = null; throw new Error('Le serveur de mise en relation ne répond pas. Vérifiez la connexion Internet, puis réessayez.'); } }
    }
    role = null; throw new Error('Impossible d’ouvrir la partie. Réessayez dans un instant.');
  }
  function rejoint(c) {
    ferme(); role = 'invite'; code = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-5);
    if (code.length !== 5) { role = null; return Promise.reject(new Error('Le code comporte cinq caractères.')); }
    return new Promise((ok, non) => {
      const p = new Peer(); pair = p; let fini = false;
      const rate = m => { if (fini) return; fini = true; clearTimeout(t); ferme(); non(new Error(m)); };
      const t = setTimeout(() => rate('Pas de réponse. Vérifiez le code ; certains réseaux (entreprise, école) bloquent aussi ces liaisons.'), 20000);
      p.on('open', () => { const cn = p.connect(PREF + code, { reliable: true, serialization: 'raw' }); const L = creerLien(cn); cn.on('open', () => { if (fini) return; fini = true; clearTimeout(t); ok(L); }); });
      p.on('error', e => rate(e && e.type === 'peer-unavailable' ? 'Aucune partie ouverte avec ce code.' : 'Connexion impossible (' + ((e && e.type) || 'erreur') + ').'));
    });
  }
  function ferme() { for (const L of liens.values()) { clearInterval(L.t); L.ouvert = false; try { L.c.close(); } catch (e) { /* déjà fermé */ } } liens.clear(); if (pair) { const p = pair; pair = null; try { p.destroy(); } catch (e) { /* rien */ } } role = null; code = null; }
  return { heberge, rejoint, ferme, envoie, h, liens, get role() { return role; }, get code() { return code; }, get rtt() { let m = 0; for (const L of liens.values()) m = Math.max(m, L.rtt); return m; } };
})();
