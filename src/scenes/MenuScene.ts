import Phaser from 'phaser';
import {
  generateRobotTexture,
  generateLaserTexture,
  generateMissileTexture,
} from '../utils/TextureFactory';
import { Inventory }    from '../utils/Inventory';
import { RARITY_COLOR } from '../data/ItemPool';
import type { GearDelta, Item } from '../types';

const W = 960;
const H = 540;

// ─── Colour + skill palette ───────────────────────────────────────────────────

interface PaletteEntry {
  name:      string;
  body:      number;
  eye:       number;
  skillName: string;
  skillDesc: string;
  skill:     GearDelta;
}

const PALETTE: PaletteEntry[] = [
  { name: 'BLUE',   body: 0x3377ee, eye: 0xff8800,
    skillName: 'Balanced',     skillDesc: 'Standard stats  —  good all-rounder',            skill: {} },
  { name: 'RED',    body: 0xdd3333, eye: 0x00ffcc,
    skillName: 'Berserker',    skillDesc: '+8 melee dmg  ·  -20 HP',                        skill: { meleeDamage: 8, maxHealth: -20 } },
  { name: 'GREEN',  body: 0x22bb55, eye: 0xffdd00,
    skillName: 'Fortress',     skillDesc: '+30 HP  ·  +3 armor  ·  -30 speed',              skill: { maxHealth: 30, armor: 3, speed: -30 } },
  { name: 'PURPLE', body: 0x9933cc, eye: 0x88ff44,
    skillName: 'Sniper',       skillDesc: '+10 laser dmg  ·  -200ms laser cooldown',        skill: { laserDamage: 10, laserCooldown: -200 } },
  { name: 'ORANGE', body: 0xff7700, eye: 0x3399ff,
    skillName: 'Speedster',    skillDesc: '+70 speed  ·  -150ms melee cooldown',            skill: { speed: 70, meleeCooldown: -150 } },
  { name: 'TEAL',   body: 0x00aacc, eye: 0xff4499,
    skillName: 'Rocketeer',    skillDesc: '+18 missile dmg  ·  -600ms missile cooldown',   skill: { missileDamage: 18, missileCooldown: -600 } },
  { name: 'YELLOW', body: 0xccbb00, eye: 0x2244ff,
    skillName: 'Veteran',      skillDesc: '+6 armor  ·  +4 melee dmg  ·  +4 laser dmg',    skill: { armor: 6, meleeDamage: 4, laserDamage: 4 } },
  { name: 'PINK',   body: 0xee3399, eye: 0x88ffee,
    skillName: 'Glass Cannon', skillDesc: '+5/+10/+12 dmg (melee/laser/missile)  ·  -30 HP', skill: { meleeDamage: 5, laserDamage: 10, missileDamage: 12, maxHealth: -30 } },
];

interface ModeEntry { label: string; mode: '1p' | '2p'; }

const MODES: ModeEntry[] = [
  { label: '1 Player  vs  AI', mode: '1p' },
  { label: '2 Players',        mode: '2p' },
];

// ─── Layout ───────────────────────────────────────────────────────────────────

const P1_CX     = Math.round(W * 0.27);
const P2_CX     = Math.round(W * 0.73);
const PICKER_Y  = 230;
const PICKER_LY = PICKER_Y - 30;
const SKILL_NY  = PICKER_Y + 32;
const SKILL_DY  = PICKER_Y + 52;
const GEAR_LY   = PICKER_Y + 76;
const GEAR_NY   = PICKER_Y + 94;
const DIVIDER_Y = PICKER_Y + 120;
const MODE_Y0   = DIVIDER_Y + 46;
const MODE_Y1   = DIVIDER_Y + 96;

const toCSS = (hex: number): string => '#' + hex.toString(16).padStart(6, '0');

function gearLine(item: Item | null): { name: string; desc: string; color: string } {
  if (!item) return { name: 'none', desc: '', color: '#334455' };
  return { name: item.name, desc: item.desc, color: RARITY_COLOR[item.rarity] };
}

// ─── Class ────────────────────────────────────────────────────────────────────

export class MenuScene extends Phaser.Scene {
  private _p1Idx:      number = 0;
  private _p2Idx:      number = 1;
  private _modeCursor: number = 0;

  private _p1Swatch!:    Phaser.GameObjects.Rectangle;
  private _p1ColName!:   Phaser.GameObjects.Text;
  private _p1SkillName!: Phaser.GameObjects.Text;
  private _p1SkillDesc!: Phaser.GameObjects.Text;
  private _p1GearName!:  Phaser.GameObjects.Text;
  private _p1GearDesc!:  Phaser.GameObjects.Text;

  private _p2Swatch!:    Phaser.GameObjects.Rectangle;
  private _p2ColName!:   Phaser.GameObjects.Text;
  private _p2SkillName!: Phaser.GameObjects.Text;
  private _p2SkillDesc!: Phaser.GameObjects.Text;
  private _p2GearName!:  Phaser.GameObjects.Text;
  private _p2GearDesc!:  Phaser.GameObjects.Text;

  private _modeTexts!: Phaser.GameObjects.Text[];
  private _arrow!:     Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    this._p1Idx      = 0;
    this._p2Idx      = 1;
    this._modeCursor = 0;

    this._buildBackground();
    this._buildTitle();
    this._buildColourPickers();
    this._buildGearRows();
    this._buildDivider();
    this._buildModeItems();
    this._buildFooter();
    this._setupKeys();

    // Refresh gear display when returning from InventoryScene
    this.events.on('resume', () => {
      const p1 = gearLine(Inventory.getActiveP1());
      this._p1GearName.setText(p1.name).setColor(p1.color);
      this._p1GearDesc.setText(p1.desc);
      const p2 = gearLine(Inventory.getActiveP2());
      this._p2GearName.setText(p2.name).setColor(p2.color);
      this._p2GearDesc.setText(p2.desc);
    });
  }

  private _buildBackground(): void {
    const bg = this.add.graphics();
    bg.fillStyle(0x0d0d1a);
    bg.fillRect(0, 0, W, H);

    const grid = this.add.graphics();
    grid.lineStyle(1, 0x1a2233, 0.5);
    for (let x = 0; x < W; x += 80) grid.lineBetween(x, 0, x, H);
    for (let y = 0; y < H; y += 80) grid.lineBetween(0, y, W, y);

    const deco = this.add.graphics();
    deco.lineStyle(1, 0x223344, 0.8);
    [160, 320, 400].forEach(yy => deco.lineBetween(0, yy, W, yy));
  }

  private _buildTitle(): void {
    this.add.text(W / 2, 96, 'ROBOT CLASH', {
      fontSize: '72px', fontFamily: 'monospace', fontStyle: 'bold',
      color: '#3388ee', stroke: '#000011', strokeThickness: 8,
    }).setOrigin(0.5);

    this.add.text(W / 2, 168, 'choose  colour  and  mode', {
      fontSize: '14px', fontFamily: 'monospace', color: '#334455',
    }).setOrigin(0.5);
  }

  private _buildColourPickers(): void {
    const labStyle    = { fontSize: '12px', fontFamily: 'monospace', color: '#445566' };
    const arrowStyle  = { fontSize: '22px', fontFamily: 'monospace', color: '#3388ee' };
    const nameStyle   = { fontSize: '19px', fontFamily: 'monospace', color: '#ddeeff' };
    const skillNStyle = { fontSize: '14px', fontFamily: 'monospace', fontStyle: 'bold', color: '#ffffff' };
    const skillDStyle = { fontSize: '11px', fontFamily: 'monospace', color: '#556677' };

    const sep = this.add.graphics();
    sep.lineStyle(1, 0x223344, 0.7);
    sep.lineBetween(W / 2, PICKER_LY - 8, W / 2, GEAR_NY + 12);

    // P1
    this.add.text(P1_CX, PICKER_LY, 'P1  COLOR', labStyle).setOrigin(0.5);
    this.add.text(P1_CX - 82, PICKER_Y, '◀', arrowStyle).setOrigin(0.5);

    this._p1Swatch = this.add.rectangle(P1_CX - 40, PICKER_Y, 34, 22, PALETTE[0].body)
      .setStrokeStyle(1, 0x223344);
    this._p1ColName = this.add.text(P1_CX - 16, PICKER_Y, PALETTE[0].name, nameStyle)
      .setOrigin(0, 0.5);

    this.add.text(P1_CX + 82, PICKER_Y, '▶', arrowStyle).setOrigin(0.5);

    this._p1SkillName = this.add.text(P1_CX, SKILL_NY, PALETTE[0].skillName, skillNStyle)
      .setOrigin(0.5).setColor(toCSS(PALETTE[0].body));
    this._p1SkillDesc = this.add.text(P1_CX, SKILL_DY, PALETTE[0].skillDesc, skillDStyle)
      .setOrigin(0.5);

    // P2
    this.add.text(P2_CX, PICKER_LY, 'P2  COLOR', labStyle).setOrigin(0.5);
    this.add.text(P2_CX - 82, PICKER_Y, '◀', arrowStyle).setOrigin(0.5);

    this._p2Swatch = this.add.rectangle(P2_CX - 40, PICKER_Y, 34, 22, PALETTE[1].body)
      .setStrokeStyle(1, 0x223344);
    this._p2ColName = this.add.text(P2_CX - 16, PICKER_Y, PALETTE[1].name, nameStyle)
      .setOrigin(0, 0.5);

    this.add.text(P2_CX + 82, PICKER_Y, '▶', arrowStyle).setOrigin(0.5);

    this._p2SkillName = this.add.text(P2_CX, SKILL_NY, PALETTE[1].skillName, skillNStyle)
      .setOrigin(0.5).setColor(toCSS(PALETTE[1].body));
    this._p2SkillDesc = this.add.text(P2_CX, SKILL_DY, PALETTE[1].skillDesc, skillDStyle)
      .setOrigin(0.5);
  }

  private _buildGearRows(): void {
    const labStyle  = { fontSize: '11px', fontFamily: 'monospace', color: '#334455' };
    const nameStyle = { fontSize: '12px', fontFamily: 'monospace', fontStyle: 'bold' };
    const descStyle = { fontSize: '10px', fontFamily: 'monospace', color: '#445566' };

    this.add.text(P1_CX, GEAR_LY, 'EQUIPPED GEAR  ‹Z/X›', labStyle).setOrigin(0.5);
    const p1gear = gearLine(Inventory.getActiveP1());
    this._p1GearName = this.add.text(P1_CX, GEAR_NY, p1gear.name, nameStyle)
      .setOrigin(0.5).setColor(p1gear.color);
    this._p1GearDesc = this.add.text(P1_CX, GEAR_NY + 14, p1gear.desc, descStyle)
      .setOrigin(0.5);

    this.add.text(P2_CX, GEAR_LY, 'EQUIPPED GEAR  ‹N/M›', labStyle).setOrigin(0.5);
    const p2gear = gearLine(Inventory.getActiveP2());
    this._p2GearName = this.add.text(P2_CX, GEAR_NY, p2gear.name, nameStyle)
      .setOrigin(0.5).setColor(p2gear.color);
    this._p2GearDesc = this.add.text(P2_CX, GEAR_NY + 14, p2gear.desc, descStyle)
      .setOrigin(0.5);
  }

  private _buildDivider(): void {
    const div = this.add.graphics();
    div.lineStyle(1, 0x223344, 0.6);
    div.lineBetween(120, DIVIDER_Y, W - 120, DIVIDER_Y);
  }

  private _buildModeItems(): void {
    const modeYs = [MODE_Y0, MODE_Y1];
    this._modeTexts = MODES.map(({ label }, i) =>
      this.add.text(W / 2, modeYs[i], label, {
        fontSize: '28px', fontFamily: 'monospace', color: '#556677',
      }).setOrigin(0.5),
    );

    this._arrow = this.add.text(0, 0, '▶', {
      fontSize: '22px', fontFamily: 'monospace', color: '#3388ee',
    }).setOrigin(0.5);

    this._refreshModeCursor();
  }

  private _buildFooter(): void {
    this.add.text(W / 2, H - 26,
      '← → P1 color  ·  A/D P2 color  ·  Z/X P1 gear  ·  E P1 inv  ·  N/M P2 gear  ·  O P2 inv  ·  ↑↓ mode  ·  ENTER start',
      { fontSize: '11px', fontFamily: 'monospace', color: '#223344' },
    ).setOrigin(0.5);
  }

  private _refreshModeCursor(): void {
    const active = this._modeTexts[this._modeCursor];
    this._arrow.setPosition(active.x - active.width / 2 - 26, active.y);
    this._modeTexts.forEach((t, i) => {
      t.setColor(i === this._modeCursor ? '#ddeeff' : '#445566');
    });
  }

  private _cycleP1(dir: number): void {
    this._p1Idx = (this._p1Idx + dir + PALETTE.length) % PALETTE.length;
    const p = PALETTE[this._p1Idx];
    this._p1Swatch.setFillStyle(p.body);
    this._p1ColName.setText(p.name);
    this._p1SkillName.setText(p.skillName).setColor(toCSS(p.body));
    this._p1SkillDesc.setText(p.skillDesc);
  }

  private _cycleP2(dir: number): void {
    this._p2Idx = (this._p2Idx + dir + PALETTE.length) % PALETTE.length;
    const p = PALETTE[this._p2Idx];
    this._p2Swatch.setFillStyle(p.body);
    this._p2ColName.setText(p.name);
    this._p2SkillName.setText(p.skillName).setColor(toCSS(p.body));
    this._p2SkillDesc.setText(p.skillDesc);
  }

  private _cycleP1Gear(dir: number): void {
    Inventory.cycleP1(dir);
    const g = gearLine(Inventory.getActiveP1());
    this._p1GearName.setText(g.name).setColor(g.color);
    this._p1GearDesc.setText(g.desc);
  }

  private _cycleP2Gear(dir: number): void {
    Inventory.cycleP2(dir);
    const g = gearLine(Inventory.getActiveP2());
    this._p2GearName.setText(g.name).setColor(g.color);
    this._p2GearDesc.setText(g.desc);
  }

  private _setupKeys(): void {
    const kb = this.input.keyboard!;

    kb.on('keydown-LEFT',  () => this._cycleP1(-1));
    kb.on('keydown-RIGHT', () => this._cycleP1(+1));
    kb.on('keydown-A',     () => this._cycleP2(-1));
    kb.on('keydown-D',     () => this._cycleP2(+1));

    kb.on('keydown-Z', () => this._cycleP1Gear(-1));
    kb.on('keydown-X', () => this._cycleP1Gear(+1));
    kb.on('keydown-N', () => this._cycleP2Gear(-1));
    kb.on('keydown-M', () => this._cycleP2Gear(+1));

    kb.on('keydown-UP', () => {
      this._modeCursor = (this._modeCursor - 1 + MODES.length) % MODES.length;
      this._refreshModeCursor();
    });
    kb.on('keydown-DOWN', () => {
      this._modeCursor = (this._modeCursor + 1) % MODES.length;
      this._refreshModeCursor();
    });

    kb.on('keydown-E', () => {
      const p = PALETTE[this._p1Idx];
      this.scene.pause();
      this.scene.launch('InventoryScene', { slot: 0, bodyColor: p.body, eyeColor: p.eye });
    });

    kb.on('keydown-O', () => {
      const p = PALETTE[this._p2Idx];
      this.scene.pause();
      this.scene.launch('InventoryScene', { slot: 1, bodyColor: p.body, eyeColor: p.eye });
    });

    kb.on('keydown-ENTER', () => this._confirm());
    kb.on('keydown-ONE',   () => { this._modeCursor = 0; this._confirm(); });
    kb.on('keydown-TWO',   () => { this._modeCursor = 1; this._confirm(); });
  }

  private _confirm(): void {
    const p1 = PALETTE[this._p1Idx];
    const p2 = PALETTE[this._p2Idx];

    generateRobotTexture(this, 'robot1', p1.body, p1.eye);
    generateRobotTexture(this, 'robot2', p2.body, p2.eye);
    generateLaserTexture(this, 'laser1', p1.eye);
    generateLaserTexture(this, 'laser2', p2.eye);
    generateMissileTexture(this, 'missile1', p1.eye);
    generateMissileTexture(this, 'missile2', p2.eye);

    const { mode } = MODES[this._modeCursor];
    const p1Item = Inventory.getActiveP1()?.stat ?? null;
    const p2Item = Inventory.getActiveP2()?.stat ?? null;

    this.scene.start('GameScene', {
      mode, p1Skill: p1.skill, p2Skill: p2.skill, p1Item, p2Item,
    });
  }
}
