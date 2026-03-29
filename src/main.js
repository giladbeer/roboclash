/**
 * main.js — Entry point.
 *
 * Creates the Phaser game instance with arcade physics.
 * Scenes run in order: BootScene (creates textures) → GameScene (gameplay).
 */

import { BootScene }  from './scenes/BootScene.js';
import { MenuScene }  from './scenes/MenuScene.js';
import { GameScene }  from './scenes/GameScene.js';
import { AwardScene } from './scenes/AwardScene.js';

const config = {
  type: Phaser.AUTO,
  width: 960,
  height: 540,
  backgroundColor: '#0d0d1a',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 900 },
      debug: false,         // set true to see physics hitboxes
    },
  },
  scene: [BootScene, MenuScene, GameScene, AwardScene],
};

// Game singleton — no need to store a reference for the MVP
new Phaser.Game(config);
