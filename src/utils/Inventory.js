/**
 * Inventory.js — Persistent per-player item storage via localStorage.
 *
 * P1 and P2 each have their own independent inventory (array of items).
 * Each player can equip exactly one item at a time (by index into their array).
 * The equipped item's stats stack on top of their chosen skill.
 */

const KEYS = {
  inv:      ['rc_inv_p1', 'rc_inv_p2'],
  equipped: ['rc_eq_p1',  'rc_eq_p2'],
};

function loadInv(slot) {
  try {
    return JSON.parse(localStorage.getItem(KEYS.inv[slot])) ?? [];
  } catch {
    return [];
  }
}

function saveInv(slot, data) {
  localStorage.setItem(KEYS.inv[slot], JSON.stringify(data));
}

function getEquippedIdx(slot) {
  return parseInt(localStorage.getItem(KEYS.equipped[slot]) ?? '0', 10);
}

function setEquippedIdx(slot, idx) {
  localStorage.setItem(KEYS.equipped[slot], String(idx));
}

export const Inventory = {
  // ─── Read ────────────────────────────────────────────────────────────────

  getItems(slot)        { return loadInv(slot); },
  getEquippedIdx(slot)  { return getEquippedIdx(slot); },

  /** Returns the currently equipped item object, or null if inventory is empty. */
  getActiveItem(slot) {
    const inv = loadInv(slot);
    if (!inv.length) return null;
    const idx = Math.min(getEquippedIdx(slot), inv.length - 1);
    return inv[idx];
  },

  // ─── Write ───────────────────────────────────────────────────────────────

  addItem(slot, item) {
    const inv = loadInv(slot);
    inv.push(item);
    saveInv(slot, inv);
    // Auto-equip the newest item
    setEquippedIdx(slot, inv.length - 1);
  },

  cycleEquipped(slot, dir) {
    const inv = loadInv(slot);
    if (!inv.length) return;
    const current = getEquippedIdx(slot);
    const next = (current + dir + inv.length) % inv.length;
    setEquippedIdx(slot, next);
  },

  // ─── Convenience shorthands for P1/P2 ──────────────────────────────────

  getActiveP1() { return this.getActiveItem(0); },
  getActiveP2() { return this.getActiveItem(1); },
  addToP1(item) { this.addItem(0, item); },
  addToP2(item) { this.addItem(1, item); },
  cycleP1(dir)  { this.cycleEquipped(0, dir); },
  cycleP2(dir)  { this.cycleEquipped(1, dir); },
};
