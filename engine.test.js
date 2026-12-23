import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "./engine.js";
function simulateHit(s, amount) {
  E.land(s, { hero: 0, amount, finisher: false, counter: false });
}
test("Kael starts hired, earns Light and upgrades for 8", () => {
  const s = E.fresh();
  assert.equal(E.recruit(s, 0, 1), false);
  assert.equal(E.price(s, 0), 8);
  assert.equal(E.stats(s).ps, 0.7);
  for (let i = 0; i < 6; i++) E.strike(s);
  const balance = s.light;
  assert(E.recruit(s, 0, 1));
  assert.equal(s.light, balance - 8);
  E.tick(s, 20);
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
      assert.equal(s.levels[i], n + (i === 0 ? 1 : 0));
    }
});
test("overshoot, islands and bonds", () => {
  const s = E.fresh();
  for (let n = 0; n < 24; n++) simulateHit(s, E.hp(s));
  assert.equal(E.island(s), 1);
  assert(s.seen.every((n) => n === 4));
  s.bond = 1;
  assert.equal(E.stats(s).tap, 1.24 * (1 + 0.7 * 0.025));
  simulateHit(s, 1e16);
  assert(s.kills > 96);
});
test("rebirth is gated and preserves permanent bonuses", () => {
  const s = E.fresh();
  assert(!E.rebirth(s));
  s.best = 40;
  s.levels[0] = 10;
  simulateHit(s, 85000);
  E.buy(s, 0);
  assert(E.rebirth(s));
  assert.equal(s.light, 0);
  assert.equal(s.levels[0] + s.items[0] + s.kills, 1);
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
  for (const key of Object.keys(s)) {
    if (typeof s[key] === "number")
      assert(Math.abs(t[key] - s[key]) < 1e-7, key);
    else assert.deepEqual(t[key], s[key]);
  }
  s.auto = false;
  const u = structuredClone(s);
  E.tick(s, 28800);
  E.tick(u, 89999);
  assert.deepEqual(u, s);
});
test("refrains, goals and save validation", () => {
  const s = E.fresh();
  assert.equal(E.refrain(s.chain)[2], 0);
  assert.equal(E.refrain([0, 1, 2])[2], 2);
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
test("a v1 save is upgraded without dropping Light or playing absent heroes", () => {
  const old = {
    ...E.fresh(),
    v: 1,
    levels: [0, 0, 0],
    light: 4567,
    leader: 1,
    chain: [1, 0, 2],
  };
  delete old.pattern;
  delete old.combo;
  delete old.scales;
  const s = E.restore(old);
  assert(E.valid(s));
  assert.equal(s.light, 4567);
  assert.deepEqual(s.levels, [1, 0, 0]);
  assert.deepEqual(s.chain, [0, 0, 0]);
  assert.equal(s.leader, 0);
  assert.equal(E.changeNote(s, 2), false);
  E.recruit(s, 2, 1);
  assert.deepEqual(s.chain, [0, 0, 2]);
  E.changeNote(s, 1);
  assert.deepEqual(s.chain, [0, 2, 2]);
  E.recruit(s, 1, 1);
  assert.deepEqual(s.chain, [1, 2, 2]);
  s.run = 100000;
  s.kills = 18;
  s.leader = 2;
  assert(E.rebirth(s));
  assert.equal(s.leader, 0);
  assert.deepEqual(s.chain, [0, 0, 0]);
  s.shards = 3;
  E.buy(s, 3, true);
  assert.deepEqual(s.chain, [1, 2, 2]);
});
test("all 27 arrangements play in order and trigger the correct third art", () => {
  for (let n = 0; n < 27; n++) {
    const s = E.fresh();
    s.levels = [1, 1, 1];
    s.pattern = [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9)];
    E.syncParty(s);
    const { tap, passive } = E.stats(s);
    const a = E.strike(s),
      b = E.strike(s),
      c = E.strike(s);
    assert.deepEqual([a.hero, b.hero, c.hero], s.pattern);
    assert.equal(a.amount, tap);
    assert.equal(b.amount, tap);
    assert(c.finisher && !a.finisher && !b.finisher);
    assert.equal(c.amount, [3 * tap, tap + passive, 2 * tap][c.hero]);
    assert.equal(s.charge, c.hero === 2 ? 17.5 : 7.5);
    assert.equal(s.combo, 0);
  }
});
test("scale allocation, refund and reset after clearing dragons", () => {
  const s = E.fresh();
  assert(!E.infuse(s, 0));
  for (let i = 0; i < 12; i++) simulateHit(s, E.hp(s));
  assert.equal(E.available(s), 2);
  const base = E.stats(s);
  assert(E.infuse(s, 1));
  assert(E.infuse(s, 2));
  assert(!E.infuse(s, 0));
  assert.equal(E.stats(s).passive, base.passive * 1.2);
  assert.equal(E.stats(s).loot, base.loot * 1.6);
  E.refund(s);
  assert.deepEqual(E.stats(s), base);
  assert(E.infuse(s, 0));
  assert.equal(E.stats(s).tap, base.tap * 1.35);
  s.run = 1e5;
  s.kills = 18;
  E.rebirth(s);
  assert.equal(E.available(s), 0);
  assert(E.valid(s));
});
test("Light streams between attacks. HP changes only at contact", () => {
  const s = E.fresh(),
    log = [];
  const check = (hit) => log.push(hit.dealt);
  E.tick(s, 2.39, check);
  assert(s.light > 1.6);
  assert(s.focus > 0.99);
  assert.equal(s.progress, 0);
  assert.equal(log.length, 0);
  E.tick(s, 0.01, check);
  assert.equal(log.length, 1);
  assert(Math.abs(log[0] - 1.68) < 1e-10);
  assert.equal(s.progress, log[0]);
  assert(s.focus < 1e-8);
  E.tick(s, 0.5, check);
  assert.equal(s.progress, log[0]);
  const prev = s.progress,
    attack = E.prepare(s),
    focus = s.focus;
  assert.equal(s.progress, prev);
  const result = E.land(s, attack);
  assert.equal(s.progress, prev + result.dealt);
  assert.equal(s.focus, focus + 0.1);
  const interval = E.period(s);
  s.levels[1] = 5;
  assert(E.period(s) < interval);
});
test("a spirit can delay but cannot steal Light or banked damage", () => {
  const s = E.fresh();
  const log = [];
  E.tick(s, 7.1, undefined, (enemy, loss) => log.push([enemy, loss]));
  assert.deepEqual(log, [[0, 0.25]]);
  assert(Math.abs(s.light - 7.1 * 0.7) < 1e-9);
  const hp = s.progress;
  E.tick(s, 0.69);
  assert.equal(s.progress, hp);
  E.tick(s, 0.01);
  assert(s.progress > hp);
  assert(Math.abs(s.progress - s.light) < 1e-9);
  s.kills = 4;
  s.enemyClock = 7.7;
  s.focus = 0.6;
  E.tick(s, 0.1, undefined, (enemy, loss) => log.push([enemy, loss]));
  assert.deepEqual(log[1], [4, 0.45]);
});
test("countering cancels the telegraph, triples damage, keeps base income and adds 30 Focus", () => {
  const s = E.fresh();
  s.enemyClock = 7;
  const hit = E.prepare(s);
  assert(hit.counter);
  assert.equal(s.counters, 1);
  assert.equal(s.progress, 0);
  E.tick(s, 0.18, undefined, () => assert.fail("countered attack"));
  const wallet = s.light,
    focus = s.focus;
  const result = E.land(s, hit);
  assert.equal(s.light, wallet + hit.amount);
  assert.equal(s.progress, hit.amount * 3);
  assert.equal(s.focus, focus + 0.3);
  assert(!E.canCounter(s));
  assert.equal(result.loot, 0);
  s.focus = 0.95;
  const burst = E.strike(s);
  assert(burst.burst > 0);
  assert.equal(s.pendingPower, 0);
  assert(s.focus < 0.1);
});
test("defeating a spirit resets its attack clock and a saved partial charge survives", () => {
  const s = E.fresh();
  E.tick(s, 5);
  const restored = E.restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(restored, s);
  restored.progress = E.hp(s) - 0.1;
  E.strike(restored);
  assert.equal(restored.kills, 1);
  assert.equal(restored.enemyClock, 0);
  assert(!E.valid({ ...restored, focus: 1 }));
  assert(!E.valid({ ...restored, enemyClock: 30 }));
});
test("each rebirth checks run Light and dragons independently, then raises the target", () => {
  const s = E.fresh();
  let money = 0,
    bosses = 0;
  for (let tier = 0; tier < 50; tier++) {
    const [light, dragons] = E.target(tier);
    assert(light > money && dragons >= bosses);
    money = light;
    bosses = dragons;
    s.run = light * 0.99;
    s.kills = dragons * 6;
    assert.equal(E.rebirth(s), false);
    s.kills--;
    s.run = light;
    assert.equal(E.rebirth(s), false);
    s.kills++;
    const reward = E.gain(s);
    s.run *= 4;
    assert(E.gain(s) > reward);
    assert(E.rebirth(s));
    assert.equal(E.gain(s), 0);
    assert.equal(s.tier, tier + 1);
    assert(E.valid(s));
  }
});
test("many old rebirths do not skip past stages a player has reached", () => {
  const s = E.restore({ ...E.fresh(), v: 1, runs: 55, record: 25 });
  assert.equal(s.tier, 1);
  assert.equal(s.runs, 55);
});
test("levels grant real HP, reserves heal and a counter heals only the leader", () => {
  const s = E.fresh();
  s.levels = [1, 1, 1];
  assert.deepEqual(
    s.levels.map((_, i) => E.maxHP(s, i)),
    [30, 24, 27],
  );
  s.light = 20000;
  for (let i = 0; i < 3; i++) E.recruit(s, i, 1);
  assert.deepEqual(
    s.levels.map((_, i) => E.maxHP(s, i)),
    [36, 28, 32],
  );
  s.kills = 12;
  s.wounds = [20, 15, 12];
  E.tick(s, 5);
  assert.equal(E.health(s, 0), 16);
  assert.equal(E.health(s, 1), 15);
  assert.equal(E.health(s, 2), 23);
  assert(E.swap(s));
  assert.equal(s.leader, 1);
  E.tick(s, 2);
  const before = E.health(s, 1);
  assert(E.strike(s).counter);
  assert.equal(E.health(s, 1), before + 6);
  E.tick(s, 2);
  assert(E.health(s, 0) > 16);
  assert(E.valid(s));
});
test("KO transfers command, restores the chosen refrain and never causes permanent death", () => {
  const s = E.fresh();
  s.levels = [1, 1, 1];
  s.pattern = [0, 1, 2];
  E.syncParty(s);
  s.wounds[0] = 29;
  s.enemyClock = 7;
  E.tick(s, 0.1);
  assert.equal(s.rest[0], 60);
  assert.equal(s.leader, 1);
  assert.deepEqual(s.chain, [1, 1, 2]);
  assert(!E.rally(s));
  assert(E.valid(s));
  const t = E.restore(JSON.parse(JSON.stringify(s)));
  t.levels[1] = 100;
  t.kills = 72;
  t.rest[0] = 1;
  E.tick(t, 1);
  assert.equal(E.health(t, 0), 30);
  assert.deepEqual(t.chain, t.pattern);
  assert(E.valid(t));
});
test("KO backoff is individual, stops at 8 minutes, supports Rally and clears on rebirth", () => {
  const s = E.fresh();
  for (const seconds of [60, 120, 240, 480, 480]) {
    s.kills = 48;
    s.wounds[0] = 29;
    s.enemyClock = E.enemyPeriod(s) - 0.1;
    E.tick(s, 0.1);
    assert(E.down(s));
    assert.equal(s.rest[0], seconds);
    assert.equal(E.health(s, 0), 0);
    assert(E.rally(s));
    assert.equal(s.rest[0], seconds - 5);
    const balance = s.light,
      progress = s.progress;
    E.tick(s, seconds - 5);
    assert(!E.down(s));
    assert.equal(s.progress, progress);
    assert.equal(s.light, balance);
    assert.equal(E.health(s, 0), 30);
    assert(E.valid(s));
  }
  s.run = 1e6;
  assert(E.rebirth(s));
  assert.deepEqual(s.knockouts, [0, 0, 0]);
  assert.deepEqual(s.rest, [0, 0, 0]);
});
test("an eight hour absence respects recovery and matches small ticks", () => {
  const s = E.fresh();
  s.levels = [2, 2, 2];
  s.kills = 60;
  s.pattern = [1, 2, 0];
  E.syncParty(s);
  const t = structuredClone(s);
  E.tick(s, 28800);
  for (let i = 0; i < 2880; i++) E.tick(t, 10);
  for (const key of ["wounds", "rest", "knockouts"])
    s[key].forEach((v, i) => assert(Math.abs(v - t[key][i]) < 0.0001, key));
  assert(Math.abs(s.progress - t.progress) < 0.001);
  assert(Math.abs(s.light - t.light) < 0.001);
  assert(E.valid(s));
  assert(E.valid(t));
});
test("a resting reserve earns Light, a KO hero earns none until recovery", () => {
  const s = E.fresh();
  s.levels = [1, 1, 1];
  s.kills = 30;
  s.wounds = [0, 5, 27];
  s.rest = [0, 0, 2];
  assert.deepEqual(E.stats(s).each, [0.7, 3, 0]);
  E.tick(s, 2);
  assert.equal(s.light, 7.4);
  assert.equal(E.stats(s).each[2], 18);
  E.tick(s, 0.1);
  assert(Math.abs(s.light - 9.57) < 1e-8);
});
test("solo or duo KO allows Rally with no Light even with an echo", () => {
  for (const size of [1, 2]) {
    const s = E.fresh();
    s.echo = 60;
    for (let i = 0; i < size; i++) {
      s.levels[i] = 1;
      s.rest[i] = 8;
    }
    assert(!E.defeated(s));
    assert.equal(E.stats(s).ps, 0);
    E.tick(s, 2);
    assert.equal(s.light, 0);
    assert(E.rally(s));
    E.tick(s, 1);
    assert(!E.down(s));
    assert.equal(s.light, 0);
    E.tick(s, 1);
    assert(s.light > 0);
  }
});
test("the third simultaneous KO freezes combat, passive income, timers and purchases", () => {
  const s = E.fresh();
  s.levels = [1, 1, 1];
  s.wounds = [29, 24, 27];
  s.rest = [0, 50, 45];
  s.kills = 48;
  s.enemyClock = E.enemyPeriod(s) - 0.1;
  s.light = 500;
  s.charge = 100;
  s.run = 100000;
  s.gifts[5] = 1;
  s.beat = 0.9;
  const t = structuredClone(s);
  E.tick(s, 0.1);
  E.tick(t, 28800);
  assert.deepEqual(t, s);
  assert(E.defeated(s));
  assert.equal(E.stats(s).ps, 0);
  const frozen = structuredClone(s);
  assert(!E.rebirth(s));
  assert(!E.overdrive(s));
  assert(!E.rally(s));
  E.tick(s, 200);
  E.strike(s);
  assert.deepEqual(s, frozen);
  assert(E.valid(s));
  assert(!E.playable(E.restore(structuredClone(s))));
  assert.deepEqual(s, frozen);
});
test("a recovery at the instant of impact prevents a team wipe", () => {
  const s = E.fresh();
  s.levels = [1, 1, 1];
  s.wounds = [29, 24, 27];
  s.rest = [0, 0.1, 15];
  s.enemyClock = 7;
  E.tick(s, 0.1);
  assert(!E.defeated(s));
  assert.equal(s.leader, 1);
});

test("loading the last live snapshot retains all wounds, combat timers and enemy damage", () => {
  const s = E.fresh();
  Object.assign(s, {
    levels: [4, 3, 2],
    wounds: [47, 32, 32],
    rest: [0, 59, 46],
    knockouts: [1, 1, 1],
    kills: 4,
    progress: 35,
    enemyClock: 7.7,
    focus: 0.25,
    charge: 35,
    light: 1389,
    pattern: [0, 1, 2],
  });
  E.syncParty(s);
  const saved = JSON.stringify(s);
  E.tick(s, 28800);
  assert(E.defeated(s));
  const loaded = E.restore(JSON.parse(saved));
  assert(E.playable(loaded));
  assert.deepEqual(loaded, JSON.parse(saved));
  assert.equal(E.health(loaded, 0), 1);
  assert.equal(E.hp(loaded) - loaded.progress, 55);
  assert(E.canCounter(loaded));
  assert(E.strike(loaded).counter);
  E.tick(loaded, 0.2);
  assert(E.playable(loaded));
});
test("a smaller party can reload and Rally, but no save means no continuation", () => {
  const s = E.fresh();
  s.rest[0] = 10;
  assert(E.playable(s));
  assert(E.rally(s));
  assert(!E.playable(null));
});
