import type Phaser from 'phaser';
import type { Projectile } from '../types';

export class Laser implements Projectile {
  static readonly SPEED    = 620;  // px per second
  static readonly LIFETIME = 2200; // ms before auto-despawn

  readonly owner:  Phaser.Physics.Arcade.Sprite;
  readonly damage: number;
  readonly sprite: Phaser.Physics.Arcade.Image;

  active: boolean = true;

  private readonly _scene: Phaser.Scene;
  private readonly _timer: Phaser.Time.TimerEvent;

  constructor(
    scene:      Phaser.Scene,
    x:          number,
    y:          number,
    direction:  number,
    owner:      Phaser.Physics.Arcade.Sprite,
    damage:     number,
    textureKey: string,
  ) {
    this._scene = scene;
    this.owner  = owner;
    this.damage = damage;

    this.sprite = scene.physics.add.image(x, y, textureKey);
    (this.sprite.body as Phaser.Physics.Arcade.Body).allowGravity = false;
    this.sprite.setVelocityX(direction * Laser.SPEED);
    this.sprite.setFlipX(direction < 0);
    this.sprite.setDepth(5);

    this._timer = scene.time.delayedCall(Laser.LIFETIME, () => this.destroy());
  }

  update(): void {
    if (!this.active) return;
    const { x } = this.sprite;
    if (x < -60 || x > this._scene.scale.width + 60) {
      this.destroy();
    }
  }

  destroy(): void {
    if (!this.active) return;
    this.active = false;
    this._timer.remove(false);
    this.sprite.destroy();
  }
}
