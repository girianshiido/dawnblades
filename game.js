import * as E from "./engine.js";
import { icon } from "./icons.js";
import { setupPWA } from "./pwa.js";
import {makeBossIntro,healthDisplay} from "./combat-presentation.js";
import {
  windup,
  enemyCast,
  enemyHit,
  stopCast,
  strikeFx,
  magicCastFx,
  magicImpactFx,
  vanish,
  resetEffects,
  play,
  configure,
  setMonster,
  prepareMonster,
  preloadMonsters,
  monsterReady,
  retryMonster,
  cancelMonsterRequest,
  setParty,
  setBackdrop,
  preloadBackdrop,
  hasBackdrop,
  setMusicScene,
  bossMusicReady,
} from "./stage.js";
const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)];
const write = (q, t) => {
  const a = $(q);
  if (a && a.textContent !== String(t)) a.textContent = t;
};
const key = "dawnblades-v1",
  quickKey = "dawnblades-quick",
  defeatKey = "dawnblades-defeat",
  fallenKey = "dawnblades-fallen";
// Tag the autosave that preceded defeat; the separate fallen slot stays defeated.
let defeatedAt;
try {
  defeatedAt = localStorage.getItem(defeatKey);
} catch {}
function isLastSave(state) {
  return String(state.time) === defeatedAt;
}
function markDefeat() {
  defeatedAt = String(s.time);
  try {
    localStorage.setItem(defeatKey, defeatedAt);
  } catch {}
}

let playing = false,
  entering = false,
  waitingForCounter = false,
  quickTimer, fallenState=null, retreatFrom=null;
function readSlot(name) {
  try {
    return E.restore(JSON.parse(localStorage.getItem(name)));
  } catch {
    return null;
  }
}
function clearFallen() {
  fallenState=null;
  try {localStorage.removeItem(fallenKey);} catch {}
}
let s = E.fresh(),
  tab = 0,
  qty = 1,
  mode = "",
  noteTimer,
  taps = [],
  last = Date.now(),
  lastSave = last,
  hiddenAt = null,
  lastPaint = 0,
  autoCasting = false,
  enemyCasting = false,
  saved = true,
  started = false;
const { fmt, rate, heroes, forge, gifts, goals } = E;
const clock = (duration) =>
  Math.floor(Math.ceil(duration) / 60) +
  ":" +
  String(Math.ceil(duration) % 60).padStart(2, "0");
const healthy = () => s.levels.filter((_, i) => E.standing(s, i)).length;
const hpText = (i) => E.health(s, i) + "/" + E.maxHP(s, i);
const nav = ["Heroes", "Forge", "Rebirth"];
const coin = icon("sun"),
  gem = icon("crystal");
const button = (act, html, cls = "chip") =>
  '<button class="' + cls + '" data-act="' + act + '">' + html + "</button>";
const row = (a, b) => '<div class="row"><div>' + a + "</div>" + b + "</div>";
const block = (txt) => '<div class="block">' + txt + "</div>";
const data = (a, b) =>
  '<div class="data"><small>' + a + "</small><em>" + b + "</em></div>";
const title = (name, body) => "<h3>" + name + "</h3><p>" + body + "</p>";
const gold = (action, body) => button(action, body, "gold");
const progress = () => E.zone(s) + 1;
const notice = (t) => {
  const el = $("#tip");
  el.textContent = t;
  el.classList.add("on");
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => el.classList.remove("on"), 2050);
};
try {
  const state = JSON.parse(localStorage.getItem(key));
  const restored = E.restore(state);
  if (restored) s = restored;
  else if (state) saved = false;
  else s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
} catch {
  saved = false;
}
// Queued manual contacts are part of the engine state, with remaining
// active seconds. A snapshot never applies an unlanded attack.
const snapshot = () => s;
function save() {
  if (!playing || !E.playable(s) || document.hidden) return;
  s.time = Date.now();
  if (!saved) return;
  try {
    localStorage.setItem(key, JSON.stringify(snapshot()));
    lastSave = s.time;
    if (waitingForCounter) markDefeat();
    else if (defeatedAt) {
      defeatedAt = null;
      localStorage.removeItem(defeatKey);
    }
  } catch {
    saved = false;
    notice("Storage unavailable. Export your run in Settings.");
  }
}
function quickSave() {
  if (!playing || E.defeated(s)) return;
  update();
  if(!playing) return;
  try {
    localStorage.setItem(
      quickKey,
      JSON.stringify({ ...snapshot(), time: Date.now() }),
    );
  } catch {
    return notice("Quick Save failed. Export your run in Settings.");
  }
  const el = $("#quickSave");
  el.classList.add("done");
  write("#quickSave span", "Saved ✓");
  clearTimeout(quickTimer);
  quickTimer = setTimeout(() => {
    el.classList.remove("done");
    write("#quickSave span", "Quick Save");
  }, 1500);
  play("buy");
}
function syncSound() {
  configure(s, started && !document.hidden);
  setMusicScene(playing ? (mode === "rebirth" ? "rebirth" : E.spirit(s) === 5 ? "battle" : "journey") : ($("#opening").classList.contains("defeat") ? "rebirth" : "title"));
  document.body.classList.toggle("calm", s.calm);
  $("#sound").innerHTML = icon(s.mute ? "mute" : "sound");
  $("#sound").ariaLabel = s.mute ? "Unmute" : "Mute sound";
}
function start() {
  if (!started) {
    started = true;
    syncSound();
  }
}
$$("[data-icon]").forEach((a) => (a.innerHTML = icon(a.dataset.icon)));
$("#dust").innerHTML = Array.from(
  { length: 19 },
  () =>
    '<i style="left:' +
    Math.random() * 100 +
    "%;animation-duration:" +
    (5 + Math.random() * 12) +
    "s;animation-delay:-" +
    Math.random() * 14 +
    "s;width:" +
    (2 + Math.random() * 3) +
    'px;aspect-ratio:1"></i>',
).join("");
$("nav").innerHTML = nav
  .map((t, i) =>
    button("tab:" + i, icon(["heroes", "forge", "rebirth"][i]) + t, ""),
  )
  .join("");
$("#magicBar").innerHTML=heroes.map(([name],i)=>
  '<div class="magicGroup c'+i+'" id="magicHero'+i+'" hidden>'+
  '<div class="manaLine"><b>'+name+' <sup class="magicRank" id="magicRank'+i+'"></sup></b><small id="mana'+i+'"></small></div>'+
  '<div class="spellPair">'+E.spells.flatMap((spell,id)=>spell.hero===i?[
  '<button class="spell" id="spell'+id+'" data-act="magic:'+id+'">'+icon(spell.icon)+
  '<span><b>'+(spell.short||spell.name)+'</b><small id="spellCost'+id+'"></small></span></button>']:[]).join("")+
  '</div></div>').join("");
function paintMagic(){
  const blocked=combatBlocked()||!playing;
  for(let i=0;i<3;i++){
    const group=$("#magicHero"+i);
    group.hidden=!s.levels[i];
    if(!s.levels[i])continue;
    const max=E.maxMP(s,i),mp=E.mana(s,i);
    write("#mana"+i,mp+"/"+max+" MP");
    const rank=E.magicRank(s,i),next=E.nextMagicLevel(s,i);
    write("#magicRank"+i,rank);
    $("#magicRank"+i).title="Magic rank "+rank+(next?" · Next at level "+next:" · Maximum");
    group.style.setProperty("--mana",100*mp/max+"%");
    group.classList.toggle("magicKO",!!s.rest[i]);
    for(let id=i*2;id<i*2+2;id++){
      const spell=E.spells[id],btn=$("#spell"+id),cost=E.spellCost(s,id);
      const cd=s.spellCD[id],active=id===1?s.bulwark:id===5?s.surge:0;
      btn.disabled=blocked||!E.spellReady(s,id);
      btn.classList.toggle("casting",s.castSlot===id);
      btn.classList.toggle("activeMagic",active>0);
      btn.style.setProperty("--recharge",100*Math.max(0,1-cd/spell.cooldown)+"%");
      write("#spellCost"+id,s.castSlot===id?"Casting":cd>0?Math.ceil(cd)+"s":cost+" MP");
      const title=spell.name+" · "+cost+" MP · "+spell.cooldown+"s cooldown · Rank "+rank+". "+E.spellDescription(s,id);
      btn.title=title;
      btn.setAttribute("aria-label",title+(cd>0?" · "+Math.ceil(cd)+" seconds remaining":""));
    }
  }
  $("#party").classList.toggle("wardMagic",s.bulwark>0);
  $("#party").classList.toggle("surgeMagic",s.surge>0);
}
function heroesPanel() {
  return (
    '<div class="team">' +
    heroes
      .map(
        ([name], i) =>
          '<article class="card c' +
          i +
          '">' +
          '<div class="portrait"><button class="portraitInfo" data-act="hero:' +
          i +
          '" aria-label="' +
          name +
          ' details"><img src="art/face' +
          i +
          '.webp" alt=""><b id="vital' +
          i +
          '" class="vital"></b><small id="xpBadge'+i+'" class="xpBadge"></small></button>' +
          '<button class="leaderBadge" data-act="leadFast:'+i+'" aria-label="Lead with '+name+'" title="Lead with '+name+'">'+
          icon(i === s.leader ? "wing" : "star")+'</button></div>' +
          '<div class="details"><b>' +
          name +
          '<small id="level' +
          i +
          '"></small></b><span class="yield">' +
          coin +
          '<span id="yield' +
          i +
          '"></span></span>' +
          gold(
            "up:" + i,
            '<span id="num' +
              i +
              '"></span>' +
              coin +
              '<span id="cost' +
              i +
              '"></span>',
          ) +
          "</div></article>",
      )
      .join("") +
    '<div class="qty">' +
    [1, 10, 1800]
      .map((n) =>
        button(
          "qty:" + n,
          n === 1800 ? "Max" : "×" + n,
          qty === n ? "active" : "",
        ),
      )
      .join("") +
    '<button class="formationButton" data-act="formation" title="Party formation" aria-label="Party formation">'+icon("heroes")+'</button>'+
    "</div></div>"+
    (s.gifts[5]?'<details class="block automation34"><summary>Hero automation · '+(s.auto?"On":"Off")+'</summary>'+
    row(title("Investment strategy","Choose how Guiding Star invests your Light."),button("heroAuto",s.auto?"Pause":"Start"))+
    '<div class="forgeChoices">'+E.heroPriorities.map((name,i)=>button("heroOrder:"+i,name,s.autoOrder===i?"chip active":"chip")).join("")+'</div>'+
    '<p class="pass">Wallet reserve</p><div class="forgeChoices">'+[0,.2,.4].map((n,i)=>button("budget:"+i,Math.round(n*100)+"%",s.reserveBudget===n?"chip active":"chip")).join("")+'</div></details>':"")
  );
}
function store(permanent) {
  const list = permanent ? gifts : forge;
  return (
    '<div class="grid">' +
    list
      .map(
        ([symbol, name, desc], i) =>
          '<div class="item">' +
          icon(symbol) +
          "<div>" +
          title(name + ' <em id="rank' + i + '"></em>', desc) +
          (permanent && i === 2 ?
            '<p class="perkValue">Perfect Guard: <em id="parryRecovery">'+rate(E.parryRecovery(s)*100)+'% HP</em></p>' : "") +
          "</div>" +
          gold(
            (permanent ? "gift:" : "buy:") + i,
            "<span>Upgrade</span>" +
              (permanent ? gem : coin) +
              '<b id="price' +
              i +
              '"></b>',
          ) +
          "</div>",
      )
      .join("") +
    "</div>"
  );
}
function forgePanel() {
  return '<div class="forgeCompact">'+
    '<div class="forgeTools" id="forgeTools">'+
      '<button class="chip" data-act="seals" id="sealButton" title="Allocate boss seals">'+icon("star")+'<span>Seals <em id="sealCount"></em></span></button>'+
      '<button class="chip" data-act="forgeConfig" id="forgeConfigButton" title="Forge automation">'+icon("settings")+'<span id="forgeStatus"></span></button>'+
    '</div><div class="forgeGrid">'+
    forge.map(([symbol,name,desc],i)=>
      '<article class="forgeTile" id="forgeTile'+i+'">'+
      '<button class="forgeInfo" data-act="forgeInfo:'+i+'" title="'+desc+'" aria-label="'+name+' details">'+
        icon(symbol)+'<span><b>'+name+'</b><small id="rank'+i+'"></small></span></button>'+
      gold("buy:"+i,coin+'<b id="price'+i+'"></b>')+'</article>'
    ).join("")+'</div></div>';
}
function forgeInfo(i) {
  const [symbol,name,desc]=forge[i];
  show("forgeInfo",name,
    '<div class="forgeDetail">'+icon(symbol)+title("Rank "+s.items[i],desc)+'</div>'+
    data("Next rank",E.forgeUnlocked(s,i)?(E.cost(s,i)===Infinity?"MAX":rate(E.cost(s,i))+" Light"):"Stage "+(E.forgeGate(i)/E.stageSize+1))+
    (Number.isFinite(E.cost(s,i))?gold("buy:"+i,"Upgrade "+coin+rate(E.cost(s,i))):"")+button("close","Close"));
}
function sealsPanel() {
  show("seals","Boss seals",
    row(data("Available",'<span id="scales"></span>'),button("refund","Reclaim"))+
    E.paths.map(([ic,name,desc],i)=>'<div class="row"><div>'+title(name+' <em id="spent'+i+'"></em>',desc+' per seal')+'</div>'+
      button("infuse:"+i,icon(ic)+" +1")+'</div>').join("")+button("close","Done"));
}
function forgeConfig() {
  show("forgeConfig","Forge automation",
    row(title("Auto-upgrade","Invest up to 25% of current Light."),button("forgeAuto",s.forgeAuto?"On":"Off",s.forgeAuto?"chip active":"chip"))+
    '<div class="forgeChoices">'+E.priorities.map(([name],i)=>button("priority:"+i,name,s.forgeOrder===i?"chip active":"chip")).join("")+'</div>'+
    button("close","Done"));
}
// Formation is an optional tool, not an entire navigation tab.
function formationPanel() {
  const [tech,desc]=E.arts[s.chain[2]], [name,effect]=E.refrain(s.chain);
  show("formation","Party formation",title(name,effect)+
    '<div class="formationNotes">'+s.chain.map((h,i)=>button("note:"+i,
      '<img alt="" src="art/face'+h+'.webp"><b>'+heroes[h][0]+'</b><small>'+(
      i===0?["Focus","Mend","Charge"][h]:i===1?["Ward","Rest","Mark"][h]:"Finisher")+'</small>',"choice c"+h)).join("")+'</div>'+
    title(tech,desc)+row(data("Output /s",rate(E.stats(s).ps)),data("Next strike",rate(E.nextStrike(s).amount)))+
    row(button("defaultRefrain","Auto arrange"),button("guide","All refrains"))+
    button("close","Done"));
}
function prestigePanel() {
  const [light, bosses] = E.target(s.tier);
  const [nextLight, nextDragons] = E.target(s.tier + 1);
  const meter = (id, unit, goal) =>
    '<div class="milestone"><span>' +
    unit +
    '</span><em><span id="' +
    id +
    '"></span> / ' +
    goal +
    '</em><div class="bar"><i id="' +
    id +
    'Bar"></i></div></div>';
  return (
    '<div class="wrap">' +
    block(
      row(
        "<h3>Rebirth · Run " + (s.runs + 1) + "</h3>",
        gold("rebirth", "Rebirth " + gem + '<span id="gain"></span>'),
      ) +
        '<div class="targets">' +
        meter("run", "Light earned", fmt(light)) +
        meter("dragons", "Bosses cleared this run", bosses) +
        "</div>" +
        row(
          '<p id="condition"></p>',
          button("gifts", "Crystal shop " + gem + " " + s.shards),
        ),
    ) +
    block(
      title(
        "Dawn path · " + E.doctrines[s.doctrine][0],
        E.doctrines[s.doctrine][1],
      ) +
        button(
          "doctrines",
          s.runs ? "Choose path" : "Paths unlock after Rebirth",
        ) +
        (s.runs >= 2
          ? data(
              "Road memory",
              "×" + rate(E.familiarRoad(s)) + " damage in familiar stages",
            )
          : "") +
        title(
          "Next run · " +
            fmt(nextLight) +
            " Light and " +
            nextDragons +
            " bosses",
          "Keep gifts, goals and records. Forge upgrades and seals reset.",
        ),
    ) +
    "</div>"
  );
}
function panel() {
  $$("nav button").forEach((a, i) => {
    a.classList.toggle("active", i === tab);
    a.setAttribute("aria-pressed", String(i === tab));
  });
  $("#panel").innerHTML = [heroesPanel, forgePanel, prestigePanel][
    tab
  ]();
  $("#panel").scrollTop = 0;
  paint();
}
const bossIntro=makeBossIntro();
// Keep simulation and presentation synchronized at boss boundaries, without
// touching stored progression or recovery timers.
const presentation={bossBoundaries:true,oneEncounter:true,shouldPause:()=>bossIntro.active||!monsterReady()};
const combatBlocked=()=>bossIntro.active||!monsterReady();
let arrival = null,
  old = -1;
function fitEnemyName(){
  const el=$("#monster"),label=$("#monsterLabel");
  if(!el?.clientWidth||!el.clientHeight)return;
  el.style.fontSize="";
  let font=parseFloat(getComputedStyle(el).fontSize);
  if(!font)return;
  // Measure the actual laid-out two-line label, including the crown glyph.
  // Never rely on character counts or hide part of a creature's name.
  for(let tries=0;tries<40&&(label.scrollWidth>el.clientWidth||label.offsetHeight>el.clientHeight);tries++){
    font=Math.max(7.5,font-.4);
    el.style.fontSize=font+"px";
    if(font===7.5)break;
  }
}
new ResizeObserver(fitEnemyName).observe($("#monster"));
document.fonts?.ready.then(fitEnemyName);
function scene() {
  if (old !== s.kills) {
    const k = E.spirit(s),
      n = E.regionIndex(s),
      creature = E.monster(s), realm = E.region(s);
    setBackdrop(realm.sky);
    write(
      "#stage",
      "Stage " + progress(),
    );
    write("#isle", realm.name);
    write("#regionRule",E.regions[E.island(s)][0]);
    $("#regionRule").title=E.regions[E.island(s)][1];
    $("#place").title=realm.name+" · "+E.regions[E.island(s)][0]+" · "+E.regions[E.island(s)][1];
    const encounter=E.encounterNumber(s);
    $("#place").ariaLabel=realm.name+" · Stage "+progress()+" · Encounter "+encounter+" of "+E.stageSize+". Open region map.";
    // A compact progress strip replaces six diamonds; count remains readable.
    $("#trail").style.setProperty("--stage-fill",(encounter-1)/(E.stageSize-1)*100+"%");
    $("#trail").setAttribute("aria-label","Encounter "+encounter+" of "+E.stageSize);
    write("#stageCount",encounter+"/"+E.stageSize);
    const boss=k===5;
    const debut=boss?bossIntro.enter(s.runs+":"+s.kills):false;
    if(!boss)bossIntro.clear();
    $("#scene").classList.toggle("boss-encounter",boss);
    $("#foe").classList.toggle("boss",boss);
    $("#foe").classList.toggle("titan", k === 4);
    setMusicScene(mode === "rebirth" ? "rebirth" : boss ? "battle" : "journey");
    setMonster(creature,debut?0:arrival);
    preloadMonsters(n,creature.id);
    if(debut)play("enemy",5);
    arrival = null;
    old = s.kills;
  }
  $("#scene").classList.toggle("boss-intro",bossIntro.active);
  $("#bossWarning").hidden=!bossIntro.active;
  $("#scene").style.setProperty("--intro-progress",bossIntro.progress);
  $("#health").classList.toggle("loading",!monsterReady());
  setParty(s.levels, s.rest, s.leader);
  $("#spirits").hidden = s.record < E.stageSize;
  $("#spirits").classList.toggle("badge", !s.bond);
  $("#pet").hidden = !s.bond;
  if (s.bond && $("#pet").dataset.id !== String(s.bond)) {
    $("#pet").dataset.id = s.bond;
    $("#pet").src = $("#spirits img").src = "art/m" + (s.bond - 1) + ".webp";
  }
  const maximum=E.hp(s),{remaining:life,fraction,alive}=healthDisplay(maximum,s.progress);
  const warning = !combatBlocked()&&E.canCounter(s),area=E.areaMagic(s);
  $("#foe").classList.toggle("warning", warning);
  $("#health").classList.toggle("warning",warning);
  $("#health").classList.toggle("magicWarning",warning&&area);
  $("#scene").classList.toggle("areaWarning",warning&&area);
  if($("#monsterLabel").textContent!==E.monster(s).name){
    write("#monsterLabel",E.monster(s).name);fitEnemyName();
  }
  $("#enemyTrait").title=E.enemyTrait(s);
  
  write(
    "#enemyTrait",
    !monsterReady() ? "Loading encounter…" : warning ? (area ? "Party magic · "+E.threat(s).toFixed(1)+"s" : E.threat(s) <= E.perfectWindow ? "Parry now!" : "Incoming "+E.threat(s).toFixed(1)+"s") : E.enemyTrait(s),
  );
  write("#life", (alive&&life<.01?"<0.01":rate(life)) + " HP");
  const down = E.down(s);
  write("#verb", down ? "Rally" : "Strike");
  const guard = $("#guard");
  guard.disabled = combatBlocked() || down || area || s.guardCD > 0.00001;
  guard.classList.toggle("unblockable",area&&!combatBlocked());
  guard.classList.toggle("ready", warning && !guard.disabled);
  guard.classList.toggle(
    "perfect",
    warning && E.threat(s) <= E.perfectWindow && !guard.disabled,
  );
  write(
    "#guardLabel",
    area ? "Unblockable" : s.guardCD > 0.00001
      ? s.guardCD.toFixed(1) + "s"
      : warning && E.threat(s) <= E.perfectWindow
        ? "Parry!"
        : "Guard",
  );
  $("#guardClock").style.width =
    100 * Math.max(0, 1 - s.guardCD / E.guardCooldown(s)) + "%";
  $("#strike").disabled = combatBlocked();
  $("#strike").classList.toggle("rally", down);
  const hpFill=$("#hp");
  hpFill.style.width=(100*fraction)+"%";
  hpFill.classList.toggle("alive",alive);
  hpFill.classList.toggle("critical",alive&&fraction<.025);
  $("#health").title=rate(life)+" / "+rate(maximum)+" HP · "+(alive&&fraction<.0001?"<0.01":rate(100*fraction))+"% · "+E.enemyTrait(s);
  $("#health").ariaLabel =
    E.monster(s).name + ", " + rate(life) + " of "+rate(maximum)+" HP left. "+E.enemyTrait(s)+
    (bossIntro.active?". Boss introduction.":". View enemy details.");
}
function paint() {
  const st = E.stats(s);
  scene();
  paintMagic();
  write("#light", fmt(s.light));
  write("#gems", fmt(s.shards));
  write("#income", "+" + rate(st.ps) + " / sec");
  write(
    "#nextHero",
    "Next · " + heroes[s.chain[s.combo]][0],
  );
  const next = E.nextStrike(s, st),
    amount = "+" + rate(next.amount * (next.finisher && s.mark ? 1.35 : 1));
  const colors = ["#ff8b48", "#3adff7", "#ba88ff"];
  $$("#beats i").forEach((a, i) => {
    a.classList.toggle("filled", i < s.combo);
    a.classList.toggle("next", i === s.combo);
    a.style.setProperty("--note", colors[s.chain[i]]);
  });
  const strike = $("#strike");
  strike.classList.toggle("finish", next.finisher);
  strike.ariaLabel=(E.down(s)?"Rally":"Strike with "+heroes[next.hero][0]+(next.finisher?", finisher":""))+" · "+amount+" Light";
  $$(".card").forEach((card,i)=>card.classList.toggle("next-striker",i===next.hero&&!E.down(s)));
  strike.style.setProperty("--lit", colors[next.hero]);
  strike.title =
    heroes[next.hero][0] +
    " · " +
    (next.finisher ? E.arts[next.hero][0] : "Strike") +
    " · " +
    (s.combo + 1) +
    "/3";
  if (E.down(s)) {
    strike.title = "Wake " + heroes[E.firstBack(s)][0] + " five seconds sooner";
    write("#tapgain", "−5s");
  } else if ($("#tapgain").textContent !== amount)
    $("#tapgain").innerHTML = amount + coin;
  $("#charge").style.width =
    (s.boost ? (100 * s.boost) / E.boostDuration(s) : s.charge) + "%";
  $("#burst").disabled = combatBlocked() || E.down(s);
  $("#burst").classList.toggle("lit", s.boost > 0 || (s.charge >= 100 && !s.boostCD));
  $("#burst").classList.toggle("cooling", !s.boost && s.boostCD > 0);
  $("#burst").title = s.boost ? "Overdrive active · no recharge" : s.boostCD ? "Cooldown · "+Math.ceil(s.boostCD)+"s · charge "+Math.floor(s.charge)+"%" : "Overdrive charge "+Math.floor(s.charge)+"%";
  write(
    "#boostlabel",
    s.boost
      ? "×4 · " + Math.ceil(s.boost) + "s"
      : s.boostCD > 0 ? Math.ceil(s.boostCD)+"s" : s.charge >= 100
        ? "×4"
        : "Overdrive "+Math.floor(s.charge)+"%",
  );
  $("#quests").classList.toggle(
    "badge",
    goals.some((_, i) => E.ready(s, i)),
  );
  $$("nav button")[1].classList.toggle(
    "badge",
    tab !== 1 &&
      (E.available(s) > 0 || forge.some((_, i) => E.cost(s, i) <= s.light)),
  );
  $$("nav button")[2].classList.toggle("badge", tab !== 2 && E.gain(s) > 0);
  if (tab === 0)
    heroes.forEach(([name], i) => {
      const [n, c] = E.quote(s, i, qty);
      const vital = $("#vital" + i),
        card = vital.closest(".card");
      const resting = s.wounds[i] > 0 && i !== s.leader && !s.rest[i];
      card.classList.toggle("knocked", !!s.rest[i]);
      card.classList.toggle("resting", resting);
      const mark = card.querySelector(".leaderBadge"),
        leader = i === s.leader,
        badge = leader ? "wing" : "star";
      if (mark.dataset.badge !== badge) {
        mark.innerHTML = icon(badge);
        mark.dataset.badge = badge;
      }
      mark.disabled = leader || !E.standing(s,i);
      mark.setAttribute("aria-label",leader?name+" · Leader":"Lead with "+name);
      mark.title=leader?name+" · Leader":s.rest[i]?name+" is recovering":"Lead with "+name;
      mark.classList.toggle("current",leader);
      mark.classList.toggle("warded",leader&&s.ward);
      vital.classList.toggle("danger",E.standing(s,i)&&E.health(s,i)<=E.maxHP(s,i)*.3);
      write(
        "#vital" + i,
        s.rest[i]
          ? "KO " + clock(s.rest[i])
          : (resting ? "+ " : "♥ ") + hpText(i),
      );
      write("#level" + i, s.levels[i] ? "Lv. " + s.levels[i] : "");
      write("#xpBadge"+i,s.levels[i]?"XP "+fmt(s.xp[i])+" · M"+E.mastery(s,i):"");
      $("#xpBadge"+i).title="Battle experience · Mastery "+E.mastery(s,i)+", +"+rate(100*(E.experienceBonus(s,i)-1))+"% HP and output";
      $("#level" + i)
        .closest(".card")
        .classList.toggle("locked", !s.levels[i]);
      write(
        "#yield" + i,
        (s.levels[i] ? "" : "+") +
          (s.levels[i]
            ? rate(st.each[i])
            : rate(
                E.stats({
                  ...s,
                  levels: s.levels.map((v, j) => (i === j ? 1 : v)),
                }).each[i],
              )) +
          " /s",
      );
      write(
        "#num" + i,
        !n
          ? "Max"
          : s.levels[i]
            ? n === 1 && c < 1000
              ? "Upgrade"
              : "+" + n
            : n > 1
              ? "Hire ×" + n
              : "Hire",
      );
      if (s.rest[i]) write("#num" + i, "Recovering");
      write("#cost" + i, n ? fmt(c) : "");
      const btn = $("#num" + i).parentElement;
      btn.disabled = !!s.rest[i] || !n;
      btn.classList.toggle("dim", c > s.light || !n);
      btn.classList.toggle("long", btn.textContent.length >= 8);
      const estimate=n?E.estimateHero(s,i,n):null;
      btn.title=estimate?"+"+rate(estimate.production)+" Light/s · +"+estimate.hp+" max HP":"Unavailable while recovering";
      btn.ariaLabel =
        (s.levels[i] ? "Upgrade " : "Hire ") +
        name +
        " for " +
        fmt(c) +
        " Light";
    });
  if (mode === "gifts") write("#parryRecovery",rate(E.parryRecovery(s)*100)+"% HP");
  for (const perm of [false, true]) {
    if (perm ? mode !== "gifts" : tab !== 1) continue;
    const parent = perm ? "#content " : "#panel ";
    (perm ? gifts : forge).forEach((item, i) => {
      let c = E.cost(s, i, perm),
        a = $(parent + "#price" + i);
      if (!a) return;
      write(parent + "#rank" + i, "· " + (perm ? s.gifts : s.items)[i]);
      const locked = !perm && !E.forgeUnlocked(s, i);
      const label = locked
        ? "Stage " + (E.forgeGate(i) / E.stageSize + 1)
        : c === Infinity
          ? "MAX"
          : fmt(c);
      if(a.textContent!==label)a.textContent=label;
      a.parentElement.disabled = !Number.isFinite(c);
      if(!perm){
        const tile=$("#forgeTile"+i);
        tile.classList.toggle("locked",locked);
        tile.classList.toggle("affordable",Number.isFinite(c)&&c<=s.light);
        a.parentElement.title=locked?label:(c===Infinity?"Fully upgraded":"Upgrade "+item[1]+" · "+label+" Light");
        a.parentElement.ariaLabel=locked?item[1]+" unlocks at "+label:(c===Infinity?item[1]+" fully upgraded":"Upgrade "+item[1]+" for "+label+" Light");
      }
      a.parentElement.classList.toggle("dim", c > (perm ? s.shards : s.light));
    });
  }
  if (mode === "hero" && $("#detailHealth")) {
    const i = +$("#detailHealth").dataset.id;
    write(
      "#detailHealth",
      s.rest[i]
        ? "KO · " + clock(s.rest[i])
        : s.levels[i]
          ? hpText(i)
          : [30, 24, 27][i] + " at level 1",
    );
    const btn = $('#content [data-act^="lead:"]');
    if (btn) btn.disabled = !!s.rest[i];
  }
  if (tab === 1) {
    const seals=E.furthest(s)>=E.stageSize,auto=E.automationUnlocked(s),num=E.available(s);
    $("#sealButton").hidden=!seals;
    $("#forgeConfigButton").hidden=!auto;
    $("#forgeTools").hidden=!seals&&!auto;
    $("#sealButton").classList.toggle("active",num>0);
    write("#sealCount",num);
    write("#forgeStatus",s.forgeAuto?"Auto · On":"Auto · Off");
  }
  if(mode==="seals"){
    const num=E.available(s);
    write("#scales",num);
    E.paths.forEach((v,i)=>{
      write("#spent"+i,"×"+s.scales[i]);
      $('#content [data-act="infuse:'+i+'"]').disabled=num===0;
    });
    $('#content [data-act="refund"]').disabled=!s.scales.some(Boolean);
  }
  if(mode==="formation"){
    $$("#content .choice").forEach((a,i)=>{
      a.disabled=healthy()<2;
      a.classList.toggle("active",i===s.combo);
    });
  }
  if (tab === 2) {
    const [light, bosses] = E.target(s.tier),
      gain = E.gain(s);
    write("#gain", gain ? "+" + fmt(gain) : "Locked");
    const btn = $("#gain").parentElement;
    btn.classList.toggle("dim", !gain);
    btn.disabled = !gain;
    for (const [id, value, goal] of [
      ["run", s.run, light],
      ["dragons", E.clearedBosses(s), bosses],
    ]) {
      write("#" + id, fmt(value));
      const bar = $("#" + id + "Bar");
      bar.style.width = Math.min(100, (value / goal) * 100) + "%";
      bar.closest(".milestone").classList.toggle("met", value >= goal);
    }
    write(
      "#condition",
      gain
        ? "Ready · Each extra boss increases crystal rewards by 20%."
        : "Meet both goals in this run. Spending Light is fine.",
    );
  }
}
const dialog = $("#dialog");
function show(id, name, html) {
  mode = id;
  if(id === "rebirth") setMusicScene("rebirth");
  write("#dialogHead h2", name);
  $("#content").innerHTML = html;
  if (!dialog.open) {
    if (playing) {
      resetCombat();
      save();
    }
    dialog.showModal();
  }
  dialog.scrollTop = 0;
  if (playing) paint();
}
function close() {
  mode = "";
  if(playing) setMusicScene(E.spirit(s)===5?"battle":"journey");
  if (dialog.open) {
    dialog.close();
    last = Date.now();
    if (playing) save();
  }
}
dialog.onclose = () => {
  if (!dialog.open) {
    mode = "";
    if(playing) setMusicScene(E.spirit(s)===5?"battle":"journey");
    last = Date.now();
    if (playing) save();
  }
};
dialog.onclick = (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      close();
  }
};
function giftsPanel() {
  const pos = dialog.scrollTop;
  show(
    "gifts",
    "Crystal shop",
    title(
      gem + " " + fmt(s.shards) + " available · ×" + rate(E.aura(s)) + " power",
      "Permanent gifts. Spending crystals keeps your lifetime boost intact.",
    ) +
      (s.runs
        ? button("doctrines", "Dawn path · " + E.doctrines[s.doctrine][0])
        : "") +
      (s.gifts[5]
        ? button(
            "auto",
            s.auto ? "Auto-buy on · Pause" : "Auto-buy paused · Start",
          )
        : "") +
      store(true),
  );
  dialog.scrollTop = pos;
}
function spirits() {
  show(
    "spirits",
    "Spirit bonds",
    "<p>Each encounter strengthens its bond at 1, 3, 7, 15, 31… clears. Bonds survive rebirth. Aether Drake earns its rebirth bonus in proportion to damage dealt while bonded. That progress is banked when a boss falls.</p>" +
      E.spirits
        .map(
          (name, i) =>
            '<div class="row"><img alt="" width="58" src="art/m' +
            i +
            '.webp"><div>' +
            title(
              name + " · " + E.rank(s, i),
              "+" +
                12 * E.rank(s, i) +
                "% " +
                E.traits[i] +
                " · " +
                s.seen[i] +
                " clears",
            ) +
            "</div>" +
            button(
              "bond:" + i,
              s.bond === i + 1 ? "Bonded" : "Choose",
              s.bond === i + 1 ? "chip active" : "chip",
            ) +
            "</div>",
        )
        .join(""),
  );
}
function quests() {
  const pos = dialog.scrollTop;
  show(
    "goals",
    "Sky goals",
    "<p>Complete each goal once to earn a permanent Dawn Crystal.</p>" +
      goals
        .map(([, desc], i) => i)
        .sort(
          (a, b) =>
            Number(E.ready(s, b)) - Number(E.ready(s, a)) ||
            Number(s.opened.includes(a)) - Number(s.opened.includes(b)),
        )
        .map((i) =>
          row(
            title(goals[i][0], goals[i][1]),
            s.opened.includes(i)
              ? "<em>Claimed</em>"
              : E.ready(s, i)
                ? gold("claim:" + i, "Claim " + gem)
                : "<p>+1 " + gem + "</p>",
          ),
        )
        .join(""),
  );
  dialog.scrollTop = pos;
}
function settings() {
  show(
    "settings",
    "Settings",
    row(
      "Music",
      '<input aria-label="Music" type="range" min="0" max="1" step=".01" value="' +
        s.music +
        '" data-vol="music">',
    ) +
      row(
        "Sound effects",
        '<input aria-label="Sound effects" type="range" min="0" max="1" step=".01" value="' +
          s.effects +
          '" data-vol="effects">',
      ) +
      row("Reduced motion", button("calm", s.calm ? "On" : "Off")) +
      row(
        "Save data",
        button("export", "Export") + button("import", "Import"),
      ) +
      button("title", "Save & title screen") +
      button("stats", "Statistics") +
      button("help", "How to play") +
      "<p>" +
      (saved
        ? "Saved automatically on this device."
        : "Storage unavailable. Export your save before leaving.") +
      " Combat and production pause in menus. Combat stops when the game is hidden or closed. Only KO countdowns continue. Leaving the game open can result in Game Over.</p>",
  );
}
function statsPanel() {
  const st = E.stats(s);
  show(
    "stats",
    "Light ledger",
    data("Light per tap", rate(st.tap)) +
      data("Heroes / sec", rate(st.passive)) +
      data("Best taps in 10s",fmt(s.best)) +
      data("Peak / sec without Overdrive", rate(s.peak)) +
      data("Light earned this run", fmt(s.run)) +
      data("All-time Light", fmt(s.total)) +
      data("All-time taps", fmt(s.taps)) +
      data("Time to fill Focus", E.period(s).toFixed(2) + " s") +
      data(
        "Banked Drake bonus",
        "+" + rate((100 * s.drakeBond) / Math.max(1,E.clearedBosses(s))) + "% crystals",
      ) +
      data("Retreats this run",s.retreats) +
      data("Team XP",fmt(s.xp.reduce((a,b)=>a+b,0))) +
      data("Counters", fmt(s.counters)) +
      data("Spirits cleared", fmt(s.allKills)) +
      data("Rebirths", s.runs) +
      data("Lifetime crystals", fmt(s.earned)) +
      button("help", "How to play"),
  );
}
function help() {
  show(
    "help",
    "How to play",
    title(
      "1 · Strike for Light",
      "Tap the landscape or press Space. Each conscious hero earns Light continuously. Only hits take HP from a spirit. Each win grants a chest, with double rewards from bosses.",
    ) +
      title(
        "2 · Focus and Guard",
        "Strike to charge Focus. Guard (G) during an incoming warning to halve the next hit. In the last 0.60 seconds, Guard becomes a perfect parry: cancel the blow, heal the leader and retaliate. An early Guard wastes its cooldown. Ordinary strikes cannot parry. Purple boss spells strike all conscious heroes and cannot be blocked or parried.",
      ) + title("Magic","Cast directly from the six spell buttons (keys 1–6). All recruited heroes recover 2.2% max MP per active second while conscious. Magic ranks rise with hero level: damage, protection, healing, mana recovery and support duration improve. Each spell has its own cooldown; all casts share a 1.8s lock. Aegis reduces magical and physical damage, Heal restores HP, Wellspring restores allies’ MP, and Surge strengthens impacts.")+
      title(
        "3 · Switch and recover",
        "Switch leaders using the role icon on a hero portrait (or S on a keyboard). Reserves recover HP. Each hero sits out for 1, 2, 4, then 8 minutes per KO. KO heroes cannot earn or upgrade. Rally is available for small parties in the first stage; after the first boss, losing every recruited hero ends the battle. Closing or hiding the game pauses all combat and production; only existing KO timers run down. A defeated party must still load a save or accept defeat.",
      ) +
      title("4 · Recover after defeat","After Game Over, load a save or Accept Defeat. Lose 25% of current Light and return eight encounters with full HP. Keep levels, experience, upgrades and scales. Combat resumes normally. Repeated battles earn Light and XP, without duplicate Boss seals. Every mastery rank adds 4% HP and output.")+
      title(
        "5 · Invest",
        "Kael starts at level 1. Hire Mira and Syl to expand your party; adjust its order from the formation icon. Output doubles every 15 levels. The ×10 and Max buttons buy as many levels as you can afford, up to the selected amount.",
      ) +
      title(
        "6 · Multiply",
        "Each of the three notes has a role. The first builds Focus, heals the leader or charges Overdrive. The second wards, heals reserves or marks the finishing strike. Spend Boss seals at the Forge. Each region has its own roster and a terrain rule.",
      ) +
      title(
        "7 · Rebirth",
        "Earn 85K Light and defeat three bosses for your first rebirth. Both goals are tracked in Rebirth. Later runs require more Light and deeper stages. Bosses gain endurance each Rebirth, but not attack power or speed. Second Wind improves perfect-guard healing. Choose a Dawn path before the first boss in later runs. At two Rebirths, road memory accelerates earlier stages. Measured strikes recharge Focus and Overdrive at most once every 0.85s; perfect parries also supply charge. Reach stage 17 to unlock Forge automation.",
      ) +
      gold("close", "Back to the sky"),
  );
}
function guardHit() {
  if (entering || !playing || dialog.open || combatBlocked()) return;
  if (waitingForCounter) {
    waitingForCounter = false;
    last = Date.now();
  } else update(true);
  if (!playing || combatBlocked()) return;
  const result = E.guard(s,presentation);
  if (!result||result.kind==="unblockable") return;
  if (result.kind === "perfect") {
    // Play the dedicated transient before any canvas, animation or DOM work.
    play("parry",result.hero);
    stopCast();
    enemyCasting = false;
    impact(result);
    // Guard glow, contact effect and parry cue already communicate the result.
  } else if (result.kind === "block") {
    play("parry", 1);
  }
  paint();
  save();
}
let inputPaintPending=false;
function paintSoon(){
  if(inputPaintPending)return;
  inputPaintPending=true;
  requestAnimationFrame(()=>{inputPaintPending=false;if(playing&&!dialog.open){paint();lastPaint=Date.now();}});
}
function hit() {
  if (entering || !playing || dialog.open || combatBlocked()) return;
  const now = performance.now();
  if (now - taps.at(-1) < 55) return;
  if (waitingForCounter) {
    waitingForCounter = false;
    last = Date.now();
    $("#tip").classList.remove("on");
  } else update(true);
  if (!playing || combatBlocked()) return;
  if (E.down(s)) {
    E.rally(s);
    play("note", 1);
    paint();
    save();
    return;
  }
  taps = taps.filter((t) => now - t < 10000);
  taps.push(now);
  s.best = Math.min(120, Math.max(s.best, taps.length));
  if(s.queuedHits.length>=40) return;
  const hit = E.prepare(s);
  if(!hit)return;
  // The player hears the launch immediately. Impact applies damage later,
  // preserving the movement and contact animation without duplicating audio.
  play("strike",hit.hero);
  const delay = windup(hit.hero, hit.finisher, true);
  E.queueStrike(s,hit,delay/1000);
  if (!delay) update(true);
  paintSoon();

}
function castSpell(id) {
  if(entering||!playing||dialog.open||combatBlocked())return;
  update();
  if(!playing||combatBlocked())return;
  const cast=E.castMagic(s,id);
  if(!cast)return;
  magicCastFx(cast.id,cast.duration,cast.rank);
  paint();save();
}
function impact(hit) {
  if(hit.magic){
    if(!hit.fizzle){
      magicImpactFx({...hit,damageText:"−"+rate(hit.dealt)});
      play("magic",hit.id);
      if(hit.loot){stopCast();enemyCasting=false;reward(hit.loot);}
      scene();
    }
    return;
  }
  const { hero, finisher, loot, dealt, counter, burst } = hit,
    manual = hit.amount !== undefined;
  if (!manual || burst) autoCasting = false;
  strikeFx(
    hero,
    "−" + rate(dealt),
    !!(finisher || counter || burst),
    manual,
  );
  if (!counter&&!manual) play("hit", hero);
  if (loot) {
    stopCast();
    enemyCasting = false;
    reward(loot);
  }
  scene();
}
function resetCombat() {
  autoCasting = false;
  enemyCasting = false;
  cancelMonsterRequest();
  resetEffects();
  arrival = null;
  old = -1;
  last = Date.now();
}
function reward(loot, delay = 0) {
  const before = Math.max(0, old),
    crossed = Math.floor(before / E.stageSize) < E.zone(s);
  vanish(crossed?"+"+rate(loot):"", delay, crossed);
  arrival = delay;
  play("loot");
  if (before < E.stageSize && s.kills >= E.stageSize && !s.bond)
    notice("Spirit bonds unlocked");
}
function askRebirth() {
  if (!E.gain(s)) return;
  show(
    "rebirth",
    "Begin a new dawn?",
    title(
      "Keep your legacy",
      "Gain at least " +
        fmt(E.gain(s)) +
        " crystals. Your permanent gifts, goals, formation and records stay. Bosses gain additional endurance.",
    ) +
      title(
        "Start over",
        "Your Light balance, hero levels, battle XP, stage, scales and forge upgrades will reset. Next rebirth requires " +
          fmt(E.target(s.tier + 1)[0]) +
          " Light and " +
          E.target(s.tier + 1)[1] +
          " bosses.",
      ) +
      gold("confirm", "Rebirth now") +
      button("close", "Keep playing"),
  );
}
let imported;
function loadFile() {
  const file = document.createElement("input");
  file.type = "file";
  file.accept = ".json";
  file.onchange = async () => {
    try {
      if (file.files[0].size > 50000) throw Error();
      const val = E.restore(JSON.parse(await file.files[0].text()));
      if (!E.valid(val)) throw Error();
      if (!E.playable(val)) { imported = val; return show("import","Load defeated party?",title("Game Over","This save contains a defeated party. Load it to accept the setback or choose a different save.")+gold("replace","Load defeated save")+button("close","Cancel")); }
      imported = val;
      show(
        "import",
        "Replace this run?",
        title(
          "Import saved game",
          "This replaces your local progress with run " +
            (val.runs + 1) +
            " and " +
            fmt(val.light) +
            " Light.",
        ) +
          gold("replace", "Replace save") +
          button("close", "Cancel"),
      );
    } catch {
      show(
        "invalid",
        "Invalid save",
        "Choose a Dawnblades JSON save file." +
          button(playing ? "settings" : "load", "Back"),
      );
    }
  };
  file.click();
}
// Title and hidden pages do not simulate combat or income. Only KO timers elapse.
function menu(over = false) {
  playing = false;
  bossIntro.clear();
  close();
  resetCombat();
  $("#tip").classList.remove("on");
  const home = $("#opening");
  home.append($("#appActions"), $("#tip"));
  $("main").hidden = true;
  home.hidden = false;
  home.classList.toggle("defeat", over);
  write("#wordmark", over ? "Game Over" : "Dawnblades");
  home.querySelector("[data-act=new]").hidden = over;
  home.querySelector("[data-act=title]").hidden = true;
  home.querySelector("[data-act=recover]").hidden=!over;
  $("#result").hidden = !over;
  if (over)
    write("#fallen", "Stage " + progress() + " · " + E.monster(s).name);
  const resume =
    over || !!readSlot(key) || !!readSlot(quickKey) || !!readSlot(fallenKey);
  for (const b of $$(".commands button"))
    b.classList.toggle("primary", b.dataset.act === (over?"recover":resume ? "load" : "new"));
  setMusicScene(over?"rebirth":"title");
  syncSound();
  $("#wordmark").focus({ preventScroll: true });
}
function gameOver() {
  s.queuedHits=[];
  markDefeat();
  fallenState=structuredClone(s);
  fallenState.time=Date.now();
  try {localStorage.setItem(fallenKey,JSON.stringify(fallenState));} catch {}
  menu(true);
}
function requestRetreat() {
  if (playing || !E.defeated(s)) return;
  retreatFrom=structuredClone(s);
  show("retreat","Accept Defeat",
    title("A new chance","Return up to eight encounters with your entire party revived. Keep purchased levels, upgrades, experience, crystals and previously earned scales.")+
    data("Light penalty (25%)","−"+rate(E.retreatCost(s)))+
    data("Light remaining",rate(s.light-E.retreatCost(s)))+
    data("Return to","Stage "+(E.retreatStage(s)+1)+" · "+(E.retreatEncounter(s)%E.stageSize+1)+"/"+E.stageSize)+
    "<p>Normal combat resumes immediately. Defeating earlier monsters yields Light and XP, but never duplicate Boss seals. Your Quick Save remains untouched.</p>"+
    gold("confirmRetreat","Accept defeat & return")+button("close","Cancel"));
}
async function acceptRetreat(){
  const state=retreatFrom;
  retreatFrom=null;
  if(!state || !E.retreat(state)) return;
  saved=true;
  waitingForCounter=false;
  if(await begin(state))notice("Returned to stage "+progress());
}

async function begin(state) {
  if(entering)return false;
  if (!state) return loadMenu();
  if (E.defeated(state)) { close(); s=state; return gameOver(); }
  // Keep the title (or old expedition on import) visible until the chosen
  // landscape and first enemy have decoded. No combat or earnings during the initial load.
  entering=true;
  const home=$("#opening"), loading=$("#landscapeLoading");
  close();
  home.setAttribute("aria-busy","true");
  loading.hidden=false;
  $$("#opening .commands button").forEach(b=>b.disabled=true);
  if(playing)notice("Loading battlefield…");
  const first=E.monster(state);
  const battlefield=Promise.all([setBackdrop(E.region(state).sky),prepareMonster(first)]);
  preloadMonsters(E.regionIndex(state),first.id);
  const [ready,spriteReady]=await battlefield;
  entering=false;
  home.removeAttribute("aria-busy");
  loading.hidden=true;
  $$("#opening .commands button").forEach(b=>b.disabled=false);
  if(!spriteReady||(!ready&&!hasBackdrop())) {
    last=Date.now();
    if(playing)setBackdrop(E.region(s).sky);
    notice("Battlefield unavailable · Try loading the game again.");
    return false;
  }
  // Load the exact encounter; no artificial last-blow freeze.
  waitingForCounter=false;
  close();
  s = state;
  bossIntro.clear();
  E.elapseKO(s,Math.max(0,(Date.now()-s.time)/1000));
  hiddenAt=null;
  clearFallen();
  retreatFrom=null;
  clearTimeout(quickTimer);
  $("#quickSave").classList.remove("done");
  write("#quickSave span", "Quick Save");
  tab = 0;
  qty = 1;
  taps = [];
  resetCombat();
  playing = true;
  $("#scene").append($("#appActions"), $("#tip"));
  $("#tip").classList.remove("on");
  $("#opening").hidden = true;
  $("main").hidden = false;
  syncSound();
  panel();
  save();
  if (playing) paint();
  if(s.castSlot!==6&&s.castTime>0)magicCastFx(s.castSlot,s.castTime,E.magicRank(s,E.spells[s.castSlot].hero));
  return true;
}
async function newRun() {
  const { music, effects, mute, calm } = s;
  saved = true;
  await begin({ ...E.fresh(), music, effects, mute, calm });
}
function chooseNew() {
  let exists = true;
  try {
    exists = localStorage.getItem(key) !== null;
  } catch {}
  if (!exists) return newRun();
  show(
    "new",
    "New Game",
    title(
      "Start from the beginning?",
      "Your autosave, including Rebirth gifts, will be replaced. Your Quick Save will stay intact.",
    ) +
      gold("startnew", "Start New Game") +
      button("close", "Cancel"),
  );
}
function slot(name, label) {
  const state = readSlot(name);
  if (!state)
    return (
      '<div class="slot empty"><b>' + label + "</b><small>Empty</small></div>"
    );
  const date = new Date(state.time);
  const stamp = Number.isFinite(date.getTime())
    ? date.toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
  const roster = state.levels
    .map((n, i) =>
      n ? '<img alt="' + heroes[i][0] + '" src="art/face' + i + '.webp">' : "",
    )
    .join("");
  const details =
    E.defeated(state) ? "Defeated expedition · Load at Game Over" : name === quickKey
      ? "Saved combat · KO timers continue"
      : isLastSave(state)
        ? "Before Game Over · Saved HP and timers"
        : "Combat paused · KO timers continue";
  return button(
    name === key ? "autoLoad" : name===fallenKey ? "loadFallen" : "quickLoad",
    "<span><b>" +
      label +
      "</b> · " +
      stamp +
      '</span><span class="faces">' +
      roster +
      "</span><strong>Run " +
      (state.runs + 1) +
      " · Stage " +
      (E.zone(state) + 1) +
      " · " +
      fmt(state.light) +
      " Light</strong><small>" +
      details +
      "</small>",
    "slot",
  );
}
function loadMenu() {
  show(
    "load",
    "Load Game",
    slot(key, "Autosave") +
      slot(quickKey, "Quick Save") +
      (readSlot(fallenKey)?slot(fallenKey,"Last defeated expedition"):"") +
      "<p>Loading a game replaces your autosave. Only the Quick Save button writes to the quick slot.</p>" +
      button("import", "Import file") +
      button("close", "Back"),
  );
}
function resume(name) {
  const state = readSlot(name);
  if (!state) return loadMenu();
  saved = true;
  begin(state);
}
function act(a, i) {
  if(entering)return;
  switch (a) {
    case "title":
      if (playing) {
        update();
        if(!playing)return;
        save();
        if (!saved) {
          close();
          notice("Export your run before leaving.");
          return;
        }
      }
      return menu();
    case "new":
      return chooseNew();
    case "startnew":
      return newRun();
    case "load":
      return loadMenu();
    case "recover":
      return requestRetreat();
    case "confirmRetreat":
      return acceptRetreat();
    case "loadFallen":
      return resume(fallenKey);
    case "autoLoad":
      return resume(key);
    case "quickLoad":
      return resume(quickKey);
    case "quick":
      return quickSave();
    case "close":
      return close();
    case "import":
      return loadFile();
    case "replace":
      if (imported) {
        const state = imported;
        imported = null;
        saved = true;
        begin(state);
      }
      return;
  }
  if (!playing) return;
  if (
    !dialog.open &&
    !waitingForCounter &&
    a !== "strike" &&
    a !== "guard"
  ) {
    update();
    if (!playing) return;
  }

  switch (a) {
    case "strike":
      return hit();
    case "guard":
      return guardHit();
    case "heroAuto":
      s.auto=!s.auto;panel();break;
    case "heroOrder":
      if(E.heroPriorities[i]) {s.autoOrder=i;panel();}break;
    case "budget":
      if([0,.2,.4][i]!==undefined){s.reserveBudget=[0,.2,.4][i];panel();}break;
    case "forgeAuto":
      if (E.automationUnlocked(s)) {
        s.forgeAuto = !s.forgeAuto;
        if(mode==="forgeConfig")forgeConfig();else panel();
      }
      break;
    case "priority":
      if (E.automationUnlocked(s) && E.priorities[i]) {
        s.forgeOrder = i;
        if(mode==="forgeConfig")forgeConfig();else panel();
      }
      break;
    case "doctrines":
      return show(
        "doctrines",
        "Dawn paths",
        "<p>Choose a path before the first boss of each run. More paths unlock with Rebirths.</p>" +
          E.doctrines
            .map(
              ([name, desc, runs], j) =>
                '<div class="row"><div>' +
                title(name, desc) +
                "</div>" +
                (E.doctrineUnlocked(s, j) && E.furthest(s) < E.stageSize
                  ? button(
                      "doctrine:" + j,
                      s.doctrine === j ? "Selected" : "Choose",
                      s.doctrine === j ? "chip active" : "chip",
                    )
                  : "<small>" +
                    (s.doctrine === j
                      ? "Selected"
                      : E.doctrineUnlocked(s, j)
                        ? "Next run"
                        : "Rebirth " + runs) +
                    "</small>") +
                "</div>",
            )
            .join("") +
          button("close", "Back"),
      );
    case "doctrine":
      if (E.chooseDoctrine(s, i)) {
        close();
        panel();
        notice(E.doctrines[i][0] + " path selected");
      }
      break;
    case "tab":
      if(!nav[i])return;
      tab = i;
      panel();
      break;
    case "qty":
      qty = i;
      panel();
      break;
    case "forgeInfo":
      if(forge[i])forgeInfo(i);return;
    case "seals":
      if(E.furthest(s)>=E.stageSize)sealsPanel();return;
    case "forgeConfig":
      if(E.automationUnlocked(s))forgeConfig();return;
    case "formation":
      formationPanel();return;
    case "infuse":
      if (E.infuse(s, i)) {
        play("buy");
        notice(E.paths[i][1] + " · " + E.paths[i][2]);
      }
      break;
    case "refund":
      E.refund(s);
      play("note", 1);
      break;
    case "up": {
      const prior = s.levels[i],
        hire = !prior;
      if (!E.recruit(s, i, qty))
        return notice(
          s.rest[i]
            ? "This hero is recovering"
            : s.levels[i] === 1800
              ? "Level cap reached"
              : fmt(Math.ceil(E.price(s, i) - s.light)) + " more Light needed",
        );
      play("buy");
      if (hire) {
        panel();
        notice(heroes[i][0] + " joined");
      } else if (Math.floor(s.levels[i] / 15) > Math.floor(prior / 15))
        notice(heroes[i][0] + " · Production doubled!");
      break;
    }
    case "hero":
      show(
        "hero",
        heroes[i][0] +
          " · " +
          heroes[i][1] +
          (s.leader === i ? " · Leader" : ""),
        '<img src="art/h' +
          i +
          '.webp" style="width:42%;margin:auto" alt="">' +
          data("Current Light / sec", rate(E.stats(s).each[i])) +
          data(
            "Health",
            '<span id="detailHealth" data-id="' + i + '"></span>',
          ) +
          data("Base HP per level", "+" + [6, 4, 5][i]) +
          (s.levels[i]?data("Battle XP",fmt(s.xp[i])+" / "+fmt(E.nextMasteryXP(s,i)))+data("Mastery "+E.mastery(s,i),"+"+rate(100*(E.experienceBonus(s,i)-1))+"% HP & output"):"")+
          (s.levels[i]
            ? data("Next KO", clock(E.koTime(s.knockouts[i])))
            : "") +
          data(
            "Next ×2 milestone",
            "Level " + 15 * (1 + Math.floor(s.levels[i] / 15)),
          ) +
          (()=>{const q=E.estimateHero(s,i,1);return q?data("Next level · "+fmt(q.cost)+" Light",(q.production>=0?"+":"")+rate(q.production)+" /s · +"+q.hp+" HP"):"";})()+
          title(["Vanguard","Support","Star magic"][i],["Absorbs damage and grants a ward.","Heals the leader and reserves.","Charges Overdrive and marks finishers."][i])+
          title(E.arts[i][0] + " · Third strike", E.arts[i][1]) +
          (s.levels[i]?data("Mana",E.mana(s,i)+" / "+E.maxMP(s,i)+" MP")+data("Magic rank",E.magicRank(s,i)+(E.nextMagicLevel(s,i)?" · Next at Lv. "+E.nextMagicLevel(s,i):" · MAX"))+E.spells.flatMap((spell,id)=>spell.hero===i?[title(spell.name+" · "+E.spellCost(s,id)+" MP · "+spell.cooldown+"s",E.spellDescription(s,id))]:[]).join(""):"")+
          (s.levels[i]
            ? "<p>Tap a hero’s role icon to switch leaders. Reserves heal over time. KO allies cannot earn or level until they return at full HP.</p>" +
              gold("lead:" + i, "Lead with " + heroes[i][0])
            : "<p>Hire " +
              heroes[i][0] +
              " from Heroes to unlock this technique and add them to your formation.</p>" +
              button("close", "Back to Heroes")),
      );
      break;
    case "magic":
      return castSpell(i);
    case "leadFast":
      if (!playing||dialog.open||!E.leadWith(s,i)) return;
      play("note",s.leader);
      break;
    case "swap":
      if (E.swap(s)) {
        play("note", s.leader);
        notice(
          heroes[s.leader][0] +
            " leads · Reserves heal " +
            rate(E.reserveRate(s) * 100) +
            "% per second",
        );
      }
      break;
    case "lead":
      if (!E.standing(s, i)) {
        close();
        return notice("This hero is recovering");
      }
      E.leadWith(s, i);
      close();
      panel();
      break;
    case "boost":
      if(combatBlocked())return;
      if (E.overdrive(s)) {
        play("overdrive");
      } else
        notice(
          s.boost
            ? "Overdrive is active"
            : s.boostCD ? "Cooldown · "+Math.ceil(s.boostCD)+"s" : "Tap or wait to charge · " + Math.floor(s.charge) + "%",
        );
      break;
    case "buy":
      if (E.buy(s, i)) {play("buy");if(mode==="forgeInfo")forgeInfo(i);}
      else if (E.cost(s, i) === Infinity) notice("Fully upgraded");
      else notice("Requires " + fmt(E.cost(s, i)) + " Light");
      break;
    case "gift":
      if (E.buy(s, i, true)) {
        play("buy");
        giftsPanel();
      } else {
        const b = $("#content #price" + i).parentElement;
        b.animate([{ filter: "brightness(2)" }, { filter: "brightness(1)" }], {
          duration: 350,
        });
        return;
      }
      break;
    case "gifts":
      giftsPanel();
      break;
    case "auto":
      s.auto = !s.auto;
      giftsPanel();
      break;
    case "defaultRefrain":
      E.defaultPattern(s,true);E.syncParty(s);s.combo=0;formationPanel();break;
    case "note":
      if (!E.changeNote(s, i)) return;
      formationPanel();
      play("note", s.chain[i]);
      break;
    case "guide":
      show(
        "guide",
        "Choose your refrain",
        title(
          "Three distinct notes",
          "The first note adds Focus, mends or charges at most once every 0.85s. The second wards the party or heals reserves (3s recovery shared by both), or marks the finisher. The third triggers the special move. Editing a note restarts the phrase.",
        ) +
          E.arts
            .map(([name, desc], i) => title(heroes[i][0] + " · " + name, desc))
            .join("") +
          title(
            "Solo · three identical notes",
            "Increase that hero’s production by 50% (100% with only one recruited hero).",
          ) +
          title(
            "Duet · two matching notes",
            "Boost every tap by 25%.",
          ) +
          title(
            "Harmony · all three in order",
            "Kael → Mira → Syl, starting anywhere. Gain 75% more hero output.",
          ) +
          title(
            "Rhapsody · reverse order",
            "Syl → Mira → Kael, starting anywhere. Gain 30% more hero output and 60% more Light from chests.",
          ) +
          button("formation", "Back"),
      );
      break;
    case "rebirth":
      askRebirth();
      break;
    case "confirm":
      if (E.rebirth(s)) {
        bossIntro.clear();
        $("#tip").classList.remove("on");
        close();
        taps = [];
        resetCombat();
        tab = 0;
        qty = 1;
        panel();
        play("loot");
        giftsPanel();
      }
      break;
    case "spirits":
      spirits();
      break;
    case "bond":
      s.bond = i + 1;
      close();
      play("note", i % 3);
      notice(E.spirits[i] + " · +" + 12 * E.rank(s, i) + "% " + E.traits[i]);
      break;
    case "foeInfo":
      return show("enemy",E.monster(s).name,
        '<img src="'+E.monster(s).art+'" alt="" style="display:block;width:min(55%,220px);margin:0 auto 12px">'+
        data("HP",rate(E.hp(s)-s.progress)+" / "+rate(E.hp(s)))+
        title("Combat trait",E.enemyTrait(s))+
        (E.spirit(s)===5?data("Boss endurance","×"+rate(E.bossEndurance(s))):"")+
        button("close","Close"));
    case "map":
      show(
        "map",
        "Sky atlas",
        "<p>31 regular encounters, then a boss. Every two stages reveal a new region. Each realm has its own roster and evolved foes. The sky cycles after "+E.realmCycle+" stages.</p>" +
          E.realms.map((realm,j)=>{
            const n=Math.floor(E.zone(s)/E.realmCycle)*E.realmCycle+j*E.realmSpan+1;
            return '<div class="location '+(E.regionIndex(s)===j?"active":"")+'" style="background-image:url(art/sky'+realm.sky+'.webp)">'+title(realm.name,"Stages "+n+" – "+(n+E.realmSpan-1)+(E.regionIndex(s)===j?" · You are here":""))+"</div>";
          }).join("")+
          title("Local bestiary", E.region(s).roster.map(id=>E.species[id].name).join(" · ")) +
          title("Current foe · "+E.monster(s).name,E.enemyTrait(s)) +
          title(E.regions[E.island(s)][0], E.regions[E.island(s)][1]) +
          data(
            "Current spirit",
            E.monster(s).name +
              " · " +
              rate(E.hp(s) - s.progress) +
              " HP left",
          ),
      );
      break;
    case "goals":
      quests();
      break;
    case "claim":
      if (E.claim(s, i)) {
        play("loot");
        quests();
      }
      break;
    case "settings":
      settings();
      break;
    case "calm":
      s.calm = !s.calm;
      syncSound();
      settings();
      break;
    case "sound":
      s.mute = !s.mute;
      syncSound();
      break;
    case "stats":
      statsPanel();
      break;
    case "help":
      help();
      break;
    case "export": {
      const l = document.createElement("a");
      l.href = URL.createObjectURL(
        new Blob([JSON.stringify({ ...snapshot(), time: Date.now() })], {
          type: "application/json",
        }),
      );
      l.download = "dawnblades-save.json";
      l.click();
      setTimeout(() => URL.revokeObjectURL(l.href), 5000);
      break;
    }
  }
  paint();
  save();
}
// Use pointer-down only on time-critical combat targets. Other buttons keep
// ordinary click semantics; keyboard and assistive activation remain intact.
let pointerCombat=null;
function combatTarget(target){
  if(!(target instanceof Element)||!target.closest("#scene")||target.closest("#appActions"))return null;
  const action=target.closest("[data-act]");
  if(action)return action.id==="strike"?"strike":action.id==="guard"?"guard":null;
  return target.closest("button,a,input,select,textarea")?null:"strike";
}
document.addEventListener("pointerdown",e=>{
  if(!e.isPrimary||e.button!==0)return;
  pointerCombat=null;
  const action=combatTarget(e.target);
  if(!action||!playing||dialog.open)return;
  pointerCombat={action,time:performance.now()};
  const button=$("#"+action);
  if(button.disabled)return;
  start();if(action==="guard")guardHit();else hit();
});
document.addEventListener("pointercancel",()=>{pointerCombat=null;});
document.addEventListener("click", (e) => {
  start();
  if (e.target.closest("#appActions")) return;
  const action=combatTarget(e.target);
  if(action&&e.detail>0&&pointerCombat?.action===action&&performance.now()-pointerCombat.time<5000){
    pointerCombat=null;return;
  }
  pointerCombat=null;
  const b = e.target.closest("[data-act]");
  if (b) {
    const [a, n] = b.dataset.act.split(":");
    act(a, Number(n));
  } else if (e.target.closest("#scene") && !dialog.open) hit();
});
document.addEventListener("keydown", (e) => {
  if (!playing || dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if(/^Digit[1-6]$/.test(e.code)){
    e.preventDefault();
    if(!e.repeat){start();castSpell(Number(e.code.slice(-1))-1);}
    return;
  }
  if (e.code === "KeyS") {
    e.preventDefault();
    if(!e.repeat){start();act("swap");}
    return;
  }
  if (e.code === "KeyG") {
      e.preventDefault();
    if (!e.repeat) {
      start();
      guardHit();
    }
    return;
  }
  if (
    e.code === "Space" &&
    (!e.target.matches("button") || e.target.id === "strike")
  ) {
    e.preventDefault();
    start();
    if (!e.repeat) {
            hit();
    }
  }
});
document.addEventListener("input", (e) => {
  if (e.target.dataset.vol) {
    s[e.target.dataset.vol] = +e.target.value;
    s.mute = false;
    syncSound();
    save();
  }
});
function incoming(i, loss, blow) {
  enemyCasting = false;
  enemyHit(i, blow);
  if (blow.ko && !E.defeated(s)) {
    autoCasting = false;
    const name = blow.area?blow.hits.filter(h=>h.ko).map(h=>heroes[h.victim][0]).join(" & "):heroes[blow.victim][0];
    notice(
      name +
        " KO · " +
        (E.down(s)
          ? "Tap Rally to recover"
          : heroes[s.leader][0] + " takes over"),
    );
  }
  play(blow.area?"magic":"enemy",blow.area?4:E.spirit(s));
  scene();
}
function advance(now) {
  const dt = Math.max(0,(now-last)/1000);
  last=now;
  if(!dt)return;
  // A suspended browser/device may not send visibility events. Treat long
  // scheduling gaps as paused combat, not hours of unseen production.
  if(dt>2) {
    E.elapseKO(s,dt);
    autoCasting=enemyCasting=false;
    resetEffects();
  } else E.tick(s,dt,impact,incoming,false,presentation);
  if(E.defeated(s))gameOver();
}
function update(input=false) {
  if(!playing||document.hidden||entering)return;
  if(dialog.open) {
    last=Date.now();
    return;
  }
  const now=Date.now();
  if(combatBlocked()){
    const dt=Math.max(0,(now-last)/1000);
    E.elapseKO(s,dt);last=now;
    if(!monsterReady())retryMonster();
    const wasIntro=bossIntro.active;
    bossIntro.advance(dt,monsterReady(),bossMusicReady());
    if(now-lastPaint>=90||(wasIntro&&!bossIntro.active)){paint();lastPaint=now;}
    if(now-lastSave>3000)save();
    return;
  }
  advance(now);
  if(!playing||combatBlocked())return;
  const until = E.untilAttack(s),
    enemy = E.threat(s);
  if (!autoCasting && until <= 0.31 && until <= enemy) {
    autoCasting = true;
    windup(E.autoAttacker(s), false, false, until * 1000);
  }
  if (!enemyCasting && enemy <= (E.areaMagic(s)?E.warningWindow(s):Math.min(.9,E.warningWindow(s)))) {
    enemyCasting = true;
    enemyCast(E.spirit(s), enemy * 1000,E.areaMagic(s));
  }
  if (!input && now - lastPaint >= 90) {
    paint();
    lastPaint = now;
  }
  if (!input && now - lastSave > 3000) save();
}
// A game gesture must never magnify the interface. Preserve ordinary
// taps and one-finger scrolling, including rapid manual strikes.
for (const name of ["gesturestart","gesturechange","gestureend","dblclick"])
  document.addEventListener(name,e=>e.preventDefault(),{passive:false});
document.addEventListener("touchmove",e=>{
  if(e.touches.length>1)e.preventDefault();
},{passive:false});
window.addEventListener("wheel",e=>{if(e.ctrlKey)e.preventDefault();},{passive:false});
function suspend() {
  if (!playing || hiddenAt!==null) return;
  hiddenAt=Date.now();
  // Save with the precise last simulated state. No pending hits are settled.
  if(E.playable(s)) {
    s.time=hiddenAt;
    try { if(saved)localStorage.setItem(key,JSON.stringify(snapshot())); } catch { saved=false; }
  }
  resetCombat();
}
function unsuspend() {
  if(!playing||hiddenAt===null)return;
  const now=Date.now();
  E.elapseKO(s,(now-hiddenAt)/1000);
  hiddenAt=null;
  last=now;
  save();
  paint();
}
window.addEventListener("pagehide",suspend);
window.addEventListener("pageshow",()=>{if(!document.hidden)unsuspend();});
document.addEventListener("visibilitychange",()=>{
  if(document.hidden)suspend();
  else unsuspend();
  syncSound();
});
syncSound();
menu();
preloadBackdrop(E.region(s).sky);
preloadMonsters(E.regionIndex(s),E.monster(s).id);
setupPWA({ show, notice, save });
setInterval(update, 1000 / 30);
