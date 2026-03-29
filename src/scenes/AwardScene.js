/**
 * AwardScene — Post-battle loot screen.
 *
 * Receives data from GameScene:
 *   winner     'p1' | 'p2' | null  (null = draw)
 *   winnerName  string display name of the winner robot
 *   mode        '1p' | '2p'
 *   p1Skill     skill delta object
 *   p2Skill     skill delta object
 *
 * On arrival this scene rolls a random item, saves it to the winner's
 * inventory, then shows it with a brief animation.
 *
 * Controls:
 *   SPACE — Play Again (same mode + skills, with updated inventory)
 *   ESC   — Main Menu
 */

import { rollItem, RARITY_COLOR } from '../data/ItemPool.js';
import { Inventory }              from '../utils/Inventory.js';

const W = 960;
const H = 540;

const TYPE_LABEL = { weapon: '[GUN]', armor: '[ARM]' };

export class AwardScene extends Phaser.Scene {
  constructor() {
    super({ key: 'AwardScene' });
  }

  create(data) {
    this._data = data;

    this._buildBackground();

    if (!data.winner) {
      this._showDraw();
    } else {
      const item = rollItem();
      if (data.winner === 'p1') Inventory.addToP1(item);
      else                      Inventory.addToP2(item);
      this._showAward(data.winnerName, data.winner, item);
    }

    this._setupKeys();
  }

  // ─── Background ───────────────────────────────────────────────────────────

  _buildBackground() {
    const bg = this.add.graphics();
    bg.fillStyle(0x0d0d1a);
    bg.fillRect(0, 0, W, H);
    bg.lineStyle(1, 0x1a2233, 0.5);
    for (let x = 0; x < W; x += 80) bg.lineBetween(x, 0, x, H);
    for (let y = 0; y < H; y += 80) bg.lineBetween(0, y, W, y);
  }

  // ─── Draw screen ─────────────────────────────────────────────────────────

  _showDraw() {
    this.add.text(W / 2, H / 2 - 50, 'DRAW!', {
      fontSize:        '64px',
      fontFamily:      'monospace',
      fontStyle:       'bold',
      color:           '#aaddff',
      stroke:          '#000011',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(W / 2, H / 2 + 20, 'No awards — nobody won!', {
      fontSize: '18px', fontFamily: 'monospace', color: '#445566',
    }).setOrigin(0.5);

    this._addPrompts();
  }

  // ─── Award screen ─────────────────────────────────────────────────────────

  _showAward(winnerName, winnerSlot, item) {
    const rarityColor = RARITY_COLOR[item.rarity];
    const slotLabel   = winnerSlot === 'p1' ? 'P1' : 'P2';

    // Winner headline
    this.add.text(W / 2, 88, `${winnerName}  WINS!`, {
      fontSize:        '52px',
      fontFamily:      'monospace',
      fontStyle:       'bold',
      color:           '#ffdd00',
      stroke:          '#000011',
      strokeThickness: 6,
    }).setOrigin(0.5);

    // Divider label
    this.add.text(W / 2, 160, '━━━  BATTLE  AWARD  ━━━', {
      fontSize: '14px', fontFamily: 'monospace', color: '#334455',
    }).setOrigin(0.5);

    // Item card (starts invisible, fades in)
    const cardW = 420;
    const cardH = 168;
    const cardX = W / 2;
    const cardY = 295;

    const card = this.add.rectangle(cardX, cardY, cardW, cardH, 0x0e1525)
      .setStrokeStyle(2, 0x2244aa)
      .setAlpha(0);

    this.tweens.add({ targets: card, alpha: 1, duration: 350, ease: 'Quad.Out' });

    // Rarity label
    const rarityText = this.add.text(W / 2, cardY - cardH / 2 + 18,
      item.rarity.toUpperCase(), {
        fontSize: '11px', fontFamily: 'monospace', color: rarityColor,
      },
    ).setOrigin(0.5).setAlpha(0);

    // Type icon + item name
    const nameText = this.add.text(W / 2, cardY - 18,
      `${TYPE_LABEL[item.type]}  ${item.name}`, {
        fontSize:   '30px',
        fontFamily: 'monospace',
        fontStyle:  'bold',
        color:      rarityColor,
      },
    ).setOrigin(0.5).setAlpha(0);

    // Stat description
    const descText = this.add.text(W / 2, cardY + 30, item.desc, {
      fontSize: '16px', fontFamily: 'monospace', color: '#aabbcc',
    }).setOrigin(0.5).setAlpha(0);

    // "Added to inventory" line
    const invText = this.add.text(W / 2, cardY + 62,
      `added to ${slotLabel} inventory`, {
        fontSize: '12px', fontFamily: 'monospace', color: '#445566',
      },
    ).setOrigin(0.5).setAlpha(0);

    // Stagger fade-in for card contents
    [rarityText, nameText, descText, invText].forEach((obj, i) => {
      this.tweens.add({ targets: obj, alpha: 1, duration: 280, delay: 180 + i * 80 });
    });

    this._addPrompts(cardY + cardH / 2 + 28);
  }

  // ─── Prompts ──────────────────────────────────────────────────────────────

  _addPrompts(topY = H / 2 + 80) {
    const style = { fontSize: '16px', color: '#88bbff', fontFamily: 'monospace' };

    const restartPrompt = this.add.text(W / 2, topY + 36,
      '[ SPACE  —  Play  Again ]', style).setOrigin(0.5);

    this.tweens.add({
      targets: restartPrompt, alpha: 0.2, duration: 550, yoyo: true, repeat: -1,
    });

    this.add.text(W / 2, topY + 66,
      '[ ESC  —  Main  Menu ]',
      { ...style, color: '#557799' }).setOrigin(0.5);
  }

  // ─── Input ────────────────────────────────────────────────────────────────

  _setupKeys() {
    const { mode, p1Skill, p2Skill } = this._data;

    this.input.keyboard.once('keydown-SPACE', () => {
      // Pass the freshly updated active items through to the next battle
      const p1Item = Inventory.getActiveP1()?.stat ?? null;
      const p2Item = Inventory.getActiveP2()?.stat ?? null;
      this.scene.start('GameScene', { mode, p1Skill, p2Skill, p1Item, p2Item });
    });

    this.input.keyboard.once('keydown-ESC', () => {
      this.scene.start('MenuScene');
    });
  }
}
