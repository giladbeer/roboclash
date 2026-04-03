import Phaser from 'phaser';
import { Laser }   from './Laser';
import { Missile } from './Missile';
import type { RobotStats, GearDelta, IInputHandler } from '../types';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface RobotConfig {
  name:               string;
  laserTextureKey:    string;
  missileTextureKey:  string;
  inputHandler:       IInputHandler;
  lasers:             Laser[];
  missiles:           Missile[];
  stats?:             Partial<RobotStats>;
}

// ─── Base stats ──────────────────────────────────────────────────────────────

const BASE_STATS: RobotStats = {
  maxHealth:       100,
  speed:           230,
  jumpVelocity:   -600,
  meleeDamage:      12,
  laserDamage:      18,
  missileDamage:    35,
  meleeCooldown:   550,
  laserCooldown:   700,
  missileCooldown: 2000,
  armor:             0,
};

// ─── Class ───────────────────────────────────────────────────────────────────

export class Robot extends Phaser.Physics.Arcade.Sprite {
  readonly robotName:         string;
  readonly laserTextureKey:   string;
  readonly missileTextureKey: string;
  readonly inputHandler:      IInputHandler;
  readonly lasers:            Laser[];
  readonly missiles:          Missile[];

  stats:  RobotStats;
  health: number;
  isAlive: boolean = true;

  private _meleeCooldown:   number = 0;
  private _laserCooldown:   number = 0;
  private _missileCooldown: number = 0;
  private _meleeHitWindow:  number = 0;
  private _meleeHitDealt:   boolean = true;

  private _hpBarBg:   Phaser.GameObjects.Rectangle;
  private _hpBar:     Phaser.GameObjects.Rectangle;
  private _nameLabel: Phaser.GameObjects.Text;
  private _hpText:    Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, textureKey: string, config: RobotConfig) {
    super(scene, x, y, textureKey);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.robotName         = config.name;
    this.laserTextureKey   = config.laserTextureKey;
    this.missileTextureKey = config.missileTextureKey;
    this.inputHandler      = config.inputHandler;
    this.lasers            = config.lasers;
    this.missiles          = config.missiles;

    this.stats  = { ...BASE_STATS, ...(config.stats ?? {}) };
    this.health = this.stats.maxHealth;

    this.setCollideWorldBounds(true);
    this.setDepth(10);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(36, 64);
    body.setOffset(6, 8);

    // Build HUD — must be last so all fields are assigned
    this._hpBarBg   = null!; // assigned in _buildHUD
    this._hpBar     = null!;
    this._nameLabel = null!;
    this._hpText    = null!;
    this._buildHUD(scene, x, y);
  }

  // ─── Gear ──────────────────────────────────────────────────────────────────

  applyGear(gearItem: GearDelta): void {
    for (const [stat, delta] of Object.entries(gearItem) as [keyof RobotStats, number][]) {
      if (stat in this.stats) {
        this.stats[stat] += delta;
      }
    }
    this.health = Math.min(this.health, this.stats.maxHealth);
  }

  // ─── Combat API ────────────────────────────────────────────────────────────

  meleeAttack(): boolean {
    if (this._meleeCooldown > 0) return false;
    this._meleeCooldown  = this.stats.meleeCooldown;
    this._meleeHitWindow = 160;
    this._meleeHitDealt  = false;
    this._showMeleeEffect();
    return true;
  }

  shootMissile(): boolean {
    if (this._missileCooldown > 0) return false;
    this._missileCooldown = this.stats.missileCooldown;

    const direction = this.flipX ? -1 : 1;
    const muzzleX   = this.x + direction * 28;
    const muzzleY   = this.y - 6;

    this.missiles.push(new Missile(
      this.scene, muzzleX, muzzleY, direction,
      this, this.stats.missileDamage, this.missileTextureKey,
    ));

    this.setTint(0xff8800);
    this.scene.time.delayedCall(80, () => { if (this.isAlive) this.clearTint(); });
    return true;
  }

  shootLaser(): boolean {
    if (this._laserCooldown > 0) return false;
    this._laserCooldown = this.stats.laserCooldown;

    const direction = this.flipX ? -1 : 1;
    const muzzleX   = this.x + direction * 28;
    const muzzleY   = this.y - 8;

    this.lasers.push(new Laser(
      this.scene, muzzleX, muzzleY, direction,
      this, this.stats.laserDamage, this.laserTextureKey,
    ));

    this.setTint(0xffffff);
    this.scene.time.delayedCall(60, () => { if (this.isAlive) this.clearTint(); });
    return true;
  }

  takeDamage(amount: number): void {
    if (!this.isAlive) return;
    this.health = Math.max(0, this.health - amount);
    this.setTint(0xff3333);
    this.scene.time.delayedCall(120, () => { if (this.isAlive) this.clearTint(); });
    if (this.health <= 0) this._die();
  }

  isMeleeActive(): boolean {
    return this._meleeHitWindow > 0 && !this._meleeHitDealt;
  }

  consumeMeleeHit(): void {
    this._meleeHitDealt = true;
  }

  // ─── Per-frame update ──────────────────────────────────────────────────────

  update(delta: number): void {
    if (!this.isAlive) return;
    this._tickCooldowns(delta);
    this._processInput();
    this._updateHUD();
  }

  // ─── Private helpers ───────────────────────────────────────────────────────

  private _tickCooldowns(delta: number): void {
    this._meleeCooldown   = Math.max(0, this._meleeCooldown   - delta);
    this._laserCooldown   = Math.max(0, this._laserCooldown   - delta);
    this._missileCooldown = Math.max(0, this._missileCooldown - delta);
    this._meleeHitWindow  = Math.max(0, this._meleeHitWindow  - delta);
  }

  private _processInput(): void {
    const input = this.inputHandler.getState();
    if (!input) return;

    if (input.left) {
      this.setVelocityX(-this.stats.speed);
      this.setFlipX(true);
    } else if (input.right) {
      this.setVelocityX(this.stats.speed);
      this.setFlipX(false);
    } else {
      this.setVelocityX(0);
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (input.jump && body.blocked.down) {
      this.setVelocityY(this.stats.jumpVelocity);
    }

    if (input.melee)   this.meleeAttack();
    if (input.laser)   this.shootLaser();
    if (input.missile) this.shootMissile();
  }

  private _updateHUD(): void {
    const ratio = this.health / this.stats.maxHealth;

    this._hpBarBg.setPosition(this.x - 30, this.y - 52);
    this._hpBar.setPosition(this.x - 30, this.y - 52);
    this._hpBar.setSize(ratio * 60, 8);

    const colour = ratio > 0.5 ? 0x00ff55
                 : ratio > 0.25 ? 0xffaa00
                 : 0xff2222;
    this._hpBar.setFillStyle(colour);

    this._nameLabel.setPosition(this.x, this.y - 64);
    this._hpText.setPosition(this.x + 33, this.y - 52);
    this._hpText.setText(`${Math.ceil(this.health)}/${this.stats.maxHealth}`);
  }

  private _showMeleeEffect(): void {
    const direction = this.flipX ? -1 : 1;
    const ex = this.x + direction * 40;
    const ey = this.y - 10;

    const g = this.scene.add.graphics().setDepth(15);
    g.lineStyle(3, 0xffcc00, 1);
    g.lineBetween(ex - 14, ey - 18, ex + 14, ey + 18);
    g.lineBetween(ex + 14, ey - 18, ex - 14, ey + 18);

    this.scene.tweens.add({
      targets: g, alpha: 0, duration: 180,
      onComplete: () => g.destroy(),
    });
  }

  private _die(): void {
    this.isAlive = false;
    this.setVelocity(0, 0);
    this.setAlpha(0.35);
    this.setTint(0x666666);
    this._hpBar.setFillStyle(0x444444);
    this.emit('died', this);
  }

  private _buildHUD(scene: Phaser.Scene, x: number, y: number): void {
    this._hpBarBg = scene.add
      .rectangle(x - 30, y - 52, 60, 8, 0x550000)
      .setOrigin(0, 0.5).setDepth(12);

    this._hpBar = scene.add
      .rectangle(x - 30, y - 52, 60, 8, 0x00ff55)
      .setOrigin(0, 0.5).setDepth(13);

    this._nameLabel = scene.add
      .text(x, y - 64, this.robotName, {
        fontSize: '12px', color: '#ccddff', fontFamily: 'monospace',
      })
      .setOrigin(0.5, 1).setDepth(14);

    this._hpText = scene.add
      .text(x + 33, y - 52, '', {
        fontSize: '9px', fontFamily: 'monospace', color: '#778899',
      })
      .setOrigin(0, 0.5).setDepth(14);
  }

  override destroy(fromScene?: boolean): void {
    this._hpBarBg.destroy();
    this._hpBar.destroy();
    this._nameLabel.destroy();
    this._hpText.destroy();
    super.destroy(fromScene);
  }
}
