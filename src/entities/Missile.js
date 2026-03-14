/**
 * Missile — A slow-launching, accelerating projectile fired by a Robot.
 *
 * Unlike Laser (constant speed), a missile starts sluggish and builds up
 * to full speed over ~1 second, making it dodgeable at close range but
 * dangerous at mid-range. On any destroy (hit, timeout, out-of-bounds)
 * a brief explosion circle is rendered.
 *
 * Lifecycle:
 *   fire() → accelerates horizontally → destroyed on:
 *     • hitting a robot (GameScene/CombatSystem calls destroy())
 *     • leaving the world bounds (checked in update())
 *     • LIFETIME timeout (auto-scheduled on creation)
 */
export class Missile {
  static SPEED_INITIAL = 160;   // px/s at launch (sluggish, dodgeable)
  static SPEED_MAX     = 560;   // px/s top speed
  static ACCEL         = 620;   // px/s² acceleration
  static LIFETIME      = 3500;  // ms before auto-despawn

  /**
   * @param {Phaser.Scene} scene
   * @param {number}  x
   * @param {number}  y
   * @param {number}  direction  +1 = right, -1 = left
   * @param {Robot}   owner      prevents self-damage
   * @param {number}  damage
   * @param {string}  textureKey e.g. 'missile1' or 'missile2'
   */
  constructor(scene, x, y, direction, owner, damage, textureKey) {
    this.scene      = scene;
    this.owner      = owner;
    this.damage     = damage;
    this.active     = true;
    this._direction = direction;
    this._speed     = Missile.SPEED_INITIAL;

    this.sprite = scene.physics.add.image(x, y, textureKey);
    this.sprite.body.allowGravity = false;
    this.sprite.setVelocityX(direction * this._speed);
    this.sprite.setFlipX(direction < 0);
    this.sprite.setDepth(5);

    this._timer = scene.time.delayedCall(Missile.LIFETIME, () => this.destroy());
  }

  /**
   * Called every frame by GameScene.
   * Accelerates the missile and culls it when out of bounds.
   * @param {number} delta - ms elapsed since last frame
   */
  update(delta) {
    if (!this.active) return;

    this._speed = Math.min(
      Missile.SPEED_MAX,
      this._speed + Missile.ACCEL * (delta / 1000),
    );
    this.sprite.setVelocityX(this._direction * this._speed);

    const { x } = this.sprite;
    if (x < -80 || x > this.scene.scale.width + 80) {
      this.destroy();
    }
  }

  /**
   * Removes the missile and plays an explosion effect.
   * Safe to call multiple times (guarded by `this.active`).
   */
  destroy() {
    if (!this.active) return;
    this.active = false;
    this._timer.remove(false);
    this._showExplosion();
    this.sprite.destroy();
  }

  /** Expanding circle burst — fades out over ~280 ms. */
  _showExplosion() {
    const { x, y } = this.sprite;

    const outer = this.scene.add.circle(x, y, 20, 0xff4400).setDepth(15);
    const mid   = this.scene.add.circle(x, y, 12, 0xff9900).setDepth(16);
    const inner = this.scene.add.circle(x, y,  5, 0xffffff).setDepth(17);

    this.scene.tweens.add({
      targets:  [outer, mid, inner],
      alpha:    0,
      scaleX:   2.8,
      scaleY:   2.8,
      duration: 280,
      ease:     'Power2',
      onComplete: () => { outer.destroy(); mid.destroy(); inner.destroy(); },
    });
  }
}
