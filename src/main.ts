import Phaser from 'phaser';
import { BootScene }      from './scenes/BootScene';
import { MenuScene }      from './scenes/MenuScene';
import { GameScene }      from './scenes/GameScene';
import { AwardScene }     from './scenes/AwardScene';
import { InventoryScene } from './scenes/InventoryScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 960,
  height: 540,
  backgroundColor: '#0d0d1a',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 900 },
      debug: false,
    },
  },
  scene: [BootScene, MenuScene, GameScene, AwardScene, InventoryScene],
};

new Phaser.Game(config);
