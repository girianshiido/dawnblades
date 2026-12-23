// Dawnblades. One point of Light generated = one point of progress on the trail.
export const heroes = [
  ["Kael", "Sunblade", 8, 0.5, "A spark becomes a flame."],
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
    "Double hero output per 25 levels of your weakest hero.",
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
  v: 1,
  light: 0,
  run: 0,
  total: 0,
  levels: [0, 0, 0],
  items: forge.map(() => 0),
  gifts: gifts.map(() => 0),
  kills: 0,
  progress: 0,
  allKills: 0,
  record: 0,
  taps: 0,
  charge: 0,
  boost: 0,
  shards: 0,
  earned: 0,
  runs: 0,
  echo: 0,
  peak: 0,
  best: 0,
  auto: true,
  bond: 0,
  seen: [0, 0, 0, 0, 0, 0],
  leader: 0,
  chain: [0, 1, 2],
  step: 0,
  beat: 0,
  opened: [],
  time: Date.now(),
  music: 0.36,
  effects: 0.45,
  mute: false,
  calm: false,
});
export function valid(s) {
  if (!s || s.v !== 1) return false;
  for (const [k, v] of Object.entries(fresh())) {
    const x = s[k];
    if (typeof v !== typeof x) return false;
    if (typeof v === "number" && (!Number.isFinite(x) || x < 0 || x > 1e290))
      return false;
    if (
      Array.isArray(v) &&
      (!Array.isArray(x) ||
        (v.length && v.length !== x.length) ||
        !x.every((n) => Number.isSafeInteger(n) && n >= 0))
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
    ].every(Number.isSafeInteger) &&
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
export const gain = (s) =>
  s.run < 85000
    ? 0
    : Math.floor(
        (1 + Math.log10(s.run / 85000)) ** 1.65 *
          (1 + 0.2 * s.items[6]) *
          bonus(s, 5),
      );
export const aura = (s) => 1 + Math.sqrt(s.earned) * 0.32;
export const price = (s, i, n = 1) =>
  Math.ceil(
    (heroes[i][2] * 1.235 ** s.levels[i] * (1.235 ** n - 1)) / 0.235 - 1e-8,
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
  const [n, cost] = quote(s, i, qty);
  if (!n || cost > s.light) return false;
  s.light -= cost;
  s.levels[i] += n;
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
    if (i === 3) s.levels = s.levels.map((n) => Math.min(1800, n + 5));
  } else s.items[i]++;
  return true;
}
// A three-note refrain plays by itself. Each ending has a different economic effect.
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
    1.45 ** f[1] *
    1.5 ** g[1] *
    (mode === 2 ? 1.25 : 1) *
    2 ** (f[7] * Math.floor(Math.min(...s.levels) / 25));
  const each = s.levels.map(
    (n, i) =>
      heroes[i][3] *
      n *
      2 ** Math.floor(n / 15) *
      chorus *
      (mode === 0 && s.chain[0] === i ? 2 : 1),
  );
  const passive = each.reduce((a, b) => a + b, 0);
  const tap =
    (universal * 2 ** (f[0] + g[0]) + passive * (0.025 + 0.025 * f[2])) *
    (mode === 1 ? 1.6 : 1) *
    bonus(s, 0);
  const ghost = ((tap * bonus(s, 2) * s.echo) / 10) * (0.25 + 0.15 * g[2]);
  return {
    each,
    passive,
    tap,
    ghost,
    ps: passive + ghost,
    loot: bonus(s, 4) * (0.15 + 0.1 * f[3]) * (mode === 3 ? 1.6 : 1),
  };
}
const cap = (x) => Math.min(1e280, x);
export function produce(s, amount, st = stats(s)) {
  let loot = 0;
  s.progress += amount;
  // Carry surplus forward so a large hit can clear many encounters.
  while (s.progress >= hp(s) && s.kills < 1850) {
    let goal = hp(s);
    s.progress -= goal;
    loot += goal * st.loot * (s.kills % 6 === 5 ? 2 : 1);
    s.seen[spirit(s)]++;
    s.kills++;
    s.allKills++;
    s.record = Math.max(s.record, s.kills);
  }
  if (s.kills >= 1850) s.progress %= hp(s);
  s.light = cap(s.light + amount + loot);
  s.run = cap(s.run + amount + loot);
  s.total = cap(s.total + amount + loot);
  return loot;
}
export function strike(s) {
  const st = stats(s);
  s.taps++;
  s.charge = Math.min(
    100,
    s.charge + 2.5 * bonus(s, 3) * (1 + 0.3 * s.items[4]),
  );
  const loot = produce(s, st.tap, st);
  return { amount: st.tap, loot };
}
export function overdrive(s) {
  if (s.boost > 0 || s.charge < 100) return false;
  s.charge = 0;
  s.boost = 12 + s.gifts[4] * 3;
  return true;
}
export function tick(s, dt) {
  let left = Math.min(28800, Math.max(0, dt)),
    loot = 0;
  while (left > 0) {
    const auto = s.auto && s.gifts[5];
    const step = Math.min(
      left,
      s.boost || Infinity,
      auto ? Math.max(0.001, 1 - s.beat) : Infinity,
    );
    const st = stats(s);
    if (s.boost === 0) s.peak = Math.max(s.peak, st.ps);
    loot += produce(s, st.ps * step, st);
    s.charge = Math.min(
      100,
      s.charge + step * bonus(s, 3) * (1 + 0.3 * s.items[4]),
    );
    s.boost = Math.max(0, s.boost - step);
    s.beat += step;
    if (s.beat >= 1) {
      const b = Math.floor(s.beat);
      s.step = (s.step + b) % 3;
      s.beat -= b;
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
  if (!gain(s)) return false;
  const a = gain(s),
    echo = Math.max(s.best, s.echo),
    shards = s.shards + a;
  const next = {
    ...s,
    shards,
    echo,
    runs: s.runs + 1,
    earned: s.earned + a,
    light: 0,
    run: 0,
    kills: 0,
    levels: heroes.map(() => 5 * s.gifts[3]),
    items: forge.map(() => 0),
    boost: 0,
    charge: 0,
    progress: 0,
    beat: 0,
    step: 0,
  };
  Object.assign(s, next);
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
