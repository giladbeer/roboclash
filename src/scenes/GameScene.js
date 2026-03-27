/**
 * GameScene — The main gameplay scene.
 *
 * Responsibilities:
 *   • Build the arena (background, ground platform, UI chrome)
 *   • Spawn both robots with their input handlers
 *   • Tick all active lasers
 *   • Run CombatSystem checks each frame (melee + laser hits)
 *   • Detect win / draw condition and show the end screen
 *
 * Scene flow:
 *   BootScene → GameScene (restarted via SPACE after game over)
 */

import { Robot }          from '../entities/Robot.js';
import { InputHandler }   from '../systems/InputHandler.js';
import { AIInputHandler } from '../systems/AIInputHandler.js';
import { CombatSystem }   from '../systems/CombatSystem.js';

// ─── Arena constants ─────────────────────────────────────────────────────────
const ARENA_W      = 960;
const ARENA_H      = 540;
const GROUND_Y     = 520; // centre-y of the 40px-tall ground tile
const GROUND_TOP   = GROUND_Y - 20; // top edge of the ground

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  // ─── Lifecycle ──────────────────────────────────────────────────────────

  create(data) {
    this._mode      = data?.mode ?? '2p';
    this._p1Skill   = data?.p1Skill ?? {};
    this._p2Skill   = data?.p2Skill ?? {};
    this._aiHandler = null;
    this._gameOver  = false;
    this._lasers    = [];  // shared pool — robots push in, GameScene ticks/culls
    this._missiles  = [];

    this._buildArena();
    this._spawnPlayers();
    this._buildControlsHint();
  }

  update(time, delta) {
    if (this._gameOver) return;

    if (this._aiHandler) this._aiHandler.tick(delta);
    this._robot1.update(delta);
    this._robot2.update(delta);

    this._tickLasers();
    this._tickMissiles(delta);
    this._checkCombat();
    this._checkWinCondition();
  }

  // ─── Arena ──────────────────────────────────────────────────────────────

  _buildArena() {
    // Starfield-style background dots
    const bg = this.add.graphics().setDepth(0);
    bg.fillStyle(0x0d0d1a);
    bg.fillRect(0, 0, ARENA_W, ARENA_H);

    // Sparse grid overlay for depth
    const grid = this.add.graphics().setDepth(1);
    grid.lineStyle(1, 0x1a2233, 0.6);
    for (let x = 0; x < ARENA_W; x += 80) grid.lineBetween(x, 0, x, ARENA_H);
    for (let y = 0; y < ARENA_H; y += 80) grid.lineBetween(0, y, ARENA_W, y);

    // A few decorative "circuit" horizontal bands
    const deco = this.add.graphics().setDepth(1);
    deco.lineStyle(1, 0x334466, 0.9);
    [160, 320, 400].forEach(yy => deco.lineBetween(0, yy, ARENA_W, yy));

    // Ground — static physics body so robots land on it
    this._ground = this.physics.add.staticImage(ARENA_W / 2, GROUND_Y, 'ground');
    this._ground.setDisplaySize(ARENA_W, 40);
    this._ground.refreshBody();
    this._ground.setDepth(8);

    // Left/right wall markers (visual only — world bounds handle collision)
    const walls = this.add.graphics().setDepth(8);
    walls.lineStyle(2, 0x33aacc, 0.5);
    walls.lineBetween(2, 0, 2, ARENA_H);
    walls.lineBetween(ARENA_W - 2, 0, ARENA_W - 2, ARENA_H);

    // Constrain physics to canvas edges
    this.physics.world.setBounds(0, 0, ARENA_W, ARENA_H);
  }

  // ─── Player setup ────────────────────────────────────────────────────────

  _spawnPlayers() {
    // ── Player 1: WASD + F/G ────────────────────────────────────────────
    const input1 = new InputHandler(this, {
      left:    'A',
      right:   'D',
      jump:    'W',
      melee:   'F',
      laser:   'G',
      missile: 'H',
    });

    // ── Player 2 input: human or AI ──────────────────────────────────────
    let input2;
    if (this._mode === '1p') {
      this._aiHandler = new AIInputHandler();
      input2 = this._aiHandler;
    } else {
      input2 = new InputHandler(this, {
        left:    'LEFT',
        right:   'RIGHT',
        jump:    'UP',
        melee:   'K',
        laser:   'L',
        missile: 'M',
      });
    }

    // Spawn robots on opposite sides of the arena, above the ground
    const spawnY = GROUND_TOP - 40; // 40px above ground top → they land cleanly

    this._robot1 = new Robot(this, 180, spawnY, 'robot1', {
      name:               'P1',
      laserTextureKey:    'laser1',
      missileTextureKey:  'missile1',
      inputHandler:       input1,
      lasers:             this._lasers,
      missiles:           this._missiles,
    });

    this._robot2 = new Robot(this, ARENA_W - 180, spawnY, 'robot2', {
      name:               this._mode === '1p' ? 'CPU' : 'P2',
      laserTextureKey:    'laser2',
      missileTextureKey:  'missile2',
      inputHandler:       input2,
      lasers:             this._lasers,
      missiles:           this._missiles,
    });

    // Give the AI its robot references now that both exist
    if (this._aiHandler) {
      this._aiHandler.setContext(this._robot2, this._robot1);
    }

    // P2 starts facing left (toward P1)
    this._robot2.setFlipX(true);

    // Apply chosen skills and reset HP to the (possibly modified) max
    this._robot1.applyGear(this._p1Skill);
    this._robot1.health = this._robot1.stats.maxHealth;
    this._robot2.applyGear(this._p2Skill);
    this._robot2.health = this._robot2.stats.maxHealth;

    // Ground colliders — robots stand on the ground tile
    this.physics.add.collider(this._robot1, this._ground);
    this.physics.add.collider(this._robot2, this._ground);
  }

  // ─── Laser lifecycle ─────────────────────────────────────────────────────

  /** Tick all active lasers; prune destroyed ones from the array. */
  _tickLasers() {
    for (let i = this._lasers.length - 1; i >= 0; i--) {
      const laser = this._lasers[i];
      laser.update();
      if (!laser.active) {
        this._lasers.splice(i, 1);
      }
    }
  }

  /** Tick all active missiles (with delta for acceleration); prune destroyed ones. */
  _tickMissiles(delta) {
    for (let i = this._missiles.length - 1; i >= 0; i--) {
      const missile = this._missiles[i];
      missile.update(delta);
      if (!missile.active) {
        this._missiles.splice(i, 1);
      }
    }
  }

  // ─── Combat ──────────────────────────────────────────────────────────────

  _checkCombat() {
    const r1 = this._robot1;
    const r2 = this._robot2;

    // ── Melee ────────────────────────────────────────────────────────────
    // Each robot checks if its active swing hits the other
    for (const [attacker, defender] of [[r1, r2], [r2, r1]]) {
      if (!attacker.isAlive || !defender.isAlive) continue;
      if (!attacker.isMeleeActive())               continue;

      if (CombatSystem.checkMeleeHit(attacker, defender)) {
        CombatSystem.applyDamage(defender, attacker.stats.meleeDamage, 'melee');
        attacker.consumeMeleeHit(); // prevent multi-hit this swing
      }
    }

    // ── Lasers ───────────────────────────────────────────────────────────
    const robots = [r1, r2];
    for (const laser of this._lasers) {
      for (const robot of robots) {
        if (!robot.isAlive) continue;
        if (CombatSystem.checkLaserHit(laser, robot)) {
          CombatSystem.applyDamage(robot, laser.damage, 'laser');
          laser.destroy(); // one laser, one hit
          break;
        }
      }
    }

    // ── Missiles ─────────────────────────────────────────────────────────
    for (const missile of this._missiles) {
      for (const robot of robots) {
        if (!robot.isAlive) continue;
        if (CombatSystem.checkLaserHit(missile, robot)) {
          CombatSystem.applyDamage(robot, missile.damage, 'missile');
          missile.destroy(); // triggers explosion effect
          break;
        }
      }
    }
  }

  // ─── Win condition ───────────────────────────────────────────────────────

  _checkWinCondition() {
    const r1Dead = !this._robot1.isAlive;
    const r2Dead = !this._robot2.isAlive;

    if (!r1Dead && !r2Dead) return; // still fighting

    this._gameOver = true;

    if (r1Dead && r2Dead) {
      this._showEndScreen(null);            // simultaneous KO = draw
    } else if (r2Dead) {
      this._showEndScreen(this._robot1);    // P1 wins
    } else {
      this._showEndScreen(this._robot2);    // P2 wins
    }
  }

  // ─── End screen ──────────────────────────────────────────────────────────

  _showEndScreen(winner) {
    // Semi-transparent overlay
    this.add.rectangle(ARENA_W / 2, ARENA_H / 2, ARENA_W, ARENA_H, 0x000000, 0.65)
      .setDepth(20);

    // Win/draw headline
    const headline = winner
      ? `${winner.robotName}  WINS!`
      : 'DRAW!';

    this.add.text(ARENA_W / 2, ARENA_H / 2 - 70, headline, {
      fontSize:        '54px',
      color:           winner ? '#ffdd00' : '#aaddff',
      fontFamily:      'monospace',
      fontStyle:       'bold',
      stroke:          '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(21);

    // Sub-text
    const sub = winner
      ? `${winner.robotName} robot is victorious`
      : 'Both robots destroyed simultaneously';

    this.add.text(ARENA_W / 2, ARENA_H / 2, sub, {
      fontSize:   '20px',
      color:      '#cccccc',
      fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(21);

    const promptStyle = { fontSize: '17px', color: '#88bbff', fontFamily: 'monospace' };

    // Blinking "play again" prompt
    const restartPrompt = this.add.text(
      ARENA_W / 2, ARENA_H / 2 + 72,
      '[ SPACE  —  Play  Again ]',
      promptStyle,
    ).setOrigin(0.5).setDepth(21);

    this.tweens.add({
      targets: restartPrompt, alpha: 0.15, duration: 550, yoyo: true, repeat: -1,
    });

    // Menu prompt
    this.add.text(
      ARENA_W / 2, ARENA_H / 2 + 104,
      '[ ESC  —  Main  Menu ]',
      { ...promptStyle, color: '#557799' },
    ).setOrigin(0.5).setDepth(21);

    // SPACE → restart same mode with same skills
    this.input.keyboard.once('keydown-SPACE', () => {
      this.scene.start('GameScene', {
        mode:     this._mode,
        p1Skill:  this._p1Skill,
        p2Skill:  this._p2Skill,
      });
    });

    // ESC → back to menu
    this.input.keyboard.once('keydown-ESC', () => {
      this.scene.start('MenuScene');
    });
  }

  // ─── Controls hint ───────────────────────────────────────────────────────

  _buildControlsHint() {
    const style = { fontSize: '11px', color: '#445566', fontFamily: 'monospace' };

    this.add.text(8, 8,
      'P1 ▸  A/D move  •  W jump  •  F melee  •  G laser  •  H missile',
      style).setDepth(18);

    const p2hint = this._mode === '1p'
      ? 'CPU  ▸  AI  controlled'
      : 'P2 ▸  ←/→ move  •  ↑ jump  •  K melee  •  L laser  •  M missile';

    this.add.text(ARENA_W - 8, 8, p2hint,
      { ...style, align: 'right' }).setOrigin(1, 0).setDepth(18);
  }
}
