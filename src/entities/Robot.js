/**
 * Robot — The player-controlled entity.
 *
 * Extends Phaser.Physics.Arcade.Sprite for built-in gravity + collisions.
 *
 * ┌─ Architecture notes ──────────────────────────────────────────────────┐
 * │ stats        — all combat numbers live in one object so gear items     │
 * │                can be layered on with applyGear() without touching     │
 * │                any game logic.                                         │
 * │                                                                        │
 * │ inputHandler — injected dependency. Swap for NetworkInputHandler to    │
 * │                support online multiplayer without changing this class. │
 * │                                                                        │
 * │ lasers       — shared array managed by GameScene. Robot pushes new     │
 * │                Laser instances onto it; GameScene ticks & culls them.  │
 * └───────────────────────────────────────────────────────────────────────┘
 */

import { Laser }   from './Laser.js';
import { Missile } from './Missile.js';

// ─── Base stats ────────────────────────────────────────────────────────────

/**
 * Default stats every robot starts with before gear is applied.
 *
 * Gear system: gear items are plain objects with matching keys, e.g.:
 *   { name: 'Heavy Armor', armor: 15, speed: -30 }
 * applyGear() adds the values to the live stats object.
 */
const BASE_STATS = {
  maxHealth:      100,
  speed:          230,        // horizontal px/s
  jumpVelocity:  -600,        // negative = upward
  meleeDamage:    12,
  laserDamage:    18,
  missileDamage:  35,
  meleeCooldown:  550,        // ms between melee swings
  laserCooldown:  700,        // ms between laser shots
  missileCooldown: 2000,      // ms between missile launches
  armor:            0,        // flat damage reduction (future gear modifier)
};

// ─── Class ─────────────────────────────────────────────────────────────────

export class Robot extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene}   scene
   * @param {number}         x
   * @param {number}         y
   * @param {string}         textureKey   - preloaded texture (e.g. 'robot1')
   * @param {Object}         config
   * @param {string}         config.name
   * @param {string}         config.laserTextureKey  - which laser sprite to use
   * @param {InputHandler}   config.inputHandler
   * @param {Laser[]}        config.lasers            - shared laser pool
   * @param {Object}         [config.stats]           - optional stat overrides
   */
  constructor(scene, x, y, textureKey, config) {
    super(scene, x, y, textureKey);

    // Register with Phaser's display list + physics world
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // ── Identity ────────────────────────────────────────────────────────
    this.robotName          = config.name;
    this.laserTextureKey    = config.laserTextureKey;
    this.missileTextureKey  = config.missileTextureKey;
    this.inputHandler       = config.inputHandler;
    this.lasers             = config.lasers;
    this.missiles           = config.missiles;

    // ── Stats (base + optional gear overrides at spawn) ─────────────────
    this.stats  = { ...BASE_STATS, ...(config.stats ?? {}) };
    this.health = this.stats.maxHealth;

    // ── Runtime state ───────────────────────────────────────────────────
    this.isAlive             = true;
    this._meleeCooldown      = 0;   // remaining ms on cooldown
    this._laserCooldown      = 0;
    this._missileCooldown    = 0;
    this._meleeHitWindow     = 0;   // ms the current swing can still connect
    this._meleeHitDealt      = true; // prevents multi-hit in one swing

    // ── Physics setup ───────────────────────────────────────────────────
    this.setCollideWorldBounds(true);
    this.setDepth(10);
    // Slightly tighter hitbox than the 48×72 texture
    this.body.setSize(36, 64);
    this.body.setOffset(6, 8);

    // ── UI elements (created once, repositioned every frame) ────────────
    this._buildHUD(scene, x, y);
  }

  // ─── Gear system ─────────────────────────────────────────────────────────

  /**
   * Applies a gear item's stat bonuses/penalties to this robot.
   *
   * Example gear items (future feature):
   *   { name: 'Laser Cannon MkII', laserDamage: 10, laserCooldown: -100 }
   *   { name: 'Booster Jets',      speed: 60,  jumpVelocity: -80 }
   *   { name: 'Titanium Plating',  armor: 20,  speed: -25 }
   *
   * @param {Object} gearItem
   */
  applyGear(gearItem) {
    for (const [stat, delta] of Object.entries(gearItem)) {
      if (stat === 'name') continue;
      if (stat in this.stats) {
        this.stats[stat] += delta;
      }
    }
    // Cap current health if maxHealth was reduced
    this.health = Math.min(this.health, this.stats.maxHealth);
  }

  // ─── Combat API (called by GameScene / CombatSystem) ─────────────────────

  /**
   * Initiates a melee attack if off cooldown.
   * @returns {boolean} true if the attack actually fired
   */
  meleeAttack() {
    if (this._meleeCooldown > 0) return false;

    this._meleeCooldown  = this.stats.meleeCooldown;
    this._meleeHitWindow = 160;   // 160 ms swing window
    this._meleeHitDealt  = false; // reset so this swing can deal damage once

    this._showMeleeEffect();
    return true;
  }

  /**
   * Launches a missile if off cooldown.
   * Missiles start slow and accelerate, dealing heavy damage on hit.
   * @returns {boolean} true if a missile was spawned
   */
  shootMissile() {
    if (this._missileCooldown > 0) return false;

    this._missileCooldown = this.stats.missileCooldown;

    const direction = this.flipX ? -1 : 1;
    const muzzleX   = this.x + direction * 28;
    const muzzleY   = this.y - 6;

    const missile = new Missile(
      this.scene,
      muzzleX, muzzleY,
      direction,
      this,
      this.stats.missileDamage,
      this.missileTextureKey,
    );
    this.missiles.push(missile);

    // Orange launch-flash tint
    this.setTint(0xff8800);
    this.scene.time.delayedCall(80, () => { if (this.isAlive) this.clearTint(); });

    return true;
  }

  /**
   * Fires a laser if off cooldown.
   * @returns {boolean} true if a laser was spawned
   */
  shootLaser() {
    if (this._laserCooldown > 0) return false;

    this._laserCooldown = this.stats.laserCooldown;

    const direction = this.flipX ? -1 : 1;
    const muzzleX   = this.x + direction * 28;
    const muzzleY   = this.y - 8;

    const laser = new Laser(
      this.scene,
      muzzleX, muzzleY,
      direction,
      this,
      this.stats.laserDamage,
      this.laserTextureKey,
    );
    this.lasers.push(laser);

    // Muzzle-flash tint
    this.setTint(0xffffff);
    this.scene.time.delayedCall(60, () => { if (this.isAlive) this.clearTint(); });

    return true;
  }

  /**
   * Receives damage. Triggers death if health reaches 0.
   * @param {number} amount - final (post-armor) damage
   */
  takeDamage(amount) {
    if (!this.isAlive) return;

    this.health = Math.max(0, this.health - amount);

    // Hit-flash: tint red briefly
    this.setTint(0xff3333);
    this.scene.time.delayedCall(120, () => { if (this.isAlive) this.clearTint(); });

    if (this.health <= 0) {
      this._die();
    }
  }

  /**
   * True while the current melee swing is active AND hasn't hit yet.
   * CombatSystem reads this to decide whether to test for a hit.
   */
  isMeleeActive() {
    return this._meleeHitWindow > 0 && !this._meleeHitDealt;
  }

  /**
   * Called by GameScene after a melee hit lands — prevents multi-hit.
   */
  consumeMeleeHit() {
    this._meleeHitDealt = true;
  }

  // ─── Per-frame update ─────────────────────────────────────────────────────

  /**
   * Main update — called every frame by GameScene.
   * @param {number} delta - ms elapsed since last frame
   */
  update(delta) {
    if (!this.isAlive) return;

    this._tickCooldowns(delta);
    this._processInput();
    this._updateHUD();
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  _tickCooldowns(delta) {
    this._meleeCooldown   = Math.max(0, this._meleeCooldown   - delta);
    this._laserCooldown   = Math.max(0, this._laserCooldown   - delta);
    this._missileCooldown = Math.max(0, this._missileCooldown - delta);
    this._meleeHitWindow  = Math.max(0, this._meleeHitWindow  - delta);
  }

  _processInput() {
    const input = this.inputHandler.getState();

    // Horizontal movement — zero velocity when no key held (no slide)
    if (input.left) {
      this.setVelocityX(-this.stats.speed);
      this.setFlipX(true);
    } else if (input.right) {
      this.setVelocityX(this.stats.speed);
      this.setFlipX(false);
    } else {
      this.setVelocityX(0);
    }

    // Jump — only when standing on solid ground
    if (input.jump && this.body.blocked.down) {
      this.setVelocityY(this.stats.jumpVelocity);
    }

    // Attacks
    if (input.melee)   this.meleeAttack();
    if (input.laser)   this.shootLaser();
    if (input.missile) this.shootMissile();
  }

  /** Position HUD elements above the robot sprite each frame. */
  _updateHUD() {
    const ratio = this.health / this.stats.maxHealth;

    this._hpBarBg.setPosition(this.x - 30, this.y - 52);
    this._hpBar.setPosition(this.x - 30, this.y - 52);
    this._hpBar.setSize(ratio * 60, 8);

    // Colour shifts from green → orange → red as health drops
    const colour = ratio > 0.5 ? 0x00ff55
                 : ratio > 0.25 ? 0xffaa00
                 : 0xff2222;
    this._hpBar.setFillStyle(colour);

    this._nameLabel.setPosition(this.x, this.y - 64);

    this._hpText.setPosition(this.x + 33, this.y - 52);
    this._hpText.setText(`${Math.ceil(this.health)}/${this.stats.maxHealth}`);
  }

  /** Shows a brief slash graphic on the attack side of the robot. */
  _showMeleeEffect() {
    const direction = this.flipX ? -1 : 1;
    const ex = this.x + direction * 40;
    const ey = this.y - 10;

    const g = this.scene.add.graphics().setDepth(15);
    g.lineStyle(3, 0xffcc00, 1);

    // Two diagonal lines forming an X-shaped slash
    g.lineBetween(ex - 14, ey - 18, ex + 14, ey + 18);
    g.lineBetween(ex + 14, ey - 18, ex - 14, ey + 18);

    // Fade & destroy
    this.scene.tweens.add({
      targets: g,
      alpha: 0,
      duration: 180,
      onComplete: () => g.destroy(),
    });
  }

  /** Handles robot death: stops movement, dims sprite, emits event. */
  _die() {
    this.isAlive = false;
    this.setVelocity(0, 0);
    this.setAlpha(0.35);
    this.setTint(0x666666);
    this._hpBar.setFillStyle(0x444444);
    this.emit('died', this);
  }

  /** Builds the name label + health bar graphics objects. */
  _buildHUD(scene, x, y) {
    // HP bar background (dark red, full width)
    this._hpBarBg = scene.add
      .rectangle(x - 30, y - 52, 60, 8, 0x550000)
      .setOrigin(0, 0.5)
      .setDepth(12);

    // HP bar foreground (shrinks left-to-right as health drops)
    this._hpBar = scene.add
      .rectangle(x - 30, y - 52, 60, 8, 0x00ff55)
      .setOrigin(0, 0.5)
      .setDepth(13);

    // Name label above the HP bar
    this._nameLabel = scene.add
      .text(x, y - 64, this.robotName, {
        fontSize: '12px',
        color: '#ccddff',
        fontFamily: 'monospace',
      })
      .setOrigin(0.5, 1)
      .setDepth(14);

    // Numeric HP readout to the right of the bar (e.g. "70/100")
    this._hpText = scene.add
      .text(x + 33, y - 52, '', {
        fontSize: '9px',
        fontFamily: 'monospace',
        color: '#778899',
      })
      .setOrigin(0, 0.5)
      .setDepth(14);
  }

  /** Clean up HUD objects when the scene restarts. */
  destroy(fromScene) {
    this._hpBarBg.destroy();
    this._hpBar.destroy();
    this._nameLabel.destroy();
    this._hpText.destroy();
    super.destroy(fromScene);
  }
}
