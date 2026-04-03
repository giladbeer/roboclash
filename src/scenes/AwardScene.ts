import Phaser from 'phaser';
import { rollItem, RARITY_COLOR } from '../data/ItemPool';
import { Inventory }              from '../utils/Inventory';
import type { AwardSceneData }    from '../types';

const W = 960;
const H = 540;

const TYPE_LABEL: Record<string, string> = {
  weapon: '[GUN]',
  armor:  '[ARM]',
};

export class AwardScene extends Phaser.Scene {
  private _data!: AwardSceneData;

  constructor() {
    super({ key: 'AwardScene' });
  }

  create(data: AwardSceneData): void {
    this._data = data;

    this._buildBackground();

    if (!data.winner) {
      this._showDraw();
    } else {
      const item = rollItem();
      if (data.winner === 'p1') Inventory.addToP1(item);
      else                      Inventory.addToP2(item);
      this._showAward(data.winnerName ?? 'Winner', data.winner, item);
    }

    this._setupKeys();
  }

  private _buildBackground(): void {
    const bg = this.add.graphics();
    bg.fillStyle(0x0d0d1a);
    bg.fillRect(0, 0, W, H);
    bg.lineStyle(1, 0x1a2233, 0.5);
    for (let x = 0; x < W; x += 80) bg.lineBetween(x, 0, x, H);
    for (let y = 0; y < H; y += 80) bg.lineBetween(0, y, W, y);
  }

  private _showDraw(): void {
    this.add.text(W / 2, H / 2 - 50, 'DRAW!', {
      fontSize: '64px', fontFamily: 'monospace', fontStyle: 'bold',
      color: '#aaddff', stroke: '#000011', strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(W / 2, H / 2 + 20, 'No awards — nobody won!', {
      fontSize: '18px', fontFamily: 'monospace', color: '#445566',
    }).setOrigin(0.5);

    this._addPrompts(H / 2 + 80);
  }

  private _showAward(winnerName: string, winnerSlot: 'p1' | 'p2', item: ReturnType<typeof rollItem>): void {
    const rarityColor = RARITY_COLOR[item.rarity];
    const slotLabel   = winnerSlot === 'p1' ? 'P1' : 'P2';

    this.add.text(W / 2, 88, `${winnerName}  WINS!`, {
      fontSize: '52px', fontFamily: 'monospace', fontStyle: 'bold',
      color: '#ffdd00', stroke: '#000011', strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(W / 2, 160, '━━━  BATTLE  AWARD  ━━━', {
      fontSize: '14px', fontFamily: 'monospace', color: '#334455',
    }).setOrigin(0.5);

    const cardW = 420, cardH = 168;
    const cardX = W / 2, cardY = 295;

    const card = this.add.rectangle(cardX, cardY, cardW, cardH, 0x0e1525)
      .setStrokeStyle(2, 0x2244aa).setAlpha(0);
    this.tweens.add({ targets: card, alpha: 1, duration: 350, ease: 'Quad.Out' });

    const rarityText = this.add.text(W / 2, cardY - cardH / 2 + 18,
      item.rarity.toUpperCase(),
      { fontSize: '11px', fontFamily: 'monospace', color: rarityColor },
    ).setOrigin(0.5).setAlpha(0);

    const nameText = this.add.text(W / 2, cardY - 18,
      `${TYPE_LABEL[item.type]}  ${item.name}`,
      { fontSize: '30px', fontFamily: 'monospace', fontStyle: 'bold', color: rarityColor },
    ).setOrigin(0.5).setAlpha(0);

    const descText = this.add.text(W / 2, cardY + 30, item.desc,
      { fontSize: '16px', fontFamily: 'monospace', color: '#aabbcc' },
    ).setOrigin(0.5).setAlpha(0);

    const invText = this.add.text(W / 2, cardY + 62,
      `added to ${slotLabel} inventory`,
      { fontSize: '12px', fontFamily: 'monospace', color: '#445566' },
    ).setOrigin(0.5).setAlpha(0);

    [rarityText, nameText, descText, invText].forEach((obj, i) => {
      this.tweens.add({ targets: obj, alpha: 1, duration: 280, delay: 180 + i * 80 });
    });

    this._addPrompts(cardY + cardH / 2 + 28);
  }

  private _addPrompts(topY: number): void {
    const style = { fontSize: '16px', color: '#88bbff', fontFamily: 'monospace' };

    const restartPrompt = this.add.text(W / 2, topY + 36,
      '[ SPACE  —  Play  Again ]', style).setOrigin(0.5);
    this.tweens.add({ targets: restartPrompt, alpha: 0.2, duration: 550, yoyo: true, repeat: -1 });

    this.add.text(W / 2, topY + 66,
      '[ ESC  —  Main  Menu ]',
      { ...style, color: '#557799' }).setOrigin(0.5);
  }

  private _setupKeys(): void {
    const { mode, p1Skill, p2Skill } = this._data;

    this.input.keyboard!.once('keydown-SPACE', () => {
      const p1Item = Inventory.getActiveP1()?.stat ?? null;
      const p2Item = Inventory.getActiveP2()?.stat ?? null;
      this.scene.start('GameScene', { mode, p1Skill, p2Skill, p1Item, p2Item });
    });

    this.input.keyboard!.once('keydown-ESC', () => {
      this.scene.start('MenuScene');
    });
  }
}
