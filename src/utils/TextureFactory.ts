import type Phaser from 'phaser';

export function generateRobotTexture(
  scene:       Phaser.Scene,
  key:         string,
  bodyColour:  number,
  eyeColour:   number,
): void {
  const W = 48, H = 72;
  const g = scene.make.graphics({ x: 0, y: 0 });

  g.fillStyle(bodyColour);
  g.fillRect(6,  58, 14, 14);
  g.fillRect(28, 58, 14, 14);

  g.fillStyle(bodyColour);
  g.fillRect(4, 26, 40, 34);

  g.fillStyle(0x000000, 0.25);
  g.fillRect(14, 30, 20, 24);

  g.fillStyle(bodyColour);
  g.fillRect(8, 2, 32, 26);

  g.fillStyle(0x000000, 0.55);
  g.fillRect(10, 6, 28, 14);

  g.fillStyle(eyeColour);
  g.fillRect(13, 9, 9, 6);
  g.fillRect(26, 9, 9, 6);

  g.fillStyle(bodyColour);
  g.fillRect(40, 32, 12, 10);
  g.fillStyle(0x223344);
  g.fillRect(42, 34,  8,  6);

  g.generateTexture(key, W, H);
  g.destroy();
}

export function generateLaserTexture(scene: Phaser.Scene, key: string, colour: number): void {
  const g = scene.make.graphics({ x: 0, y: 0 });

  g.fillStyle(colour, 0.4);
  g.fillRect(0, 0, 24, 8);
  g.fillStyle(colour, 1);
  g.fillRect(2, 2, 20, 4);
  g.fillStyle(0xffffff, 0.9);
  g.fillRect(4, 3, 16, 2);

  g.generateTexture(key, 24, 8);
  g.destroy();
}

export function generateMissileTexture(scene: Phaser.Scene, key: string, colour: number): void {
  const W = 40, H = 14;
  const g = scene.make.graphics({ x: 0, y: 0 });

  g.fillStyle(colour);
  g.fillRect(4,  0, 10, 3);
  g.fillRect(4, 11, 10, 3);

  g.fillStyle(0xff6600, 0.9);
  g.fillRect(0, 4, 8, 6);

  g.fillStyle(colour);
  g.fillRect(5, 2, 26, 10);

  g.fillStyle(0x000000, 0.3);
  g.fillRect(9, 5, 18, 4);

  g.fillStyle(0xffffff, 0.85);
  g.fillRect(29, 4, 11, 6);

  g.generateTexture(key, W, H);
  g.destroy();
}
