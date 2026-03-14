/**
 * BootScene — Generates all procedural textures before the game starts.
 *
 * Using Phaser's Graphics.generateTexture() lets us avoid external image
 * assets while still having recognisable robot silhouettes.
 *
 * Future: replace generateTexture() calls with this.load.image() calls
 * pointing at real sprite sheets.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    // Robot textures: (key, bodyColour, eyeColour)
    this._makeRobotTexture('robot1', 0x3377ee, 0xff8800); // blue  / orange eyes
    this._makeRobotTexture('robot2', 0xdd3333, 0x00ffcc); // red   / cyan eyes

    this._makeLaserTexture('laser1', 0xff9900); // orange laser  (P1)
    this._makeLaserTexture('laser2', 0x00ffcc); // cyan laser    (P2)

    this._makeMissileTexture('missile1', 0xff9900); // orange missile (P1)
    this._makeMissileTexture('missile2', 0x00ffcc); // cyan missile   (P2)

    this._makeGroundTexture();

    this.scene.start('MenuScene');
  }

  // ─── Texture generators ──────────────────────────────────────────────────

  /**
   * Draws a simple humanoid robot using filled rectangles.
   * The design deliberately reads as "industrial robot" at small sizes.
   *
   *  ┌──────┐   head
   *  │ ◉  ◉ │   visor / eyes
   *  ├──────┤
   *  │      ├─  arm / cannon on dominant side
   *  │torso │
   *  │      │
   *  └─┬──┬─┘
   *    │  │      legs
   */
  _makeRobotTexture(key, bodyColour, eyeColour) {
    const W = 48, H = 72;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    // --- Legs ---
    g.fillStyle(bodyColour);
    g.fillRect(6,  58, 14, 14);
    g.fillRect(28, 58, 14, 14);

    // --- Torso ---
    g.fillStyle(bodyColour);
    g.fillRect(4, 26, 40, 34);

    // Torso centre panel (slightly darker)
    g.fillStyle(0x000000, 0.25);
    g.fillRect(14, 30, 20, 24);

    // --- Head ---
    g.fillStyle(bodyColour);
    g.fillRect(8, 2, 32, 26);

    // Head visor background
    g.fillStyle(0x000000, 0.55);
    g.fillRect(10, 6, 28, 14);

    // Eyes / sensor lights
    g.fillStyle(eyeColour);
    g.fillRect(13, 9, 9, 6);
    g.fillRect(26, 9, 9, 6);

    // --- Arm cannon (right side of texture = facing-right dominant hand) ---
    g.fillStyle(bodyColour);
    g.fillRect(40, 32, 12, 10); // upper arm brace
    g.fillStyle(0x223344);
    g.fillRect(42, 34, 8,  6);  // barrel

    g.generateTexture(key, W, H);
    g.destroy();
  }

  /**
   * Tiny glowing bolt: bright core + translucent outer glow.
   */
  _makeLaserTexture(key, colour) {
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    // outer glow
    g.fillStyle(colour, 0.4);
    g.fillRect(0, 0, 24, 8);

    // bright core
    g.fillStyle(colour, 1);
    g.fillRect(2, 2, 20, 4);

    // white hot centre
    g.fillStyle(0xffffff, 0.9);
    g.fillRect(4, 3, 16, 2);

    g.generateTexture(key, 24, 8);
    g.destroy();
  }

  /**
   * Elongated rocket with nose cone, body fins, and exhaust glow.
   * Reads clearly at game size (40×14 px).
   *
   *  ░░░▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓████  ← body + bright nose
   *  ░░░▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓████
   *  ░░░▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓████
   *  ^exhaust        stripe                ^nose
   *  top/bottom fins at tail
   */
  _makeMissileTexture(key, colour) {
    const W = 40, H = 14;
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    // Top and bottom fins at the tail
    g.fillStyle(colour);
    g.fillRect(4, 0, 10, 3);
    g.fillRect(4, 11, 10, 3);

    // Exhaust glow at tail
    g.fillStyle(0xff6600, 0.9);
    g.fillRect(0, 4, 8, 6);

    // Main body
    g.fillStyle(colour);
    g.fillRect(5, 2, 26, 10);

    // Dark detail stripe along centre of body
    g.fillStyle(0x000000, 0.3);
    g.fillRect(9, 5, 18, 4);

    // Bright nose cone
    g.fillStyle(0xffffff, 0.85);
    g.fillRect(29, 4, 11, 6);

    g.generateTexture(key, W, H);
    g.destroy();
  }

  /**
   * Tiled floor slab with a highlight strip along the top edge.
   */
  _makeGroundTexture() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    g.fillStyle(0x223344);
    g.fillRect(0, 0, 960, 40);

    // tile grid lines
    g.lineStyle(1, 0x1a2a38, 0.8);
    for (let x = 0; x < 960; x += 80) {
      g.lineBetween(x, 0, x, 40);
    }

    // top highlight strip
    g.fillStyle(0x33aacc, 0.6);
    g.fillRect(0, 0, 960, 4);

    g.generateTexture('ground', 960, 40);
    g.destroy();
  }
}
