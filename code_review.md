# RobotClash – Code Review Report
_Generated: 2026-03-25_

---

## HIGH SEVERITY

### H1 – AI Jump Logic Is Inverted
**File:** [src/systems/AIInputHandler.js](src/systems/AIInputHandler.js) · lines 132–137

```js
const dy = this._self.y - this._opponent.y; // +ve = opponent is above AI  ← WRONG comment
if (dy > JUMP_VERTICAL_THRESHOLD) {
  jump = true;
```

In Phaser, Y increases **downward**. A positive `dy` means the AI is *below* the opponent (opponent has a smaller Y, i.e., is higher on screen). The condition therefore fires when the opponent is **below** the AI, which is the opposite of what is intended.

**Fix:** `if (dy < -JUMP_VERTICAL_THRESHOLD)` — or invert the subtraction order and keep the `>` sign.

---

### H2 – AI Fires Missiles at Long Range Only (Condition Is Backwards)
**File:** [src/systems/AIInputHandler.js](src/systems/AIInputHandler.js) · line 110

```js
} else if (dist > RANGE_MISSILE && this._missileCd === 0) {
```

`RANGE_MISSILE = 260`. The AI only fires missiles when the opponent is *more than* 260 px away. In practice the melee/laser branches are reached first (they fire at shorter distances), so this branch is almost never taken. The intent appears to be "fire missiles at mid-range when too far for safe melee but not forced into laser range."

**Fix:** Clarify the range bracket — e.g., `dist >= RANGE_MISSILE && dist <= RANGE_LASER` — or swap the threshold logic to match the design doc.

---

## MEDIUM SEVERITY

### M1 – Race Condition: Destroyed Laser Still Checked Within Same Frame
**File:** [src/scenes/GameScene.js](src/scenes/GameScene.js) · lines 206–217

`laser.destroy()` marks the sprite inactive but does **not** remove it from `this._lasers` immediately — that happens inside `_tickLasers()`. If `_checkCombat()` runs again before `_tickLasers()`, the same (now-inactive) laser could be iterated a second time. Phaser guards via `.active`, so no crash occurs, but the ordering dependency is implicit and fragile.

**Fix:** Remove the element from `this._lasers` immediately after `laser.destroy()`, or assert in `_checkCombat()` that `laser.active` is true before processing.

---

### M2 – No Guard on `_processInput()` When Handler Returns Null/Undefined
**File:** [src/entities/Robot.js](src/entities/Robot.js) · ~line 254

```js
_processInput() {
  const input = this.inputHandler.getState(); // could be null
  if (input.left) { ...
```

If `inputHandler` is not yet initialised or returns `null`, this throws immediately.

**Fix:** Add `if (!input) return;` at the top of the method.

---

### M3 – Dead AI Still Calls `_decide()`
**File:** [src/systems/AIInputHandler.js](src/systems/AIInputHandler.js) · lines 85–89

```js
getState() {
  if (!this._self || !this._opponent || !this._opponent.isAlive) {
    return _noInput();
  }
  return this._decide();
}
```

`this._self.isAlive` is never checked. A dead AI robot continues producing input decisions every frame.

**Fix:** Add `|| !this._self.isAlive` to the guard condition.

---

### M4 – AI Shadow Cooldowns Don't Match Robot Actual Cooldowns
**File:** [src/entities/Robot.js](src/entities/Robot.js) (BASE_STATS) vs [src/systems/AIInputHandler.js](src/systems/AIInputHandler.js) (CD_* constants)

| Action  | Robot (ms) | AI shadow (ms) | Drift |
|---------|-----------|----------------|-------|
| Melee   | 550       | 580            | +30   |
| Laser   | 700       | 730            | +30   |
| Missile | 2000      | 2050           | +50   |

The AI waits slightly longer than the real cooldown, so it occasionally skips attack windows. This may be intentional (to make AI feel less robotic) but is undocumented.

**Fix:** Either pull from a shared constants file, or add a comment explaining the intentional offset.

---

### M5 – Gear Stat Key Errors Fail Silently
**File:** [src/entities/Robot.js](src/entities/Robot.js) · ~line 109

```js
applyGear(gearItem) {
  for (const [stat, delta] of Object.entries(gearItem)) {
    if (stat === 'name') continue;
    if (stat in this.stats) {
      this.stats[stat] += delta;
    }
    // unknown keys silently ignored
  }
}
```

A typo in a gear definition (e.g., `meleeDamag`) will be silently dropped, making balance tuning very hard to debug.

**Fix:** `console.warn(`Unknown gear stat: "${stat}"`)` in the else branch.

---

### M6 – Hardcoded Muzzle Offsets with Unexplained Discrepancy
**File:** [src/entities/Robot.js](src/entities/Robot.js) · lines 148–149 and 177–179

```js
// shootMissile  → muzzleY = this.y - 6
// shootLaser    → muzzleY = this.y - 8
```

Different Y offsets with no comment explaining why. If the sprite changes, both need manual updating. Move to constants and document the offset rationale.

---

## LOW SEVERITY

### L1 – `checkLaserHit()` Reused for Missiles (Misleading Name)
**File:** [src/scenes/GameScene.js](src/scenes/GameScene.js) · line 223

```js
if (CombatSystem.checkLaserHit(missile, robot)) {
```

Works today because `Missile` has the same `.owner` field, but a future refactor of `checkLaserHit` signature may silently break missile collision.

**Fix:** Rename to `checkProjectileHit()` or create a shared base class for projectiles.

---

### L2 – Game Mode Stored as Magic String
**File:** [src/scenes/GameScene.js](src/scenes/GameScene.js) · lines 34, 110, 327

```js
this._mode = data?.mode ?? '2p';
if (this._mode === '1p') { ... }
```

A single typo (`'1P'`, `'ip'`) fails silently. Define `const MODES = { ONE_PLAYER: '1p', TWO_PLAYER: '2p' }` and use those.

---

### L3 – HUD Repositioned and Resized Every Frame
**File:** [src/entities/Robot.js](src/entities/Robot.js) · `_updateHUD()` method

`setPosition()` and `setSize()` are called unconditionally on every `update()` tick, even when the robot hasn't moved or taken damage. Cache the last known position and health ratio, and skip the update when unchanged.

---

### L4 – Tween on Melee Slash Not Cancelled on Robot Destruction
**File:** [src/entities/Robot.js](src/entities/Robot.js) · `_showMeleeEffect()`

A tween with `onComplete: () => g.destroy()` continues running after the robot dies. If the scene resets before the tween ends, `g` may already be destroyed, causing a benign but noisy error.

**Fix:** Store the tween reference and call `.stop()` in the robot's `destroy()` method.

---

### L5 – Backwards-Iteration Splice Is Fragile
**File:** [src/scenes/GameScene.js](src/scenes/GameScene.js) · `_tickLasers()` / `_tickMissiles()`

```js
for (let i = this._lasers.length - 1; i >= 0; i--) {
  laser.update();
  if (!laser.active) this._lasers.splice(i, 1);
}
```

Safe today, but if `laser.update()` ever triggers a new laser to be pushed into the array, the loop index becomes unreliable. Use `this._lasers = this._lasers.filter(l => l.active)` after the update loop instead.

---

### L6 – Missing Texture-Existence Assertion
**File:** [src/entities/Robot.js](src/entities/Robot.js) · constructor

Phaser silently creates a 1×1 transparent sprite when a texture key doesn't exist. Add:

```js
if (!scene.textures.exists(textureKey)) {
  throw new Error(`Robot: texture key "${textureKey}" not found`);
}
```

---

### L7 – Inconsistent Projectile Out-of-Bounds Buffers
**File:** [src/entities/Laser.js](src/entities/Laser.js) (60 px) vs [src/entities/Missile.js](src/entities/Missile.js) (80 px)

No documentation explains the difference. Use a shared `PROJECTILE_BOUNDS_BUFFER` constant or at minimum add a comment.

---

### L8 – No Validation of MenuScene Keyboard Shortcut Indices
**File:** [src/scenes/MenuScene.js](src/scenes/MenuScene.js) · ~lines 300–301

```js
kb.on('keydown-ONE', () => { this._modeCursor = 0; this._confirm(); });
kb.on('keydown-TWO', () => { this._modeCursor = 1; this._confirm(); });
```

Hardcoded indices will go out of bounds if MODES grows. Use `Math.min(index, MODES.length - 1)` or `index % MODES.length`.

---

## Summary

| Severity | Count |
|----------|-------|
| High     | 2     |
| Medium   | 6     |
| Low      | 8     |
| **Total**| **16**|

### Fix Priority

1. **Fix now** — H1 (AI jump inverted), H2 (AI missile range backwards)
2. **Before next playtest** — M1 (laser race condition), M2 (null input crash), M3 (dead AI deciding)
3. **Before release** — M4–M6, L1–L8
