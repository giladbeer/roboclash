import Phaser from 'phaser';
import { Inventory }              from '../utils/Inventory';
import { RARITY_COLOR }           from '../data/ItemPool';
import { generateRobotTexture }   from '../utils/TextureFactory';
import type { InventorySceneData } from '../types';

const W = 960;
const H = 540;

const TYPE_LABEL: Record<string, string> = {
  weapon: '[GUN]',
  armor:  '[ARM]',
};

const ROW_H    = 64;
const LIST_X   = 395;
const LIST_Y0  = 72;
const MAX_ROWS = 6;

export class InventoryScene extends Phaser.Scene {
  private _data!:         InventorySceneData;
  private _scrollOffset = 0;
  private _listObjs:      Phaser.GameObjects.GameObject[] = [];
  private _gearType!:     Phaser.GameObjects.Text;
  private _gearName!:     Phaser.GameObjects.Text;
  private _gearDesc!:     Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'InventoryScene' });
  }

  create(data: InventorySceneData): void {
    this._data         = data;
    this._scrollOffset = 0;

    this._buildBackground();
    this._buildTitle();
    this._buildRobotPanel();
    this._buildItemList();
    this._buildFooter();
    this._setupKeys();
    this._scrollToActive();
    this._buildItemList(); // re-render after scroll adjustment
  }

  // ─── Background ────────────────────────────────────────────────────────────

  private _buildBackground(): void {
    const bg = this.add.graphics();
    bg.fillStyle(0x0d0d1a);
    bg.fillRect(0, 0, W, H);
    bg.lineStyle(1, 0x1a2233, 0.5);
    for (let x = 0; x < W; x += 80) bg.lineBetween(x, 0, x, H);
    for (let y = 0; y < H; y += 80) bg.lineBetween(0, y, W, y);

    const div = this.add.graphics();
    div.lineStyle(1, 0x223344, 0.8);
    div.lineBetween(372, 36, 372, H - 36);
  }

  // ─── Title ─────────────────────────────────────────────────────────────────

  private _buildTitle(): void {
    const label = this._data.slot === 0 ? 'P1' : 'P2';
    this.add.text(186, 18, `${label}  INVENTORY`, {
      fontSize: '20px', fontFamily: 'monospace', fontStyle: 'bold',
      color: '#3388ee',
    }).setOrigin(0.5);
  }

  // ─── Left panel: robot avatar + active gear ─────────────────────────────────

  private _buildRobotPanel(): void {
    const key = `inv_robot_${this._data.slot}`;
    generateRobotTexture(this, key, this._data.bodyColor, this._data.eyeColor);
    this.add.image(186, 190, key).setScale(3.5);

    this.add.text(186, 328, '━━━  ACTIVE  GEAR  ━━━', {
      fontSize: '10px', fontFamily: 'monospace', color: '#1e2e3e',
    }).setOrigin(0.5);

    this._gearType = this.add.text(186, 350, '', {
      fontSize: '11px', fontFamily: 'monospace', color: '#445566',
    }).setOrigin(0.5);

    this._gearName = this.add.text(186, 368, '', {
      fontSize: '15px', fontFamily: 'monospace', fontStyle: 'bold', color: '#ffffff',
    }).setOrigin(0.5);

    this._gearDesc = this.add.text(186, 390, '', {
      fontSize: '10px', fontFamily: 'monospace', color: '#aabbcc',
      wordWrap: { width: 310 }, align: 'center',
    }).setOrigin(0.5);

    this._refreshActiveGear();
  }

  private _refreshActiveGear(): void {
    const item = Inventory.getActiveItem(this._data.slot);
    if (item) {
      this._gearType.setText(TYPE_LABEL[item.type]);
      this._gearName.setText(item.name).setColor(RARITY_COLOR[item.rarity]);
      this._gearDesc.setText(item.desc);
    } else {
      this._gearType.setText('');
      this._gearName.setText('none').setColor('#334455');
      this._gearDesc.setText('');
    }
  }

  // ─── Right panel: item list ─────────────────────────────────────────────────

  private _buildItemList(): void {
    this._listObjs.forEach(o => o.destroy());
    this._listObjs = [];

    const items       = Inventory.getItems(this._data.slot);
    const rawIdx      = Inventory.getEquippedIdx(this._data.slot);
    const equippedIdx = items.length ? Math.min(rawIdx, items.length - 1) : -1;

    if (!items.length) {
      const t = this.add.text(LIST_X + 265, H / 2, 'No items collected yet.', {
        fontSize: '15px', fontFamily: 'monospace', color: '#334455',
      }).setOrigin(0.5);
      this._listObjs.push(t);
      return;
    }

    // Column header
    const header = this.add.text(LIST_X + 265, LIST_Y0 - 24, 'COLLECTED  GEAR', {
      fontSize: '11px', fontFamily: 'monospace', color: '#223344',
    }).setOrigin(0.5);
    this._listObjs.push(header);

    // Scroll hint
    if (items.length > MAX_ROWS) {
      const hint = this.add.text(LIST_X + 546, LIST_Y0 - 24,
        `↑↓  scroll  (${items.length})`, {
          fontSize: '10px', fontFamily: 'monospace', color: '#1e2e3e',
        }).setOrigin(1, 0.5);
      this._listObjs.push(hint);
    }

    const visible = items.slice(this._scrollOffset, this._scrollOffset + MAX_ROWS);

    visible.forEach((item, vi) => {
      const absIdx      = vi + this._scrollOffset;
      const isActive    = absIdx === equippedIdx;
      const y           = LIST_Y0 + vi * ROW_H;
      const midY        = y + ROW_H / 2 - 4;
      const rarityColor = RARITY_COLOR[item.rarity];

      // Row background
      const rowBg = this.add.rectangle(LIST_X + 273, midY, 548, ROW_H - 8,
        isActive ? 0x0d1e33 : 0x090912,
      ).setStrokeStyle(isActive ? 2 : 1, isActive ? 0x2255aa : 0x141820);
      this._listObjs.push(rowBg);

      // Left accent for active item
      if (isActive) {
        const accent = this.add.rectangle(LIST_X + 3, midY, 4, ROW_H - 12, 0x3388ee);
        this._listObjs.push(accent);
      }

      // Type tag
      const typeTag = this.add.text(LIST_X + 14, y + 9, TYPE_LABEL[item.type], {
        fontSize: '10px', fontFamily: 'monospace', color: '#445566',
      });
      this._listObjs.push(typeTag);

      // Rarity
      const rarityText = this.add.text(LIST_X + 14, y + 26, item.rarity.toUpperCase(), {
        fontSize: '9px', fontFamily: 'monospace', color: rarityColor,
      });
      this._listObjs.push(rarityText);

      // Item name
      const nameText = this.add.text(LIST_X + 78, y + 8, item.name, {
        fontSize: '18px', fontFamily: 'monospace', fontStyle: 'bold', color: rarityColor,
      });
      this._listObjs.push(nameText);

      // Description
      const descText = this.add.text(LIST_X + 78, y + 33, item.desc, {
        fontSize: '11px', fontFamily: 'monospace', color: '#8899aa',
      });
      this._listObjs.push(descText);

      // Equipped badge
      if (isActive) {
        const badge = this.add.text(LIST_X + 540, midY, '◀ EQUIPPED', {
          fontSize: '11px', fontFamily: 'monospace', color: '#2266bb',
        }).setOrigin(1, 0.5);
        this._listObjs.push(badge);
      }
    });
  }

  // ─── Footer ────────────────────────────────────────────────────────────────

  private _buildFooter(): void {
    const cycleKey = this._data.slot === 0 ? 'Z / X' : 'N / M';
    this.add.text(W / 2, H - 18,
      `[ ${cycleKey}  —  cycle equipped ]  ·  [ ↑↓  —  scroll ]  ·  [ ESC  —  close ]`, {
        fontSize: '11px', fontFamily: 'monospace', color: '#223344',
      }).setOrigin(0.5);
  }

  // ─── Input ─────────────────────────────────────────────────────────────────

  private _setupKeys(): void {
    const kb = this.input.keyboard!;

    if (this._data.slot === 0) {
      kb.on('keydown-Z', () => this._cycleEquipped(-1));
      kb.on('keydown-X', () => this._cycleEquipped(+1));
    } else {
      kb.on('keydown-N', () => this._cycleEquipped(-1));
      kb.on('keydown-M', () => this._cycleEquipped(+1));
    }

    kb.on('keydown-UP',   () => this._scroll(-1));
    kb.on('keydown-DOWN', () => this._scroll(+1));

    kb.once('keydown-ESC', () => {
      this.scene.stop();
      this.scene.resume('MenuScene');
    });
  }

  private _cycleEquipped(dir: number): void {
    Inventory.cycleEquipped(this._data.slot, dir);
    this._scrollToActive();
    this._buildItemList();
    this._refreshActiveGear();
  }

  private _scroll(dir: number): void {
    const items = Inventory.getItems(this._data.slot);
    const max   = Math.max(0, items.length - MAX_ROWS);
    this._scrollOffset = Math.max(0, Math.min(max, this._scrollOffset + dir));
    this._buildItemList();
  }

  private _scrollToActive(): void {
    const items       = Inventory.getItems(this._data.slot);
    const rawIdx      = Inventory.getEquippedIdx(this._data.slot);
    const equippedIdx = Math.min(rawIdx, Math.max(0, items.length - 1));
    const max         = Math.max(0, items.length - MAX_ROWS);

    if (equippedIdx < this._scrollOffset) {
      this._scrollOffset = equippedIdx;
    } else if (equippedIdx >= this._scrollOffset + MAX_ROWS) {
      this._scrollOffset = Math.min(max, equippedIdx - MAX_ROWS + 1);
    }
  }
}
