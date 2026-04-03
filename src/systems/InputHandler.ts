import Phaser from 'phaser';
import type { IInputHandler, InputState } from '../types';

interface KeyConfig {
  left:    string;
  right:   string;
  jump:    string;
  melee:   string;
  laser:   string;
  missile: string;
}

interface KeyBindings {
  left:    Phaser.Input.Keyboard.Key;
  right:   Phaser.Input.Keyboard.Key;
  jump:    Phaser.Input.Keyboard.Key;
  melee:   Phaser.Input.Keyboard.Key;
  laser:   Phaser.Input.Keyboard.Key;
  missile: Phaser.Input.Keyboard.Key;
}

export class InputHandler implements IInputHandler {
  private readonly keys: KeyBindings;

  constructor(scene: Phaser.Scene, keyConfig: KeyConfig) {
    this.keys = scene.input.keyboard!.addKeys(keyConfig) as KeyBindings;
  }

  getState(): InputState {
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
