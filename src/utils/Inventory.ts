import type { Item, PlayerSlot } from '../types';

const INV_KEYS: [string, string] = ['rc_inv_p1', 'rc_inv_p2'];
const EQ_KEYS:  [string, string] = ['rc_eq_p1',  'rc_eq_p2'];

function loadInv(slot: PlayerSlot): Item[] {
  try {
    return (JSON.parse(localStorage.getItem(INV_KEYS[slot]) ?? 'null') as Item[]) ?? [];
  } catch {
    return [];
  }
}

function saveInv(slot: PlayerSlot, data: Item[]): void {
  localStorage.setItem(INV_KEYS[slot], JSON.stringify(data));
}

function getEquippedIdx(slot: PlayerSlot): number {
  return parseInt(localStorage.getItem(EQ_KEYS[slot]) ?? '0', 10);
}

function setEquippedIdx(slot: PlayerSlot, idx: number): void {
  localStorage.setItem(EQ_KEYS[slot], String(idx));
}

export const Inventory = {
  getItems(slot: PlayerSlot): Item[]       { return loadInv(slot); },
  getEquippedIdx(slot: PlayerSlot): number { return getEquippedIdx(slot); },

  getActiveItem(slot: PlayerSlot): Item | null {
    const inv = loadInv(slot);
    if (!inv.length) return null;
    const idx = Math.min(getEquippedIdx(slot), inv.length - 1);
    return inv[idx];
  },

  addItem(slot: PlayerSlot, item: Item): void {
    const inv = loadInv(slot);
    inv.push(item);
    saveInv(slot, inv);
    setEquippedIdx(slot, inv.length - 1);
  },

  cycleEquipped(slot: PlayerSlot, dir: number): void {
    const inv = loadInv(slot);
    if (!inv.length) return;
    const next = (getEquippedIdx(slot) + dir + inv.length) % inv.length;
    setEquippedIdx(slot, next);
  },

  getActiveP1(): Item | null { return this.getActiveItem(0); },
  getActiveP2(): Item | null { return this.getActiveItem(1); },
  addToP1(item: Item): void  { this.addItem(0, item); },
  addToP2(item: Item): void  { this.addItem(1, item); },
  cycleP1(dir: number): void { this.cycleEquipped(0, dir); },
  cycleP2(dir: number): void { this.cycleEquipped(1, dir); },
};
