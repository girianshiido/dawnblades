import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "./engine.js";
const N=E.stageSize;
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
  for (let n = 0; n < 4*N; n++)
    simulateHit(s, (E.hp(s) - s.progress) / E.damageMultiplier(s) + 1e-6);
  assert.equal(E.island(s), 1);
  assert.equal(s.seen[5],4);
  assert.equal(s.seen.slice(0,5).reduce((a,b)=>a+b),4*(N-1));
  s.bond = 1;
  assert(Math.abs(E.stats(s).tap-(1+E.rank(s,0)*.12)*(1+E.stats(s).passive*.025))<1e-10);
  simulateHit(s, 1e18);
  assert(s.kills > 16*N);
});
test("rebirth is gated and preserves permanent bonuses", () => {
  const s = E.fresh();
  assert(!E.rebirth(s));
  s.best = 40;
  s.levels[0] = 10;
  s.run=s.light=85000;
  while(s.kills<3*N) simulateHit(s,(E.hp(s)-s.progress)/E.damageMultiplier(s)+1e-6);
  E.buy(s, 0);
  assert(E.rebirth(s));
  assert.equal(s.light, 0);
  assert.equal(s.levels[0] + s.items[0] + s.kills, 1);
  assert.equal(s.best, 40);
  assert(s.shards>=1);
  assert(E.stats(s).ps > 1);
  let aura = E.aura(s);
  assert(E.buy(s, 0, true));
  assert.equal(E.aura(s), aura);
  assert(E.valid(JSON.parse(JSON.stringify(s))));
});
test("large active ticks match small active ticks, including boost and auto-buy", () => {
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
  s.kills = 3*N;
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
    assert.equal(
      s.charge,
      2.5 + (a.hero === 2 ? 3 : 0),
    );
    assert.equal(s.combo, 0);
  }
});
test("scale allocation, refund and reset after clearing dragons", () => {
  const s = E.fresh();
  assert(!E.infuse(s, 0));
  for (let i = 0; i < 2*N; i++)
    simulateHit(s, (E.hp(s) - s.progress) / E.damageMultiplier(s) + 1e-6);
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
  s.kills = 3*N;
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
  assert.equal(s.focus, focus + 0.13);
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
test("Strike cannot parry; Guard has a cooldown and a precise parry window", () => {
  const s = E.fresh();
  s.enemyClock = 7;
  const hit = E.prepare(s);
  assert(!hit.counter);
  assert.equal(s.counters, 0);
  assert.equal(s.enemyClock, 7);
  const old = (s.wounds[0] = 10);
  const perfect = E.guard(s);
  assert.equal(perfect.kind, "perfect");
  assert.equal(s.counters, 1);
  assert.equal(s.enemyClock, 0);
  assert.equal(s.wounds[0], old - 4);
  assert(s.focus >= 0.18);
  assert(!E.guard(s));
  E.tick(s, 4);
  assert.equal(s.guardCD, 0);
  s.enemyClock = E.enemyPeriod(s) - 0.9;
  assert.equal(E.guard(s).kind, "block");
  assert(s.ward);
  const expected = E.incomingDamage(s);
  E.tick(s, 0.9);
  assert.equal(s.wounds[0], old - 4 + expected);
  assert(!s.ward);
  s.guardCD = 0;
  s.enemyClock = 0;
  assert.equal(E.guard(s).kind, "early");
  assert(!s.ward);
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
    s.kills = dragons * N;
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
  s.kills = 2*N;
  s.wounds = [20, 15, 12];
  E.tick(s, 5);
  assert.equal(E.health(s, 0), 16);
  assert.equal(E.health(s, 1), 16);
  assert.equal(E.health(s, 2), 24);
  assert(E.swap(s));
  assert.equal(s.leader, 1);
  E.tick(s, 2);
  const before = E.health(s, 1);
  s.enemyClock = E.enemyPeriod(s) - 0.2;
  assert.equal(E.guard(s).kind, "perfect");
  assert.equal(E.health(s, 1), before + 4);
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
  t.kills = 12*N;
  t.rest[0] = 1;
  E.tick(t, 1);
  assert.equal(E.health(t, 0), 30);
  assert.deepEqual(t.chain, t.pattern);
  assert(E.valid(t));
});
test("KO backoff is individual, stops at 8 minutes, supports Rally and clears on rebirth", () => {
  const s = E.fresh();
  for (const seconds of [60, 120, 240, 480, 480]) {
    s.kills = 0;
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
  s.kills = 8*N;
  s.record = 8*N;
  assert(E.rebirth(s));
  assert.deepEqual(s.knockouts, [0, 0, 0]);
  assert.deepEqual(s.rest, [0, 0, 0]);
});
test("long active tick matches small ones through Game Over", () => {
  const s = E.fresh();
  s.levels = [2, 2, 2];
  s.kills = 10*N;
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
  s.kills = 5*N;
  s.wounds = [0, 5, 27];
  s.rest = [0, 0, 2];
  assert(Math.abs(E.stats(s).each[0]-.525)<1e-10);
  assert.deepEqual(E.stats(s).each.slice(1),[3,0]);
  E.tick(s, 2);
  assert(Math.abs(s.light-7.05)<1e-10);
  assert.equal(E.stats(s).each[2], 18);
  E.tick(s, 0.1);
  assert(Math.abs(s.light - 9.2025) < 1e-8);
});
test("solo or duo KO allows Rally with no Light even with high lifetime tap record", () => {
  for (const size of [1, 2]) {
    const s = E.fresh();
    s.best = 60;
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
  s.kills = 8*N;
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
    kills: 34,
    progress: 1,
    enemyClock: 0,
    focus: 0.25,
    charge: 35,
    light: 1389,
    pattern: [0, 1, 2],
  });
  s.progress=E.hp(s)*.4; s.enemyClock=E.enemyPeriod(s)-.1;
  E.syncParty(s);
  const saved = JSON.stringify(s);
  E.tick(s, 28800);
  assert(E.defeated(s));
  const loaded = E.restore(JSON.parse(saved));
  assert(E.playable(loaded));
  assert.deepEqual(loaded, JSON.parse(saved));
  assert.equal(E.health(loaded, 0), 1);
  assert.equal(loaded.progress,E.hp(loaded)*.4);
  assert(E.canCounter(loaded));
  assert.equal(E.guard(loaded).kind, "perfect");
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
test("KO levels are forbidden across bulk, auto-buy and Head Start", () => {
  const s = E.fresh();
  Object.assign(s, {
    levels: [2, 8, 0],
    rest: [10, 0, 0],
    wounds: [36, 0, 0],
    leader: 1,
    light: 1e5,
    shards: 3,
  });
  s.gifts[5] = 1;
  for (const qty of [1, 10, 1800]) {
    assert.deepEqual(E.quote(s, 0, qty), [0, Infinity]);
    assert(!E.recruit(s, 0, qty));
  }
  assert.equal(E.stats(s).each[0], 0);
  E.tick(s, 2);
  assert.equal(s.levels[0], 2);
  assert(E.buy(s, 3, true));
  assert.equal(s.levels[0], 2);
  assert.equal(s.pendingLevels[0], 5);
  E.tick(s, 8);
  assert(s.levels[0] >= 7);
  assert.equal(s.pendingLevels[0], 0);
  assert(E.valid(s));
});
test("manual and automatic recruitment preserve the current healthy leader", () => {
  const s = E.fresh();
  s.light = 10000;
  assert(E.recruit(s, 1, 1));
  assert.equal(s.leader, 0);
  assert(E.leadWith(s, 1));
  assert(E.recruit(s, 2, 1));
  assert.equal(s.leader, 1);
});
test("any recruited size can lose after the tutorial; absence changes only KO recovery", () => {
  for(let n=1;n<=3;n++) {
    const s=E.fresh();
    Object.assign(s,{kills:2*N,record:2*N,runRecord:2*N,levels:[1,n>=2?1:0,n>=3?1:0],wounds:[29,n>=2?24:0,n>=3?27:0],rest:[0,n>=2?20:0,n>=3?25:0]});
    s.enemyClock=E.enemyPeriod(s)-.1;
    const active=structuredClone(s);
    E.tick(active,1);
    assert(E.defeated(active));
    const fallen=structuredClone(active);
    E.tick(active,3600,undefined,undefined,true);
    assert.deepEqual(active,fallen);
    const paused=structuredClone(s);
    E.tick(paused,3600,undefined,undefined,true);
    assert(!E.defeated(paused));assert.equal(paused.wounds[0],29);
    for(const key of ["run","light","progress","enemyClock","focus","charge","boost","boostCD","guardCD","kills","enemyTurns","xp","items","levels"]) assert.deepEqual(paused[key],s[key],key);
    assert(paused.rest.every(t=>t===0));assert(E.valid(paused));
  }
});
test("Aether Drake crystal bonus records each bonded dragon only", () => {
  const s = E.fresh();
  s.seen[5] = 127;
  s.kills = 3*N;
  s.record = 3*N;
  s.run = 100000;
  const before = E.gain(s);
  s.bond = 6;
  assert.equal(E.gain(s), before);
  s.kills = 4*N-1;
  s.record = 4*N-1;
  s.progress = E.hp(s) * 0.99;
  simulateHit(s, E.hp(s) - s.progress);
  assert(s.drakeBond > 0 && s.drakeBond < 0.01);
  const a = E.gain(s);
  s.bond = 0;
  assert.equal(E.gain(s), a);
  assert(E.rebirth(s));
  assert.equal(s.drakeBond, 0);
});
test("each first and second note has a distinct tactical effect", () => {
  for (let i = 0; i < 3; i++) {
    const s = E.fresh();
    s.levels = [1, 1, 1];
    s.pattern = [i, i, 0];
    s.wounds = [10, 10, 10];
    E.syncParty(s);
    E.strike(s);
    if (i === 0) assert.equal(s.focus, 0.13);
    if (i === 1) assert(s.wounds[0] < 10);
    if (i === 2) assert.equal(s.charge, 5.5);
    E.strike(s);
    if (i === 0) assert(s.ward);
    if (i === 1) assert(s.wounds[1] < 10 && s.wounds[2] < 10);
    if (i === 2) assert(s.mark);
    E.strike(s);
    assert(!s.mark);
  }
});
test("islands change rotation, recovery, prices and finisher power; guardian armour can be pierced", () => {
  const s = E.fresh();
  s.levels = [10, 10, 10];
  s.kills = 4*N;
  s.record = 4*N;
  assert(E.leadWith(s, 1));
  assert(s.ward);
  assert(Math.abs(E.reserveRate(s)-.0375)<1e-10);
  const cost = E.cost(s, 1);
  s.kills = 8*N;
  s.record = 8*N;
  assert.equal(E.cost(s, 1), Math.ceil(cost * 0.8));
  s.combo = 2;
  const a = E.nextStrike(s).amount;
  s.kills = 12*N;
  s.record = 12*N;
  assert.equal(E.nextStrike(s).amount, a * 1.5);
  s.kills = 3;
  s.progress = 0;
  assert.equal(E.damageMultiplier(s), 0.55);
  assert.equal(E.damageMultiplier(s, true), 1);
});
test("Dawn paths and benefit-ranked forge automation unlock progressively", () => {
  const s = E.fresh();
  assert(!E.chooseDoctrine(s, 1));
  s.runs = 1;
  assert(E.chooseDoctrine(s, 2));
  assert(!E.chooseDoctrine(s, 3));
  s.kills = N;
  assert(!E.chooseDoctrine(s, 1));
  s.kills = 0;
  s.runs = 6;
  assert(E.chooseDoctrine(s, 4));
  s.road = s.record = 16*N-1;
  assert(E.familiarRoad(s) > 1);
  s.kills = 14*N;
  assert.equal(E.familiarRoad(s), 1);
  s.kills = 0;
  s.light = 1e6;
  s.forgeAuto = true;
  s.forgeOrder = 1;
  E.tick(s, 1);
  assert.deepEqual(
    s.items,
    E.forge.map(() => 0),
  );
  s.record = 16*N;
  E.tick(s, 1);
  assert.equal(s.items.reduce((a,b)=>a+b,0),1);
  assert(E.valid(s));
});
test("2.2.1 saves migrate without losing wounds, progress or spent upgrades", () => {
  const s = E.fresh();
  s.v = 2;
  s.levels = [10, 5, 0];
  s.rest = [0, 5, 0];
  s.wounds = [3, 40, 0];
  s.light = 10e6;
  s.kills = 42;
  s.record = 42;
  s.items[2] = 1;
  for (const k of [
    "camp",
    "guardCD",
    "ward",
    "mark",
    "pendingLevels",
    "drakeBond",
    "stageBond",
    "doctrine",
    "road",
    "forgeOrder",
    "forgeAuto","xp","runRecord","retreats","training",
  ])
    delete s[k];
  const r = E.restore(s);
  assert.equal(r.v, 10);
  assert.equal(r.kills,7*N);
  for (const k of ["levels", "rest", "wounds", "light", "items"])
    assert.deepEqual(r[k], s[k]);
  assert(E.valid(r));
});
test("first 10 rebirths remain reachable with deliberate guards and routine upgrades", () => {
  const s = E.fresh();
  let time = 0,
    successful = 0,
    parries = 0;
  while (successful < 10 && time < 18000) {
    E.tick(s, 0.1,undefined,undefined,false,{oneEncounter:true});
    time += 0.1;
    assert(!E.defeated(s), "party lost during guarded simulation");
    if (E.threat(s) <= 0.38 && E.guard(s,{oneEncounter:true})?.kind === "perfect") parries++;
    const step = Math.round(time * 10);
    if (step % 10 === 0) {
      E.land(s,E.prepare(s),{oneEncounter:true});
      s.best = 10;
    }
    if (step % 50 === 0) {
      E.goals.forEach((_, i) => E.claim(s, i));
      for (let j = 0; j < 20; j++) {
        const costs = s.gifts.map((_, i) => E.cost(s, i, true));
        if (!E.buy(s, costs.indexOf(Math.min(...costs)), true)) break;
      }
      for (let j = 0; j < 700; j++) {
        const costs = [
          ...s.levels.map((n, i) =>
            s.rest[i] || n === 1800 ? Infinity : E.price(s, i),
          ),
          ...s.items.map((_, i) => E.cost(s, i)),
        ];
        if (Math.min(...costs) > s.light) break;
        const i = costs.indexOf(Math.min(...costs));
        if (i < 3) {
          if (!E.recruit(s, i, 1)) break;
        } else if (!E.buy(s, i - 3)) break;
      }
      while (E.infuse(s, 1)) {}
      if (s.kills >= N) s.bond = 2;
      if (s.levels[1] && !s.rest.some(Boolean)) {
        s.pattern = [0, 0, 1];
        E.syncParty(s);
      }
      E.overdrive(s);
    }
    if (E.gain(s)) {
      assert(E.valid(s));
      assert(E.rebirth(s));
      successful++;
      E.chooseDoctrine(s, 1);
    }
  }
  assert.equal(successful, 10);
  assert(parries > 0);
});
test("a regular strike cannot auto-counter or automatically prevent enemy hits", () => {
  const s = E.fresh();
  let blows = 0;
  for (let i = 0; i < 30; i++) {
    E.tick(s, 1, undefined, () => blows++);
    E.strike(s);
  }
  assert(blows > 0);
  assert.equal(s.counters, 0);
});
test("a defeated expedition can retreat even with zero Light; keep all upgrades",()=>{
 const s=E.fresh();Object.assign(s,{kills:5*N,record:5*N,runRecord:5*N,levels:[12,8,2],rest:[60,120,240],knockouts:[1,2,3],xp:[40,30,16],scales:[1,3,1],wounds:[20,20,20],run:15000,total:20000,light:0,drakeBond:2});
 assert(E.defeated(s));assert(E.valid(s));assert(E.retreat(s));
 assert(E.playable(s));assert(!("training" in s));assert.equal(s.light,0);assert.equal(s.kills,5*N-8);assert.equal(s.retreats,1);
 assert.deepEqual(s.levels,[12,8,2]);assert.deepEqual(s.xp,[40,30,16]);assert.deepEqual(s.scales,[1,3,1]);assert.deepEqual(s.knockouts,[1,2,3]);
 assert.deepEqual(s.wounds,[0,0,0]);assert.deepEqual(s.rest,[0,0,0]);assert.equal(s.drakeBond,2);assert.equal(E.available(s),0);assert(E.valid(s));assert(!E.retreat(s));
});
test("retreat costs 25% of current wallet and preserves run earnings, quick snapshots and mastery",()=>{
 const s=E.fresh();Object.assign(s,{kills:3*N+1,record:3*N+1,light:4000,run:120000,rest:[60,0,0],wounds:[30,0,0],xp:[48,0,0],items:[1,2,0,0,0,0,0,0]});
 const quick=structuredClone(s);
 assert(E.retreat(s));assert.equal(s.light,3000);assert.equal(s.run,120000);assert.equal(s.kills,3*N-7);assert.equal(E.mastery(s,0),2);
 assert.equal(quick.light,4000);assert.equal(quick.kills,3*N+1);assert(!E.defeated(s));assert.equal(s.kills,3*N-7);assert.equal(s.runRecord,3*N+1);
 assert(E.valid(s));
});
test("normal battles after a setback yield XP and Light, but do not grant duplicate rewards",()=>{
 const s=E.fresh();Object.assign(s,{kills:3*N,record:3*N,runRecord:3*N,levels:[20,15,5],rest:[60,60,60],wounds:[144,80,47],light:100,run:100,scales:[0,3,0],drakeBond:1,bond:6,seen:[3,3,3,3,3,3]});
 assert(E.retreat(s));assert.equal(s.kills,3*N-8);assert(!("training" in s));
 const before=s.light; const hp=E.maxHP(s,0);
 for(let i=0;i<8;i++)simulateHit(s,(E.hp(s)-s.progress)/E.damageMultiplier(s)+.0001);
 assert.equal(s.kills,3*N);assert.equal(s.record,3*N);assert.equal(s.runRecord,3*N);assert.equal(E.available(s),0);assert.equal(s.drakeBond,1);
 assert(s.light>before);assert(s.xp.every(n=>n>0));assert(E.maxHP(s,0)>hp);
 const prev=E.health(s,s.leader);
 s.enemyClock=E.enemyPeriod(s)-.01;E.tick(s,.01);
 assert(E.health(s,s.leader)<prev);assert(E.valid(s));
});
test("replayed expedition stages never award duplicate scales or bond crystals",()=>{
 const s=E.fresh();Object.assign(s,{kills:3*N+1,runRecord:3*N+1,record:3*N+1,light:500,rest:[60,0,0],wounds:[30,0,0],bond:6,drakeBond:2,scales:[0,3,0],seen:[3,3,3,3,3,3]});
 assert(E.retreat(s));assert.equal(s.kills,3*N-7);
 while(s.kills<3*N) simulateHit(s,(E.hp(s)-s.progress)/E.damageMultiplier(s)+.0001);
 assert.equal(E.available(s),0);assert.equal(s.drakeBond,2);
 while(s.kills<4*N) simulateHit(s,(E.hp(s)-s.progress)/E.damageMultiplier(s)+.0001);
 assert.equal(E.available(s),1);assert(s.drakeBond>2);assert(E.valid(s));
});
test("KO and unrecruited heroes gain no XP; mastery and retreat count reset on rebirth",()=>{
 const s=E.fresh();s.levels=[10,4,0];s.rest=[0,50,0];s.wounds=[0,36,0];s.xp=[11,2,0];
 simulateHit(s,E.hp(s));assert(E.mastery(s,0)>=1);assert.deepEqual(s.xp.slice(1),[2,0]);
 s.kills=3*N;s.record=3*N;s.runRecord=3*N;s.run=100000;s.retreats=4;
 assert(E.rebirth(s));assert.deepEqual(s.xp,[0,0,0]);assert.equal(s.runRecord,0);assert.equal(s.retreats,0);
});
test("legacy v3 last blow and dead parties migrate and remain recoverable",()=>{
 const raw=E.fresh();Object.assign(raw,{v:3,kills:18,record:18,levels:[10,5,0],rest:[60,120,0],wounds:[84,40,0],light:80,scales:[0,3,0]});
 for(const k of ["xp","runRecord","training","retreats"])delete raw[k];
 const s=E.restore(raw);assert.equal(s.v,10);assert(E.defeated(s));assert(E.retreat(s));assert.equal(s.light,60);assert.equal(s.kills,3*N-8);assert(E.valid(s));
});
test("an underpowered, penniless defeated party can progress past its wall with repeated setbacks and zero guards",()=>{
  const s=E.fresh();Object.assign(s,{kills:3*N,runRecord:3*N,record:3*N,levels:[1,1,1],wounds:[30,24,27],rest:[60,60,60],light:0,run:85000,total:85000});
  let attempts=0,cleared=false;
  for(let t=0;t<3600;t++){
    if(E.defeated(s)){
      assert(E.retreat(s));attempts++;
    }
    E.tick(s,1);
    if(t%5===0)for(let j=0;j<100;j++){
      const costs=[...s.levels.map((_,i)=>s.rest[i]?Infinity:E.price(s,i)),...s.items.map((_,i)=>E.cost(s,i))];
      const i=costs.indexOf(Math.min(...costs));if(costs[i]>s.light)break;
      if(!(i<3?E.recruit(s,i,1):E.buy(s,i-3)))break;
    }
    assert(E.valid(s));
    if(s.kills>=4*N){cleared=true;break;}
  }
  assert(cleared);assert(attempts>=2);assert.equal(s.counters,0);assert(s.xp.every(n=>n>0));
});

test("Overdrive cannot recharge while active and cooldown grows with duration",()=>{
 const s=E.fresh();s.levels=[50,50,50];s.items[4]=8;s.pattern=[2,2,2];E.syncParty(s);s.gifts[4]=8;s.charge=100;
 assert(E.overdrive(s));const duration=E.boostDuration(s),lock=E.boostLock(s);assert.equal(s.boostCD,lock);
 for(let t=0;t<duration;t++){for(let j=0;j<20;j++)E.strike(s);E.tick(s,1);if(s.boost)assert.equal(s.charge,0);}
 assert.equal(s.boost,0);assert.equal(s.boostCD,lock);assert.equal(s.charge,0);
 for(let i=0;i<100;i++)E.strike(s);assert(s.charge<100);assert(!E.overdrive(s));
 for(let t=0;t<lock-1;t++){E.strike(s);E.tick(s,1);}
 assert(!E.overdrive(s));E.tick(s,1);assert(E.overdrive(s));assert(E.valid(s));
});
test("legacy training and active overdrive migrate with progress, no double penalty and no instant recharge",()=>{
 const s=E.fresh();Object.assign(s,{v:4,training:true,kills:13,record:18,runRecord:18,light:500,levels:[10,4,0],boost:4,charge:100,boostCD:0});
 const r=E.restore(s);assert.equal(r.v,10);assert(!("training" in r));assert.equal(r.light,500);assert.equal(r.kills,2*N+6);assert.equal(r.charge,0);assert.equal(r.boostCD,15);assert(E.valid(r));
});
test("12 realms introduce 30 distinct species, colored evolutions, rare rewards and coherent enemy scale",()=>{
 const s=E.fresh(),realms=new Set(),ids=new Set(),variants=new Set();let rare=0;
 for(let k=0;k<N*E.realmCycle*3;k++){
  s.kills=k;const m=E.monster(s);realms.add(E.regionIndex(s));ids.add(m.id);variants.add(m.evolution);
  assert.equal(m.family,E.spirit(s));assert(m.height>0&&m.tempo>0);if(m.rare)rare++;
  if(m.family===5)assert(m.height>1.5);
 }
 assert.equal(realms.size,12);assert.equal(ids.size,30);assert.equal(variants.size,3);assert(rare>0);
});


test("queued attacks are exact on save, load and pause, and contact occurs only after remaining active time",()=>{
 const s=E.fresh();s.progress=E.hp(s)-.5;
 const hit=E.prepare(s);assert(E.queueStrike(s,hit,.35));
 const before=structuredClone(s);
 const restored=E.restore(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(restored,before);assert.equal(restored.kills,0);
 E.tick(restored,3600,undefined,undefined,true);
 assert.deepEqual(restored,before);
 E.tick(restored,.34);assert.equal(restored.kills,0);
 E.tick(restored,.01);assert.equal(restored.kills,1);
 assert.equal(restored.queuedHits.length,0);assert(E.valid(restored));
 assert(!E.valid({...s,queuedHits:[{hero:8,remaining:.1,note:0,finisher:false,amount:10}]}));
});
test("default formation changes when heroes join, custom refrain survives KO and Rebirth",()=>{
 const s=E.fresh();s.light=10000;
 assert(E.recruit(s,1,1));assert.deepEqual(s.pattern,[0,1,0]);
 assert(E.recruit(s,2,1));assert.deepEqual(s.pattern,[0,1,2]);
 assert(E.changeNote(s,0));const custom=s.pattern.slice();
 assert(s.customPattern);
 s.rest[1]=60;s.wounds[1]=E.maxHP(s,1);E.syncParty(s);
 E.elapseKO(s,60);assert.deepEqual(s.pattern,custom);
 E.defaultPattern(s,true);E.syncParty(s);assert.deepEqual(s.pattern,[0,1,2]);
 assert(!s.customPattern);
});
test("automatic impacts rotate among conscious heroes without changing the defensive leader",()=>{
 const s=E.fresh();s.levels=[10,5,4];E.defaultPattern(s);E.syncParty(s);
 E.leadWith(s,2);
 const log=[];E.tick(s,7,h=>log.push(h.hero));
 assert.deepEqual(log.slice(0,3),[0,1,2]);assert.equal(s.leader,2);
 s.rest[1]=60;s.wounds[1]=E.maxHP(s,1);E.syncParty(s);
 log.length=0;E.tick(s,5,h=>log.push(h.hero));
 assert(log.length>0&&log.every(i=>i!==1));
});
test("Rebirth eligibility and earned seals survive defeat; extra bosses increase gain",()=>{
 const s=E.fresh();Object.assign(s,{kills:3*N,runRecord:3*N,record:3*N,run:85000,light:300,levels:[1,1,1],wounds:[30,24,27],rest:[60,60,60]});
 const before=E.gain(s);assert(before>0);assert(E.retreat(s));assert.equal(s.kills,3*N-8);assert.equal(E.gain(s),before);
 s.run=1e6;s.runRecord=6*N;assert(E.gain(s)>before);
});
test("geographic rules and achievement thresholds use all twelve realms on every circuit",()=>{
 const s=E.fresh();
 for(let k=0;k<N*E.realmCycle*3;k++){s.kills=k;assert.equal(E.island(s),E.region(s).rule);}
 for(const [i,n] of [[9,20*N],[10,24*N],[11,48*N]]){s.record=n-1;assert(!E.ready(s,i));s.record=n;assert(E.ready(s,i));}
 assert.equal(E.target(9)[1],24);
});
test("new species mechanics: armour exposure, venom, astral drain, spectre resistance and regeneration",()=>{
 const s=E.fresh();
 const seek=kind=>{for(let k=0;k<N*E.realmCycle;k++){s.kills=k;if(E.enemyKind(s)===kind)return;}throw Error(kind);};
 seek("armour");s.levels=[10,1,1];s.enemyClock=E.enemyPeriod(s)-.2;s.progress=0;
 const oldKill=s.kills,before=E.damageMultiplier(s);assert(E.guard(s)?.kind==="perfect");assert.equal(s.kills,oldKill);assert(s.exposed>0);assert(E.damageMultiplier(s)>before);
 // Test repeat reduction without relying on killing the chosen enemy.
 seek("spectre");s.lastAttacker=0;s.repeats=3;s.progress=0;s.exposed=0;
 assert(E.damageMultiplier(s,false,0)<E.damageMultiplier(s,false,1));
 seek("venom");s.enemyClock=E.enemyPeriod(s)-.1;s.focus=0;s.pendingPower=0;s.progress=0;
 E.tick(s,.1);assert(s.venom>0);assert.equal(s.venomHero,s.leader);
 seek("astral");s.enemyClock=E.enemyPeriod(s)-.1;s.charge=50;s.progress=0;
 E.tick(s,.1);assert(s.charge<50);
 const t=E.fresh();t.progress=10;t.lastImpact=3;E.tick(t,.2);assert(t.progress<10);
});
test("rapid taps preserve their direct Light and damage but cannot spam charge or Focus",()=>{
 const s=E.fresh();for(let i=0;i<30;i++)E.strike(s);
 assert(s.light>25);assert(s.charge<=5.5);assert(s.focus<=.13+1e-9);
 const c=s.charge;E.tick(s,.86);E.strike(s);assert(s.charge>c);
});
test("3.3 camp save migrates in place, keeps rewards, HP, and percentage of late foe damaged",()=>{
 const s=E.fresh();Object.assign(s,{v:5,camp:true,kills:143,record:143,runRecord:143,light:1e12,levels:[100,80,60],opened:[9,10],progress:24*1.39**143*3*.25,rest:[0,0,30],wounds:[5,5,100]});
 const r=E.restore(s);assert(r);assert.equal(r.v,10);assert(!("camp" in r));assert.deepEqual(r.opened,[9,10]);assert.equal(r.light,s.light);
 assert(Math.abs(r.progress/E.hp(r)-.25)<1e-9);assert.deepEqual(r.levels,s.levels);
 assert.deepEqual(r.wounds,s.wounds);assert(E.valid(r));
});
test("fights continue past the old 1850-kill ceiling",()=>{
 const s=E.fresh();s.kills=s.record=s.runRecord=1850*N;
 simulateHit(s,E.hp(s)/E.damageMultiplier(s)*1.01);
 assert(s.kills>1850*N);assert(s.allKills>0);assert(E.valid(s));
});

test("veteran migration aligns much older target indices without wiping permanent rewards",()=>{
 const s=E.fresh();Object.assign(s,{v:5,runs:29,tier:29,record:132,kills:100,runRecord:100,earned:125,shards:33,light:10e15});
 const r=E.restore(s);assert(r);assert.equal(r.runs,29);assert.equal(r.earned,125);assert.equal(r.shards,33);assert(E.target(r.tier)[1]<=25);assert(E.valid(r));
});

test("Second Wind upgrades perfect-guard recovery; tap records no longer inflate production",()=>{
  const s=E.fresh();s.levels=[30,1,1];
  const base=E.stats(s).ps;
  s.best=120;
  assert.equal(E.stats(s).ps,base);
  for(let rank=0;rank<=6;rank++){
    s.gifts[2]=rank;s.wounds[0]=E.maxHP(s,0)-1;s.guardCD=0;
    s.enemyClock=E.enemyPeriod(s)-.1;
    const before=s.wounds[0],heal=Math.ceil(E.maxHP(s,0)*(.12+.02*rank));
    assert.equal(E.guard(s,{oneEncounter:true}).kind,"perfect");
    assert.equal(s.wounds[0],Math.max(0,before-heal));
    assert(Math.abs(E.parryRecovery(s)-(.12+.02*rank))<1e-10);
  }
  assert.equal(E.stats(s).ps,E.stats(s).passive);
});
test("migration refunds retired Echo ranks once and keeps records and unrelated purchases",()=>{
  const s=E.fresh();Object.assign(s,{v:7,shards:40,runs:6,tier:3,echo:110,best:70,kills:N-1,record:4*N,runRecord:N-1,levels:[23,17,11],light:1e6});
  s.gifts=[5,3,6,2,1,1];s.progress=E.hp(s)*.42;
  const r=E.restore(s);
  assert(r);assert.equal(r.v,10);assert.equal(r.shards,166);assert.deepEqual(r.gifts,[5,3,0,2,1,1]);
  assert.equal(r.best,110);assert(!("echo" in r));assert.equal(r.light,s.light);
  assert.equal(r.kills,s.kills);assert(Math.abs(r.progress/E.hp(r)-.42)<1e-12);
  assert.deepEqual(E.restore(r),r);
});
test("boss endurance rises at every Rebirth without increasing attack power, speed or chest value",()=>{
  const s=E.fresh();s.levels=[20,15,12];s.kills=N-1;
  let previousHP=0;
  const strength=E.strength(s),period=E.enemyPeriod(s),base=E.baseHP(s);
  for(let runs=0;runs<35;runs++){
    s.runs=runs;s.kills=N-1;s.progress=0;s.focus=0;s.enemyClock=0;
    const hp=E.hp(s);assert(hp>previousHP);previousHP=hp;
    assert.equal(E.strength(s),strength);assert.equal(E.enemyPeriod(s),period);
    assert.equal(E.baseHP(s),base);
    const chest=base*E.stats(s).loot*2;
    const hit=E.land(s,{hero:0,amount:hp*2,finisher:false,note:0},{oneEncounter:true});
    assert.equal(hit.loot,chest);assert.equal(s.kills,N);
  }
});

test("visible combat stops overkill at every boss boundary and preserves queued strikes during the intro",()=>{
  const s=E.fresh();s.kills=s.record=s.runRecord=N-2;
  const policy={bossBoundaries:true,shouldPause:()=>E.spirit(s)===5};
  const hit={hero:0,amount:1e12,finisher:false,note:0};
  E.queueStrike(s,hit,0);E.queueStrike(s,hit,0);
  E.tick(s,.03,undefined,undefined,false,policy);
  assert.equal(s.kills,N-1);
  assert.equal(s.progress,0);
  assert.equal(s.queuedHits.length,1);
  E.tick(s,.03,undefined,undefined,false,{bossBoundaries:true,shouldPause:()=>false});
  assert.equal(s.kills,N);
  assert.equal(s.queuedHits.length,0);
  assert(E.valid(s));
});

test("every stage has exactly 31 regular encounters and a boss, including all 12 realms and subsequent circuits",()=>{
  const s=E.fresh();
  for(let stage=0;stage<3*E.realmCycle;stage++){
    const expectedRegion=Math.floor(stage/E.realmSpan)%E.realms.length;
    for(let i=0;i<N;i++){
      s.kills=stage*N+i;
      assert.equal(E.zone(s),stage);
      assert.equal(E.regionIndex(s),expectedRegion);
      assert.equal(E.encounterNumber(s),i+1);
      assert.equal(E.isBoss(s),i===N-1);
      assert.equal(E.spirit(s)===5,i===N-1);
    }
  }
  assert.equal(N,32);
});

test("even an enormously overpowered Rebirth strike clears just one foe at a time in live combat",()=>{
  const s=E.fresh(),policy={oneEncounter:true,bossBoundaries:true};
  Object.assign(s,{kills:3*N,runRecord:3*N,record:3*N,run:85000,earned:1000,shards:1000,runs:0,best:120});
  s.gifts[0]=14;s.gifts[1]=18;s.gifts[3]=12;
  assert(E.rebirth(s));
  assert.equal(s.kills,0);
  for(let i=0;i<N;i++){
    const hit=E.prepare(s);
    assert(hit.amount>E.hp(s)*100);
    E.land(s,hit,policy);
    assert.equal(s.kills,i+1);
    assert.equal(s.progress,0);
    assert.equal(s.allKills,i+1);
    assert.equal(E.clearedBosses(s),i===N-1?1:0);
  }
  assert.equal(E.zone(s),1);
  assert.equal(E.encounterNumber(s),1);
  assert(E.valid(s));
});

test("automatic attacks and perfect guards also cannot clear more than one enemy per impact",()=>{
  const policy={oneEncounter:true,bossBoundaries:true};
  const s=E.fresh();
  s.levels=[500,400,300];E.defaultPattern(s);E.syncParty(s);
  s.focus=.9;s.pendingPower=1e20;
  const impacts=[];
  E.tick(s,E.untilAttack(s),h=>impacts.push(h),undefined,false,policy);
  assert.equal(impacts.length,1);assert.equal(s.kills,1);
  s.enemyClock=E.enemyPeriod(s)-.1;
  assert.equal(E.guard(s,policy)?.kind,"perfect");assert.equal(s.kills,2);
  assert.equal(s.progress,0);
});

test("all six locations of a v6 stage migrate with the same boss count, family, geographic milestones, and relative damage",()=>{
  for(let stage=0;stage<2*E.realmCycle;stage++)for(let i=0;i<6;i++){
    const s=E.fresh();
    Object.assign(s,{v:6,kills:stage*6+i,record:stage*6+i,runRecord:stage*6+i,road:stage*6,light:1e6,run:1e6,levels:[23,17,11],xp:[120,48,12],
      allKills:stage*6+i,scales:[stage,0,0],seen:[12,12,12,12,12,stage]});
    s.progress=E.hp(s)*.42;s.enemyClock=E.enemyPeriod(s)*.34;
    const species=E.monster(s).id;
    const restored=E.restore(s);
    assert(restored);assert.equal(restored.v,10);assert.equal(E.zone(restored),stage);
    assert.equal(E.clearedBosses(restored),stage);assert.equal(E.monster(restored).id,species);
    assert.equal(E.isBoss(restored),i===5);assert.equal(E.regionIndex(restored),E.regionIndex(s));
    assert(Math.abs(restored.progress/E.hp(restored)-.42)<1e-12);
    assert(Math.abs(restored.enemyClock/E.enemyPeriod(restored)-.34)<1e-12);
    for(const k of ["light","run","levels","xp","scales","seen","allKills"])assert.deepEqual(restored[k],s[k]);
    assert(E.valid(restored));assert.deepEqual(E.restore(restored),restored);
  }
});

test("3.7.1 boss endurance grows gently, avoids exponential late-run walls, and leaves regular fights intact",()=>{
 const s=E.fresh();s.kills=N-1;
 const old=run=>2.5*2**Math.min(64,run)*(1+.35*run);
 let prev=0;
 for(let run=0;run<=1000;run++){
  s.runs=run;s.kills=N-1;
  const mult=E.bossEndurance(s);
  assert(mult>prev);
  assert(mult<old(run));
  if(run>15)assert(mult/prev<1.06);
  prev=mult;
  const oldHP=E.hp({...s,v:8});
  assert(E.hp(s)<=oldHP);
  s.kills=N-2;
  assert.equal(E.hp(s),E.hp({...s,v:8}));
  assert.equal(E.hp(s),E.baseHP(s));
 }
 s.runs=5;
 assert(E.bossEndurance(s)/old(5)<.2);
 s.runs=10;
 assert(E.bossEndurance(s)/old(10)<.02);
});

test("3.7.0 save migration preserves percentage of a wounded boss, phase, funds, queued attacks and records",()=>{
 for(const kills of [N-2,N-1,4*N-1,12*N-1]){
  const old=E.fresh();
  Object.assign(old,{v:8,kills,record:kills,runRecord:kills,runs:9,tier:5,light:1e9,shards:215,earned:320,levels:[180,100,150],enemyTurns:1,enemyClock:.5});
  const oldHP=E.hp(old);
  old.progress=oldHP*.67;
  E.queueStrike(old,{hero:0,amount:12345,finisher:false,note:0},.2);
  const oldStrength=E.strength(old),oldPeriod=E.enemyPeriod(old);
  const restored=E.restore(JSON.parse(JSON.stringify(old)));
  assert(restored);assert.equal(restored.v,10);
  assert(Math.abs(restored.progress/E.hp(restored)-.67)<1e-12);
  if(E.isBoss(old))assert(E.hp(restored)-restored.progress<(oldHP-old.progress)/10);
  else assert.equal(restored.progress,old.progress);
  assert.equal(E.strength(restored),oldStrength);
  assert.equal(E.enemyPeriod(restored),oldPeriod);
  assert.deepEqual(restored,{...old,v:10,progress:restored.progress});
  assert.deepEqual(E.restore(restored),restored);
 }
});

test("every recruited hero has a level-scaled mana pool; spells require MP, cast time and independent plus shared cooldowns",()=>{
 const s=E.fresh();Object.assign(s,{levels:[15,12,10],kills:3*N-1,record:3*N-1,runRecord:3*N-1,enemyClock:0});
 E.syncParty(s);
 assert(E.maxMP(s,0)>E.maxMP(E.fresh(),0));
 const max=E.maxMP(s,0),cost=E.spellCost(s,0);
 const b=E.castMagic(s,0);assert(b);assert.equal(E.mana(s,0),max-cost);assert(!E.castMagic(s,0));assert(!E.castMagic(s,2));
 const hits=[];const policy={oneEncounter:true};
 E.tick(s,.20,h=>hits.push(h),undefined,false,policy);
 assert.equal(hits.length,0);assert(E.mana(s,0)>=max-cost);
 const saved=E.restore(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(saved,s);
 E.tick(saved,.25,h=>hits.push(h),undefined,false,policy);
 assert.equal(hits.filter(h=>h.magic).length,1);assert(hits[0].dealt>0);
 assert.equal(saved.castSlot,6);assert(!E.spellReady(saved,0));assert(!E.spellReady(saved,2));
 E.tick(saved,1.4,undefined,undefined,false,policy);
 assert(E.spellReady(saved,2));assert(!E.spellReady(saved,0));
 assert(E.valid(saved));
 const depleted=E.fresh();depleted.manaUsed[0]=E.maxMP(depleted,0);assert(!E.castMagic(depleted,0));
 const absent=E.fresh();assert(!E.castMagic(absent,4));
});

test("six magic effects are mechanically distinct, cost mana, never resurrect or grant unearned Light",()=>{
 const make=()=>{const s=E.fresh();Object.assign(s,{levels:[20,20,20],kills:6*N-1,record:6*N-1,runRecord:6*N-1});E.syncParty(s);return s;};
 const perform=(s,id)=>{let hit;assert(E.castMagic(s,id));E.tick(s,E.spells[id].cast+.001,h=>{if(h.magic)hit=h},undefined,false,{oneEncounter:true});assert(hit&&!hit.fizzle);assert(E.valid(s));return hit};
 const flare=make(),nova=make();assert(perform(flare,0).dealt>0);assert(perform(nova,4).dealt>0);
 const aegis=make(),base=E.incomingDamage(aegis);perform(aegis,1);assert(aegis.bulwark>5.9);assert(Math.abs(E.incomingDamage(aegis)-base*(1-E.spellProfile(aegis,1).reduction))<=1);
 const heal=make();heal.wounds=heal.levels.map((_,i)=>Math.floor(.7*E.maxHP(heal,i)));heal.rest[2]=20;heal.knockouts[2]=1;
 const before=heal.wounds.slice();perform(heal,2);assert(heal.wounds[0]<=before[0]-E.maxHP(heal,0)*.35);assert(heal.wounds[1]<before[1]);assert.equal(heal.wounds[2],before[2]);assert(heal.rest[2]>0);
 const spring=make();spring.manaUsed=[E.maxMP(spring,0)*.6,0,E.maxMP(spring,2)*.6];const beforeMP=spring.manaUsed.slice();perform(spring,3);
 assert(spring.manaUsed[0]<beforeMP[0]-E.maxMP(spring,0)*.19);assert(spring.manaUsed[2]<beforeMP[2]-E.maxMP(spring,2)*.19);assert(spring.manaUsed[1]>0);
 const surge=make(),power=E.damageMultiplier(surge,true,0);perform(surge,5);assert(surge.surge>7.9);assert(Math.abs(E.damageMultiplier(surge,true,0)-E.spellProfile(surge,5).multiplier*power)<1e-12);
});

test("mana and casting freeze offline; KO blocks magic and regeneration; rebirth and v9 migration initialize full mana",()=>{
 const s=E.fresh();Object.assign(s,{levels:[20,18,16],kills:N-1,record:N-1,runRecord:N-1});E.syncParty(s);
 assert(E.castMagic(s,4));const snap=structuredClone(s);
 E.tick(s,120,undefined,undefined,true);assert.deepEqual(s,snap);
 s.rest[2]=60;s.knockouts[2]=1;const spent=s.manaUsed[2];let result;
 E.tick(s,.6,h=>{if(h.magic)result=h},undefined,false,{oneEncounter:true});
 assert(result?.fizzle);assert.equal(s.manaUsed[2],spent);assert(!E.spellReady(s,4));
 const old=E.fresh();old.v=9;old.levels=[50,40,30];for(const k of ["manaUsed","spellCD","castSlot","castTime","spellLock","bulwark","surge"])delete old[k];
 const r=E.restore(old);assert(r);assert.equal(r.v,10);assert(r.levels.every((_,i)=>E.mana(r,i)===E.maxMP(r,i)));
 Object.assign(r,{kills:3*N,runRecord:3*N,record:3*N,run:85000});assert(E.castMagic(r,0));assert(E.rebirth(r));assert.deepEqual(r.manaUsed,[0,0,0]);assert.deepEqual(r.spellCD,[0,0,0,0,0,0]);assert.equal(r.castSlot,6);assert(E.valid(r));
});

test("casting bosses periodically telegraph magic that hits all conscious heroes and cannot be parried",()=>{
 const make=()=>{const s=E.fresh();Object.assign(s,{kills:6*N-1,record:6*N-1,runRecord:6*N-1,levels:[120,120,120],enemyTurns:2});E.syncParty(s);assert.equal(E.monster(s).id,11);return s};
 const hit=s=>{let blow;s.enemyClock=E.enemyPeriod(s)-.1;E.tick(s,.11,undefined,(_,__,b)=>{blow=b},false,{oneEncounter:true});return blow;};
 const s=make();assert(E.areaMagic(s));s.enemyClock=E.enemyPeriod(s)-.1;const before=s.enemyClock;
 assert.equal(E.guard(s).kind,"unblockable");assert.equal(s.enemyClock,before);assert.equal(s.counters,0);assert.equal(s.guardCD,0);
 s.ward=true;const blow=hit(s);assert(blow?.area);assert.deepEqual(blow.hits.map(h=>h.victim),[0,1,2]);assert(s.wounds.every(w=>w>0));assert(!E.areaMagic(s));assert(E.valid(s));
 const shielded=make();shielded.bulwark=3;const shieldedBlow=hit(shielded);assert(shieldedBlow.area);assert(shieldedBlow.amount<=Math.ceil(blow.amount*.5)+1);
 const ko=make();ko.rest[1]=60;ko.knockouts[1]=1;const koBlow=hit(ko);assert.deepEqual(koBlow.hits.map(h=>h.victim),[0,2]);
 const regular=E.fresh();regular.kills=N-1;regular.enemyTurns=2;assert(!E.areaMagic(regular));
});

test("magic ranks develop automatically at milestones, scale every spell and survive existing saves",()=>{
 const s=E.fresh();Object.assign(s,{levels:[1,15,120]});
 assert.deepEqual(s.levels.map((_,i)=>E.magicRank(s,i)),[1,2,6]);
 assert.deepEqual(s.levels.map((_,i)=>E.nextMagicLevel(s,i)),[15,30,180]);
 const low=E.fresh();low.levels=[1,1,1]; E.syncParty(low);
 const high=E.fresh();high.levels=[1800,1800,1800]; E.syncParty(high);
 for(let id=0;id<6;id++){
   assert.equal(E.spellProfile(low,id).rank,1);assert.equal(E.spellProfile(high,id).rank,13);
   assert.notEqual(E.spellDescription(low,id),E.spellDescription(high,id));
 }
 assert.equal(E.nextMagicLevel(high,0),null);
 assert(Math.abs(E.spellProfile(high,0).power-3.64)<1e-10);
 assert(Math.abs(E.spellProfile(high,4).power-3.64)<1e-10);
 assert(Math.abs(E.spellProfile(high,1).reduction-.68)<1e-10);
 assert.equal(E.spellProfile(high,1).duration,9);
 assert(Math.abs(E.spellProfile(high,2).leader-.65)<1e-10);
 assert(Math.abs(E.spellProfile(high,2).reserve-.30)<1e-10);
 assert(Math.abs(E.spellProfile(high,3).recovery-.44)<1e-10);
 assert.equal(E.spellProfile(high,5).multiplier,2);
 assert.equal(E.spellProfile(high,5).duration,12);
 const saved=E.restore(structuredClone(high));assert(saved);
 assert.equal(E.magicRank(saved,1),13);
 saved.bulwark=9;saved.surge=12;assert(E.valid(saved));
 assert.equal(E.magicRank(E.fresh(),1),0);
});

test("a boss with a tiny real remainder stays alive, but cannot remain at zero representable HP",()=>{
 const s=E.fresh();Object.assign(s,{runs:12,kills:35*N-1,record:35*N-1,runRecord:35*N-1,focusCD:.5});
 const goal=E.hp(s),kills=s.kills;
 s.progress=goal*.9999;
 E.land(s,{hero:0,amount:goal*.00005/E.damageMultiplier(s,false,0),finisher:false,note:0},{oneEncounter:true});
 assert.equal(s.kills,kills);assert(s.progress<goal);
 // Obtain the directly preceding representable IEEE-754 value.
 const bits=new DataView(new ArrayBuffer(8));bits.setFloat64(0,goal);
 bits.setBigUint64(0,bits.getBigUint64(0)-1n);
 s.progress=bits.getFloat64(0);
 const lastHP=goal-s.progress;
 assert(lastHP>0);assert.equal(s.progress+.75*lastHP,goal);
 const hit=E.land(s,{hero:0,amount:.75*lastHP/E.damageMultiplier(s,false,0),finisher:false,note:0},{oneEncounter:true});
 assert(hit.loot>0);assert.equal(s.kills,kills+1);assert.equal(s.progress,0);
});
