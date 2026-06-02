const assert = require("node:assert/strict");
const test = require("node:test");

const { getMultiplier, resolveRoll, resolveWin } = require("../src/engine/game");
const { secureRoll } = require("../src/engine/rng");

test("secureRoll returns a die face in range", () => {
  for (let i = 0; i < 100; i += 1) {
    const roll = secureRoll();
    assert.equal(Number.isInteger(roll), true);
    assert.equal(roll >= 1, true);
    assert.equal(roll <= 6, true);
  }
});

test("resolveRoll increments streak only on six", () => {
  const round = { streak: 0 };
  assert.deepEqual(resolveRoll(6, round), { status: "win_continue", streak: 1 });
  assert.equal(round.streak, 1);
  assert.deepEqual(resolveRoll(4, round), { status: "loss", streak: 1 });
});

test("resolveWin supports multi-dice modes", () => {
  assert.equal(resolveWin([2, 6], "double_odds"), true);
  assert.equal(resolveWin([2, 5], "double_odds"), false);
  assert.equal(resolveWin([6, 6], "double_sixes"), true);
  assert.equal(resolveWin([6, 5], "double_sixes"), false);
});

test("multiplier table supports zero streak and capped streaks", () => {
  assert.equal(getMultiplier(0), 0);
  assert.equal(getMultiplier(1), 5.7);
  assert.equal(getMultiplier(2), 18);
  assert.equal(getMultiplier(99), 360);
  assert.equal(getMultiplier(1, "double_odds"), 3.1);
  assert.equal(getMultiplier(1, "double_sixes"), 10);
});
