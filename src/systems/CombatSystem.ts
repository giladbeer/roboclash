import Phaser from 'phaser';
import type { Robot } from '../entities/Robot';
import type { Projectile } from '../types';

export class CombatSystem {
  static readonly MELEE_RANGE = 85;

  static checkMeleeHit(attacker: Robot, defender: Robot): boolean {
    const dist = Math.abs(attacker.x - defender.x);
    if (dist > CombatSystem.MELEE_RANGE) return false;

    const facing        = attacker.flipX ? -1 : 1;
    const dirToDefender = Math.sign(defender.x - attacker.x);
    return facing === dirToDefender;
  }

  static checkProjectileHit(projectile: Projectile, robot: Robot): boolean {
    if (!projectile.active)          return false;
    if (projectile.owner === robot)  return false;

    return Phaser.Geom.Intersects.RectangleToRectangle(
      projectile.sprite.getBounds(),
      robot.getBounds(),
    );
  }

  static applyDamage(robot: Robot, rawDamage: number, _source: string = 'laser'): void {
    const armor       = robot.stats.armor ?? 0;
    const finalDamage = Math.max(1, rawDamage - armor);
    robot.takeDamage(finalDamage);
  }
}
