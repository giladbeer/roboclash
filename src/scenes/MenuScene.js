/**
 * MenuScene — Title screen with game-mode selection.
 *
 * Scene flow:  BootScene → MenuScene → GameScene({ mode })
 *
 * Controls:
 *   ↑ / ↓      — move cursor between options
 *   ENTER / 1 / 2 — select
 */

const W = 960;
const H = 540;

const MODES = [
  { label: '1 Player  vs  AI', mode: '1p' },
  { label: '2 Players',        mode: '2p' },
];

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    this._cursor = 0;

    this._buildBackground();
    this._buildTitle();
    this._buildMenuItems();
    this._buildFooter();
    this._setupKeys();
  }

  // ─── Visual layers ────────────────────────────────────────────────────────

  _buildBackground() {
    const bg = this.add.graphics();
    bg.fillStyle(0x0d0d1a);
    bg.fillRect(0, 0, W, H);

    // Sparse grid — matches the GameScene backdrop
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x1a2233, 0.5);
    for (let x = 0; x < W; x += 80) grid.lineBetween(x, 0, x, H);
    for (let y = 0; y < H; y += 80) grid.lineBetween(0, y, W, y);

    // Horizontal accent lines
    const deco = this.add.graphics();
    deco.lineStyle(1, 0x223344, 0.8);
    [160, 320, 400].forEach(yy => deco.lineBetween(0, yy, W, yy));
  }

  _buildTitle() {
    this.add.text(W / 2, 115, 'ROBOT CLASH', {
      fontSize:        '72px',
      fontFamily:      'monospace',
      fontStyle:       'bold',
      color:           '#3388ee',
      stroke:          '#000011',
      strokeThickness: 8,
    }).setOrigin(0.5);

    this.add.text(W / 2, 190, 'select  game  mode', {
      fontSize:   '16px',
      fontFamily: 'monospace',
      color:      '#334455',
    }).setOrigin(0.5);
  }

  _buildMenuItems() {
    this._items = MODES.map(({ label }, i) =>
      this.add.text(W / 2, 295 + i * 72, label, {
        fontSize:   '34px',
        fontFamily: 'monospace',
        color:      '#556677',
      }).setOrigin(0.5),
    );

    // Cursor arrow — repositioned by _refreshCursor()
    this._arrow = this.add.text(0, 0, '▶', {
      fontSize:   '28px',
      fontFamily: 'monospace',
      color:      '#3388ee',
    }).setOrigin(0.5);

    this._refreshCursor();
  }

  _buildFooter() {
    this.add.text(W / 2, H - 28,
      '↑ ↓  move   •   ENTER  select   •   1 / 2  quick-pick',
      {
        fontSize:   '13px',
        fontFamily: 'monospace',
        color:      '#223344',
      },
    ).setOrigin(0.5);
  }

  // ─── Cursor ───────────────────────────────────────────────────────────────

  _refreshCursor() {
    const active = this._items[this._cursor];

    // Place arrow to the left of the active label
    this._arrow.setPosition(
      active.x - active.width / 2 - 28,
      active.y,
    );

    // Dim / brighten labels
    this._items.forEach((item, i) => {
      item.setColor(i === this._cursor ? '#ddeeff' : '#556677');
    });
  }

  _moveCursor(dir) {
    this._cursor = (this._cursor + dir + MODES.length) % MODES.length;
    this._refreshCursor();
  }

  // ─── Input ────────────────────────────────────────────────────────────────

  _setupKeys() {
    const kb = this.input.keyboard;

    kb.on('keydown-UP',    () => this._moveCursor(-1));
    kb.on('keydown-DOWN',  () => this._moveCursor(+1));
    kb.on('keydown-ENTER', () => this._confirm());

    // Quick-pick shortcuts: 1 = 1p AI, 2 = 2p
    kb.on('keydown-ONE', () => { this._cursor = 0; this._confirm(); });
    kb.on('keydown-TWO', () => { this._cursor = 1; this._confirm(); });
  }

  _confirm() {
    const { mode } = MODES[this._cursor];
    this.scene.start('GameScene', { mode });
  }
}
