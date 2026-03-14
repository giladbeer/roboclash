/**
 * AIInputHandler — Rule-based AI controller that implements the same
 * getState() contract as InputHandler, so any Robot can be driven by AI
 * without any changes to the Robot class.
 *
 * Architecture:
 *   Reactive priority system — each frame evaluates distance + cooldown
 *   state and returns the highest-priority valid action. No persistent
 *   state object; the "FSM state" is just the current distance band.
 *
 *   Priority order: MELEE > LASER > MISSILE > (movement / approach / retreat)
 *
 * Usage in GameScene:
 *   const ai = new AIInputHandler();
 *   robot2 = new Robot(..., { inputHandler: ai, ... });
 *   ai.setContext(robot2, robot1);       // called after both robots exist
 *   // each frame:
 *   ai.tick(delta);                      // decrement shadow cooldowns
 *   robot2.update(delta);                // robot calls ai.getState() internally
 *
 * Tuning — all numbers live here, in one place:
 */

// ─── Range thresholds (px) ───────────────────────────────────────────────────
const RANGE_MELEE   =  92;  // just beyond CombatSystem.MELEE_RANGE (85)
const RANGE_LASER   = 340;  // switch to laser within this distance
const RANGE_MISSILE = 260;  // minimum safe launch distance for missiles
const RANGE_RETREAT =  72;  // back away when closer than this AND melee on CD

// ─── Shadow cooldowns (ms) — mirror Robot BASE_STATS ────────────────────────
const CD_MELEE   =  580;
const CD_LASER   =  730;
const CD_MISSILE = 2050;
const CD_JUMP    = 1600;  // minimum gap between AI-initiated jumps

// ─── Jump tuning ─────────────────────────────────────────────────────────────
const JUMP_VERTICAL_THRESHOLD = 50;  // px: chase target if they're this far above

// ─── Class ───────────────────────────────────────────────────────────────────

export class AIInputHandler {
  constructor() {
    /** @type {Robot|null} */ this._self     = null;
    /** @type {Robot|null} */ this._opponent = null;

    // Shadow cooldowns — decremented by tick(), set when action fires
    this._meleeCd   = 0;
    this._laserCd   = 0;
    this._missileCd = 0;
    this._jumpCd    = 0;
  }

  /**
   * Must be called by GameScene after both robots are constructed.
   * @param {Robot} self     - the robot this AI controls
   * @param {Robot} opponent - the robot this AI fights against
   */
  setContext(self, opponent) {
    this._self     = self;
    this._opponent = opponent;
  }

  /**
   * Decrements all shadow cooldowns. GameScene calls this once per frame,
   * immediately before robot.update(delta), so cooldown state is current
   * when getState() is called inside the robot update.
   * @param {number} delta - ms elapsed since last frame
   */
  tick(delta) {
    this._meleeCd   = Math.max(0, this._meleeCd   - delta);
    this._laserCd   = Math.max(0, this._laserCd   - delta);
    this._missileCd = Math.max(0, this._missileCd - delta);
    this._jumpCd    = Math.max(0, this._jumpCd    - delta);
  }

  /**
   * Implements the same contract as InputHandler.getState().
   * Returns a one-frame snapshot — action flags are true for exactly one
   * frame (just like JustDown), because the shadow cooldown is set
   * immediately when the flag is returned true.
   *
   * @returns {{ left:boolean, right:boolean, jump:boolean,
   *             melee:boolean, laser:boolean, missile:boolean }}
   */
  getState() {
    if (!this._self || !this._opponent || !this._opponent.isAlive) {
      return _noInput();
    }
    return this._decide();
  }

  // ─── Decision logic ────────────────────────────────────────────────────────

  _decide() {
    const dx   = this._opponent.x - this._self.x; // +ve = opponent is to the right
    const dist = Math.abs(dx);

    let left = false, right = false, jump = false;
    let melee = false, laser = false, missile = false;

    // ── Attack selection (priority: melee > laser > missile) ───────────────
    if (dist <= RANGE_MELEE && this._meleeCd === 0) {
      melee = true;
      this._meleeCd = CD_MELEE;
      // Hold position while swinging for a clean hit
    } else if (dist <= RANGE_LASER && this._laserCd === 0) {
      laser = true;
      this._laserCd = CD_LASER;
      // Momentarily stop to face and fire accurately
    } else if (dist > RANGE_MISSILE && this._missileCd === 0) {
      missile = true;
      this._missileCd = CD_MISSILE;
      // Keep approaching while missile is in flight
    }

    // ── Movement ──────────────────────────────────────────────────────────
    if (dist < RANGE_RETREAT && this._meleeCd > 0) {
      // Too close and melee is on cooldown — back away
      left  = dx > 0; // target is right → go left
      right = dx < 0; // target is left  → go right
    } else if (!melee && !laser) {
      // Approach the opponent (missiles keep the AI moving forward, which is good)
      left  = dx < 0;
      right = dx > 0;
    }
    // When meleeing or lasering: stand still (left/right both false),
    // which also freezes the robot in its current facing direction —
    // the robot already faced the target from the previous frame's movement.

    // ── Jump ──────────────────────────────────────────────────────────────
    if (this._jumpCd === 0 && this._self.body.blocked.down) {
      const dy = this._self.y - this._opponent.y; // +ve = opponent is above AI
      if (dy > JUMP_VERTICAL_THRESHOLD) {
        // Chase a jumping opponent
        jump = true;
        this._jumpCd = CD_JUMP;
      }
    }

    return { left, right, jump, melee, laser, missile };
  }
}

/** Null-object return value — safe no-ops for every field. */
function _noInput() {
  return { left: false, right: false, jump: false,
           melee: false, laser: false, missile: false };
}
