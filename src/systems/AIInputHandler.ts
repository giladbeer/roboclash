import type Phaser from 'phaser';
import type { IInputHandler, InputState } from '../types';
import type { Robot } from '../entities/Robot';

// ─── Range thresholds (px) ───────────────────────────────────────────────────
const RANGE_MELEE   =  92;
const RANGE_LASER   = 340;
const RANGE_MISSILE = 260;
const RANGE_RETREAT =  72;

// ─── Shadow cooldowns (ms) ───────────────────────────────────────────────────
const CD_MELEE   =  580;
const CD_LASER   =  730;
const CD_MISSILE = 2050;
const CD_JUMP    = 1600;

const JUMP_VERTICAL_THRESHOLD = 50;

// ─── Class ───────────────────────────────────────────────────────────────────

export class AIInputHandler implements IInputHandler {
  private _self:     Robot | null = null;
  private _opponent: Robot | null = null;

  private _meleeCd:   number = 0;
  private _laserCd:   number = 0;
  private _missileCd: number = 0;
  private _jumpCd:    number = 0;

  setContext(self: Robot, opponent: Robot): void {
    this._self     = self;
    this._opponent = opponent;
  }

  tick(delta: number): void {
    this._meleeCd   = Math.max(0, this._meleeCd   - delta);
    this._laserCd   = Math.max(0, this._laserCd   - delta);
    this._missileCd = Math.max(0, this._missileCd - delta);
    this._jumpCd    = Math.max(0, this._jumpCd    - delta);
  }

  getState(): InputState {
    if (!this._self || !this._opponent || !this._opponent.isAlive) {
      return _noInput();
    }
    return this._decide();
  }

  private _decide(): InputState {
    const self     = this._self!;
    const opponent = this._opponent!;

    const dx   = opponent.x - self.x;
    const dist = Math.abs(dx);

    let left = false, right = false, jump = false;
    let melee = false, laser = false, missile = false;

    if (dist <= RANGE_MELEE && this._meleeCd === 0) {
      melee = true;
      this._meleeCd = CD_MELEE;
    } else if (dist <= RANGE_LASER && this._laserCd === 0) {
      laser = true;
      this._laserCd = CD_LASER;
    } else if (dist > RANGE_MISSILE && this._missileCd === 0) {
      missile = true;
      this._missileCd = CD_MISSILE;
    }

    if (dist < RANGE_RETREAT && this._meleeCd > 0) {
      left  = dx > 0;
      right = dx < 0;
    } else if (!melee && !laser) {
      left  = dx < 0;
      right = dx > 0;
    }

    const body = self.body as Phaser.Physics.Arcade.Body;
    if (this._jumpCd === 0 && body.blocked.down) {
      const dy = self.y - opponent.y;
      if (dy > JUMP_VERTICAL_THRESHOLD) {
        jump = true;
        this._jumpCd = CD_JUMP;
      }
    }

    return { left, right, jump, melee, laser, missile };
  }
}

function _noInput(): InputState {
  return { left: false, right: false, jump: false,
           melee: false, laser: false, missile: false };
}
