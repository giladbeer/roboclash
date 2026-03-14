/**
 * Laser — A physics-enabled projectile fired by a Robot.
 *
 * Uses composition (wraps a Phaser physics image) rather than inheritance
 * so the class stays framework-agnostic and is easier to unit-test.
 *
 * Lifecycle:
 *   fire() → travels horizontally → destroyed on:
 *     • hitting a robot (GameScene/CombatSystem calls destroy())
 *     • leaving the world bounds (checked in update())
 *     • LIFETIME timeout (auto-scheduled on creation)
 */
export class Laser {
  static SPEED    = 620;  // px per second
  static LIFETIME = 2200; // ms before auto-despawn

  /**
   * @param {Phaser.Scene} scene
   * @param {number}  x
   * @param {number}  y
   * @param {number}  direction  +1 = right, -1 = left
   * @param {Robot}   owner      prevents self-damage
   * @param {number}  damage
   * @param {string}  textureKey e.g. 'laser1' or 'laser2'
   */
  constructor(scene, x, y, direction, owner, damage, textureKey) {
    this.scene     = scene;
    this.owner     = owner;
    this.damage    = damage;
    this.active    = true;

    // Physics image — gravity disabled so it travels in a straight line
    this.sprite = scene.physics.add.image(x, y, textureKey);
    this.sprite.body.allowGravity = false;
    this.sprite.setVelocityX(direction * Laser.SPEED);
    this.sprite.setFlipX(direction < 0);
    this.sprite.setDepth(5);

    // Auto-destroy after maximum lifetime
    this._timer = scene.time.delayedCall(Laser.LIFETIME, () => this.destroy());
  }

  /**
   * Called every frame by GameScene.
   * Cleans up lasers that leave the visible world.
   */
  update() {
    if (!this.active) return;

    const { x } = this.sprite;
    if (x < -60 || x > this.scene.scale.width + 60) {
      this.destroy();
    }
  }

  /**
   * Removes the laser from the scene.
   * Safe to call multiple times (guarded by `this.active`).
   */
  destroy() {
    if (!this.active) return;
    this.active = false;
    this._timer.remove(false);
    this.sprite.destroy();
  }
}
