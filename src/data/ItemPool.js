/**
 * ItemPool.js — All loot items that can be awarded after a battle.
 *
 * Each item has:
 *   id       unique string key
 *   type     'weapon' | 'armor'
 *   rarity   'common' | 'rare' | 'epic'
 *   name     display name
 *   desc     one-line stat summary
 *   stat     delta object passed to Robot.applyGear() (same format as skill objects)
 */

export const ITEM_POOL = [
  // ─── Weapons ─────────────────────────────────────────────────────────────
  {
    id: 'plasma_rifle',   type: 'weapon', rarity: 'common',
    name: 'Plasma Rifle',
    desc: '+8 laser dmg',
    stat: { laserDamage: 8 },
  },
  {
    id: 'rapid_laser',    type: 'weapon', rarity: 'rare',
    name: 'Rapid Laser',
    desc: '+6 laser dmg  ·  -150ms laser CD',
    stat: { laserDamage: 6, laserCooldown: -150 },
  },
  {
    id: 'heavy_fists',    type: 'weapon', rarity: 'common',
    name: 'Heavy Fists',
    desc: '+10 melee dmg',
    stat: { meleeDamage: 10 },
  },
  {
    id: 'quick_strike',   type: 'weapon', rarity: 'rare',
    name: 'Quick Strike',
    desc: '+6 melee dmg  ·  -120ms melee CD',
    stat: { meleeDamage: 6, meleeCooldown: -120 },
  },
  {
    id: 'rocket_pod',     type: 'weapon', rarity: 'common',
    name: 'Rocket Pod',
    desc: '+14 missile dmg',
    stat: { missileDamage: 14 },
  },
  {
    id: 'seeker_missiles', type: 'weapon', rarity: 'rare',
    name: 'Seeker Missiles',
    desc: '+10 missile dmg  ·  -400ms missile CD',
    stat: { missileDamage: 10, missileCooldown: -400 },
  },
  {
    id: 'death_cannon',   type: 'weapon', rarity: 'epic',
    name: 'Death Cannon',
    desc: '+15 laser dmg  ·  +10 missile dmg',
    stat: { laserDamage: 15, missileDamage: 10 },
  },
  {
    id: 'berserker_blades', type: 'weapon', rarity: 'epic',
    name: 'Berserker Blades',
    desc: '+18 melee dmg  ·  -150ms melee CD',
    stat: { meleeDamage: 18, meleeCooldown: -150 },
  },
  {
    id: 'overcharged_laser', type: 'weapon', rarity: 'epic',
    name: 'Overcharged Laser',
    desc: '+12 laser dmg  ·  -200ms laser CD',
    stat: { laserDamage: 12, laserCooldown: -200 },
  },

  // ─── Armor ───────────────────────────────────────────────────────────────
  {
    id: 'steel_plating',  type: 'armor',  rarity: 'common',
    name: 'Steel Plating',
    desc: '+4 armor',
    stat: { armor: 4 },
  },
  {
    id: 'hull_reinforce', type: 'armor',  rarity: 'common',
    name: 'Hull Reinforcement',
    desc: '+25 HP',
    stat: { maxHealth: 25 },
  },
  {
    id: 'combat_frame',   type: 'armor',  rarity: 'rare',
    name: 'Combat Frame',
    desc: '+3 armor  ·  +20 HP',
    stat: { armor: 3, maxHealth: 20 },
  },
  {
    id: 'speed_boosters', type: 'armor',  rarity: 'rare',
    name: 'Speed Boosters',
    desc: '+60 speed  ·  +15 HP',
    stat: { speed: 60, maxHealth: 15 },
  },
  {
    id: 'titan_shell',    type: 'armor',  rarity: 'epic',
    name: 'Titan Shell',
    desc: '+8 armor  ·  +30 HP',
    stat: { armor: 8, maxHealth: 30 },
  },
  {
    id: 'war_chassis',    type: 'armor',  rarity: 'epic',
    name: 'War Chassis',
    desc: '+5 armor  ·  +20 HP  ·  +40 speed',
    stat: { armor: 5, maxHealth: 20, speed: 40 },
  },
];

// Rarity drop weights — higher = more common
const WEIGHTS = { common: 60, rare: 30, epic: 10 };

/** Pick a random item, weighted by rarity. */
export function rollItem() {
  const total = ITEM_POOL.reduce((sum, item) => sum + WEIGHTS[item.rarity], 0);
  let roll = Math.random() * total;
  for (const item of ITEM_POOL) {
    roll -= WEIGHTS[item.rarity];
    if (roll <= 0) return item;
  }
  return ITEM_POOL[0];
}

export const RARITY_COLOR = {
  common: '#bbcccc',
  rare:   '#4499ff',
  epic:   '#cc44ff',
};
