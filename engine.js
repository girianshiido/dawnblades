import { encounter, realmIndex, realms, realmCycle, realmSpan, species } from "./bestiary.js";
export { realms, realmCycle, realmSpan, species };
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
  v: 5,
  xp: [0,0,0],
  runRecord: 0,
  retreats: 0,
  boostCD: 0,
  ...vitalState(),
  camp: false,
  guardCD: 0,
  ward: false,
  mark: false,
  pendingLevels: [0, 0, 0],
  drakeBond: 0,
  stageBond: 0,
  doctrine: 0,
  road: 0,
  forgeOrder: 0,
  forgeAuto: false,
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
// Only conscious heroes earn battle experience. Mastery is independent of
// purchased levels, remains through setbacks, and resets with Rebirth.
export const mastery = (s,i) => Math.floor(Math.sqrt(s.xp[i]/12));
export const experienceBonus = (s,i) => 1+.04*mastery(s,i);
export const nextMasteryXP = (s,i) => 12*(mastery(s,i)+1)**2;
export const maxHP = (s,i) => s.levels[i] ? Math.round(([30,24,27][i]+(s.levels[i]-1)*[6,4,5][i])*experienceBonus(s,i)) : 0;
export const health = (s, i) =>
  s.rest[i] ? 0 : Math.max(0, maxHP(s, i) - Math.ceil(s.wounds[i] - 1e-8));
export const strength = (s) =>
  Math.round(
    (6 + 3.2 * zone(s)) *
      [1, 0.82, 0.9, 1.1, 1.65, 1.48][spirit(s)] *
      (spirit(s) === 5 && s.progress >= hp(s) / 2 ? 1.35 : 1) * monster(s).power,
  );
export const standing = (s, i) => s.levels[i] > 0 && !s.rest[i];
export const down = (s) => !standing(s, s.leader);
// The first stage is a protected tutorial. Afterwards every recruited party faces the same stakes.
export const defeated = (s) =>
  (s.kills >= 6 || s.rest.every((t) => t > 0)) &&
  s.levels.every((n, i) => !n || s.rest[i] > 0);
// A save from an older release can already contain three KOs.
// It is a valid record of defeat, but never a playable save.
export const playable = (s) => !!s && !defeated(s);
export function swap(s) {
  for (let j = 1; j <= 2; j++) {
    const i = (s.leader + j) % 3;
    if (standing(s, i)) {
      leadWith(s, i);
      return true;
    }
  }
  return false;
}
export function leadWith(s, i) {
  if (!standing(s, i) || s.leader === i) return false;
  s.leader = i;
  syncParty(s);
  // Blossom Shrine rewards deliberate rotations with a small incoming shield.
  if (island(s) === 1) s.ward = true;
  return true;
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
  s.levels[i] = Math.min(1800, s.levels[i] + s.pendingLevels[i]);
  s.pendingLevels[i] = 0;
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
    amount = incomingDamage(s);
  s.ward = false;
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
  let s = { ...fresh(), ...raw };
  if (raw.v === 1) {
    if (!Array.isArray(raw.levels)) return null;
    s = {
      ...s,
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
  if (s.v === 2 || s.v === 3) {
    // Prior releases did not allow retreat, so their current encounter was
    // also their furthest point this run. Preserve all old purchases and HP.
    s.v = 4;
    s.runRecord = s.kills;
  }
  if (s.v === 4) {
    // Migrate old safety-training saves into ordinary combat without paying
    // a second penalty. Keep their Light, HP, levels and encounter damage.
    s.v = 5;
    if (s.boost > 0) { s.charge = 0; s.boostCD = overdriveLock; }
    // Preserve the fraction of the incoming windup with the new bestiary.
    if (Number.isFinite(s.enemyClock) && Number.isSafeInteger(s.kills)) {
      const oldPeriod = [7.1,5.6,6.3,6.8,7.8,5.2][spirit(s)];
      if(s.enemyClock<0||s.enemyClock>=oldPeriod)return null;
      s.enemyClock = Math.min(enemyPeriod(s)-1e-8, s.enemyClock / oldPeriod * enemyPeriod(s));
    }
  }
  delete s.training;
  if (!valid(s)) return null;
  syncParty(s);
  return s;
}
export function valid(s) {
  if (!s || s.v !== 5) return false;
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
      s.tier, s.retreats, s.runRecord,
    ].every(Number.isSafeInteger) &&
    s.wounds.every((v, i) =>
      !s.levels[i]
        ? !v && !s.rest[i]
        : s.rest[i]
          ? v <= maxHP(s, i)
          : v < maxHP(s, i),
    ) &&
    s.guardCD <= 5 &&
    s.doctrine < doctrines.length &&
    Number.isInteger(s.doctrine) &&
    doctrineUnlocked(s, s.doctrine) &&
    Number.isInteger(s.forgeOrder) &&
    s.forgeOrder < priorities.length &&
    Number.isSafeInteger(s.road) &&
    s.road <= s.record &&
    s.runRecord <= 1000000000 &&
    s.boostCD <= overdriveLock &&
    s.charge <= 100 &&
    (!s.boost || (!s.charge && s.boostCD === overdriveLock)) &&
    s.drakeBond <= Math.floor(furthest(s)/6) * 10 &&
    s.stageBond <= 10 &&
    s.pendingLevels.every((n, i) => n <= 60 && (!n || s.rest[i])) &&
    (!s.camp || !defeated(s)) &&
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
    s.boost <= 42 &&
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
export const furthest = (s) => Math.max(s.runRecord,s.kills);
export const retreatStage = (s) => Math.max(0,zone(s)-1);
export const retreatCost = (s) => s.light*.25;
export function retreat(s) {
  if (!s || !defeated(s)) return false;
  const destination=retreatStage(s), loss=retreatCost(s);
  s.runRecord=furthest(s);
  s.light=Math.max(0,s.light-loss);
  s.retreats=Math.min(Number.MAX_SAFE_INTEGER,s.retreats+1);
  s.kills=destination*6;
  s.camp=false;
  // Recovery is the benefit paid for by the loss of Light and territory.
  for(let i=0;i<3;i++) {
    if(s.rest[i]) recover(s,i,s.rest[i]);
    s.wounds[i]=s.rest[i]=0;
  }
  // Previous KO history survives. No extra scale, bond or permanent reward.
  resetEncounter(s);
  syncParty(s);
  return true;
}
function resetEncounter(s) {
  const boostCD = s.boost > 0 ? overdriveLock : s.boostCD;
  Object.assign(s,{progress:0,focus:0,pendingPower:0,enemyClock:0,guardCD:0,ward:false,mark:false,combo:0,charge:0,boost:0,boostCD,stageBond:0});
}
export const island = (s) => Math.floor(zone(s) / 4) % 4;
export const regions = [
  ["Open skies", "Standard combat. Learn to build a team and guard."],
  [
    "Blooming ward",
    "Switch your leader to halve the next hit to your party. Reserves heal 50% faster.",
  ],
  ["Ember forge", "Forge upgrades cost 20% less. Foes strike 20% harder."],
  [
    "Astral chorus",
    "Finisher damage is 50% stronger. Echo production gains 25%.",
  ],
];
export const doctrines = [
  ["Balanced", "The original Dawnblades playstyle.", 0],
  ["Vanguard", "Guard cooldown −1s. Perfect guards heal 20% HP.", 1],
  ["Wayfarer", "Hero output +25%. Reserves heal 50% faster.", 1],
  ["Artificer", "Forge prices −25%. Chest rewards +20%.", 3],
  ["Starcaller", "Echo output +50%. Overdrive lasts 6s longer.", 6],
];
export const doctrineUnlocked = (s, i) =>
  !!doctrines[i] && s.runs >= doctrines[i][2];
export function chooseDoctrine(s, i) {
  if (furthest(s) >= 6 || !doctrineUnlocked(s, i)) return false;
  s.doctrine = i;
  s.guardCD = Math.min(s.guardCD, guardCooldown(s));
  if (s.boost > boostDuration(s)) s.boost = boostDuration(s);
  return true;
}
export const priorities = [
  ["Balanced", [0, 1, 2, 3, 4, 5, 6, 7]],
  ["Production", [1, 5, 7, 2, 0, 3, 4, 6]],
  ["Strikes", [0, 2, 5, 4, 1, 3, 7, 6]],
  ["Treasury", [3, 6, 5, 1, 0, 2, 4, 7]],
];
export const automationUnlocked = (s) => s.record >= 96;
const forgeGates = [0, 0, 6, 6, 12, 18, 24, 48];
export const forgeUnlocked = (s, i) => s.record >= forgeGates[i];
export const forgeGate = (i) => forgeGates[i];
export const reserveRate = (s) =>
  0.025 * (island(s) === 1 ? 1.5 : 1) * (s.doctrine === 2 ? 1.5 : 1);
export const boostDuration = (s) =>
  12 + s.gifts[4] * 3 + (s.doctrine === 4 ? 6 : 0);
export const familiarRoad = (s) =>
  s.runs >= 6 && s.kills + 24 < s.road
    ? Math.min(12, 1 + (s.road - s.kills - 24) / 12)
    : 1;

export const spirit = (s) =>
  s.kills % 6 === 5 ? 5 : ((s.kills % 6) + zone(s) * 2) % 5;
export const regionIndex = s => realmIndex(s.kills);
export const monster = s => encounter(s.kills,spirit(s));
export const region = s => realms[regionIndex(s)];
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
  return Math.floor(
    base * (1 + 0.2 * s.items[6]) * (1 + s.drakeBond / Math.max(1, Math.floor(furthest(s)/6))),
  );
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
  if (s.rest[i]) return [0, Infinity];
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
  if (defeated(s) || s.rest[i]) return false;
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
  return level >= (a[5] || 100) || (!permanent && !forgeUnlocked(s, i))
    ? Infinity
    : Math.ceil(
        a[3] *
          a[4] ** level *
          (permanent
            ? 1
            : (island(s) === 2 ? 0.8 : 1) * (s.doctrine === 3 ? 0.75 : 1)),
      );
}
export function buy(s, i, permanent = false) {
  const c = cost(s, i, permanent),
    wallet = permanent ? "shards" : "light";
  if (defeated(s) || !Number.isFinite(c) || s[wallet] < c) return false;
  s[wallet] -= c;
  if (permanent) {
    s.gifts[i]++;
    if (i === 3) {
      s.levels = s.levels.map((n, j) => {
        if (s.rest[j]) {
          s.pendingLevels[j] += 5;
          return n;
        }
        return Math.min(1800, n + 5);
      });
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
  Math.floor(furthest(s) / 6) - s.scales.reduce((a, b) => a + b, 0);
export function infuse(s, i) {
  if (defeated(s) || available(s) < 1 || !paths[i]) return false;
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
    (s.doctrine === 2 ? 1.25 : 1) *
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
        experienceBonus(s,i) *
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
  const ghost =
    ((tap * bonus(s, 2) * s.echo) / 10) *
    (0.25 + 0.15 * g[2]) *
    (island(s) === 3 ? 1.25 : 1) *
    (s.doctrine === 4 ? 1.5 : 1);
  return {
    each,
    passive,
    tap,
    ghost,
    ps: passive + ghost,
    loot:
      power(s, 2) *
      bonus(s, 4) *
      (s.doctrine === 3 ? 1.2 : 1) *
      (0.15 + 0.1 * f[3]) *
      (mode === 3 ? 1.6 : 1),
  };
}
const cap = (x) => Math.min(1e280, x);
export const damageMultiplier = (s, piercing = false) =>
  familiarRoad(s) * (spirit(s) === 3 && !piercing ? 0.55 : 1);
function damage(s, amount, st, piercing = false) {
  let loot = 0,
    dealt = 0;
  // Convert the remaining raw damage separately for each enemy. Familiar
  // road bonuses and guardian armour must not leak into later encounters.
  let left = amount;
  while (left > 0 && s.kills < 1850) {
    const multiplier = damageMultiplier(s, piercing),
      goal = hp(s);
    const remaining = Math.max(0, goal - s.progress);
    const hit = left * multiplier;
    const contribution = Math.min(hit, remaining);
    // Credit the fraction of this spirit's HP actually damaged with the
    // Drake bonded; bank the six contributions only when its stage clears.
    if (zone(s) >= Math.floor(furthest(s)/6) && s.bond === 6)
      s.stageBond += ((contribution / goal) * (bonus(s, 5) - 1)) / 6;
    if (hit < remaining) {
      s.progress += hit;
      dealt += hit;
      left = 0;
      break;
    }
    dealt += remaining;
    left = Math.max(0, left - remaining / multiplier);
    s.progress = 0;
    const dragon=spirit(s)===5;
    // Replayed stages give ordinary Light and experience, but never duplicate scales or bond crystals.
    loot += goal * st.loot * (dragon ? 2 : 1) * (monster(s).rare ? 1.4 : 1);
    if (dragon) {
      if (zone(s) >= Math.floor(furthest(s)/6)) s.drakeBond += s.stageBond;
      s.stageBond = 0;
    }
    const xp=(1+zone(s))*(dragon?3:1);
    for(let i=0;i<3;i++) if(standing(s,i)) s.xp[i]=Math.min(Number.MAX_SAFE_INTEGER,s.xp[i]+xp);
    s.seen[spirit(s)]++;
    s.enemyClock = 0;
    s.allKills++;
    s.kills++;
    s.runRecord=Math.max(s.runRecord,s.kills);
    s.record = Math.max(s.record,s.kills);
  }
  if (s.kills >= 1850 && left > 0) {
    const extra = left * damageMultiplier(s, piercing);
    dealt += extra;
    s.progress = (s.progress + extra) % hp(s);
  }
  earn(s, loot);
  return { dealt, loot };
}
function earn(s, amount) {
  s.light = cap(s.light + amount);
  s.run = cap(s.run + amount);
  s.total = cap(s.total + amount);
}
export const enemyPeriod = (s) => [7.1, 5.6, 6.3, 6.8, 7.8, 5.2][spirit(s)] * monster(s).tempo;
export const threat = (s) =>
  down(s) ? Infinity : enemyPeriod(s) - s.enemyClock;
export const warningWindow = (s) =>
  spirit(s) === 1 ? 1.25 : spirit(s) === 4 ? 2.2 : 1.8;
export const canCounter = (s) => threat(s) <= warningWindow(s);
export const perfectWindow = .6;
export const guardCooldown = (s) => (s.doctrine === 1 ? 3 : 4);
export const incomingDamage = (s) =>
  Math.max(
    1,
    Math.round(strength(s) * (island(s) === 2 ? 1.2 : 1) * (s.ward ? 0.5 : 1)),
  );
export function guard(s) {
  if (down(s) || s.camp || s.guardCD > 1e-8) return null;
  s.guardCD = guardCooldown(s);
  if (!canCounter(s)) return { kind: "early" };
  const perfect = threat(s) <= perfectWindow;
  if (!perfect) {
    s.ward = true;
    return { kind: "block" };
  }
  s.enemyClock = 0;
  s.ward = false;
  s.counters++;
  s.wounds[s.leader] = Math.max(
    0,
    s.wounds[s.leader] -
      Math.ceil(maxHP(s, s.leader) * (s.doctrine === 1 ? 0.2 : 0.12)),
  );
  const st = stats(s);
  s.focus += 0.18;
  s.pendingPower = cap(s.pendingPower + 0.18 * period(s) * st.ps);
  const burst = s.focus >= 1 ? discharge(s) : 0;
  const result = damage(s, st.tap * 1.5 + burst, st, true);
  return { kind: "perfect", hero: s.leader, counter: true, burst, ...result };
}
export function breakCamp(s) {
  if (!s.camp) return false;
  s.camp = false;
  // A new windup begins when the team leaves camp. Injuries and enemy HP stay.
  s.enemyClock = 0;
  return true;
}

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
  return {
    hero,
    finisher,
    note: s.combo,
    amount: amount * (finisher && island(s) === 3 ? 1.5 : 1),
  };
}
// Reserve the note and parry on input. Resolve Light, Focus and HP at contact.
export function prepare(s) {
  if (down(s) || s.camp) return null;
  const hit = nextStrike(s);
  s.taps++;
  s.combo = (s.combo + 1) % 3;
  return hit;
}
export const overdriveLock = 15;
export function addCharge(s, amount) {
  if (s.boost <= 0) s.charge = Math.min(100, s.charge + amount);
}
export function land(s, hit) {
  if (!hit || s.camp || !standing(s, hit.hero)) return null;
  const st = stats(s);
  addCharge(s,2.5 * bonus(s, 3) * (1 + 0.3 * s.items[4]) + (hit.finisher && hit.hero === 2 ? 10 : 0));
  if (hit.note === 0) s.mark = false;
  if (hit.note === 1) {
    if (hit.hero === 0) s.ward = true;
    if (hit.hero === 1)
      s.wounds = s.wounds.map((w, i) =>
        i !== s.leader && standing(s, i)
          ? Math.max(0, w - maxHP(s, i) * 0.05)
          : w,
      );
    if (hit.hero === 2) s.mark = true;
  }
  const amount = hit.amount * (hit.finisher && s.mark ? 1.35 : 1);
  if (hit.finisher) s.mark = false;
  earn(s, amount);
  const added = hit.note === 0 && hit.hero === 0 ? 0.13 : 0.1;
  if (hit.note === 0 && hit.hero === 1)
    s.wounds[s.leader] = Math.max(
      0,
      s.wounds[s.leader] - maxHP(s, s.leader) * 0.006,
    );
  if (hit.note === 0 && hit.hero === 2) addCharge(s,3);
  s.focus += added;
  s.pendingPower = cap(s.pendingPower + added * period(s) * st.ps);
  const burst = s.focus >= 1 ? discharge(s) : 0;
  return { ...hit, burst, ...damage(s, amount + burst, st, hit.finisher) };
}
export function strike(s) {
  if (down(s)) {
    rally(s);
    return null;
  }
  return land(s, prepare(s));
}

export function overdrive(s) {
  if (down(s) || s.camp || s.boost > 0 || s.boostCD > 0 || s.charge < 100) return false;
  s.charge = 0;
  s.boost = boostDuration(s);
  s.boostCD = overdriveLock;
  return true;
}
// Split both live and offline time at the same combat and economy boundaries.
// Enemy blows delay the release of power, never delete it or touch the wallet.
export function tick(s, dt, onImpact, onEnemy, offline = false) {
  let left = Math.min(28800, Math.max(0, dt)),
    loot = 0;
  const epsilon = 1e-9;
  while (left > epsilon && !defeated(s) && !s.camp) {
    const heroAuto = s.auto && s.gifts[5],
      forgeAuto = s.forgeAuto && automationUnlocked(s);
    const auto = heroAuto || forgeAuto;
    const cycle = down(s) ? Infinity : period(s);
    const step = Math.min(
      left,
      s.boost || Infinity,
      !s.boost && s.boostCD > 0 ? s.boostCD : Infinity,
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
        s.wounds[i] = Math.max(
          0,
          s.wounds[i] - step * maxHP(s, i) * reserveRate(s),
        );
    }
    if (!s.boost) {
      addCharge(s,step * bonus(s, 3) * (1 + 0.3 * s.items[4]));
      s.boostCD = Math.max(0,s.boostCD - step);
      if (s.boostCD < epsilon) s.boostCD = 0;
    }
    s.guardCD = Math.max(0, s.guardCD - step);
    s.boost = Math.max(0, s.boost - step);
    if (s.boost < epsilon) s.boost = 0;
    if (s.focus >= 1 - epsilon) {
      const result = damage(s, discharge(s), st);
      loot += result.loot;
      onImpact?.({ ...result, hero: s.leader });
    }
    if (threat(s) < epsilon) {
      // Offline retreat occurs before the last lethal impact. Do not lose the
      // earnings from time already simulated, advance recovery, or replay it.
      if (
        offline &&
        s.levels.filter((_, i) => standing(s, i)).length === 1 &&
        health(s, s.leader) <= incomingDamage(s)
      ) {
        s.camp = true;
        s.enemyClock = 0;
        break;
      }
      const loss = Math.min(
        s.focus,
        [0.25, 0.18, 0.55, 0.28, 0.45, 0.38][spirit(s)],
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
      if (heroAuto) {
        const p = s.levels.map((n, i) =>
          n === 1800 || s.rest[i] ? Infinity : price(s, i),
        );
        if (Math.min(...p) !== Infinity)
          recruit(s, p.indexOf(Math.min(...p)), 1);
      }
      if (forgeAuto) {
        const order = priorities[s.forgeOrder][1];
        // Preserve a share of the wallet for hero growth. Earlier choices
        // get first refusal, but very expensive items never block all others.
        const choice = order.find((i) => cost(s, i) <= s.light * 0.25);
        if (choice !== undefined) buy(s, choice);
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
    pendingLevels: [0, 0, 0],
    xp:[0,0,0],runRecord:0,retreats:0,boostCD:0,
    camp: false,
    guardCD: 0,
    ward: false,
    mark: false,
    drakeBond: 0,
    stageBond: 0,
    road: s.record,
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
