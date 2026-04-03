import Phaser from 'phaser';
import {
  generateRobotTexture,
  generateLaserTexture,
  generateMissileTexture,
} from '../utils/TextureFactory';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    generateRobotTexture(this, 'robot1', 0x3377ee, 0xff8800);
    generateRobotTexture(this, 'robot2', 0xdd3333, 0x00ffcc);

    generateLaserTexture(this, 'laser1', 0xff8800);
    generateLaserTexture(this, 'laser2', 0x00ffcc);

    generateMissileTexture(this, 'missile1', 0xff8800);
    generateMissileTexture(this, 'missile2', 0x00ffcc);

    this._makeGroundTexture();

    this.scene.start('MenuScene');
  }

  private _makeGroundTexture(): void {
    const g = this.make.graphics({ x: 0, y: 0 });

    g.fillStyle(0x223344);
    g.fillRect(0, 0, 960, 40);

    g.lineStyle(1, 0x1a2a38, 0.8);
    for (let x = 0; x < 960; x += 80) {
      g.lineBetween(x, 0, x, 40);
    }

    g.fillStyle(0x33aacc, 0.6);
    g.fillRect(0, 0, 960, 4);

    g.generateTexture('ground', 960, 40);
    g.destroy();
  }
}
