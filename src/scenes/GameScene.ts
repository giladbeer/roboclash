import Phaser from 'phaser';
import { Robot }          from '../entities/Robot';
import { Laser }          from '../entities/Laser';
import { Missile }        from '../entities/Missile';
import { InputHandler }   from '../systems/InputHandler';
import { AIInputHandler } from '../systems/AIInputHandler';
import { CombatSystem }   from '../systems/CombatSystem';
import type { GameSceneData, GearDelta } from '../types';

const ARENA_W    = 960;
const ARENA_H    = 540;
const GROUND_Y   = 520;
const GROUND_TOP = GROUND_Y - 20;

export class GameScene extends Phaser.Scene {
  private _mode:      '1p' | '2p' = '2p';
  private _p1Skill:   GearDelta   = {};
  private _p2Skill:   GearDelta   = {};
  private _p1Item:    GearDelta | null = null;
  private _p2Item:    GearDelta | null = null;

  private _aiHandler: AIInputHandler | null = null;
  private _gameOver:  boolean = false;
  private _lasers:    Laser[]   = [];
  private _missiles:  Missile[] = [];

  private _robot1!: Robot;
  private _robot2!: Robot;
  private _ground!: Phaser.Types.Physics.Arcade.ImageWithStaticBody;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(data: GameSceneData): void {
    this._mode    = data?.mode    ?? '2p';
    this._p1Skill = data?.p1Skill ?? {};
    this._p2Skill = data?.p2Skill ?? {};
    this._p1Item  = data?.p1Item  ?? null;
    this._p2Item  = data?.p2Item  ?? null;

    this._aiHandler = null;
    this._gameOver  = false;
    this._lasers    = [];
    this._missiles  = [];

    this._buildArena();
    this._spawnPlayers();
    this._buildControlsHint();
  }

  update(_time: number, delta: number): void {
    if (this._gameOver) return;

    if (this._aiHandler) this._aiHandler.tick(delta);
    this._robot1.update(delta);
    this._robot2.update(delta);

    this._tickLasers();
    this._tickMissiles(delta);
    this._checkCombat();
    this._checkWinCondition();
  }

  // ─── Arena ─────────────────────────────────────────────────────────────────

  private _buildArena(): void {
    const bg = this.add.graphics().setDepth(0);
    bg.fillStyle(0x0d0d1a);
    bg.fillRect(0, 0, ARENA_W, ARENA_H);

    const grid = this.add.graphics().setDepth(1);
    grid.lineStyle(1, 0x1a2233, 0.6);
    for (let x = 0; x < ARENA_W; x += 80) grid.lineBetween(x, 0, x, ARENA_H);
    for (let y = 0; y < ARENA_H; y += 80) grid.lineBetween(0, y, ARENA_W, y);

    const deco = this.add.graphics().setDepth(1);
    deco.lineStyle(1, 0x334466, 0.9);
    [160, 320, 400].forEach(yy => deco.lineBetween(0, yy, ARENA_W, yy));

    this._ground = this.physics.add.staticImage(ARENA_W / 2, GROUND_Y, 'ground');
    this._ground.setDisplaySize(ARENA_W, 40);
    this._ground.refreshBody();
    this._ground.setDepth(8);

    const walls = this.add.graphics().setDepth(8);
    walls.lineStyle(2, 0x33aacc, 0.5);
    walls.lineBetween(2, 0, 2, ARENA_H);
    walls.lineBetween(ARENA_W - 2, 0, ARENA_W - 2, ARENA_H);

    this.physics.world.setBounds(0, 0, ARENA_W, ARENA_H);
  }

  // ─── Player setup ──────────────────────────────────────────────────────────

  private _spawnPlayers(): void {
    const input1 = new InputHandler(this, {
      left: 'A', right: 'D', jump: 'W',
      melee: 'F', laser: 'G', missile: 'H',
    });

    let input2: InputHandler | AIInputHandler;
    if (this._mode === '1p') {
      this._aiHandler = new AIInputHandler();
      input2 = this._aiHandler;
    } else {
      input2 = new InputHandler(this, {
        left: 'LEFT', right: 'RIGHT', jump: 'UP',
        melee: 'K', laser: 'L', missile: 'M',
      });
    }

    const spawnY = GROUND_TOP - 40;

    this._robot1 = new Robot(this, 180, spawnY, 'robot1', {
      name: 'P1', laserTextureKey: 'laser1', missileTextureKey: 'missile1',
      inputHandler: input1, lasers: this._lasers, missiles: this._missiles,
    });

    this._robot2 = new Robot(this, ARENA_W - 180, spawnY, 'robot2', {
      name: this._mode === '1p' ? 'CPU' : 'P2',
      laserTextureKey: 'laser2', missileTextureKey: 'missile2',
      inputHandler: input2, lasers: this._lasers, missiles: this._missiles,
    });

    if (this._aiHandler) {
      this._aiHandler.setContext(this._robot2, this._robot1);
    }

    this._robot2.setFlipX(true);

    this._robot1.applyGear(this._p1Skill);
    if (this._p1Item) this._robot1.applyGear(this._p1Item);
    this._robot1.health = this._robot1.stats.maxHealth;

    this._robot2.applyGear(this._p2Skill);
    if (this._p2Item) this._robot2.applyGear(this._p2Item);
    this._robot2.health = this._robot2.stats.maxHealth;

    this.physics.add.collider(this._robot1, this._ground);
    this.physics.add.collider(this._robot2, this._ground);
  }

  // ─── Projectile lifecycle ──────────────────────────────────────────────────

  private _tickLasers(): void {
    for (let i = this._lasers.length - 1; i >= 0; i--) {
      const laser = this._lasers[i];
      laser.update();
      if (!laser.active) this._lasers.splice(i, 1);
    }
  }

  private _tickMissiles(delta: number): void {
    for (let i = this._missiles.length - 1; i >= 0; i--) {
      const missile = this._missiles[i];
      missile.update(delta);
      if (!missile.active) this._missiles.splice(i, 1);
    }
  }

  // ─── Combat ────────────────────────────────────────────────────────────────

  private _checkCombat(): void {
    const r1 = this._robot1;
    const r2 = this._robot2;

    for (const [attacker, defender] of [[r1, r2], [r2, r1]] as const) {
      if (!attacker.isAlive || !defender.isAlive) continue;
      if (!attacker.isMeleeActive()) continue;
      if (CombatSystem.checkMeleeHit(attacker, defender)) {
        CombatSystem.applyDamage(defender, attacker.stats.meleeDamage, 'melee');
        attacker.consumeMeleeHit();
      }
    }

    const robots = [r1, r2] as const;

    for (const laser of this._lasers) {
      for (const robot of robots) {
        if (!robot.isAlive) continue;
        if (CombatSystem.checkProjectileHit(laser, robot)) {
          CombatSystem.applyDamage(robot, laser.damage, 'laser');
          laser.destroy();
          break;
        }
      }
    }

    for (const missile of this._missiles) {
      for (const robot of robots) {
        if (!robot.isAlive) continue;
        if (CombatSystem.checkProjectileHit(missile, robot)) {
          CombatSystem.applyDamage(robot, missile.damage, 'missile');
          missile.destroy();
          break;
        }
      }
    }
  }

  // ─── Win condition ─────────────────────────────────────────────────────────

  private _checkWinCondition(): void {
    const r1Dead = !this._robot1.isAlive;
    const r2Dead = !this._robot2.isAlive;

    if (!r1Dead && !r2Dead) return;

    this._gameOver = true;

    if (r1Dead && r2Dead) {
      this._showEndScreen(null);
    } else if (r2Dead) {
      this._showEndScreen(this._robot1);
    } else {
      this._showEndScreen(this._robot2);
    }
  }

  // ─── End screen ────────────────────────────────────────────────────────────

  private _showEndScreen(winner: Robot | null): void {
    this.add.rectangle(ARENA_W / 2, ARENA_H / 2, ARENA_W, ARENA_H, 0x000000, 0.6)
      .setDepth(20);

    const headline = winner ? `${winner.robotName}  WINS!` : 'DRAW!';

    this.add.text(ARENA_W / 2, ARENA_H / 2 - 40, headline, {
      fontSize: '54px', color: winner ? '#ffdd00' : '#aaddff',
      fontFamily: 'monospace', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(21);

    if (winner) {
      const collecting = this.add.text(
        ARENA_W / 2, ARENA_H / 2 + 30,
        'Collecting battle rewards...',
        { fontSize: '16px', color: '#445566', fontFamily: 'monospace' },
      ).setOrigin(0.5).setDepth(21);

      this.tweens.add({ targets: collecting, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });
    }

    const winnerSlot = winner === this._robot1 ? 'p1'
                     : winner === this._robot2 ? 'p2'
                     : null;

    this.time.delayedCall(1600, () => {
      this.scene.start('AwardScene', {
        winner:     winnerSlot,
        winnerName: winner?.robotName ?? null,
        mode:       this._mode,
        p1Skill:    this._p1Skill,
        p2Skill:    this._p2Skill,
      });
    });
  }

  // ─── Controls hint ─────────────────────────────────────────────────────────

  private _buildControlsHint(): void {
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
