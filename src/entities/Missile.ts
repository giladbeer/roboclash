import type Phaser from 'phaser';
import type { Projectile } from '../types';

export class Missile implements Projectile {
  static readonly SPEED_INITIAL = 160;   // px/s at launch
  static readonly SPEED_MAX     = 560;   // px/s top speed
  static readonly ACCEL         = 620;   // px/s² acceleration
  static readonly LIFETIME      = 3500;  // ms before auto-despawn

  readonly owner:  Phaser.Physics.Arcade.Sprite;
  readonly damage: number;
  readonly sprite: Phaser.Physics.Arcade.Image;

  active: boolean = true;

  private readonly _scene:     Phaser.Scene;
  private readonly _timer:     Phaser.Time.TimerEvent;
  private readonly _direction: number;
  private _speed: number;

  constructor(
    scene:      Phaser.Scene,
    x:          number,
    y:          number,
    direction:  number,
    owner:      Phaser.Physics.Arcade.Sprite,
    damage:     number,
    textureKey: string,
  ) {
    this._scene     = scene;
    this.owner      = owner;
    this.damage     = damage;
    this._direction = direction;
    this._speed     = Missile.SPEED_INITIAL;

    this.sprite = scene.physics.add.image(x, y, textureKey);
    (this.sprite.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    this.sprite.setVelocityX(direction * this._speed);
    this.sprite.setFlipX(direction < 0);
    this.sprite.setDepth(5);

    this._timer = scene.time.delayedCall(Missile.LIFETIME, () => this.destroy());
  }

  update(delta: number): void {
    if (!this.active) return;

    this._speed = Math.min(
      Missile.SPEED_MAX,
      this._speed + Missile.ACCEL * (delta / 1000),
    );
    this.sprite.setVelocityX(this._direction * this._speed);

    const { x } = this.sprite;
    if (x < -80 || x > this._scene.scale.width + 80) {
      this.destroy();
    }
  }

  destroy(): void {
    if (!this.active) return;
    this.active = false;
    this._timer.remove(false);
    this._showExplosion();
    this.sprite.destroy();
  }

  private _showExplosion(): void {
    const { x, y } = this.sprite;

    const outer = this._scene.add.circle(x, y, 20, 0xff4400).setDepth(15);
    const mid   = this._scene.add.circle(x, y, 12, 0xff9900).setDepth(16);
    const inner = this._scene.add.circle(x, y,  5, 0xffffff).setDepth(17);

    this._scene.tweens.add({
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
