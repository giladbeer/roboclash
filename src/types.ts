/**
 * types.ts — Shared interfaces and type aliases used across the codebase.
 */

// ─── Stats ───────────────────────────────────────────────────────────────────

export interface RobotStats {
  maxHealth:      number;
  speed:          number;
  jumpVelocity:   number;
  meleeDamage:    number;
  laserDamage:    number;
  missileDamage:  number;
  meleeCooldown:  number;
  laserCooldown:  number;
  missileCooldown: number;
  armor:          number;
}

/** Partial stat overrides applied by a skill or gear item (additive). */
export type GearDelta = Partial<Record<keyof RobotStats, number>>;

// ─── Input ───────────────────────────────────────────────────────────────────

export interface InputState {
  left:    boolean;
  right:   boolean;
  jump:    boolean;
  melee:   boolean;
  laser:   boolean;
  missile: boolean;
}

/** Shared contract between InputHandler and AIInputHandler. */
export interface IInputHandler {
  getState(): InputState;
}

// ─── Items ───────────────────────────────────────────────────────────────────

export type ItemType   = 'weapon' | 'armor';
export type ItemRarity = 'common' | 'rare' | 'epic';

export interface Item {
  id:     string;
  type:   ItemType;
  rarity: ItemRarity;
  name:   string;
  desc:   string;
  stat:   GearDelta;
}

/** 0 = P1, 1 = P2 */
export type PlayerSlot = 0 | 1;

// ─── Scene data payloads ─────────────────────────────────────────────────────

export interface GameSceneData {
  mode:     '1p' | '2p';
  p1Skill:  GearDelta;
  p2Skill:  GearDelta;
  p1Item?:  GearDelta | null;
  p2Item?:  GearDelta | null;
}

export interface AwardSceneData {
  winner:     'p1' | 'p2' | null;
  winnerName: string | null;
  mode:       '1p' | '2p';
  p1Skill:    GearDelta;
  p2Skill:    GearDelta;
}

export interface InventorySceneData {
  slot:      PlayerSlot;
  bodyColor: number;
  eyeColor:  number;
}

// ─── Projectile interface (Laser + Missile share this shape for CombatSystem) ─

import type Phaser from 'phaser';

export interface Projectile {
  active: boolean;
  owner:  Phaser.Physics.Arcade.Sprite;
  sprite: Phaser.Physics.Arcade.Image;
  damage: number;
  destroy(): void;
}
