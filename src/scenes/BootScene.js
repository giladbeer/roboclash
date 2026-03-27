/**
 * BootScene — Generates all procedural textures before the game starts.
 *
 * Robot / laser / missile shapes live in TextureFactory so MenuScene can
 * regenerate them with custom colours without duplicating drawing code.
 *
 * Default colours:
 *   P1  body 0x3377ee (blue)   eye/weapon 0xff8800 (orange)
 *   P2  body 0xdd3333 (red)    eye/weapon 0x00ffcc (cyan)
 *
 * Future: replace generateTexture() calls with this.load.image() calls
 * pointing at real sprite sheets.
 */

import {
  generateRobotTexture,
  generateLaserTexture,
  generateMissileTexture,
} from '../utils/TextureFactory.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    // Robots: (key, bodyColour, eyeColour)
    generateRobotTexture(this, 'robot1', 0x3377ee, 0xff8800); // blue  / orange eyes
    generateRobotTexture(this, 'robot2', 0xdd3333, 0x00ffcc); // red   / cyan eyes

    // Projectiles: colour matches the robot's eye colour so P1/P2 shots are
    // visually distinct even when body colours look similar at a distance.
    generateLaserTexture(this, 'laser1', 0xff8800); // orange (P1 eye)
    generateLaserTexture(this, 'laser2', 0x00ffcc); // cyan   (P2 eye)

    generateMissileTexture(this, 'missile1', 0xff8800); // orange (P1 eye)
    generateMissileTexture(this, 'missile2', 0x00ffcc); // cyan   (P2 eye)

    this._makeGroundTexture();

    this.scene.start('MenuScene');
  }

  // ─── Ground ───────────────────────────────────────────────────────────────

  /**
   * Tiled floor slab with a highlight strip along the top edge.
   * Not colour-parametrised — stays inline rather than going to TextureFactory.
   */
  _makeGroundTexture() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.fillStyle(0x223344);
    g.fillRect(0, 0, 960, 40);

    // tile grid lines
    g.lineStyle(1, 0x1a2a38, 0.8);
    for (let x = 0; x < 960; x += 80) {
      g.lineBetween(x, 0, x, 40);
    }

    // top highlight strip
    g.fillStyle(0x33aacc, 0.6);
    g.fillRect(0, 0, 960, 4);

    g.generateTexture('ground', 960, 40);
    g.destroy();
  }
}
