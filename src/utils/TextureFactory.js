/**
 * TextureFactory — Shared procedural texture generators.
 *
 * Called by BootScene on initial load and by MenuScene when the player
 * changes colour, allowing live texture regeneration without a build step.
 *
 * Each function takes a `scene` so it can call `scene.make.graphics()`,
 * which creates an off-screen graphics object that is not added to the
 * display list.  Calling `generateTexture(key, …)` overwrites any existing
 * texture with that key in the global Phaser TextureManager.
 */

// ─── Robot ────────────────────────────────────────────────────────────────────

/**
 * Draws a humanoid robot silhouette (48×72 px).
 * @param {Phaser.Scene} scene
 * @param {string}  key        texture key, e.g. 'robot1'
 * @param {number}  bodyColour hex colour of the robot body
 * @param {number}  eyeColour  hex colour of the visor sensor lights
 */
export function generateRobotTexture(scene, key, bodyColour, eyeColour) {
  const W = 48, H = 72;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });

  // Legs
  g.fillStyle(bodyColour);
  g.fillRect(6,  58, 14, 14);
  g.fillRect(28, 58, 14, 14);

  // Torso
  g.fillStyle(bodyColour);
  g.fillRect(4, 26, 40, 34);

  // Torso centre panel (slightly darker overlay)
  g.fillStyle(0x000000, 0.25);
  g.fillRect(14, 30, 20, 24);

  // Head
  g.fillStyle(bodyColour);
  g.fillRect(8, 2, 32, 26);

  // Head visor background
  g.fillStyle(0x000000, 0.55);
  g.fillRect(10, 6, 28, 14);

  // Eyes / sensor lights
  g.fillStyle(eyeColour);
  g.fillRect(13, 9, 9, 6);
  g.fillRect(26, 9, 9, 6);

  // Arm cannon (right side = facing-right dominant hand)
  g.fillStyle(bodyColour);
  g.fillRect(40, 32, 12, 10); // upper arm brace
  g.fillStyle(0x223344);
  g.fillRect(42, 34,  8,  6); // barrel

  g.generateTexture(key, W, H);
  g.destroy();
}

// ─── Laser ────────────────────────────────────────────────────────────────────

/**
 * Tiny glowing bolt: translucent outer glow + bright core + white-hot centre.
 * @param {Phaser.Scene} scene
 * @param {string} key    texture key, e.g. 'laser1'
 * @param {number} colour hex colour
 */
export function generateLaserTexture(scene, key, colour) {
  const g = scene.make.graphics({ x: 0, y: 0, add: false });

  g.fillStyle(colour, 0.4);
  g.fillRect(0, 0, 24, 8);

  g.fillStyle(colour, 1);
  g.fillRect(2, 2, 20, 4);

  g.fillStyle(0xffffff, 0.9);
  g.fillRect(4, 3, 16, 2);

  g.generateTexture(key, 24, 8);
  g.destroy();
}

// ─── Missile ─────────────────────────────────────────────────────────────────

/**
 * Elongated rocket with nose cone, body fins, and exhaust glow (40×14 px).
 * @param {Phaser.Scene} scene
 * @param {string} key    texture key, e.g. 'missile1'
 * @param {number} colour hex colour of the body and fins
 */
export function generateMissileTexture(scene, key, colour) {
  const W = 40, H = 14;
  const g = scene.make.graphics({ x: 0, y: 0, add: false });

  // Top and bottom fins at tail
  g.fillStyle(colour);
  g.fillRect(4,  0, 10, 3);
  g.fillRect(4, 11, 10, 3);

  // Exhaust glow at tail
  g.fillStyle(0xff6600, 0.9);
  g.fillRect(0, 4, 8, 6);

  // Main body
  g.fillStyle(colour);
  g.fillRect(5, 2, 26, 10);

  // Dark detail stripe along body centre
  g.fillStyle(0x000000, 0.3);
  g.fillRect(9, 5, 18, 4);

  // Bright nose cone
  g.fillStyle(0xffffff, 0.85);
  g.fillRect(29, 4, 11, 6);

  g.generateTexture(key, W, H);
  g.destroy();
}
