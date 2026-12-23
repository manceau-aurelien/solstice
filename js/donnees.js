'use strict';
/* SOLSTICE — toutes les données chiffrées sauf les champions (champions.js). Distances en mètres, durées en secondes, vitesses en m/s. */
const PROTOCOLE = 1, TPS = 30, DT = 1 / 30, sec = s => Math.round(s * TPS), INF = 1e9;
const NOMS_EQ = ['Aube', 'Crépuscule'], NIV_MAX = 18, TOUCHES = ['A', 'Z', 'E', 'R'];
const ROLES = ['haut', 'jungle', 'milieu', 'bas', 'soutien'];
const NOMS_ROLES = { haut: 'Voie du haut', jungle: 'Jungle', milieu: 'Voie du milieu', bas: 'Tireur (bas)', soutien: 'Soutien (bas)' };
const DIFFS = [
  { nom: 'Paisible', d: 'Bots lents et maladroits', reac: 0.75, erreur: 1.5, esquive: 0, cs: 0.45, agr: 0.75, deg: 0.85, or: 0.85 },
  { nom: 'Normal', d: 'Un adversaire correct', reac: 0.42, erreur: 0.8, esquive: 0.22, cs: 0.72, agr: 0.95, deg: 1, or: 1 },
  { nom: 'Difficile', d: 'Précis, regroupés, punissent les erreurs', reac: 0.24, erreur: 0.35, esquive: 0.5, cs: 0.9, agr: 1.05, deg: 1, or: 1 },
  { nom: 'Cauchemar', d: 'Difficile, avec 20 % d’or en plus', reac: 0.14, erreur: 0.12, esquive: 0.72, cs: 0.97, agr: 1.15, deg: 1.05, or: 1.2 },
];

const VAGUE1 = sec(18), VAGUE = sec(27);
const SBIRES = {
  melee: { nom: 'Fantassin', pv: 460, pvm: 22, ad: 13, adm: 0.9, arm: 0, res: 0, as: 1.0, vit: 3.3, portee: 1.1, r: 0.48, or: 24, xp: 66 },
  mage: { nom: 'Mage de ligne', pv: 300, pvm: 8, ad: 24, adm: 1.2, arm: 0, res: 0, as: 0.67, vit: 3.3, portee: 5.5, r: 0.44, or: 17, xp: 34, pv_: 11 },
  siege: { nom: 'Engin de siège', pv: 880, pvm: 55, ad: 42, adm: 2.2, arm: 10, res: 0, as: 0.7, vit: 3.3, portee: 3.2, r: 0.75, or: 66, xp: 98, pv_: 12 },
  super: { nom: 'Géant de guerre', pv: 1600, pvm: 100, ad: 190, adm: 5, arm: 60, res: 0, as: 0.85, vit: 3.3, portee: 1.4, r: 0.8, or: 66, xp: 98 },
};
const MONSTRES = {
  azur: { nom: 'Gardien d’azur', gr: [['azur', 0, 0]], t1: 38, rep: 210 }, braise: { nom: 'Gardien de braise', gr: [['braise', 0, 0]], t1: 38, rep: 210 },
  loups: { nom: 'Meute grise', gr: [['loup', 0, 0], ['louveteau', -1.5, 1], ['louveteau', 1.5, 1]], t1: 38, rep: 105 },
  harpies: { nom: 'Harpies', gr: [['harpie', 0, 0], ['harpion', -1.5, .8], ['harpion', 1.5, .8], ['harpion', -.8, -1.4], ['harpion', .8, -1.4]], t1: 38, rep: 105 },
  golems: { nom: 'Golems anciens', gr: [['golem', 0, 0], ['golemite', 1.7, .6]], t1: 48, rep: 105 },
  crapaud: { nom: 'Crapaud des mousses', gr: [['crapaud', 0, 0]], t1: 48, rep: 105 },
  vouivre: { nom: 'Vouivre', gr: [['vouivre', 0, 0]], t1: 240, rep: 240, epique: true }, colosse: { nom: 'Colosse des profondeurs', gr: [['colosse', 0, 0]], t1: 660, rep: 300, epique: true },
};
const BETES = {                                      // pvn : par minute de jeu
  azur: { nom: 'Gardien d’azur', pv: 1650, pvn: 105, ad: 66, adn: 4, as: 0.6, portee: 1.9, r: 1.05, arm: 20, res: 20, vit: 2.9, or: 100, xp: 130 },
  braise: { nom: 'Gardien de braise', pv: 1650, pvn: 105, ad: 66, adn: 4, as: 0.6, portee: 1.9, r: 1.05, arm: 20, res: 20, vit: 2.9, or: 100, xp: 130 },
  loup: { nom: 'Grand loup', pv: 950, pvn: 65, ad: 34, adn: 2.4, as: 0.7, portee: 1.4, r: 0.8, arm: 10, res: 0, vit: 4.2, or: 62, xp: 70 },
  louveteau: { nom: 'Louveteau', pv: 360, pvn: 24, ad: 12, adn: 1, as: 0.7, portee: 1.2, r: 0.5, arm: 0, res: 0, vit: 4.2, or: 18, xp: 26 },
  harpie: { nom: 'Harpie pourpre', pv: 880, pvn: 60, ad: 26, adn: 2, as: 0.7, portee: 3.2, r: 0.7, arm: 10, res: 20, vit: 3.6, or: 42, xp: 50, pv_: 13 },
  harpion: { nom: 'Harpie', pv: 330, pvn: 18, ad: 9, adn: .8, as: 0.9, portee: 1.3, r: 0.42, arm: 0, res: 0, vit: 3.6, or: 12, xp: 18 },
  golem: { nom: 'Golem ancien', pv: 1300, pvn: 90, ad: 62, adn: 3.4, as: 0.62, portee: 1.6, r: 0.95, arm: 10, res: -10, vit: 2.7, or: 84, xp: 95 },
  golemite: { nom: 'Petit golem', pv: 560, pvn: 34, ad: 22, adn: 1.5, as: 0.62, portee: 1.3, r: 0.6, arm: 0, res: -10, vit: 2.9, or: 28, xp: 40 },
  crapaud: { nom: 'Crapaud des mousses', pv: 1500, pvn: 95, ad: 58, adn: 3, as: 0.5, portee: 3, r: 1.0, arm: 0, res: -10, vit: 2.4, or: 88, xp: 115, pv_: 12 },
  vouivre: { nom: 'Vouivre', pv: 3600, pvn: 210, ad: 105, adn: 7, as: 0.6, portee: 4.2, r: 1.5, arm: 25, res: 30, vit: 3.0, or: 60, xp: 150, pv_: 15 },
  colosse: { nom: 'Colosse des profondeurs', pv: 9800, pvn: 170, ad: 240, adn: 6, as: 0.55, portee: 4.6, r: 1.9, arm: 80, res: 60, vit: 1.5, or: 120, xp: 400 },
};
const TOURS = [null, { pv: 3900, ad: 155, or: 150, orl: 250 }, { pv: 4000, ad: 175, or: 130, orl: 200 }, { pv: 3700, ad: 185, or: 130, orl: 150 }, { pv: 3000, ad: 170, or: 50, orl: 50 }];
const PORTEE_TOUR = 7.75;

/* --- objets --- s : ce que l'objet donne ; r : recette ; p : effet particulier ; a : effet à déclencher ; q : rôle conseillé (pour ranger la boutique) */
const NOMS_STATS = { ad: ['Dégâts d’attaque', ''], ap: ['Puissance', ''], pv: ['Points de vie', ''], mana: ['Mana', ''], arm: ['Armure', ''], res: ['Résistance magique', ''], asP: ['Vitesse d’attaque', '%'], crit: ['Chance de coup critique', '%'], vit: ['Vitesse de déplacement', 'v'], vitP: ['Vitesse de déplacement', '%'], hate: ['Célérité des sorts', ''], vol: ['Vol de vie', '%'], omni: ['Vampirisme des sorts', '%'], penA: ['Pénétration d’armure', '%'], let: ['Létalité', ''], penR: ['Pénétration magique', '%'], penRf: ['Pénétration magique', ''], rpv: ['PV rendus par seconde', ''], rma: ['Mana rendu par seconde', ''], ten: ['Ténacité', '%'], soinP: ['Soins et boucliers', '%'] };
const O = (nom, prix, s, x) => ({ nom, prix, s, r: [], c: 'base', ...x });
const OBJ = {
  potion: O('Fiole de rosée', 50, {}, { c: 'depart', empile: 5, a: 'potion', d: 'À boire : rend 130 PV en 12 s.' }),
  lameA: O('Lame d’apprenti', 450, { ad: 9, pv: 90, vol: 3 }, { c: 'depart', unique: 'dep' }),
  anneauA: O('Anneau d’apprenti', 450, { ap: 18, pv: 90, rma: 1.2 }, { c: 'depart', unique: 'dep', p: 'manacs', d: 'Achever un sbire rend 6 mana.' }),
  ecuA: O('Écu d’apprenti', 450, { pv: 130, rpv: 1.2 }, { c: 'depart', unique: 'dep', p: 'ecu', d: 'Réduit de 6 les attaques des champions.' }),
  couteau: O('Couteau du pisteur', 400, {}, { c: 'depart', unique: 'dep', p: 'chasse', d: 'Vos coups font 25 % de dégâts en plus aux monstres et vous rendent des PV et du mana. Expérience de la jungle : + 15 %.' }),
  piece: O('Obole ancienne', 400, { ap: 12, pv: 80, rma: .8 }, { c: 'depart', unique: 'dep', p: 'obole', d: 'Rapporte 2 or par seconde quand un allié est proche, mais vous laisse moins d’or sur les sbires.' }),

  epee: O('Épée longue', 350, { ad: 10 }), dague: O('Dague', 300, { asP: 12 }), tome: O('Grimoire usé', 400, { ap: 20 }), cotte: O('Cotte de mailles', 300, { arm: 16 }), cape: O('Cape tissée', 400, { res: 24 }),
  rubis: O('Rubis taillé', 400, { pv: 150 }), saphir: O('Saphir clair', 350, { mana: 250, hate: 5 }), gant: O('Gant du bretteur', 600, { crit: 15 }), griffe: O('Croc de chauve-souris', 850, { ad: 14, vol: 6 }),
  masse: O('Grande lame', 1200, { ad: 38 }), sceptre: O('Baguette d’os', 1150, { ap: 55 }), ceinture: O('Ceinture de géant', 900, { pv: 350 }),

  bottes: O('Bottes de cuir', 300, { vit: .3 }, { c: 'bottes', unique: 'bot' }),
  bAtt: O('Grèves de célérité', 1100, { vit: .45, asP: 35 }, { c: 'bottes', unique: 'bot', r: ['bottes', 'dague'] }),
  bMage: O('Souliers de l’occultiste', 1100, { vit: .45, penRf: 16 }, { c: 'bottes', unique: 'bot', r: ['bottes'] }),
  bArm: O('Jambières de granit', 1100, { vit: .45, arm: 24 }, { c: 'bottes', unique: 'bot', r: ['bottes', 'cotte'], p: 'jamb', d: 'Réduit de 10 % les dégâts des attaques.' }),
  bRes: O('Sandales du courant', 1100, { vit: .45, res: 22, ten: 30 }, { c: 'bottes', unique: 'bot', r: ['bottes', 'cape'] }),
  bHat: O('Bottes de l’érudit', 1000, { vit: .45, hate: 18 }, { c: 'bottes', unique: 'bot', r: ['bottes', 'saphir'] }),

  solstice: O('Lame du solstice', 3300, { ad: 68, crit: 25 }, { c: 'crit', r: ['masse', 'gant', 'epee'], p: 'solstice', d: 'Vos coups critiques font 35 % de dégâts en plus.' }),
  tempete: O('Arc des tempêtes', 2700, { asP: 45, crit: 25, vitP: 5 }, { c: 'crit', r: ['dague', 'gant', 'dague'], p: 'tempete', d: 'Une attaque sur cinq lance un éclair (60 à 150 dégâts magiques) qui rebondit sur 4 ennemis.' }),
  croc: O('Croc sanguin', 3100, { ad: 55, crit: 20, vol: 15 }, { c: 'crit', r: ['griffe', 'masse'], p: 'surplus', d: 'Le vol de vie en trop devient un bouclier, jusqu’à 320.' }),
  fil: O('Fil spectral', 2800, { ad: 22, asP: 42, vol: 5 }, { c: 'crit', r: ['dague', 'griffe'], p: 'fil', d: 'Vos attaques font en plus 6 % des PV actuels de la cible (80 au plus sur un monstre).' }),
  perce: O('Perce-écorce', 2900, { ad: 42, crit: 25, penA: 32 }, { c: 'crit', r: ['masse', 'gant'] }),
  danse: O('Danseuse des vents', 2600, { asP: 38, crit: 25, vitP: 7 }, { c: 'crit', r: ['dague', 'gant'], p: 'danse', d: 'Attaquer un champion rend 6 % plus rapide pendant 2 s et réduit de 6 % ses dégâts contre vous.' }),

  hache: O('Hache des brumes', 3000, { ad: 48, pv: 350, hate: 15 }, { c: 'duel', r: ['masse', 'rubis'], p: 'hache', d: 'Chaque coup physique retire 5 % d’armure à la cible, jusqu’à 25 %, pendant 6 s.' }),
  crepuscule: O('Dague du crépuscule', 2900, { ad: 58, let: 18, hate: 10 }, { c: 'duel', r: ['masse', 'epee'], p: 'crepuscule', d: 'Après une élimination ou une assistance : + 20 % de vitesse pendant 3 s et 20 % des délais rendus.' }),
  fauve: O('Cœur de fauve', 3100, { ad: 45, pv: 450 }, { c: 'duel', r: ['masse', 'ceinture'], p: 'fauve', d: 'Sous 30 % de PV : bouclier de 200 + 40 % de vos PV supplémentaires (délai 60 s).' }),
  carnassier: O('Croissant carnassier', 2900, { ad: 62, hate: 15, vol: 6 }, { c: 'duel', r: ['masse', 'griffe'], p: 'cleave', d: 'Vos attaques touchent aussi les ennemis proches, à 40 %.' }),
  plume: O('Plume du phénix', 3000, { ad: 42, arm: 42 }, { c: 'duel', r: ['masse', 'cotte'], p: 'plume', d: 'À la mort, vous revenez après 3,5 s avec la moitié de vos PV (délai 5 min).' }),
  trident: O('Trident des vents', 3000, { ad: 38, asP: 30, pv: 250, hate: 15 }, { c: 'duel', r: ['epee', 'dague', 'rubis'], p: 'trident', d: 'Après un sort, la prochaine attaque fait en plus 180 % de vos dégâts d’attaque de base.' }),

  couronne: O('Couronne d’éclipse', 3400, { ap: 115 }, { c: 'mage', r: ['sceptre', 'sceptre'], p: 'couronne', d: 'Augmente votre puissance totale de 28 %.' }),
  givre: O('Sceptre de givre', 2700, { ap: 75, pv: 280 }, { c: 'mage', r: ['sceptre', 'rubis'], p: 'givre', d: 'Vos sorts ralentissent de 25 % pendant 1 s.' }),
  cendre: O('Masque de cendre', 2900, { ap: 80, pv: 280, hate: 10 }, { c: 'mage', r: ['sceptre', 'tome'], p: 'cendre', d: 'Vos sorts brûlent : 5 % des PV max en 3 s.' }),
  pointe: O('Pointe d’améthyste', 2800, { ap: 78, penR: 38 }, { c: 'mage', r: ['sceptre', 'tome'] }),
  tonnerre: O('Orbe du tonnerre', 2900, { ap: 85, mana: 500, hate: 15 }, { c: 'mage', r: ['sceptre', 'saphir'], p: 'tonnerre', d: 'Un sort qui touche déclenche une explosion : 100 + 15 % de la puissance (délai 7 s).' }),
  sablier: O('Sablier d’ambre', 3000, { ap: 95, arm: 45 }, { c: 'mage', r: ['sceptre', 'cotte'], a: 'stase', d: 'À déclencher : invulnérable mais figé pendant 2,5 s (délai 100 s).' }),

  calice: O('Calice de rosée', 2300, { ap: 45, hate: 20, rma: 2.5, soinP: 20 }, { c: 'soutien', r: ['tome', 'saphir'] }),
  encens: O('Encensoir chantant', 2300, { ap: 50, hate: 15, soinP: 10, rma: 1.5 }, { c: 'soutien', r: ['tome', 'tome'], p: 'encens', d: 'Soigner ou protéger un allié lui donne 25 % de vitesse d’attaque et 18 dégâts magiques par attaque pendant 6 s.' }),
  etendard: O('Étendard de l’aube', 2300, { pv: 220, arm: 32, res: 32, hate: 10 }, { c: 'soutien', r: ['cotte', 'cape'], a: 'etendard', d: 'À déclencher : bouclier de 180 à 360 pour les alliés proches, 2,5 s (délai 90 s).' }),
  lanterne: O('Lanterne du passeur', 2200, { pv: 250, hate: 20, vitP: 5 }, { c: 'soutien', r: ['rubis', 'saphir'], p: 'lanterne', d: 'Deux balises de plus, rechargées deux fois plus vite.' }),

  egide: O('Égide d’épines', 2700, { pv: 350, arm: 62 }, { c: 'tank', r: ['cotte', 'cotte', 'rubis'], p: 'epines', d: 'Qui vous attaque reçoit 20 + 12 % de votre armure en dégâts magiques, et se soigne 40 % moins bien pendant 3 s.' }),
  manteau: O('Manteau de lune', 2800, { pv: 420, res: 62 }, { c: 'tank', r: ['cape', 'ceinture'], p: 'manteau', d: 'Annule un sort de champion toutes les 35 s.' }),
  cuirasse: O('Cuirasse solaire', 2900, { pv: 450, arm: 38 }, { c: 'tank', r: ['ceinture', 'cotte'], p: 'cuirasse', d: 'Brûle les ennemis proches : 18 + 1,2 % de vos PV max par seconde.' }),
  montagne: O('Cœur de la montagne', 3000, { pv: 800, hate: 10 }, { c: 'tank', r: ['ceinture', 'ceinture'], p: 'montagne', d: 'Hors combat depuis 6 s : rend 5 % des PV max par seconde.' }),
  glace: O('Glace éternelle', 2600, { pv: 300, arm: 55, hate: 20 }, { c: 'tank', r: ['cotte', 'rubis', 'saphir'], p: 'glace', d: 'Les ennemis proches attaquent 20 % moins vite.' }),
  pavois: O('Pavois du gardien', 2600, { pv: 300, arm: 42, res: 42 }, { c: 'tank', r: ['cotte', 'cape', 'rubis'], p: 'pavois', d: 'Réduit de 12 % les dégâts des champions.' }),
};
const CATS = { depart: 'Départ', bottes: 'Bottes', crit: 'Tireur', duel: 'Combattant', mage: 'Mage', soutien: 'Soutien', tank: 'Protecteur', base: 'Composants' };

const INVOC = {
  eclair: { nom: 'Éclair', cd: 240, vise: 'zone', port: 4.2, d: 'Vous transporte aussitôt un peu plus loin, même à travers un mur.' },
  soin: { nom: 'Soin', cd: 210, vise: 'soi', port: 8, d: 'Vous soigne, ainsi que l’allié proche le plus blessé, et vous accélère tous les deux.' },
  brasier: { nom: 'Brasier', cd: 170, vise: 'cible', port: 6, d: 'Brûle un champion pendant 5 s en dégâts bruts et réduit ses soins de 40 %.' },
  chatiment: { nom: 'Châtiment', cd: 60, vise: 'cible', port: 5.5, d: '600 à 1 100 dégâts bruts à un monstre ou à un sbire. Indispensable dans la jungle.' },
  barriere: { nom: 'Barrière', cd: 170, vise: 'soi', port: 0, d: 'Un bouclier pendant 2,5 s.' },
  retour: { nom: 'Passage', cd: 270, vise: 'zone', port: 999, d: 'Après 3,5 s immobile, vous rejoignez la tour ou le sbire allié le plus proche du point visé.' },
};

/* règles de progression */
const xpNiv = n => 230 + 92 * (n - 1);                // expérience pour passer du niveau n au suivant
const OR_DEPART = 500, OR_PASSIF = 2.9;               // or par seconde, à partir de la première vague
const tempsMort = (niv, min) => 6 + niv * 1.75 + (min > 18 ? Math.min(16, (min - 18) * 1.2) : 0);
const JOUR = sec(210), NUIT = sec(120);               // le Val passe du jour au crépuscule
const estNuit = tick => tick % (JOUR + NUIT) >= JOUR;
