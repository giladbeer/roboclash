import Phaser from 'phaser';
import { Inventory }              from '../utils/Inventory';
import { RARITY_COLOR }           from '../data/ItemPool';
import { generateRobotTexture }   from '../utils/TextureFactory';
import type { InventorySceneData, Item } from '../types';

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

// Robot avatar is 48×72 px, rendered at scale 3.5, centered at (186, 190).
// Origin is (0.5, 0.5), so top-left maps to screen (102, 64).
const ROB_OX = 186 - 24 * 3.5;  // 102
const ROB_OY = 190 - 36 * 3.5;  // 64
const S       = 3.5;

/** Texture-space → screen-space helpers */
const rx = (tx: number) => ROB_OX + tx * S;
const ry = (ty: number) => ROB_OY + ty * S;
const rw = (n:  number) => n * S;

function darken(hex: number, f = 0.45): number {
  return (Math.round(((hex >> 16) & 0xff) * f) << 16)
       | (Math.round(((hex >>  8) & 0xff) * f) <<  8)
       |  Math.round( (hex        & 0xff) * f);
}

export class InventoryScene extends Phaser.Scene {
  private _data!:           InventorySceneData;
  private _scrollOffset   = 0;
  private _listObjs:        Phaser.GameObjects.GameObject[] = [];
  private _gearType!:       Phaser.GameObjects.Text;
  private _gearName!:       Phaser.GameObjects.Text;
  private _gearDesc!:       Phaser.GameObjects.Text;
  private _overlayGraphics!: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: 'InventoryScene' });
  }

  create(data: InventorySceneData): void {
    this._data         = data;
    this._scrollOffset = 0;

    this._buildBackground();
    this._buildTitle();
    this._buildRobotPanel();
    this._buildFooter();
    this._setupKeys();
    this._scrollToActive();
    this._buildItemList();
  }

  // ─── Background ──────────────────────────────────────────────────────────────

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

  // ─── Title ───────────────────────────────────────────────────────────────────

  private _buildTitle(): void {
    const label = this._data.slot === 0 ? 'P1' : 'P2';
    this.add.text(186, 18, `${label}  INVENTORY`, {
      fontSize: '20px', fontFamily: 'monospace', fontStyle: 'bold',
      color: '#3388ee',
    }).setOrigin(0.5);
  }

  // ─── Left panel: robot avatar + gear overlay + active gear text ──────────────

  private _buildRobotPanel(): void {
    const key = `inv_robot_${this._data.slot}`;
    generateRobotTexture(this, key, this._data.bodyColor, this._data.eyeColor);
    this.add.image(186, 190, key).setScale(S);

    // Overlay drawn on top of the robot
    this._overlayGraphics = this.add.graphics();
    this._refreshGearOverlay();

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

    this._refreshActiveGearText();
  }

  private _refreshActiveGearText(): void {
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

  // ─── Gear overlay drawn on top of the robot avatar ───────────────────────────

  private _refreshGearOverlay(): void {
    this._overlayGraphics.clear();
    const item = Inventory.getActiveItem(this._data.slot);
    if (item) this._drawGearOnRobot(item);
  }

  /**
   * Draws item-specific pixel-art shapes onto the robot avatar.
   *
   * Robot anatomy in texture-space (origin 0,0 = top-left of 48×72 texture):
   *   Head   : (8,2)  32×26
   *   Body   : (4,26) 40×34
   *   Arm(R) : (40,32) 12×10  — clips at texture right edge (tx=48)
   *   Leg L  : (6,58) 14×14
   *   Leg R  : (28,58) 14×14
   */
  private _drawGearOnRobot(item: Item): void {
    const g   = this._overlayGraphics;
    const col = parseInt(RARITY_COLOR[item.rarity].slice(1), 16);
    const dk  = darken(col);

    switch (item.id) {

      // ── Melee weapons ────────────────────────────────────────────────────────

      case 'heavy_fists':
      case 'quick_strike':
        // Glowing gauntlet covering the arm
        g.fillStyle(col, 0.85);
        g.fillRect(rx(39), ry(30), rw(12), rw(14));
        g.fillStyle(0xffffff, 0.35);
        g.fillRect(rx(40), ry(31), rw(5), rw(4));
        // Knuckle spikes
        g.fillStyle(col, 1);
        for (let i = 0; i < 3; i++) {
          g.fillRect(rx(48 + i * 3), ry(30 + i * 2), rw(3), rw(6));
        }
        break;

      case 'berserker_blades':
        // Gauntlet + large serrated blade
        g.fillStyle(dk, 1);
        g.fillRect(rx(38), ry(29), rw(13), rw(16));
        g.fillStyle(col, 0.9);
        g.fillRect(rx(38), ry(29), rw(13), rw(16));
        // Blade (widening then tapering)
        g.fillStyle(col, 1);
        g.fillRect(rx(50), ry(27), rw(5),  rw(3));
        g.fillRect(rx(50), ry(30), rw(10), rw(3));
        g.fillRect(rx(50), ry(33), rw(16), rw(3));
        g.fillRect(rx(50), ry(36), rw(10), rw(3));
        g.fillRect(rx(50), ry(39), rw(5),  rw(3));
        g.fillStyle(0xffffff, 0.45);
        g.fillRect(rx(50), ry(33), rw(16), rw(1));
        break;

      // ── Laser weapons ────────────────────────────────────────────────────────

      case 'plasma_rifle':
        // Gun body on arm + single barrel
        g.fillStyle(dk, 1);
        g.fillRect(rx(38), ry(31), rw(14), rw(12));
        g.fillStyle(col, 1);
        g.fillRect(rx(48), ry(33), rw(18), rw(7));
        g.fillStyle(0xffffff, 0.4);
        g.fillRect(rx(48), ry(34), rw(18), rw(2));
        break;

      case 'rapid_laser':
        // Gun body + twin thin barrels
        g.fillStyle(dk, 1);
        g.fillRect(rx(38), ry(30), rw(14), rw(14));
        g.fillStyle(col, 1);
        g.fillRect(rx(48), ry(31), rw(16), rw(4));
        g.fillRect(rx(48), ry(38), rw(16), rw(4));
        g.fillStyle(0xffffff, 0.35);
        g.fillRect(rx(48), ry(32), rw(16), rw(1));
        g.fillRect(rx(48), ry(39), rw(16), rw(1));
        break;

      case 'overcharged_laser':
        // Thick heavy barrel with glow at tip
        g.fillStyle(dk, 1);
        g.fillRect(rx(37), ry(29), rw(15), rw(16));
        g.fillStyle(col, 0.9);
        g.fillRect(rx(48), ry(30), rw(20), rw(14));
        g.fillStyle(dk, 1);
        g.fillRect(rx(49), ry(32), rw(4), rw(10)); // vent detail
        g.fillRect(rx(56), ry(32), rw(4), rw(10));
        g.fillStyle(0xffffff, 0.5);
        g.fillRect(rx(65), ry(32), rw(3), rw(10)); // muzzle glow
        break;

      case 'death_cannon':
        // Massive shoulder cannon
        g.fillStyle(dk, 1);
        g.fillRect(rx(26), ry(18), rw(18), rw(10)); // mount
        g.fillRect(rx(30), ry(14), rw(10), rw(4));  // bracket
        g.fillStyle(col, 0.9);
        g.fillRect(rx(26), ry(16), rw(22), rw(14)); // barrel body
        g.fillRect(rx(45), ry(17), rw(24), rw(12)); // barrel extension
        g.fillStyle(0xffffff, 0.25);
        g.fillRect(rx(46), ry(17), rw(4),  rw(12)); // ring 1
        g.fillRect(rx(56), ry(17), rw(4),  rw(12)); // ring 2
        g.fillRect(rx(66), ry(19), rw(3),  rw(8));  // muzzle glow
        break;

      // ── Missile weapons ──────────────────────────────────────────────────────

      case 'rocket_pod':
        // Single shoulder-mounted pod
        g.fillStyle(dk, 1);
        g.fillRect(rx(30), ry(15), rw(4),  rw(6));   // bracket
        g.fillStyle(col, 0.9);
        g.fillRect(rx(28), ry(19), rw(18), rw(12));  // pod body
        g.fillStyle(0xff5500, 0.85);
        g.fillRect(rx(28), ry(22), rw(4),  rw(6));   // exhaust
        g.fillStyle(0xffffff, 0.5);
        g.fillRect(rx(43), ry(21), rw(3),  rw(8));   // tip
        break;

      case 'seeker_missiles':
        // Dual shoulder pods
        g.fillStyle(dk, 1);
        g.fillRect(rx(30), ry(13), rw(4),  rw(4));   // bracket
        g.fillStyle(col, 0.9);
        g.fillRect(rx(27), ry(15), rw(18), rw(9));   // pod 1
        g.fillRect(rx(27), ry(26), rw(18), rw(9));   // pod 2
        g.fillStyle(0xff5500, 0.85);
        g.fillRect(rx(27), ry(17), rw(4),  rw(5));   // exhaust 1
        g.fillRect(rx(27), ry(28), rw(4),  rw(5));   // exhaust 2
        g.fillStyle(0xffffff, 0.5);
        g.fillRect(rx(42), ry(17), rw(3),  rw(5));   // tip 1
        g.fillRect(rx(42), ry(28), rw(3),  rw(5));   // tip 2
        break;

      // ── Armor ────────────────────────────────────────────────────────────────

      case 'steel_plating':
        // Two chest panels
        g.fillStyle(col, 0.6);
        g.fillRect(rx(6),  ry(28), rw(16), rw(18));
        g.fillRect(rx(24), ry(28), rw(16), rw(18));
        g.fillStyle(0xffffff, 0.25);
        g.fillRect(rx(6),  ry(28), rw(16), rw(3));
        g.fillRect(rx(24), ry(28), rw(16), rw(3));
        g.lineStyle(rw(0.5), col, 0.5);
        g.lineBetween(rx(22), ry(28), rx(22), ry(46)); // center seam
        break;

      case 'hull_reinforce':
        // Thick outline + subtle fill over entire body
        g.fillStyle(col, 0.18);
        g.fillRect(rx(4),  ry(26), rw(40), rw(34));
        g.lineStyle(rw(1.2), col, 0.65);
        g.strokeRect(rx(4), ry(26), rw(40), rw(34));
        // Corner bolts
        g.fillStyle(col, 0.8);
        for (const [bx, by] of [[4,26],[40,26],[4,56],[40,56]] as [number,number][]) {
          g.fillRect(rx(bx) - rw(1), ry(by) - rw(1), rw(2.5), rw(2.5));
        }
        break;

      case 'combat_frame':
        // Chest plate + raised shoulder pads
        g.fillStyle(col, 0.65);
        g.fillRect(rx(6),  ry(28), rw(34), rw(22));
        g.fillStyle(dk, 1);
        g.fillRect(rx(1),  ry(26), rw(7),  rw(12)); // left shoulder
        g.fillRect(rx(38), ry(26), rw(7),  rw(12)); // right shoulder
        g.fillStyle(col, 0.9);
        g.fillRect(rx(1),  ry(26), rw(7),  rw(12));
        g.fillRect(rx(38), ry(26), rw(7),  rw(12));
        g.fillStyle(0xffffff, 0.25);
        g.fillRect(rx(6),  ry(28), rw(34), rw(3));
        break;

      case 'speed_boosters':
        // Rocket boosters on legs + back jet pack
        g.fillStyle(col, 0.8);
        g.fillRect(rx(4),  ry(55), rw(10), rw(16));  // left booster
        g.fillRect(rx(30), ry(55), rw(10), rw(16));  // right booster
        g.fillStyle(dk, 1);
        g.fillRect(rx(5),  ry(56), rw(8),  rw(3));
        g.fillRect(rx(31), ry(56), rw(8),  rw(3));
        // Exhaust flames
        g.fillStyle(0xff8800, 0.75);
        g.fillRect(rx(5),  ry(71), rw(8),  rw(6));
        g.fillRect(rx(31), ry(71), rw(8),  rw(6));
        g.fillStyle(0xffdd44, 0.6);
        g.fillRect(rx(7),  ry(73), rw(4),  rw(4));
        g.fillRect(rx(33), ry(73), rw(4),  rw(4));
        // Back jet
        g.fillStyle(col, 0.75);
        g.fillRect(rx(1),  ry(27), rw(5),  rw(24));
        break;

      case 'titan_shell':
        // Massive full-body heavy plate
        g.fillStyle(dk, 1);
        g.fillRect(rx(2),  ry(23), rw(44), rw(40));
        g.fillStyle(col, 0.7);
        g.fillRect(rx(2),  ry(23), rw(44), rw(40));
        // Shoulder pauldrons
        g.fillStyle(col, 0.9);
        g.fillRect(rx(-3), ry(21), rw(9),  rw(18));
        g.fillRect(rx(40), ry(21), rw(9),  rw(18));
        // Helmet cheek plates
        g.fillRect(rx(6),  ry(0),  rw(10), rw(8));
        g.fillRect(rx(28), ry(0),  rw(10), rw(8));
        // Highlight stripe
        g.fillStyle(0xffffff, 0.2);
        g.fillRect(rx(2),  ry(23), rw(44), rw(4));
        // Chest detail lines
        g.fillStyle(dk, 0.6);
        g.fillRect(rx(14), ry(32), rw(2),  rw(22));
        g.fillRect(rx(30), ry(32), rw(2),  rw(22));
        break;

      case 'war_chassis':
        // Full angular exo-frame
        g.fillStyle(dk, 1);
        g.fillRect(rx(3),  ry(25), rw(40), rw(36));
        g.fillStyle(col, 0.65);
        g.fillRect(rx(3),  ry(25), rw(40), rw(36));
        // Arm extensions
        g.fillStyle(col, 0.85);
        g.fillRect(rx(-3), ry(23), rw(9),  rw(20));
        g.fillRect(rx(40), ry(23), rw(9),  rw(20));
        // Leg guards
        g.fillRect(rx(4),  ry(54), rw(14), rw(18));
        g.fillRect(rx(26), ry(54), rw(14), rw(18));
        // Panel lines
        g.fillStyle(dk, 0.9);
        g.fillRect(rx(3),  ry(25), rw(40), rw(3));
        g.fillRect(rx(3),  ry(38), rw(40), rw(2));
        g.fillStyle(0xffffff, 0.15);
        g.fillRect(rx(3),  ry(25), rw(40), rw(3));
        break;
    }
  }

  // ─── Right panel: item list ──────────────────────────────────────────────────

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

    const header = this.add.text(LIST_X + 265, LIST_Y0 - 24, 'COLLECTED  GEAR', {
      fontSize: '11px', fontFamily: 'monospace', color: '#223344',
    }).setOrigin(0.5);
    this._listObjs.push(header);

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

      const rowBg = this.add.rectangle(LIST_X + 273, midY, 548, ROW_H - 8,
        isActive ? 0x0d1e33 : 0x090912,
      ).setStrokeStyle(isActive ? 2 : 1, isActive ? 0x2255aa : 0x141820);
      this._listObjs.push(rowBg);

      if (isActive) {
        const accent = this.add.rectangle(LIST_X + 3, midY, 4, ROW_H - 12, 0x3388ee);
        this._listObjs.push(accent);
      }

      const typeTag = this.add.text(LIST_X + 14, y + 9, TYPE_LABEL[item.type], {
        fontSize: '10px', fontFamily: 'monospace', color: '#445566',
      });
      this._listObjs.push(typeTag);

      const rarityText = this.add.text(LIST_X + 14, y + 26, item.rarity.toUpperCase(), {
        fontSize: '9px', fontFamily: 'monospace', color: rarityColor,
      });
      this._listObjs.push(rarityText);

      const nameText = this.add.text(LIST_X + 78, y + 8, item.name, {
        fontSize: '18px', fontFamily: 'monospace', fontStyle: 'bold', color: rarityColor,
      });
      this._listObjs.push(nameText);

      const descText = this.add.text(LIST_X + 78, y + 33, item.desc, {
        fontSize: '11px', fontFamily: 'monospace', color: '#8899aa',
      });
      this._listObjs.push(descText);

      if (isActive) {
        const badge = this.add.text(LIST_X + 540, midY, '◀ EQUIPPED', {
          fontSize: '11px', fontFamily: 'monospace', color: '#2266bb',
        }).setOrigin(1, 0.5);
        this._listObjs.push(badge);
      }
    });
  }

  // ─── Footer ──────────────────────────────────────────────────────────────────

  private _buildFooter(): void {
    const cycleKey = this._data.slot === 0 ? 'Z / X' : 'N / M';
    this.add.text(W / 2, H - 18,
      `[ ${cycleKey}  —  cycle equipped ]  ·  [ ↑↓  —  scroll ]  ·  [ ESC  —  close ]`, {
        fontSize: '11px', fontFamily: 'monospace', color: '#223344',
      }).setOrigin(0.5);
  }

  // ─── Input ───────────────────────────────────────────────────────────────────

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
    this._refreshActiveGearText();
    this._refreshGearOverlay();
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
