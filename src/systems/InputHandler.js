/**
 * InputHandler — Abstracts raw keyboard state into named game actions.
 *
 * Architecture note (multiplayer readiness):
 *   The Robot class only ever calls `handler.getState()`.
 *   For online multiplayer, replace this class with a NetworkInputHandler
 *   that reads from a WebSocket message buffer — no changes to Robot needed.
 *
 * Action contract:
 *   { left, right }  — held booleans  (movement, continuous)
 *   { jump, melee, laser } — JustDown booleans (one trigger per keypress)
 */
export class InputHandler {
  /**
   * @param {Phaser.Scene} scene
   * @param {Object} keyConfig  e.g. { left:'A', right:'D', jump:'W', melee:'F', laser:'G' }
   */
  constructor(scene, keyConfig) {
    this.keys = scene.input.keyboard.addKeys(keyConfig);
  }

  /**
   * Returns the input state for this frame.
   * @returns {{ left:boolean, right:boolean, jump:boolean, melee:boolean, laser:boolean }}
   */
  getState() {
    const K = Phaser.Input.Keyboard;
    return {
      left:    this.keys.left.isDown,
      right:   this.keys.right.isDown,
      jump:    K.JustDown(this.keys.jump),
      melee:   K.JustDown(this.keys.melee),
      laser:   K.JustDown(this.keys.laser),
      missile: K.JustDown(this.keys.missile),
    };
  }
}
