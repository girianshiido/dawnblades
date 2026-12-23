import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "./engine.js";
test("tap, hire, accumulate, forge", () => {
  const s = E.fresh();
  assert.equal(E.recruit(s, 0, 1), false);
  for (let i = 0; i < 8; i++) E.strike(s);
  assert(E.recruit(s, 0, 1));
  assert.equal(s.light, 0);
  E.tick(s, 40);
  assert(s.light >= 25);
  const tap = E.stats(s).tap;
  assert(E.buy(s, 0));
  assert(E.stats(s).tap > tap);
  assert(!E.buy(s, 0));
});
test("max and 10 cap purchases and never overspend", () => {
  for (let i = 0; i < 3; i++)
    for (let n = 1; n < 80; n++) {
      const s = E.fresh();
      s.light = E.price(s, i, n);
      assert.equal(E.quote(s, i, 10)[0], Math.min(10, n));
      assert(E.recruit(s, i, 1800));
      assert.equal(s.light, 0);
      assert.equal(s.levels[i], n);
    }
});
test("overshoot, islands and bonds", () => {
  const s = E.fresh();
  for (let n = 0; n < 24; n++) E.produce(s, E.hp(s));
  assert.equal(E.island(s), 1);
  assert(s.seen.every((n) => n === 4));
  s.bond = 1;
  assert.equal(E.stats(s).tap, 1.24);
  E.produce(s, 1e16);
  assert(s.kills > 96);
});
test("rebirth is gated and preserves permanent bonuses", () => {
  const s = E.fresh();
  assert(!E.rebirth(s));
  s.best = 40;
  s.levels[0] = 10;
  E.produce(s, 85000);
  E.buy(s, 0);
  assert(E.rebirth(s));
  assert.equal(s.light, 0);
  assert.equal(s.levels[0] + s.items[0] + s.kills, 0);
  assert.equal(s.echo, 40);
  assert.equal(s.shards, 1);
  assert(E.stats(s).ps > 1);
  let aura = E.aura(s);
  assert(E.buy(s, 0, true));
  assert.equal(E.aura(s), aura);
  assert(E.valid(JSON.parse(JSON.stringify(s))));
});
test("offline matches foreground including boost and auto-buy and caps at 8 hours", () => {
  const s = E.fresh();
  s.levels = [4, 5, 0];
  s.charge = 100;
  s.gifts[5] = 1;
  E.overdrive(s);
  const t = structuredClone(s);
  E.tick(s, 70);
  for (let i = 0; i < 70; i++) E.tick(t, 1);
  assert.deepEqual(t, s);
  s.auto = false;
  const u = structuredClone(s);
  E.tick(s, 28800);
  E.tick(u, 89999);
  assert.deepEqual(u, s);
});
test("refrains, goals and save validation", () => {
  const s = E.fresh();
  assert.equal(E.refrain(s.chain)[2], 2);
  assert.equal(E.refrain([0, 2, 1])[2], 3);
  assert.equal(E.refrain([1, 0, 1])[2], 1);
  assert.equal(E.refrain([1, 1, 1])[2], 0);
  s.taps = 25;
  assert(E.claim(s, 0));
  assert(!E.claim(s, 0));
  assert(!E.valid({ ...s, chain: [2, 4, 0] }));
  assert(!E.valid({ ...s, levels: [1, -1, 0] }));
  assert(!E.valid({ ...s, light: Infinity }));
});
