import { encounter, realmIndex, realms, realmCycle, realmSpan, species, stageSize } from "./bestiary.js";
export { realms, realmCycle, realmSpan, species, stageSize };
// Dawnblades. Only impacts deal damage. Light accrues independently.
const oldSize=6, maxEncounters=6_000_000_000;
const fightCount=s=>s.v<7?oldSize:stageSize;
export const encounterNumber=s=>s.kills%fightCount(s)+1;
export const isBoss=s=>encounterNumber(s)===fightCount(s);
// Retain the old stage and spirit family, including a boss already in progress.
export const migrateEncounter=k=>Math.floor(k/oldSize)*stageSize+(k%oldSize===5?stageSize-1:(k%oldSize)*6);
export const heroes = [
  ["Kael", "Sunblade", 8, 0.35, "A spark becomes a flame."],
  ["Mira", "Tidecaller", 120, 3, "Follow the song of the tide."],
  ["Syl", "Starweaver", 1800, 18, "The stars remember every shot."],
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
    "wing",
    "Second Wind",
    "Recover an additional 2% of maximum HP on every perfect Guard per rank.",
    2,
    2,
    6,
  ],
  [
    "chest",
    "Head Start",
    "Grant 5 levels to each hero now and at each Rebirth (hires included; KO levels wait).",
    3,
    2,
    12,
  ],
  ["wing", "Long Summer", "Add 3 seconds to Overdrive.", 4, 2, 8],
  [
    "bolt",
    "Guiding Star",
    "Automatically invest in hero growth using your chosen strategy and reserve.",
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
// Perfect guards heal the leader; this bonus replaces the old tap-record echo.
export const parryRecovery=s=>((s.doctrine===1?.20:.12)+.02*s.gifts[2])*(island(s)===3?1.25:1);
export const fresh = () => ({
  v: 10,
  xp: [0,0,0],
  runRecord: 0,
  retreats: 0,
  boostCD: 0,
  ...vitalState(),
  ...magicState(),
  // Combat state including attacks that have been launched but not landed.
  queuedHits: [],
  customPattern: false,
  autoHero: 0,
  autoOrder: 0,
  reserveBudget: 0.2,
  skillCD: 0,
  focusCD: 0,
  enemyTurns: 0,
  exposed: 0,
  lastImpact: 0,
  lastAttacker: 3,
  repeats: 0,
  venom: 0,
  venomHero: 3,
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
// Six deliberately distinct, direct-access spells: two for each hero.
// Cost is a fraction of max MP. Higher levels increase both the pool and
// spell costs so mana remains a meaningful resource in advanced Rebirths.
export const spells=Object.freeze([
  Object.freeze({name:"Flare",icon:"flare",hero:0,cost:.22,cooldown:8,cast:.42,description:"A piercing fire blade. Deals 2.4 strikes + 1.2 seconds of Kael’s output."}),
  Object.freeze({name:"Aegis",icon:"shield",hero:0,cost:.30,cooldown:14,cast:.40,description:"Halves incoming damage for 6 seconds."}),
  Object.freeze({name:"Heal",icon:"heal",hero:1,cost:.26,cooldown:10,cast:.46,description:"Restores 35% of the leader’s max HP and 12% to conscious reserves."}),
  Object.freeze({name:"Wellspring",short:"Spring",icon:"spring",hero:1,cost:.36,cooldown:18,cast:.55,description:"Restores 20% max MP to the other conscious heroes."}),
  Object.freeze({name:"Nova",icon:"nova",hero:2,cost:.30,cooldown:12,cast:.55,description:"A piercing astral burst. Deals 3 strikes + 2.4 seconds of Syl’s output."}),
  Object.freeze({name:"Surge",icon:"surge",hero:2,cost:.34,cooldown:18,cast:.48,description:"All party impacts deal 40% more damage for 8 seconds."}),
]);
// Magic develops independently at meaningful level milestones. The rank is
// derived from the hero's purchased level, so old saves gain their current
// rank immediately and Rebirth keeps the original progression loop.
export const magicMilestones=Object.freeze([1,15,30,50,80,120,180,260,400,600,900,1300,1800]);
export function magicRank(s,i){
  let rank=0;
  for(const level of magicMilestones){if(s.levels[i]<level)break;rank++;}
  return rank;
}
export const nextMagicLevel=(s,i)=>magicMilestones[magicRank(s,i)]??null;
export function spellProfile(s,id){
  const rank=Math.max(1,magicRank(s,spells[id].hero)),n=rank-1;
  switch(id){
    case 0:case 4:return {rank,power:1+.22*n};
    case 1:return {rank,reduction:.50+.015*n,duration:6+.25*n};
    case 2:return {rank,leader:.35+.025*n,reserve:.12+.015*n};
    case 3:return {rank,recovery:.20+.02*n};
    case 5:return {rank,multiplier:1.40+.05*n,duration:8+n/3};
  }
}
const pct=n=>Math.round(n*1000)/10+"%";
const seconds=n=>Math.round(n*10)/10+"s";
export function spellDescription(s,id){
  const p=spellProfile(s,id);
  switch(id){
    case 0:return "Piercing fire blade: "+rate(2.4*p.power)+" strikes + "+rate(1.2*p.power)+" seconds of Kael’s output.";
    case 1:return "Reduces incoming damage by "+pct(p.reduction)+" for "+seconds(p.duration)+".";
    case 2:return "Restores "+pct(p.leader)+" of the leader’s max HP and "+pct(p.reserve)+" to conscious reserves.";
    case 3:return "Restores "+pct(p.recovery)+" max MP to the other conscious heroes.";
    case 4:return "Piercing astral burst: "+rate(3*p.power)+" strikes + "+rate(2.4*p.power)+" seconds of Syl’s output.";
    case 5:return "All party impacts deal "+pct(p.multiplier-1)+" more damage for "+seconds(p.duration)+".";
  }
}
export const spellLockTime=1.8;
function magicState(){
  return {manaUsed:[0,0,0],spellCD:[0,0,0,0,0,0],castSlot:6,castTime:0,spellLock:0,bulwark:0,surge:0};
}
export const maxMP=(s,i)=>s.levels[i]?Math.round([24,34,32][i]+(s.levels[i]-1)*[1.6,2.4,2][i]):0;
export const mana=(s,i)=>Math.max(0,Math.floor(maxMP(s,i)-s.manaUsed[i]+1e-8));
export const manaRate=(s,i)=>maxMP(s,i)*.022;
export const spellCost=(s,id)=>Math.max(1,Math.ceil(maxMP(s,spells[id].hero)*spells[id].cost));
export function spellReady(s,id){
  const spell=spells[id];
  return !!spell && !defeated(s) && standing(s,spell.hero)
    && s.castSlot===6 && s.spellLock<=1e-8 && s.spellCD[id]<=1e-8
    && mana(s,spell.hero)>=spellCost(s,id);
}
export function castMagic(s,id){
  if(!spellReady(s,id))return null;
  const spell=spells[id],cost=spellCost(s,id);
  s.manaUsed[spell.hero]+=cost;
  s.spellCD[id]=spell.cooldown;
  s.spellLock=spellLockTime;
  s.castSlot=id;
  s.castTime=spell.cast;
  return {id,hero:spell.hero,duration:spell.cast,rank:magicRank(s,spell.hero)};
}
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
      (spirit(s) === 5 && s.progress >= hp(s) / 2 ? 1.35 : 1) * monster(s).power *
      (enemyKind(s)==="dragon" && s.enemyTurns%2?1.35+.06*monster(s).evolution:1) *
      (enemyKind(s)==="phoenix" && s.progress>=hp(s)/2?1.25:1) *
      (enemyKind(s)==="heavy" && s.progress>=hp(s)/2?1.2:1),
  );
export const standing = (s, i) => s.levels[i] > 0 && !s.rest[i];
export const down = (s) => !standing(s, s.leader);
// The first stage is a protected tutorial. Afterwards every recruited party faces the same stakes.
export const defeated = (s) =>
  (s.kills >= fightCount(s) || s.rest.every((t) => t > 0)) &&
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
export function defaultPattern(s, force=false) {
  if(s.customPattern && !force) return;
  const ids=s.levels.map((n,i)=>n?i:-1).filter(i=>i>=0);
  s.pattern=Array.from({length:3},(_,i)=>ids[i%ids.length]??0);
  s.customPattern=false;
}
export function autoAttacker(s) {
  for(let n=0;n<3;n++) {
    const i=(s.autoHero+n)%3;
    if(standing(s,i)) return i;
  }
  return s.leader;
}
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
// Every third attack by a spellcasting boss is a genuine party-wide blast.
export const areaMagic=s=>isBoss(s)&&[11,22,27,29].includes(monster(s).id)&&s.enemyTurns%3===2;
function woundParty(s){
  const victim=s.leader, amount=Math.max(1,Math.round(strength(s)*.65*(island(s)===2?1.2:1)*(s.bulwark>0?1-spellProfile(s,1).reduction:1)));
  const hits=[];
  for(let i=0;i<3;i++)if(standing(s,i)){
    s.wounds[i]=Math.min(maxHP(s,i),s.wounds[i]+amount);
    const ko=!health(s,i);
    if(ko)s.rest[i]=koTime(s.knockouts[i]++);
    hits.push({victim:i,amount,ko});
  }
  s.ward=false;
  syncParty(s);
  return {area:true,hits,victim,amount,ko:hits.some(hit=>hit.ko)};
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
      s.customPattern = true;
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
  if (s.v === 5) {
    // All v5 saves retain their purchases, HP, earned rewards and tier.
    s.v = 6;
    s.customPattern = Array.isArray(s.pattern) && s.pattern.some(i=>i!==0);
    // Preserve the fraction of health damaged when the late game curve changes.
    if(Number.isFinite(s.progress)&&s.kills>90)
      s.progress=s.progress/(Math.round(24*1.39**Math.min(1850,s.kills)*(s.kills%6===5?3:1)))*hp(s);
    // v5 had no alternating dragon windup; convert elapsed fraction.
    if (raw.v===5 && Number.isFinite(s.enemyClock)) {
      s.enemyClock*=enemyKind(s)==="dragon"?.86:monster(s).rare?.94:1;
    }
    // A veteran's old tier may correspond to far fewer stages under 3.3.
    // Keep every Rebirth and crystal, but align the target index with the
    // deepest region reached so the update cannot strand the expedition.
    if(Number.isSafeInteger(s.tier)&&Number.isSafeInteger(s.record)&&s.tier>0) {
      let lo=0,hi=s.tier, reachable=Math.floor(s.record/6)+3;
      while(lo<hi) {
        const mid=Math.ceil((lo+hi)/2);
        if(target(mid)[1]<=reachable) lo=mid; else hi=mid-1;
      }
      s.tier=Math.min(s.tier,lo);
    }
    // Old camps stopped before a fatal hit. Resume that same encounter.
    if (s.boost) { s.charge=0; s.boostCD=boostLock(s); }
    // Preserve completed accomplishments; correct geographic thresholds for future claims.
    // Previously claimed rewards remain claimed.
  }
  if (s.v === 6) {
    // All historical slots (autosave, quick and fallen) migrate identically.
    // Preserve boss count, family, percentage HP, and enemy windup fraction.
    if(![s.kills,s.record,s.runRecord,s.road].every(k=>Number.isSafeInteger(k)&&k>=0&&k<=1_000_000_000))return null;
    const damaged=s.progress/hp(s), windup=s.enemyClock/enemyPeriod(s);
    s.kills=migrateEncounter(s.kills);
    s.record=migrateEncounter(s.record);
    s.runRecord=migrateEncounter(s.runRecord);
    s.road=migrateEncounter(s.road);
    s.v=7;
    s.progress=damaged*hp(s);
    s.enemyClock=Math.min(enemyPeriod(s)-1e-8,windup*enemyPeriod(s));
  }
  if(s.v===7){
    const damaged=s.progress/hp(s);
    // Refund the exact historic price of Living Echo (2,4,8,16,32,64).
    // No new perk is bought without the player's choice.
    const rank=s.gifts[2];
    if(!Number.isInteger(rank)||rank<0||rank>6)return null;
    s.shards+=2*(2**rank-1);
    s.gifts=s.gifts.slice();s.gifts[2]=0;
    s.best=Math.max(s.best,s.echo??0);
    s.v=8;
    s.progress=damaged*hp(s);
  }
  if(s.v===8){
    // 3.7.0 doubled boss endurance every run, eventually overwhelming
    // permanent power growth. Keep the same fraction of the boss defeated
    // while moving to the gentler curve, including autosaves and Quick Saves.
    const boss=isBoss(s), damaged=boss?s.progress/hp(s):0;
    s.v=9;
    if(boss)s.progress=damaged*hp(s);
  }
  if(s.v===9){
    Object.assign(s,magicState());
    s.v=10;
  }
  delete s.echo;
  delete s.camp;
  delete s.training;
  if (!valid(s)) return null;
  if(raw.v<6 && !s.customPattern) defaultPattern(s);
  syncParty(s);
  return s;
}
export function valid(s) {
  if (!s || s.v !== 10) return false;
  for (const [k, v] of Object.entries(fresh())) {
    const x = s[k];
    if(k==="queuedHits") continue;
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
              : ["wounds","manaUsed","spellCD"].includes(k)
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
    s.manaUsed.every((used,i)=>used<=maxMP(s,i)+1e-8) &&
    s.spellCD.every((cd,i)=>cd<=spells[i].cooldown) &&
    Number.isInteger(s.castSlot) && s.castSlot<=6 &&
    (s.castSlot===6?s.castTime===0:s.castTime<=spells[s.castSlot].cast) &&
    s.spellLock<=spellLockTime && s.bulwark<=9 && s.surge<=12 &&
    s.guardCD <= 5 &&
    s.doctrine < doctrines.length &&
    Number.isInteger(s.doctrine) &&
    doctrineUnlocked(s, s.doctrine) &&
    Number.isInteger(s.forgeOrder) &&
    s.forgeOrder < priorities.length &&
    Number.isSafeInteger(s.road) &&
    s.road <= s.record &&
    s.runRecord <= maxEncounters &&
    s.boostCD <= 42 &&
    Number.isInteger(s.autoHero) && s.autoHero<3 &&
    Number.isInteger(s.autoOrder) && s.autoOrder<heroPriorities.length &&
    [0,.2,.4].includes(s.reserveBudget) &&
    s.skillCD<=3 && s.focusCD<=1 && s.exposed<=4 && s.lastImpact<=10 &&
    Number.isSafeInteger(s.enemyTurns) && s.lastAttacker<=3 && Number.isInteger(s.lastAttacker) &&
    Number.isInteger(s.repeats) && s.repeats<=3 && s.venom<=6 && Number.isInteger(s.venomHero) && s.venomHero<=3 &&
    Array.isArray(s.queuedHits) && s.queuedHits.length<=40 &&
    s.queuedHits.every((h,i)=>h && Number.isFinite(h.remaining) && h.remaining>=0 && h.remaining<=2 &&
      (i===0||h.remaining>=s.queuedHits[i-1].remaining) && Number.isInteger(h.hero) && h.hero>=0 && h.hero<3 &&
      typeof h.finisher==="boolean" && Number.isInteger(h.note) && h.note>=0 && h.note<3 &&
      h.finisher===(h.note===2) && Number.isFinite(h.amount) && h.amount>=0 && h.amount<=1e290) &&
    s.charge <= 100 &&
    (!s.boost || (!s.charge && s.boostCD >= overdriveLock)) &&
    s.drakeBond <= Math.floor(furthest(s)/fightCount(s)) * 10 &&
    s.stageBond <= 10 &&
    s.pendingLevels.every((n, i) => n <= 60 && (!n || s.rest[i])) &&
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
    s.best <= 120 &&
    s.kills <= maxEncounters &&
    s.opened.length <= 100
  );
}
export const zone = (s) => Math.floor(s.kills / fightCount(s));
export const furthest = (s) => Math.max(s.runRecord,s.kills);
// A whole 32-fight stage would make recovery disproportionately punitive.
export const retreatEncounter=s=>Math.max(0,s.kills-8);
export const retreatStage = (s) => Math.floor(retreatEncounter(s)/fightCount(s));
export const retreatCost = (s) => s.light*.25;
export function retreat(s) {
  if (!s || !defeated(s)) return false;
  const destination=retreatEncounter(s), loss=retreatCost(s);
  s.runRecord=furthest(s);
  s.light=Math.max(0,s.light-loss);
  s.retreats=Math.min(Number.MAX_SAFE_INTEGER,s.retreats+1);
  s.kills=destination;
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
  const boostCD = s.boost > 0 ? Math.max(s.boostCD,boostLock(s)) : s.boostCD;
  Object.assign(s,{progress:0,focus:0,pendingPower:0,enemyClock:0,guardCD:0,ward:false,mark:false,combo:0,charge:0,boost:0,boostCD,stageBond:0,queuedHits:[],skillCD:0,focusCD:0,venom:0,venomHero:3,autoHero:0,castSlot:6,castTime:0,bulwark:0,surge:0});
  resetFoe(s);
}
export const island = (s) => region(s).rule;
export const regions = [
  ["Open skies", "Standard combat. Learn to build a team and guard."],
  [
    "Blooming ward",
    "Switch your leader to halve the next hit to your party. Reserves heal 50% faster.",
  ],
  ["Ember forge", "Forge upgrades cost 20% less. Foes strike 20% harder."],
  [
    "Astral chorus",
    "Finisher damage is 50% stronger. Perfect guards heal 25% more HP.",
  ],
];
export const doctrines = [
  ["Balanced", "The original Dawnblades playstyle.", 0],
  ["Vanguard", "Guard cooldown −1s. Base perfect-guard healing rises to 20% HP.", 1],
  ["Wayfarer", "Hero output +25%. Reserves heal 50% faster.", 1],
  ["Artificer", "Forge prices −25%. Chest rewards +20%.", 3],
  ["Starcaller", "Reserves heal 50% faster. Overdrive lasts 6s longer.", 6],
];
export const doctrineUnlocked = (s, i) =>
  !!doctrines[i] && s.runs >= doctrines[i][2];
export function chooseDoctrine(s, i) {
  if (furthest(s) >= fightCount(s) || !doctrineUnlocked(s, i)) return false;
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
export const automationUnlocked = (s) => s.record >= 16*stageSize;
const forgeGates = [0, 0, 1, 1, 2, 3, 4, 8].map(n=>n*stageSize);
export const forgeUnlocked = (s, i) => s.record >= forgeGates[i];
export const forgeGate = (i) => forgeGates[i];
export const reserveRate = (s) =>
  0.025 * (island(s) === 1 ? 1.5 : 1) * ([2,4].includes(s.doctrine) ? 1.5 : 1) * bonus(s,2);
export const boostDuration = (s) =>
  12 + s.gifts[4] * 3 + (s.doctrine === 4 ? 6 : 0);
export const familiarRoad = (s) =>
  s.runs >= 2 && s.kills + 2*fightCount(s) < s.road
    ? Math.min(20, 1 + (s.road - s.kills - 2*fightCount(s)) / (1.5*fightCount(s)))
    : 1;

export const spirit = (s) =>
  isBoss(s) ? 5 : ((encounterNumber(s)-1) + zone(s) * 2) % 5;
export const regionIndex = s => realmIndex(s.kills,fightCount(s));
export const monster = s => encounter(s.kills,spirit(s),fightCount(s));
export const region = s => realms[regionIndex(s)];
// Spread the previous difficulty curve across 31 regular encounters and a boss.
export const baseHP = (s) => {
  const size=fightCount(s), depth=zone(s)*oldSize+(encounterNumber(s)-1)*5/(size-1);
  return Math.round(24 * 1.39 ** Math.min(90,depth) *
    1.25 ** Math.min(2400,Math.max(0,depth-90)) * (isBoss(s)?3:1));
};
// Do not scale enemy damage, attack speed or the Light chest with this bonus.
// More endurance at every Rebirth, without endless exponential boss walls.
// After 15 Rebirths, only the linear term keeps increasing.
const legacyBossEndurance=s=>2.5 * 2**Math.min(64,s.runs) * (1+.35*s.runs);
export const bossEndurance=s=>2.25 * 1.35**Math.min(15,s.runs) * (1+.30*s.runs);
export const hp=s=>Math.round(Math.min(1e280,baseHP(s)*(isBoss(s)&&s.v>=8?(s.v===8?legacyBossEndurance(s):bossEndurance(s)):1)));
export const traits = [
  "tap power",
  "hero output",
  "reserve healing",
  "Overdrive charge",
  "chest rewards",
  "rebirth crystals",
];
export const rank = (s, i) => Math.floor(Math.log2(1 + s.seen[i]));
export const bonus = (s, i) => (s.bond === i + 1 ? 1 + rank(s, i) * 0.12 : 1);
// Each stage has 32 fights; rebirth targets remain stage-based. The late curve softens after stage 15;
// the first circuit is reached by the tenth target.
const stageGates = [3,5,7,9,11,13,15,18,21,24];
export function target(tier) {
  const boss = stageGates[tier] ?? 24+Math.floor(5*Math.log2(1+(tier-9)/2));
  // The regional journey advances across 10 runs; subsequent circuits slow.
  const light=85000 * 6.4 ** Math.min(12,boss-3) * 3.8 ** Math.max(0,boss-15) * (tier>=10?1+.08*(tier-9):1);
  return [Math.min(1e275,Math.ceil(light)),boss];
}
export const clearedBosses=s=>Math.floor(furthest(s)/fightCount(s));
export const gain = (s) => {
  const [light, bosses] = target(s.tier);
  if (s.run < light || clearedBosses(s) < bosses) return 0;
  const extra=clearedBosses(s)-bosses;
  const base = 1 + 1.5 * s.tier + 0.5 * Math.log2(s.run / light);
  return Math.floor(base * (1+.20*extra) * (1 + 0.2 * s.items[6]) * (1 + s.drakeBond / Math.max(1,clearedBosses(s))));
};
export const aura = (s) => (1 + Math.sqrt(s.earned) * 0.32) * (1.23 ** Math.min(30,s.runs));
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
  if (hired) { defaultPattern(s); syncParty(s); }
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
      defaultPattern(s); syncParty(s);
    }
  } else s.items[i]++;
  return true;
}
export const arts = [
  ["Sunbreak", "Triple the Light from this strike."],
  ["Moonwell", "Add one second of hero production."],
  ["Starfall", "Double this strike; measured hits charge Overdrive by 5 extra points."],
];
export const paths = [
  ["sword", "Flame", "+35% tap power", 0.35],
  ["sun", "Tide", "+20% hero production", 0.2],
  ["chest", "Stars", "+60% chest rewards", 0.6],
];
export const available = (s) =>
  Math.floor(furthest(s) / fightCount(s)) - s.scales.reduce((a, b) => a + b, 0);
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
    return ["Solo", "+50% focused output (×2 with one recruit)", 0];
  if (count === 2) return ["Duet", "+25% tap power", 1];
  return chain[1] === (chain[0] + 1) % 3
    ? ["Harmony", "+75% hero output", 2]
    : ["Rhapsody", "+30% output, +60% chests", 3];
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
    (mode === 2 ? 1.75 : mode === 3 ? 1.3 : 1) *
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
        (mode === 0 && s.chain[0] === i ? (s.levels.filter(Boolean).length===1?2:1.5) : 1) * (s.venom>0 && s.venomHero===i ? .75 : 1),
  );
  const passive = each.reduce((a, b) => a + b, 0);
  const tap =
    passive === 0
      ? 0
      : (universal * 2 ** (f[0] + g[0]) + passive * (0.025 + 0.025 * f[2])) *
        (mode === 1 ? 1.25 : 1) *
        bonus(s, 0) *
        power(s, 0);
  return {
    each,
    passive,
    tap,
    ps: passive,
    loot:
      power(s, 2) *
      bonus(s, 4) *
      (s.doctrine === 3 ? 1.2 : 1) *
      (0.15 + 0.1 * f[3]) *
      (mode === 3 ? 1.6 : 1),
  };
}
const cap = (x) => Math.min(1e280, x);
// Attack rules refer to the displayed species, rather than only its bond.
export const enemyKind=s=>{
  const m=monster(s);
  if(m.id===21) return "venom";
  if([9,20].includes(m.id)) return "spectre";
  if(m.id===11) return "phoenix";
  if([22,29].includes(m.id)) return "astral";
  if(m.style==="dragon") return "dragon";
  return ["regen","swift","drain","armour","heavy","boss"][m.family];
};
const secondPhase=s=>s.progress>=hp(s)/2;
export function enemyTrait(s) {
  if(areaMagic(s))return "Unblockable · Party magic";
  const kind=enemyKind(s), evo=monster(s).evolution;
  const labels={regen:"Regen · 3s without hits",swift:"Quick strike",drain:"Drains Focus",
    armour:s.exposed?"Armour exposed":"Armour · Parry or finisher",
    heavy:secondPhase(s)?"Furious heavy blow":"Heavy blow", venom:""};
  Object.assign(labels,{venom:"Venom · −25% output",spectre:"Repeat resistance",
    phoenix:secondPhase(s)?"Phase II · Blazing flame":"Phase I · Solar flame",
    dragon:s.enemyTurns%2?"Dragon breath · Heavy":"Tail sweep · Fast",
    astral:"Overdrive drain",boss:secondPhase(s)?"Boss · Enraged":"Boss"});
  return labels[kind]+(monster(s).rare?" · +60% loot":"");
}
function resetFoe(s) {
  Object.assign(s,{enemyTurns:0,exposed:0,lastImpact:0,lastAttacker:3,repeats:0});
}
export const damageMultiplier = (s, piercing = false, hero=3) =>
  familiarRoad(s) * (s.surge>0?spellProfile(s,5).multiplier:1) * (enemyKind(s)==="armour" && !piercing && !s.exposed ? .55-.04*monster(s).evolution : 1) *
  (enemyKind(s)==="spectre" && !piercing && hero!==3 && s.lastAttacker===hero ? Math.max(.45,1-(.15+.04*monster(s).evolution)*(s.repeats+1)) : 1);
function damage(s, amount, st, piercing = false, hero=3, presentation) {
  let loot = 0,
    dealt = 0;
  // Convert the remaining raw damage separately for each enemy. Familiar
  // road bonuses and guardian armour must not leak into later encounters.
  let left = amount;
  let cleared=0;
  while (left > 0 && cleared<1000 && s.kills < maxEncounters) {
    const multiplier = damageMultiplier(s, piercing,hero),
      goal = hp(s);
    const remaining = Math.max(0, goal - s.progress);
    const hit = left * multiplier;
    s.lastImpact=0;
    if(hero!==3) {
      s.repeats=s.lastAttacker===hero?Math.min(3,s.repeats+1):0;
      s.lastAttacker=hero;
    }
    const contribution = Math.min(hit, remaining);
    // Credit the fraction of this spirit's HP actually damaged with the
    // Drake bonded; bank the stage contributions only when its stage clears.
    if (zone(s) >= Math.floor(furthest(s)/fightCount(s)) && s.bond === 6)
      s.stageBond += ((contribution / goal) * (bonus(s, 5) - 1)) / fightCount(s);
    // At astronomical HP values a mathematically smaller hit can still round
    // cumulative damage to the exact goal. Resolve that representable limit
    // now instead of leaving a zero-HP monster until another attack.
    if (hit < remaining && s.progress + hit < goal) {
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
    loot += baseHP(s) * st.loot * (dragon ? 2 : 1) * (monster(s).rare ? 1.6 : 1);
    if (dragon) {
      if (zone(s) >= Math.floor(furthest(s)/fightCount(s))) s.drakeBond += s.stageBond;
      s.stageBond = 0;
    }
    const xp=(1+zone(s))*(dragon?3:1);
    for(let i=0;i<3;i++) if(standing(s,i)) s.xp[i]=Math.min(Number.MAX_SAFE_INTEGER,s.xp[i]+xp);
    s.seen[spirit(s)]++;
    s.enemyClock = 0;
    resetFoe(s);
    cleared++;
    s.allKills++;
    s.kills++;
    s.runRecord=Math.max(s.runRecord,s.kills);
    s.record = Math.max(s.record,s.kills);
    // In the visible game a boss must be encountered, never erased by spillover
    // from the preceding foe. Boss victory also gets its own visible transition.
    // Headless economic simulation may still use the original unbounded spill.
    if(presentation?.oneEncounter || (presentation?.bossBoundaries && (dragon || spirit(s)===5)))break;
  }
  // At astronomical values limit work per impact, not the total number of fights.
  // HP plateaus beyond the safe exponential range; rewards and encounters continue.
  earn(s, loot);
  return { dealt, loot };
}
// Magic shares the same impact/loot pipeline as ordinary combat. A cast
// resolves on active combat time, and can never skip a live encounter.
function resolveMagic(s,presentation){
  const id=s.castSlot;
  s.castSlot=6;s.castTime=0;
  const spell=spells[id],hero=spell.hero;
  if(!standing(s,hero)||defeated(s))return {magic:true,id,hero,fizzle:true,loot:0,dealt:0,targets:[]};
  const st=stats(s),profile=spellProfile(s,id),result={magic:true,id,hero,rank:profile.rank,dealt:0,loot:0,targets:[]};
  if(id===0||id===4){
    const amount=(id===0?2.4*st.tap+1.2*st.each[hero]:3*st.tap+2.4*st.each[hero])*profile.power;
    Object.assign(result,damage(s,amount,st,true,hero,{...presentation,oneEncounter:true}));
  }else if(id===1){
    s.bulwark=profile.duration;
    result.targets=s.levels.flatMap((_,i)=>standing(s,i)?[i]:[]);
  }else if(id===2){
    for(let i=0;i<3;i++)if(standing(s,i)){
      const recover=Math.min(s.wounds[i],Math.ceil(maxHP(s,i)*(i===s.leader?profile.leader:profile.reserve)));
      s.wounds[i]=Math.max(0,s.wounds[i]-recover);
      result.targets.push(i);
    }
  }else if(id===3){
    for(let i=0;i<3;i++)if(i!==hero&&standing(s,i)){
      s.manaUsed[i]=Math.max(0,s.manaUsed[i]-maxMP(s,i)*profile.recovery);
      result.targets.push(i);
    }
  }else if(id===5){
    s.surge=profile.duration;
    result.targets=s.levels.flatMap((_,i)=>standing(s,i)?[i]:[]);
  }
  return result;
}
function earn(s, amount) {
  s.light = cap(s.light + amount);
  s.run = cap(s.run + amount);
  s.total = cap(s.total + amount);
}
export const enemyPeriod = (s) => [7.1,5.6,6.3,6.8,7.8,5.2][spirit(s)] * monster(s).tempo *
  (enemyKind(s)==="dragon" ? (s.enemyTurns%2?1.18:.86) : 1);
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
    Math.round(strength(s) * (island(s) === 2 ? 1.2 : 1) * (s.ward ? 0.5 : 1)*(s.bulwark>0?1-spellProfile(s,1).reduction:1)),
  );
export function guard(s,presentation) {
  if (down(s) || s.guardCD > 1e-8) return null;
  if(areaMagic(s))return {kind:"unblockable"};
  s.guardCD = guardCooldown(s);
  if (!canCounter(s)) return { kind: "early" };
  const perfect = threat(s) <= perfectWindow;
  if (!perfect) {
    s.ward = true;
    return { kind: "block" };
  }
  s.enemyClock = 0;
  s.enemyTurns++;
  s.ward = false;
  s.counters++;
  if(enemyKind(s)==="armour") s.exposed=4;
  addCharge(s,8);
  s.wounds[s.leader] = Math.max(
    0,
    s.wounds[s.leader] -
      Math.ceil(maxHP(s, s.leader) * parryRecovery(s)),
  );
  const st = stats(s);
  s.focus += 0.18;
  s.pendingPower = cap(s.pendingPower + 0.18 * period(s) * st.ps);
  const burst = s.focus >= 1 ? discharge(s) : 0;
  const result = damage(s, st.tap * 1.8 + burst, st, true,s.leader,presentation);
  return { kind: "perfect", hero: s.leader, counter: true, burst, ...result };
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
  if (down(s)) return null;
  const hit = nextStrike(s);
  s.taps++;
  s.combo = (s.combo + 1) % 3;
  return hit;
}
export const overdriveLock = 15;
export const boostLock=s=>Math.max(overdriveLock,boostDuration(s));
export function addCharge(s, amount) {
  if (s.boost <= 0 && !down(s)) s.charge = Math.min(100, s.charge + amount);
}
export function land(s, hit,presentation) {
  if (!hit || defeated(s) || !standing(s, hit.hero)) return null;
  const st = stats(s);
  const rhythm=s.focusCD<=1e-8;
  if(rhythm) {
    s.focusCD=.85;
    addCharge(s,2.5 * bonus(s,3)*(1+.3*s.items[4]) + (hit.finisher && hit.hero===2?5:0));
  }
  if (hit.note === 0) s.mark = false;
  if (hit.note === 1) {
    if (hit.hero === 0 && !s.skillCD) {s.ward=true;s.skillCD=3;}
    if (hit.hero === 1 && !s.skillCD) {
      s.skillCD=3;
      s.wounds = s.wounds.map((w, i) =>
        i !== s.leader && standing(s, i)
          ? Math.max(0, w - maxHP(s, i) * 0.05)
          : w,
      );
    }
    if (hit.hero === 2) s.mark = true;
  }
  const amount = hit.amount * (hit.finisher && s.mark ? 1.35 : 1);
  if (hit.finisher) s.mark = false;
  earn(s, amount);
  const added = !rhythm?0:hit.note === 0 && hit.hero === 0 ? 0.13 : 0.1;
  if (rhythm && hit.note === 0 && hit.hero === 1)
    s.wounds[s.leader] = Math.max(
      0,
      s.wounds[s.leader] - maxHP(s, s.leader) * 0.006,
    );
  if (rhythm && hit.note === 0 && hit.hero === 2) addCharge(s,3);
  s.focus += added;
  s.pendingPower = cap(s.pendingPower + added * period(s) * st.ps);
  const burst = s.focus >= 1 ? discharge(s) : 0;
  return { ...hit, burst, ...damage(s, amount + burst, st, hit.finisher,hit.hero,presentation) };
}
export function strike(s) {
  if (down(s)) {
    rally(s);
    return null;
  }
  return land(s, prepare(s));
}

export function overdrive(s) {
  if (down(s) || s.boost > 0 || s.boostCD > 0 || s.charge < 100) return false;
  s.charge = 0;
  s.boost = boostDuration(s);
  s.boostCD = boostLock(s);
  return true;
}
// A loaded or hidden game resumes the exact combat state. Only existing KO
// countdowns are wall-clock based. A defeated party can never wake itself.
export function elapseKO(s,seconds) {
  if(defeated(s) || !Number.isFinite(seconds) || seconds<=0) return;
  for(let i=0;i<3;i++) if(s.rest[i]) recover(s,i,seconds);
}
export function queueStrike(s,hit,seconds) {
  if(!hit||s.queuedHits.length>=40) return false;
  const remaining=Math.max(0,Math.min(2,seconds),s.queuedHits.at(-1)?.remaining??0);
  s.queuedHits.push({...hit,remaining});
  return true;
}
export const heroPriorities=["Balanced","Return on investment","Milestones","Survival","Recruit team"];
function simulated(s) {
  return {...s,levels:s.levels.slice(),items:s.items.slice(),pattern:s.pattern.slice(),chain:s.chain.slice()};
}
export function estimateHero(s,i,n=1) {
  if(s.rest[i]||s.levels[i]+n>1800) return null;
  const t=simulated(s);
  t.levels[i]+=n;
  if(!s.levels[i]) {defaultPattern(t);syncParty(t);}
  return {production:stats(t).ps-stats(s).ps,hp:maxHP(t,i)-maxHP(s,i),cost:price(s,i,n)};
}
function chooseHero(s) {
  const budget=s.light*(1-s.reserveBudget);
  const candidates=s.levels.flatMap((n,i)=>{
    if(s.rest[i]||n===1800)return [];
    const amount=s.autoOrder===2&&n?Math.min(1800-n,15-n%15):1;
    const q=estimateHero(s,i,amount);
    if(!q||q.cost>budget)return [];
    const roi=Math.max(0,q.production)/q.cost;
    const score=s.autoOrder===3?(i===s.leader?3:1)*q.hp/q.cost:
      s.autoOrder===4&&!n?Infinity:
      s.autoOrder===0?roi*(n?1:3):roi;
    return [{i,amount,score}];
  });
  // Save for a new recruit or for the next multiplier instead of draining the purse.
  if(s.autoOrder===4&&s.levels.some(n=>!n)&&!candidates.some(c=>!s.levels[c.i])) {
    const affordable=candidates.filter(c=>price(s,c.i,c.amount)<=s.light*.1);
    candidates.splice(0,candidates.length,...affordable);
  }
  if(!candidates.length)return;
  candidates.sort((a,b)=>b.score-a.score);
  recruit(s,candidates[0].i,candidates[0].amount);
}
function chooseForge(s) {
  const order=priorities[s.forgeOrder][1], base=stats(s), budget=s.light*Math.min(.25,1-s.reserveBudget);
  const choices=order.flatMap((i,j)=>{
    const c=cost(s,i);if(!Number.isFinite(c)||c>budget)return [];
    const t=simulated(s);t.items[i]++;
    const next=stats(t);
    const weighted=(Math.max(0,next.ps-base.ps)+Math.max(0,next.tap-base.tap)*1.5+
      base.ps*Math.max(0,next.loot-base.loot)+(i===4?base.ps*.05:0)+(i===6?base.ps*.08:0))/c;
    return [{i,score:weighted*(1+(order.length-j)/4)}];
  });
  choices.sort((a,b)=>b.score-a.score);
  if(choices.length)buy(s,choices[0].i);
}
// Split active time at attack, recovery, status and economy boundaries.
export function tick(s, dt, onImpact, onEnemy, offline = false, presentation) {
  if(offline) {elapseKO(s,dt);return 0;}
  let left = Math.min(28800, Math.max(0, dt)),
    loot = 0;
  const epsilon = 1e-9;
  while (left > epsilon && !defeated(s)) {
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
      s.queuedHits[0]?.remaining??Infinity,
      s.castSlot!==6?s.castTime:Infinity,
      s.bulwark||Infinity,
      s.surge||Infinity,
      s.venom||Infinity,
      s.exposed||Infinity,
      enemyKind(s)==="regen" && s.lastImpact<3 ? 3-s.lastImpact : Infinity,
    );
    const st = stats(s);
    if(enemyKind(s)==="regen" && s.lastImpact>=3)
      s.progress=Math.max(0,s.progress-hp(s)*(.012+.006*monster(s).evolution)*step);
    s.lastImpact=Math.min(10,s.lastImpact+step);
    for(const k of ["skillCD","focusCD","exposed","venom","castTime","spellLock","bulwark","surge"]) {
      s[k]=Math.max(0,s[k]-step);if(s[k]<epsilon)s[k]=0;
    }
    for(let i=0;i<6;i++)s.spellCD[i]=Math.max(0,s.spellCD[i]-step);
    for(let i=0;i<3;i++)if(standing(s,i))s.manaUsed[i]=Math.max(0,s.manaUsed[i]-manaRate(s,i)*step);
    for(const h of s.queuedHits) h.remaining=Math.max(0,h.remaining-step);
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
    let suspended=false;
    if (s.focus >= 1 - epsilon) {
      const hero=autoAttacker(s);
      s.autoHero=(hero+1)%3;
      const result = damage(s, discharge(s), st,false,hero,presentation);
      loot += result.loot;
      onImpact?.({ ...result, hero });
      suspended=!!presentation?.shouldPause?.();
    }
    if (!suspended && threat(s) < epsilon) {
      const loss = Math.min(
        s.focus,
        [0.25, 0.18, 0.55, 0.28, 0.45, 0.38][spirit(s)],
      );
      s.focus -= loss;
      s.enemyClock = 0;
      const blow = areaMagic(s)?woundParty(s):wound(s);
      s.enemyTurns++;
      if(enemyKind(s)==="phoenix" && s.progress>=hp(s)/2) s.enemyClock=.65;
      if(enemyKind(s)==="venom") {s.venom=4+monster(s).evolution;s.venomHero=blow.victim;}
      if(enemyKind(s)==="astral"&&!s.boost) s.charge=Math.max(0,s.charge-(12+4*monster(s).evolution));
      onEnemy?.(spirit(s), loss, blow);
      if (defeated(s)) break;
    }
    if(!suspended&&!defeated(s)&&s.castSlot!==6&&s.castTime<=epsilon){
      const magic=resolveMagic(s,presentation);
      loot+=magic.loot;onImpact?.(magic);
      suspended=!!presentation?.shouldPause?.();
    }
    while(!suspended && s.queuedHits.length && s.queuedHits[0].remaining<=epsilon && !defeated(s)) {
      const queued=s.queuedHits.shift();
      const landed=land(s,queued,presentation);
      if(landed) {loot+=landed.loot;onImpact?.(landed);suspended=!!presentation?.shouldPause?.();}
    }
    s.beat += step;
    if (s.beat >= 1 - epsilon) {
      const b = Math.floor(s.beat + epsilon);
      s.step = (s.step + b) % 3;
      s.beat = Math.max(0, s.beat - b);
      if(heroAuto) chooseHero(s);
      if(forgeAuto) chooseForge(s);
    }
    left -= step;
    if(suspended)break;
  }
  return loot;
}
export function rebirth(s) {
  if (defeated(s) || !gain(s)) return false;
  const a = gain(s), shards = s.shards + a;
  const next = {
    ...s,
    shards,
    ...vitalState(),
    ...magicState(),
    pendingLevels: [0, 0, 0],
    xp:[0,0,0],runRecord:0,retreats:0,boostCD:0,
    queuedHits:[],autoHero:0,skillCD:0,focusCD:0,enemyTurns:0,exposed:0,lastImpact:0,lastAttacker:3,repeats:0,venom:0,venomHero:3,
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
  defaultPattern(s);
  syncParty(s);
  return true;
}
export const goals = [
  ["First sparks", "Tap 25 times", "taps", 25],
  ["Together", "Reach level 1 with all three heroes", "team", 1],
  ["Boss hunter", "Clear the first stage", "record", 1*stageSize],
  ["Starlight", "Earn 10K Light in total", "total", 10000],
  ["A fresh start", "Rebirth for the first time", "runs", 1],
  ["In bloom", "Reach Blossom Shrine", "record", 4*stageSize],
  ["Fast hands", "Tap 40 times in ten seconds", "best", 40],
  ["Kindred spirits", "Reach level 25 with all heroes", "team", 25],
  ["Wildfire", "Reach Emberfall Keep", "record", 8*stageSize],
  ["Constellation", "Reach the Palace of Stars", "record", 20*stageSize],
  ["Everlasting", "Complete all twelve realms", "record", 24*stageSize],
  ["Second sky", "Clear two full circuits", "record", 48*stageSize],
  ["Far horizons", "Reach Sunscar Canyon", "record", 12*stageSize],
  ["Cloudwalker", "Reach Celestial Isles", "record", 16*stageSize],
  ["Beyond the stars", "Reach Astral Citadel", "record", 22*stageSize],
  ["Sword and shield", "Perform 50 perfect parries", "counters", 50],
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
