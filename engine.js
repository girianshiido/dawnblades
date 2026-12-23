// Dawnblades. Only impacts deal damage. Light accrues independently.
export const heroes = [
  ["Kael", "Sunblade", 8, 0.35, "A spark becomes a flame."],
  ["Mira", "Tidecaller", 180, 3, "Follow the song of the tide."],
  ["Syl", "Starweaver", 3200, 18, "The stars remember every shot."],
];
export const islands = [
  "Skyreach Meadows",
  "Blossom Shrine",
  "Emberfall Keep",
  "Palace of Stars",
];
export const spirits = [
  "King Slime",
  "Cinder Fox",
  "Twilight Owl",
  "Jade Guardian",
  "Magma Titan",
  "Aether Drake",
];
export const forge = [
  ["sword", "Sunsteel", "Double your base tap power.", 25, 9],
  ["sun", "Solar Lens", "Increase all hero output by 45%.", 180, 24],
  ["bolt", "Arc Lightning", "Add 2.5% of hero output to every tap.", 650, 18],
  [
    "chest",
    "Royal Tribute",
    "Add 10% of each spirit’s value to its chest.",
    2100,
    15,
  ],
  ["wing", "Tailwind", "Charge Overdrive 30% faster.", 7000, 12, 8],
  ["star", "Dawn Chorus", "Double all production, including taps.", 24000, 65],
  [
    "crystal",
    "Soul Prism",
    "Earn 20% more crystals on rebirth.",
    135000,
    18,
    12,
  ],
  [
    "loop",
    "Twin Suns",
    "Double hero output per 25 levels of your weakest hero while all three are conscious.",
    1e8,
    1,
    1,
  ],
];
export const gifts = [
  ["sword", "First Light", "Double base tap power forever.", 1, 2, 14],
  ["sun", "Daybreak", "Multiply hero production by 1.5 forever.", 1, 2, 18],
  [
    "loop",
    "Living Echo",
    "Replay another 15% of your best tapping speed.",
    2,
    2,
    6,
  ],
  [
    "chest",
    "Head Start",
    "Start each run with 5 extra levels on every hero.",
    3,
    2,
    12,
  ],
  ["wing", "Long Summer", "Add 3 seconds to Overdrive.", 4, 2, 8],
  [
    "bolt",
    "Guiding Star",
    "Automatically buy the cheapest hero level every second. Can be paused.",
    8,
    1,
    1,
  ],
];
export const fmt = (n) => {
  if (n < 1000) return Math.floor(n).toString();
  const i = Math.floor(Math.log10(n) / 3);
  return i > 10
    ? n.toExponential(2)
    : +(n / 1000 ** i).toFixed(n / 1000 ** i < 10 ? 2 : 1) +
        ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No"][i];
};
export const rate = (n) => (n > 0 && n < 100 ? String(+n.toFixed(2)) : fmt(n));
export const fresh = () => ({
  v: 2,
  ...vitalState(),
  light: 0,
  run: 0,
  total: 0,
  levels: [1, 0, 0],
  items: forge.map(() => 0),
  gifts: gifts.map(() => 0),
  kills: 0,
  progress: 0,
  focus: 0,
  pendingPower: 0,
  enemyClock: 0,
  counters: 0,
  allKills: 0,
  record: 0,
  taps: 0,
  charge: 0,
  boost: 0,
  shards: 0,
  earned: 0,
  runs: 0,
  tier: 0,
  echo: 0,
  peak: 0,
  best: 0,
  auto: true,
  bond: 0,
  seen: [0, 0, 0, 0, 0, 0],
  leader: 0,
  chain: [0, 0, 0],
  pattern: [0, 0, 0],
  scales: [0, 0, 0],
  combo: 0,
  step: 0,
  beat: 0,
  opened: [],
  time: Date.now(),
  music: 0.36,
  effects: 0.45,
  mute: false,
  calm: false,
});
function vitalState() {
  return { wounds: [0, 0, 0], rest: [0, 0, 0], knockouts: [0, 0, 0] };
}
export const maxHP = (s, i) =>
  s.levels[i] ? [30, 24, 27][i] + (s.levels[i] - 1) * [6, 4, 5][i] : 0;
export const health = (s, i) =>
  s.rest[i] ? 0 : Math.max(0, maxHP(s, i) - Math.ceil(s.wounds[i] - 1e-8));
export const strength = (s) =>
  Math.round((9 + 5 * zone(s)) * [1, 0.9, 1, 1.15, 1.7, 1.9][spirit(s)]);
export const standing = (s, i) => s.levels[i] > 0 && !s.rest[i];
export const down = (s) => !standing(s, s.leader);
// Unrecruited heroes never count as casualties.
export const defeated = (s) => s.rest.every((t) => t > 0);
export function retry(s) {
  if (!defeated(s)) return false;
  // Restart just the encounter. Keep the KO escalation and all purchases.
  s.wounds.fill(0);
  s.rest.fill(0);
  s.progress =
    s.combo =
    s.charge =
    s.boost =
    s.enemyClock =
    s.focus =
    s.pendingPower =
      0;
  syncParty(s);
  return true;
}
export function swap(s) {
  for (let j = 1; j <= 2; j++) {
    const i = (s.leader + j) % 3;
    if (standing(s, i)) {
      s.leader = i;
      syncParty(s);
      return true;
    }
  }
  return false;
}
export const koTime = (count) => 60 * 2 ** Math.min(3, count);
export function firstBack(s) {
  return s.rest.reduce(
    (first, time, i) =>
      time > 0 && (first < 0 || time < s.rest[first]) ? i : first,
    -1,
  );
}
// The saved pattern never changes when a wounded party member needs a substitute.
export function syncParty(s) {
  if (!s.levels[s.leader]) s.leader = 0;
  if (down(s)) {
    const next = s.levels.findIndex((_, i) => standing(s, i));
    if (next >= 0) s.leader = next;
  }
  s.chain = s.pattern.map((i) =>
    !s.levels[i]
      ? standing(s, 0)
        ? 0
        : s.leader
      : standing(s, i) || down(s)
        ? i
        : s.leader,
  );
}
function recover(s, i, dt) {
  s.rest[i] = Math.max(0, s.rest[i] - dt);
  if (s.rest[i] > 1e-9) return;
  s.wounds[i] = s.rest[i] = 0;
  syncParty(s);
}
export function rally(s) {
  if (!down(s) || defeated(s)) return false;
  const i = firstBack(s);
  if (i < 0) return false;
  recover(s, i, 5);
  return true;
}
function wound(s) {
  const victim = s.leader,
    amount = strength(s);
  s.wounds[victim] = Math.min(maxHP(s, victim), s.wounds[victim] + amount);
  const ko = !health(s, victim);
  if (ko) {
    s.rest[victim] = koTime(s.knockouts[victim]++);
    syncParty(s);
  }
  return { victim, amount, ko };
}
export function changeNote(s, slot) {
  const current = s.chain[slot];
  for (let n = 1; n < 3; n++) {
    const id = (current + n) % 3;
    if (standing(s, id)) {
      s.pattern[slot] = id;
      syncParty(s);
      s.combo = 0;
      return true;
    }
  }
  return false;
}
export function restore(raw) {
  if (!raw) return null;
  let s = { ...vitalState(), ...raw };
  if (raw.v === 1) {
    if (!Array.isArray(raw.levels)) return null;
    s = {
      ...raw,
      ...vitalState(),
      // Old runs shared a fixed target. Align veterans with their deepest stage.
      tier: Math.min(
        raw.runs,
        [3, 6, 8, 10, 12, 13, 14, 15].filter((d) => raw.record >= d * 6).length,
      ),
      focus: 0,
      pendingPower: 0,
      enemyClock: 0,
      counters: 0,
      v: 2,
      levels: raw.levels.slice(),
      pattern: raw.chain,
      combo: 0,
      scales: [0, 0, 0],
    };
    if (s.levels[0] === 0) s.levels[0] = 1;
  }
  if (!valid(s)) return null;
  syncParty(s);
  return s;
}
export function valid(s) {
  if (!s || s.v !== 2) return false;
  for (const [k, v] of Object.entries(fresh())) {
    const x = s[k];
    if (typeof v !== typeof x) return false;
    if (typeof v === "number" && (!Number.isFinite(x) || x < 0 || x > 1e290))
      return false;
    if (
      Array.isArray(v) &&
      (!Array.isArray(x) ||
        (v.length && v.length !== x.length) ||
        !x.every(
          (n) =>
            (k === "rest"
              ? Number.isFinite(n) && n <= 480
              : k === "wounds"
                ? Number.isFinite(n)
                : Number.isSafeInteger(n)) && n >= 0,
        ))
    )
      return false;
  }
  return (
    [
      s.kills,
      s.step,
      s.leader,
      s.bond,
      s.best,
      s.echo,
      s.earned,
      s.shards,
      s.runs,
      s.tier,
    ].every(Number.isSafeInteger) &&
    s.wounds.every((v, i) =>
      !s.levels[i]
        ? !v && !s.rest[i]
        : s.rest[i]
          ? v <= maxHP(s, i)
          : v < maxHP(s, i),
    ) &&
    s.tier <= s.runs &&
    s.levels[0] >= 1 &&
    s.pattern.every((i) => i < 3) &&
    Number.isInteger(s.combo) &&
    s.combo < 3 &&
    available(s) >= 0 &&
    s.focus < 1 &&
    s.enemyClock < enemyPeriod(s) &&
    Number.isSafeInteger(s.counters) &&
    s.bond <= 6 &&
    s.beat < 1 &&
    s.boost <= 36 &&
    s.chain.every((n) => n < 3) &&
    s.leader < 3 &&
    s.step < 3 &&
    s.levels.every((n) => n <= 1800) &&
    s.items.every((n, i) => n <= (forge[i][5] || 100)) &&
    s.gifts.every((n, i) => n <= gifts[i][5]) &&
    s.music <= 1 &&
    s.effects <= 1 &&
    s.echo <= 120 &&
    s.best <= 120 &&
    s.kills <= 1000000000 &&
    s.opened.length <= 100
  );
}
export const zone = (s) => Math.floor(s.kills / 6);
export const island = (s) => Math.floor(zone(s) / 4) % 4;
export const spirit = (s) =>
  s.kills % 6 === 5 ? 5 : ((s.kills % 6) + zone(s) * 2) % 5;
export const hp = (s) =>
  Math.round(
    24 * 1.39 ** Math.min(1850, s.kills) * (s.kills % 6 === 5 ? 3 : 1),
  );
export const traits = [
  "tap power",
  "hero output",
  "echo power",
  "Overdrive charge",
  "chest rewards",
  "rebirth crystals",
];
export const rank = (s, i) => Math.floor(Math.log2(1 + s.seen[i]));
export const bonus = (s, i) => (s.bond === i + 1 ? 1 + rank(s, i) * 0.12 : 1);
// A stage has six spirits and costs about 7.2 times the preceding stage.
// After the first circuit, spread the steps across progressively more runs.
const gates = [
  [85000, 3],
  [20e6, 6],
  [1.2e9, 8],
  [110e9, 10],
  [5e12, 12],
  [42e12, 13],
  [650e12, 14],
  [3e15, 15],
];
export function target(tier) {
  if (tier < gates.length) return gates[tier];
  const extra = 4 * Math.log2(tier / 8);
  return [Math.ceil(25e15 * 7.2 ** extra), 16 + Math.floor(extra)];
}
export const gain = (s) => {
  const [light, dragons] = target(s.tier);
  if (s.run < light || zone(s) < dragons) return 0;
  const base = 1 + 1.5 * s.tier + 0.5 * Math.log2(s.run / light);
  return Math.floor(base * (1 + 0.2 * s.items[6]) * bonus(s, 5));
};
export const aura = (s) => 1 + Math.sqrt(s.earned) * 0.32;
export const price = (s, i, n = 1) =>
  Math.ceil(
    (heroes[i][2] *
      1.235 ** (s.levels[i] - (i === 0 ? 1 : 0)) *
      (1.235 ** n - 1)) /
      0.235 -
      1e-8,
  );
export function quote(s, i, qty) {
  const limit = Math.min(1800 - s.levels[i], qty);
  let lo = 0,
    hi = limit;
  while (lo < hi) {
    let mid = Math.ceil((lo + hi) / 2);
    if (price(s, i, mid) <= s.light) lo = mid;
    else hi = mid - 1;
  }
  const n = Math.min(limit, lo || 1);
  return [n, price(s, i, n)];
}
export function recruit(s, i, qty) {
  if (defeated(s)) return false;
  const [n, cost] = quote(s, i, qty);
  if (!n || cost > s.light) return false;
  s.light -= cost;
  const hired = !s.levels[i];
  s.levels[i] += n;
  if (hired) syncParty(s);
  return true;
}
export function cost(s, i, permanent = false) {
  const a = (permanent ? gifts : forge)[i],
    level = (permanent ? s.gifts : s.items)[i];
  return level >= (a[5] || 100) ? Infinity : Math.ceil(a[3] * a[4] ** level);
}
export function buy(s, i, permanent = false) {
  const c = cost(s, i, permanent),
    wallet = permanent ? "shards" : "light";
  if (s[wallet] < c) return false;
  s[wallet] -= c;
  if (permanent) {
    s.gifts[i]++;
    if (i === 3) {
      s.levels = s.levels.map((n) => Math.min(1800, n + 5));
      syncParty(s);
    }
  } else s.items[i]++;
  return true;
}
export const arts = [
  ["Sunbreak", "Triple the Light from this strike."],
  ["Moonwell", "Add one second of hero production."],
  ["Starfall", "Double this strike and charge Overdrive by 10 extra points."],
];
export const paths = [
  ["sword", "Flame", "+35% tap power", 0.35],
  ["sun", "Tide", "+20% hero production", 0.2],
  ["chest", "Stars", "+60% chest rewards", 0.6],
];
export const available = (s) =>
  Math.floor(s.kills / 6) - s.scales.reduce((a, b) => a + b, 0);
export function infuse(s, i) {
  if (available(s) < 1 || !paths[i]) return false;
  s.scales[i]++;
  return true;
}
export function refund(s) {
  s.scales.fill(0);
}
const power = (s, i) => 1 + s.scales[i] * paths[i][3];

export function refrain(chain) {
  const count = new Set(chain).size;
  if (count === 1)
    return ["Solo", "+100% to " + heroes[chain[0]][0] + "’s production", 0];
  if (count === 2) return ["Duet", "+60% tap power", 1];
  return chain[1] === (chain[0] + 1) % 3
    ? ["Harmony", "+25% hero output", 2]
    : ["Rhapsody", "+60% chest rewards", 3];
}
export function stats(s) {
  const f = s.items,
    g = s.gifts,
    mode = refrain(s.chain)[2];
  const universal = aura(s) * 2 ** f[5] * (s.boost > 0 ? 4 : 1);
  const chorus =
    universal *
    bonus(s, 1) *
    power(s, 1) *
    1.45 ** f[1] *
    1.5 ** g[1] *
    (mode === 2 ? 1.25 : 1) *
    2 **
      (s.rest.some(Boolean)
        ? 0
        : f[7] * Math.floor(Math.min(...s.levels) / 25));
  const each = s.levels.map((n, i) =>
    s.rest[i]
      ? 0
      : heroes[i][3] *
        n *
        2 ** Math.floor(n / 15) *
        chorus *
        (mode === 0 && s.chain[0] === i ? 2 : 1),
  );
  const passive = each.reduce((a, b) => a + b, 0);
  const tap =
    passive === 0
      ? 0
      : (universal * 2 ** (f[0] + g[0]) + passive * (0.025 + 0.025 * f[2])) *
        (mode === 1 ? 1.6 : 1) *
        bonus(s, 0) *
        power(s, 0);
  const ghost = ((tap * bonus(s, 2) * s.echo) / 10) * (0.25 + 0.15 * g[2]);
  return {
    each,
    passive,
    tap,
    ghost,
    ps: passive + ghost,
    loot:
      power(s, 2) * bonus(s, 4) * (0.15 + 0.1 * f[3]) * (mode === 3 ? 1.6 : 1),
  };
}
const cap = (x) => Math.min(1e280, x);
function damage(s, amount, st) {
  let loot = 0;
  s.progress += amount;
  // Carry surplus forward so a large hit can clear many encounters.
  while (s.progress >= hp(s) && s.kills < 1850) {
    let goal = hp(s);
    s.progress -= goal;
    loot += goal * st.loot * (s.kills % 6 === 5 ? 2 : 1);
    s.seen[spirit(s)]++;
    s.kills++;
    s.enemyClock = 0;
    s.allKills++;
    s.record = Math.max(s.record, s.kills);
  }
  if (s.kills >= 1850) s.progress %= hp(s);
  earn(s, loot);
  return loot;
}
function earn(s, amount) {
  s.light = cap(s.light + amount);
  s.run = cap(s.run + amount);
  s.total = cap(s.total + amount);
}
export const enemyPeriod = (s) => [7.1, 5.6, 6.3, 6.8, 7.8, 5.2][spirit(s)];
export const threat = (s) =>
  down(s) ? Infinity : enemyPeriod(s) - s.enemyClock;
export const canCounter = (s) => threat(s) <= 1.25;
export const period = (s) =>
  1.35 +
  1.05 /
    (1 +
      Math.max(
        0,
        s.levels.reduce((sum, n, i) => sum + (s.rest[i] ? 0 : n), 0) - 1,
      ) /
        42);
export const untilAttack = (s) =>
  down(s) ? Infinity : period(s) * (1 - s.focus);
function discharge(s) {
  const power = s.pendingPower;
  s.focus = Math.max(0, s.focus - 1);
  s.pendingPower = 0;
  return power;
}
// A finish never expires. Slow, deliberate taps earn the same combo as rapid ones.
export function nextStrike(s, st = stats(s)) {
  const hero = s.chain[s.combo],
    finisher = s.combo === 2;
  const amount = finisher
    ? [3 * st.tap, st.tap + st.passive, 2 * st.tap][hero]
    : st.tap;
  return { hero, finisher, amount };
}
// Reserve the note and parry on input. Resolve Light, Focus and HP at contact.
export function prepare(s) {
  if (down(s)) return null;
  const hit = nextStrike(s);
  s.taps++;
  s.combo = (s.combo + 1) % 3;
  hit.counter = canCounter(s);
  if (hit.counter) {
    s.enemyClock = 0;
    s.counters++;
    s.wounds[s.leader] = Math.max(
      0,
      s.wounds[s.leader] - Math.ceil(maxHP(s, s.leader) * 0.2),
    );
  }
  return hit;
}
export function land(s, hit) {
  if (!hit || !standing(s, hit.hero)) return null;
  const st = stats(s);
  s.charge = Math.min(
    100,
    s.charge +
      2.5 * bonus(s, 3) * (1 + 0.3 * s.items[4]) +
      (hit.finisher && hit.hero === 2 ? 10 : 0),
  );
  earn(s, hit.amount);
  const added = hit.counter ? 0.3 : 0.1;
  s.focus += added;
  s.pendingPower = cap(s.pendingPower + added * period(s) * st.ps);
  const burst = s.focus >= 1 ? discharge(s) : 0;
  const dealt = hit.amount * (hit.counter ? 3 : 1) + burst;
  return { ...hit, burst, dealt, loot: damage(s, dealt, st) };
}
export function strike(s) {
  if (down(s)) {
    rally(s);
    return null;
  }
  return land(s, prepare(s));
}

export function overdrive(s) {
  if (down(s) || s.boost > 0 || s.charge < 100) return false;
  s.charge = 0;
  s.boost = 12 + s.gifts[4] * 3;
  return true;
}
// Split both live and offline time at the same combat and economy boundaries.
// Enemy blows delay the release of power, never delete it or touch the wallet.
export function tick(s, dt, onImpact, onEnemy) {
  let left = Math.min(28800, Math.max(0, dt)),
    loot = 0;
  const epsilon = 1e-9;
  while (left > epsilon && !defeated(s)) {
    const auto = s.auto && s.gifts[5];
    const cycle = down(s) ? Infinity : period(s);
    const step = Math.min(
      left,
      s.boost || Infinity,
      auto ? 1 - s.beat : Infinity,
      cycle * (1 - s.focus),
      threat(s),
      s.rest[0] || Infinity,
      s.rest[1] || Infinity,
      s.rest[2] || Infinity,
    );
    const st = stats(s);
    if (s.boost === 0) s.peak = Math.max(s.peak, st.ps);
    earn(s, st.ps * step);
    s.pendingPower = cap(s.pendingPower + st.ps * step);
    s.focus += step / cycle;
    if (!down(s)) s.enemyClock += step;
    for (let i = 0; i < 3; i++) {
      if (s.rest[i]) recover(s, i, step);
      else if (i !== s.leader && s.wounds[i])
        s.wounds[i] = Math.max(0, s.wounds[i] - step * maxHP(s, i) * 0.02);
    }
    s.charge = Math.min(
      100,
      s.charge + step * bonus(s, 3) * (1 + 0.3 * s.items[4]),
    );
    s.boost = Math.max(0, s.boost - step);
    if (s.boost < epsilon) s.boost = 0;
    if (s.focus >= 1 - epsilon) {
      const dealt = discharge(s);
      const chest = damage(s, dealt, st);
      loot += chest;
      onImpact?.({ dealt, loot: chest, hero: s.leader });
    }
    if (threat(s) < epsilon) {
      const loss = Math.min(
        s.focus,
        [0.25, 0.2, 0.25, 0.3, 0.45, 0.4][spirit(s)],
      );
      s.focus -= loss;
      s.enemyClock = 0;
      const blow = wound(s);
      onEnemy?.(spirit(s), loss, blow);
      if (defeated(s)) break;
    }
    s.beat += step;
    if (s.beat >= 1 - epsilon) {
      const b = Math.floor(s.beat + epsilon);
      s.step = (s.step + b) % 3;
      s.beat = Math.max(0, s.beat - b);
      if (auto) {
        const p = s.levels.map((n, i) => (n === 1800 ? Infinity : price(s, i)));
        recruit(s, p.indexOf(Math.min(...p)), 1);
      }
    }
    left -= step;
  }
  return loot;
}
export function rebirth(s) {
  if (defeated(s) || !gain(s)) return false;
  const a = gain(s),
    echo = Math.max(s.best, s.echo),
    shards = s.shards + a;
  const next = {
    ...s,
    shards,
    echo,
    ...vitalState(),
    runs: s.runs + 1,
    tier: s.tier + 1,
    earned: s.earned + a,
    light: 0,
    run: 0,
    kills: 0,
    levels: heroes.map((_, i) => 5 * s.gifts[3] + (i === 0 ? 1 : 0)),
    scales: [0, 0, 0],
    combo: 0,
    items: forge.map(() => 0),
    boost: 0,
    charge: 0,
    progress: 0,
    focus: 0,
    pendingPower: 0,
    enemyClock: 0,
    beat: 0,
    step: 0,
  };
  Object.assign(s, next);
  syncParty(s);
  return true;
}
export const goals = [
  ["First sparks", "Tap 25 times", "taps", 25],
  ["Together", "Reach level 1 with all three heroes", "team", 1],
  ["Dragon hunter", "Clear the first stage", "record", 6],
  ["Starlight", "Earn 10K Light in total", "total", 10000],
  ["A fresh start", "Rebirth for the first time", "runs", 1],
  ["In bloom", "Reach Blossom Shrine", "record", 24],
  ["Fast hands", "Tap 40 times in ten seconds", "best", 40],
  ["Kindred spirits", "Reach level 25 with all heroes", "team", 25],
  ["Wildfire", "Reach Emberfall Keep", "record", 48],
  ["Constellation", "Reach the Palace of Stars", "record", 72],
  ["Everlasting", "Complete all four islands", "record", 96],
  ["Second sky", "Clear two full circuits", "record", 192],
];
export function ready(s, i) {
  const [, , key, n] = goals[i];
  return (
    !s.opened.includes(i) &&
    (key === "team" ? Math.min(...s.levels) : s[key]) >= n
  );
}
export function claim(s, i) {
  if (!ready(s, i)) return false;
  s.shards++;
  s.earned++;
  s.opened.push(i);
  return true;
}
