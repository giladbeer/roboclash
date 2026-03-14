/**
 * CombatSystem — Stateless hit-detection and damage calculations.
 *
 * All methods are static. GameScene calls these each frame to resolve
 * combat interactions between robots and projectiles.
 *
 * Gear system readiness:
 *   applyDamage() has a `source` param ('melee'|'laser') so future gear
 *   items can define per-source resistance (e.g. "laser shield").
 *   The `armor` stat already reduces all incoming damage.
 */
export class CombatSystem {
  /** Horizontal distance (px) within which a melee swing can connect. */
  static MELEE_RANGE = 85;

  /**
   * Returns true if attacker's melee swing can hit the defender.
   *
   * Two conditions must both be true:
   *   1. Defender is within MELEE_RANGE horizontally.
   *   2. Attacker is facing toward the defender (prevents back-hits).
   *
   * @param {Robot} attacker
   * @param {Robot} defender
   * @returns {boolean}
   */
  static checkMeleeHit(attacker, defender) {
    const dist = Math.abs(attacker.x - defender.x);
    if (dist > CombatSystem.MELEE_RANGE) return false;

    // flipX=true  → facing left  → direction = -1
    // flipX=false → facing right → direction = +1
    const facing        = attacker.flipX ? -1 : 1;
    const dirToDefender = Math.sign(defender.x - attacker.x);

    return facing === dirToDefender;
  }

  /**
   * Returns true if `laser` overlaps `robot`'s bounding box.
   * Automatically excludes the robot that fired the laser.
   *
   * @param {Laser} laser
   * @param {Robot} robot
   * @returns {boolean}
   */
  static checkLaserHit(laser, robot) {
    if (!laser.active)        return false;
    if (laser.owner === robot) return false; // can't self-hit

    return Phaser.Geom.Intersects.RectangleToRectangle(
      laser.sprite.getBounds(),
      robot.getBounds(),
    );
  }

  /**
   * Applies damage to a robot after subtracting the robot's armor stat.
   * Minimum 1 damage always gets through.
   *
   * @param {Robot}  robot       - the target
   * @param {number} rawDamage   - base damage before mitigation
   * @param {string} [source]    - 'melee' | 'laser' (for future gear hooks)
   */
  static applyDamage(robot, rawDamage, source = 'laser') {
    const armor       = robot.stats.armor ?? 0;
    const finalDamage = Math.max(1, rawDamage - armor);
    robot.takeDamage(finalDamage);
  }
}
