import * as E from "./engine.js";
import { icon } from "./icons.js";
import { setupPWA } from "./pwa.js";
import {
  windup,
  enemyCast,
  enemyHit,
  stopCast,
  strikeFx,
  vanish,
  enter,
  resetEffects,
  play,
  configure,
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
// Tag the exact autosave that preceded a defeat. Replaying the same offline
// interval on load would kill the party again before the first input.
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
  waitingForCounter = false,
  quickTimer, fallenState=null, retreatFrom=null;
function readSlot(name) {
  try {
    return E.restore(JSON.parse(localStorage.getItem(name)));
  } catch {
    return null;
  }
}
function recoveryCandidate() {
  const prior=readSlot(key);
  return fallenState || readSlot(fallenKey) || (prior && !prior.training && (!E.playable(prior)||isLastSave(prior)) ? prior : null);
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
  lastAction = last,
  idleFrom = { run: 0, kills: 0 },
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
const nav = ["Heroes", "Forge", "Echoes", "Rebirth"];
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
const pending = [];
function snapshot() {
  if (!pending.length) return s;
  const copy = structuredClone(s);
  for (const { hit } of pending) E.land(copy, hit);
  return copy;
}
function save() {
  if (!playing || !E.playable(s)) return;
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
  { length: 35 },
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
    button("tab:" + i, icon(["heroes", "forge", "loop", "rebirth"][i]) + t, ""),
  )
  .join("");
function heroesPanel() {
  return (
    '<div class="team">' +
    heroes
      .map(
        ([name], i) =>
          '<article class="card c' +
          i +
          '">' +
          '<button class="portrait" data-act="hero:' +
          i +
          '" aria-label="' +
          name +
          ' details"><img src="art/face' +
          i +
          '.webp" alt=""><span>' +
          icon(i === s.leader ? "wing" : "star") +
          '</span><b id="vital' +
          i +
          '" class="vital"></b><small id="xpBadge'+i+'" class="xpBadge"></small></button>' +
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
    "</div></div>"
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
  return (
    '<div class="wrap">' +
    (E.automationUnlocked(s)
      ? block(
          row(
            title(
              "Forge automation",
              "Invest up to 25% of current Light per second; leave funds for heroes.",
            ),
            button("forgeAuto", s.forgeAuto ? "On" : "Off"),
          ) +
            '<div class="forgeChoices">' +
            E.priorities
              .map(([name], i) =>
                button(
                  "priority:" + i,
                  name,
                  s.forgeOrder === i ? "chip active" : "chip",
                ),
              )
              .join("") +
            "</div>",
        )
      : "") +
    '<details class="block scaleBox" ' +
    (E.available(s) ? "open" : "") +
    '><summary>Drake scales · <em id="scales"></em></summary>' +
    row(
      "<p>Each dragon drops one scale. Redistribute freely until rebirth.</p>",
      button("refund", "Reclaim"),
    ) +
    '<div class="row">' +
    E.paths
      .map(([ic, name, desc], i) =>
        button(
          "infuse:" + i,
          icon(ic) + name + ' <em id="spent' + i + '"></em>',
        ),
      )
      .join("") +
    '</div><p class="pass" id="effectsText"></p></details>' +
    store(false) +
    "</div>"
  );
}
function echoPanel() {
  const count = healthy();
  const [tech, desc] = E.arts[s.chain[2]];
  const [name, effect] = E.refrain(s.chain);
  return (
    '<div class="wrap">' +
    block(
      row(
        title(
          "Refrain · <em>" + name + "</em>",
          effect +
            (s.rest.some(Boolean)
              ? ". Allies cover missing notes until recovery."
              : count === 1
                ? ". Hire another hero to change the notes."
                : ". Tap a portrait to change the order."),
        ),
        button("guide", "All refrains"),
      ) +
        '<div class="row">' +
        s.chain
          .map((h, i) =>
            button(
              "note:" + i,
              '<span class="count">' +
                (i + 1) +
                '</span><img alt="" src="art/face' +
                h +
                '.webp">' +
                heroes[h][0] +
                '<small class="noteRole">' +
                (i === 0
                  ? ["Focus", "Mend", "Charge"][h]
                  : i === 1
                    ? ["Ward", "Rest", "Mark"][h]
                    : "Finisher") +
                "</small>",
              "choice c" + h,
            ),
          )
          .join("") +
        '</div><p class="pass"><em>3rd strike · ' +
        tech +
        "</em>" +
        desc +
        "</p><p class='pass'>First note · " +
        ["+3 Focus", "Heal leader by 0.6% HP", "+3 Overdrive"][s.chain[0]] +
        "<br>Second note · " +
        [
          "Halve next incoming blow",
          "Heal reserves by 5% HP",
          "Next finisher deals and earns 35% more",
        ][s.chain[1]] +
        "</p>",
    ) +
    block(
      title(
        "Echo of your best 10 seconds",
        "After rebirth, your fastest ten seconds of taps automatically repeat at " +
          (25 + 15 * s.gifts[2]) +
          "% base power. Improve your record in any run to pass it on.",
      ) +
        row(
          '<p>Best burst · <em id="best"></em></p>',
          '<p>Echo · <em id="ghost"></em></p>',
        ),
    ) +
    "</div>"
  );
}
function prestigePanel() {
  const [light, dragons] = E.target(s.tier);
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
        meter("dragons", "Dragons defeated", dragons) +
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
        (s.runs >= 6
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
            " dragons",
          "Each lifetime crystal increases production, even once spent. Keep your gifts, goals, records, path and refrain. Head Start gives starting levels. Forge upgrades and Drake scales reset. Saved notes return as you rehire heroes.",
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
  $("#panel").innerHTML = [heroesPanel, forgePanel, echoPanel, prestigePanel][
    tab
  ]();
  $("#panel").scrollTop = 0;
  paint();
}
let arrival = null,
  lastRoster = "",
  old = -1,
  lead = -1;
function scene() {
  if (old !== s.kills) {
    const k = E.spirit(s),
      n = E.island(s);
    $("#sky").style.backgroundImage = "url(art/sky" + n + ".webp)";
    write(
      "#stage",
      (s.training?"Training · Stage ":"Stage ") + progress() + "  ·  " + ((s.kills % 6) + 1) + " / 6",
    );
    write("#isle", E.islands[n] + "  ›");
    write("#regionRule",s.training?"Safe practice · Tap to deploy":E.regions[n][0]);
    $("#regionRule").title=s.training?"Open the atlas to resume expedition":E.regions[n][1];
    $("#trail").innerHTML = Array.from(
      { length: 6 },
      (_, i) =>
        '<i class="' +
        (i < s.kills % 6 ? "done" : i === s.kills % 6 ? "here" : "") +
        '"></i>',
    ).join("");
    $("#mob").src = "art/m" + k + ".webp";
    $("#foe").classList.toggle("boss", k === 5);
    $("#foe").classList.toggle("titan", k === 4);
    if (arrival !== null) enter(arrival);
    arrival = null;
    old = s.kills;
  }
  if (lead !== s.leader) {
    lead = s.leader;
    $("#hero").src = "art/h" + lead + ".webp";
    $("#hero").alt = heroes[lead][0];
  }
  $("#spirits").hidden = s.record < 6;
  $("#spirits").classList.toggle("badge", !s.bond);
  $("#pet").hidden = !s.bond;
  if (s.bond && $("#pet").dataset.id !== String(s.bond)) {
    $("#pet").dataset.id = s.bond;
    $("#pet").src = $("#spirits img").src = "art/m" + (s.bond - 1) + ".webp";
  }
  $("#place").classList.toggle("training",s.training);
  const life = E.hp(s) - s.progress;
  const warning = E.canCounter(s);
  $("#foe").classList.toggle("warning", warning);
  write(
    "#monster",
    s.camp
      ? "Camp · Safe"
      : warning
        ? E.threat(s) <= E.perfectWindow
          ? "Parry now!"
          : "Incoming " + E.threat(s).toFixed(1) + "s"
        : E.spirits[E.spirit(s)],
  );
  write(
    "#enemyTrait",
    [
      "Steady",
      "Quick strike",
      "Focus drain",
      "Armour · Finishers pierce",
      "Heavy blow",
      s.progress >= E.hp(s) / 2 ? "Enraged" : "Dragon",
    ][E.spirit(s)],
  );
  write(
    "#frontName",
    heroes[s.leader][0] + " · Leader" + (s.ward ? " · Ward" : ""),
  );
  write("#life", rate(Math.max(0.01, life)) + " HP");
  const down = E.down(s),
    swap = healthy() > 1;
  write("#verb", s.camp ? "Resume" : down ? "Rally" : "Strike");
  const guard = $("#guard");
  guard.disabled = s.camp || down || s.guardCD > 0.00001;
  guard.classList.toggle("ready", warning && !guard.disabled);
  guard.classList.toggle(
    "perfect",
    warning && E.threat(s) <= E.perfectWindow && !guard.disabled,
  );
  write(
    "#guardLabel",
    s.guardCD > 0.00001
      ? s.guardCD.toFixed(1) + "s"
      : warning && E.threat(s) <= E.perfectWindow
        ? "Parry!"
        : "Guard",
  );
  $("#guardClock").style.width =
    100 * Math.max(0, 1 - s.guardCD / E.guardCooldown(s)) + "%";
  $("#player").classList.toggle("ko", down);
  $("#strike").classList.toggle("rally", down);
  $("#focusHud").disabled = !swap;
  $("#focusHud").title = swap
    ? "Switch leader · Reserves recover " +
      rate(E.reserveRate(s) * 100) +
      "% HP per second"
    : "";
  $("#focusHud").classList.toggle(
    "danger",
    E.health(s, lead) <= E.maxHP(s, lead) * 0.3,
  );
  write(
    "#focusName",
    down
      ? "KO · " + clock(s.rest[E.firstBack(s)])
      : "♥ " + hpText(lead) + " · Focus" + (swap ? " ↻" : ""),
  );
  $("#focusHud").ariaLabel = down
    ? "Knocked out"
    : heroes[lead][0] +
      " " +
      hpText(lead) +
      " HP. Focus " +
      Math.floor(s.focus * 100) +
      "%." +
      (swap ? " Switch leader." : "");
  $("#strike").classList.toggle("camp", s.camp);

  $("#focus").style.width = s.focus * 100 + "%";
  $("#hp").style.width = Math.max(0, (100 * life) / E.hp(s)) + "%";
  $("#health").ariaLabel =
    E.spirits[E.spirit(s)] + ", " + rate(life) + " HP left";
}
function paint() {
  const st = E.stats(s);
  scene();
  write("#light", fmt(s.light));
  write("#gems", fmt(s.shards));
  write("#income", s.camp ? "At camp · Paused" : "+" + rate(st.ps) + " / sec");
  write(
    "#nextHero",
    s.camp ? "Battle paused" : "Next · " + heroes[s.chain[s.combo]][0],
  );
  const next = E.nextStrike(s, st),
    amount = "+" + rate(next.amount * (next.finisher && s.mark ? 1.35 : 1));
  const roster =
    s.levels.map((_, i) => E.standing(s, i)).join() + s.chain.join();
  if (tab === 2 && roster !== lastRoster) $("#panel").innerHTML = echoPanel();
  lastRoster = roster;
  const colors = ["#ff8b48", "#3adff7", "#ba88ff"];
  $$("#beats i").forEach((a, i) => {
    a.classList.toggle("filled", i < s.combo);
    a.classList.toggle("next", i === s.combo);
    a.style.setProperty("--note", colors[s.chain[i]]);
  });
  const strike = $("#strike");
  strike.classList.toggle("finish", next.finisher);
  strike.style.setProperty("--lit", colors[next.hero]);
  strike.title =
    heroes[next.hero][0] +
    " · " +
    (next.finisher ? E.arts[next.hero][0] : "Strike") +
    " · " +
    (s.combo + 1) +
    "/3";
  if (s.camp) {
    strike.title = "Return to battle with current HP";
    write("#tapgain", "");
  } else if (E.down(s)) {
    strike.title = "Wake " + heroes[E.firstBack(s)][0] + " five seconds sooner";
    write("#tapgain", "−5s");
  } else if ($("#tapgain").textContent !== amount)
    $("#tapgain").innerHTML = amount + coin;
  $("#charge").style.width =
    (s.boost ? (100 * s.boost) / E.boostDuration(s) : s.charge) + "%";
  $("#burst").disabled = s.camp || E.down(s);
  $("#burst").classList.toggle("lit", s.boost > 0 || s.charge >= 100);
  write(
    "#boostlabel",
    s.boost
      ? "×4 · " + Math.ceil(s.boost) + "s"
      : s.charge >= 100
        ? "Use ×4!"
        : "Overdrive",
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
  $$("nav button")[3].classList.toggle("badge", tab !== 3 && E.gain(s) > 0);
  if (tab === 0)
    heroes.forEach(([name], i) => {
      const [n, c] = E.quote(s, i, qty);
      const vital = $("#vital" + i),
        card = vital.closest(".card");
      const resting = s.wounds[i] > 0 && i !== s.leader && !s.rest[i];
      card.classList.toggle("knocked", !!s.rest[i]);
      card.classList.toggle("resting", resting);
      const mark = card.querySelector(".portrait span"),
        badge = i === s.leader ? "wing" : "star";
      if (mark.dataset.badge !== badge) {
        mark.innerHTML = icon(badge);
        mark.dataset.badge = badge;
      }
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
      btn.ariaLabel =
        (s.levels[i] ? "Upgrade " : "Hire ") +
        name +
        " for " +
        fmt(c) +
        " Light";
    });
  for (const perm of [false, true]) {
    if (perm ? mode !== "gifts" : tab !== 1) continue;
    const parent = perm ? "#content " : "#panel ";
    (perm ? gifts : forge).forEach((item, i) => {
      let c = E.cost(s, i, perm),
        a = $(parent + "#price" + i);
      if (!a) return;
      write(parent + "#rank" + i, "· " + (perm ? s.gifts : s.items)[i]);
      const locked = !perm && !E.forgeUnlocked(s, i);
      a.textContent = locked
        ? "Stage " + (E.forgeGate(i) / 6 + 1)
        : c === Infinity
          ? "MAX"
          : fmt(c);
      a.parentElement.disabled = !Number.isFinite(c);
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
    $("#panel .scaleBox").hidden = E.furthest(s)<6;
    const num = E.available(s);
    write("#scales", num + " left");
    E.paths.forEach((v, i) => {
      write("#spent" + i, "×" + s.scales[i]);
      $("#spent" + i).parentElement.disabled = num === 0;
    });
    write("#effectsText", E.paths.map((a) => a[1] + " " + a[2]).join(" · "));
    $('[data-act="refund"]').disabled = !s.scales.some(Boolean);
  }
  if (tab === 2) {
    write("#best", s.best + " taps");
    write("#ghost", rate(st.ghost) + " /s");
    $$(".choice").forEach((a, i) => {
      a.classList.toggle("active", i === s.combo);
      a.disabled = healthy() < 2;
    });
  }
  if (tab === 3) {
    const [light, dragons] = E.target(s.tier),
      gain = E.gain(s);
    write("#gain", gain ? "+" + fmt(gain) : s.training?"Training":"Locked");
    const btn = $("#gain").parentElement;
    btn.classList.toggle("dim", !gain);
    btn.disabled = !gain;
    for (const [id, value, goal] of [
      ["run", s.run, light],
      ["dragons", E.zone(s), dragons],
    ]) {
      write("#" + id, fmt(value));
      const bar = $("#" + id + "Bar");
      bar.style.width = Math.min(100, (value / goal) * 100) + "%";
      bar.closest(".milestone").classList.toggle("met", value >= goal);
    }
    write(
      "#condition",
      gain
        ? "Ready · Push further for more crystals."
        : s.training?"Resume your expedition to unlock Rebirth.":"Meet both goals in this run. Spending Light is fine.",
    );
  }
}
const dialog = $("#dialog");
function show(id, name, html) {
  mode = id;
  write("#dialogHead h2", name);
  $("#content").innerHTML = html;
  if (!dialog.open) {
    if (playing) {
      for (const { hit } of pending.splice(0)) E.land(s, hit);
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
  if (dialog.open) {
    dialog.close();
    last = lastAction = Date.now();
    idleFrom = { run: s.run, kills: s.allKills };
    if (playing) save();
  }
}
dialog.onclose = () => {
  if (!dialog.open) {
    mode = "";
    last = lastAction = Date.now();
    idleFrom = { run: s.run, kills: s.allKills };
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
    "<p>Each encounter strengthens its bond at 1, 3, 7, 15, 31… clears. Bonds survive rebirth. Aether Drake earns its rebirth bonus in proportion to damage dealt while bonded. That progress is banked when a dragon falls.</p>" +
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
      (s.training?button("leaveTraining","Resume expedition"):button("retreat","Retreat & train"))+
      button("help", "How to play") +
      "<p>" +
      (saved
        ? "Saved automatically on this device."
        : "Storage unavailable. Export your save before leaving.") +
      " Combat and production pause in menus. Offline and unattended expeditions stop safely at camp before a fatal party wipe.</p>",
  );
}
function statsPanel() {
  const st = E.stats(s);
  show(
    "stats",
    "Light ledger",
    data("Light per tap", rate(st.tap)) +
      data("Heroes / sec", rate(st.passive)) +
      data("Echo / sec", rate(st.ghost)) +
      data("Peak / sec without Overdrive", rate(s.peak)) +
      data("Light earned this run", fmt(s.run)) +
      data("All-time Light", fmt(s.total)) +
      data("All-time taps", fmt(s.taps)) +
      data("Time to fill Focus", E.period(s).toFixed(2) + " s") +
      data(
        "Banked Drake bonus",
        "+" + rate((100 * s.drakeBond) / Math.max(1,Math.floor(E.furthest(s)/6))) + "% crystals",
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
      "Tap the landscape or press Space. Each conscious hero earns Light continuously. Only hits take HP from a spirit. Each win grants a chest, with double rewards from dragons.",
    ) +
      title(
        "2 · Focus and Guard",
        "Strike to charge Focus. Guard (G) during an incoming warning to halve the next hit. In the last 0.60 seconds, Guard becomes a perfect parry: cancel the blow, heal the leader and retaliate. An early Guard wastes its cooldown. Ordinary strikes cannot parry.",
      ) +
      title(
        "3 · Switch and recover",
        "Switch leaders using the Focus display. Reserves recover HP. Each hero sits out for 1, 2, 4, then 8 minutes per KO. KO heroes cannot earn or upgrade. Rally is available for small parties in the first stage; after the first dragon, losing every recruited hero ends the battle. Offline or after 20 seconds without input, the party camps before a fatal blow and keeps its earnings. Resume with the same wounds.",
      ) +
      title("4 · Recover and train","After Game Over, choose Retreat & train, or retreat at any time using the atlas. Lose 25% of current Light and return one stage. Your heroes recover with their purchases and battle mastery intact. Practice is safe: half chest rewards, normal passive Light and XP. Tap the atlas to resume the expedition. Each conscious hero earns XP from defeated spirits; every mastery rank adds 4% HP and production.")+
      title(
        "5 · Invest",
        "Kael starts at level 1. Hire Mira and Syl to unlock more notes in Echoes. Output doubles every 15 levels. The ×10 and Max buttons buy as many levels as you can afford, up to the selected amount.",
      ) +
      title(
        "6 · Multiply",
        "Each of the three notes has a role. The first builds Focus, heals the leader or charges Overdrive. The second wards, heals reserves or marks the finishing strike. Spend Drake scales at the Forge. Each island has a different rule.",
      ) +
      title(
        "7 · Rebirth",
        "Earn 85K Light and defeat three dragons for your first rebirth. Both goals are tracked in Rebirth. Later runs require more Light and deeper stages. Your best ten-second tap rate powers an automatic echo. Choose a Dawn path before the first dragon in later runs. At six Rebirths, road memory accelerates earlier stages. Complete all four islands to unlock Forge automation.",
      ) +
      gold("close", "Back to the sky"),
  );
}
function campSummary(earned, kills, dt) {
  show(
    "camp",
    "Camp · Expedition paused",
    title(
      "Your party withdrew safely",
      "The last lethal blow was avoided. Light and victories earned before camp are saved. No production or recovery takes place at camp.",
    ) +
      data("Light gained", fmt(earned)) +
      data("Spirits defeated", kills) +
      data(
        "Current enemy",
        E.spirits[E.spirit(s)] + " · " + rate(E.hp(s) - s.progress) + " HP",
      ) +
      s.levels
        .map((n, i) =>
          n
            ? data(
                heroes[i][0],
                s.rest[i] ? "KO · " + clock(s.rest[i]) : hpText(i) + " HP",
              )
            : "",
        )
        .join("") +
      gold("resumeBattle", "Return to battle") +
      button("retreat","Retreat & train")+
      button("close", "Stay at camp"),
  );
}
function collect(dt) {
  const before = s.run,
    kills = s.allKills,
    already = s.camp;
  E.tick(s, dt, undefined, undefined, true);
  save();
  if (s.camp && !already)
    return campSummary(s.run - before, s.allKills - kills, dt);
  if (!s.camp && dt > 60 && s.run - before >= 1) {
    show(
      "away",
      "Welcome back",
      title(
        "Your heroes kept going",
        Math.floor(Math.min(28800, dt) / 60) + " minutes of offline time",
      ) +
        "<h2>" +
        coin +
        " " +
        fmt(s.run - before) +
        " Light</h2>" +
        data("Spirits defeated", s.allKills - kills) +
        gold("close", "Continue"),
    );
  }
}
function guardHit() {
  if (!playing || dialog.open || s.camp) return;
  if (waitingForCounter) {
    waitingForCounter = false;
    last = Date.now();
  } else update();
  if (!playing) return;
  const result = E.guard(s);
  if (!result) return;
  if (result.kind === "perfect") {
    stopCast();
    enemyCasting = false;
    impact(result);
    notice("Perfect parry · Leader healed");
  } else if (result.kind === "block") {
    notice("Guard raised · Next blow halved");
    play("note", 1);
  } else notice("Too early · Guard cooling down");
  paint();
  save();
}
function resumeBattle() {
  close();
  if (E.breakCamp(s)) {
    resetCombat();
    lastAction = Date.now();
    idleFrom = { run: s.run, kills: s.allKills };
    paint();
    save();
    notice("Expedition resumed · HP unchanged");
  }
}
function hit() {
  if (!playing || dialog.open) return;
  if (s.camp) return resumeBattle();
  const now = performance.now();
  if (now - taps.at(-1) < 55) return;
  if (waitingForCounter) {
    waitingForCounter = false;
    last = Date.now();
    $("#tip").classList.remove("on");
  } else update();
  if (!playing) return;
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
  const hit = E.prepare(s);
  const delay = windup(hit.hero, hit.finisher, true);
  pending.push({
    at: Math.max(Date.now() + delay, pending.at(-1)?.at ?? 0),
    hit,
  });
  if (!delay) update();
  paint();
  if (s.taps === 5 && s.levels[0] === 1)
    notice("Upgrade Kael below to earn more Light");
}
function impact(hit) {
  const { hero, finisher, loot, dealt, counter, burst } = hit,
    manual = hit.amount !== undefined;
  if (!manual || burst) autoCasting = false;
  const name = counter
    ? "Counter "
    : finisher
      ? E.arts[hero][0] + " "
      : burst
        ? "Focus "
        : "";
  strikeFx(
    hero,
    name + "−" + rate(dealt),
    !!(finisher || counter || burst),
    manual,
  );
  play("hit", hero);
  if (finisher || counter) play("note", hero);
  if (loot) {
    stopCast();
    enemyCasting = false;
    reward(loot);
  }
  scene();
}
function resetCombat() {
  pending.length = 0;
  autoCasting = false;
  enemyCasting = false;
  resetEffects();
  arrival = null;
  old = -1;
  last = Date.now();
}
function reward(loot, delay = 0) {
  const before = Math.max(0, old),
    crossed = Math.floor(before / 6) < E.zone(s);
  vanish("Chest +" + rate(loot), delay, crossed);
  arrival = delay;
  play("loot");
  if(s.training) {if(s.kills<=before) notice("Practice circuit complete · Keep training or deploy");return;}
  if (before < 6 && s.kills >= 6 && !s.bond)
    notice("Spirits unlocked · Drake scale · Full party defeat now possible");
  else if (Math.floor(before / 24) < Math.floor(s.kills / 24))
    notice(E.islands[E.island(s)] + " unlocked!");
  else if (crossed) notice("Stage cleared · Check Drake scales in Forge");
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
        " crystals and an echo of " +
        s.best +
        " taps every ten seconds at " +
        (25 + 15 * s.gifts[2]) +
        "% base power. Your gifts, goals, refrain and records stay.",
    ) +
      title(
        "Start over",
        "Your Light balance, hero levels, battle XP, stage, scales and forge upgrades will reset. Next rebirth requires " +
          fmt(E.target(s.tier + 1)[0]) +
          " Light and " +
          E.target(s.tier + 1)[1] +
          " dragons.",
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
      if (!E.playable(val)) return requestRetreat(val,"Imported defeated party");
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
// The title screen never advances time or writes a save. Only an autosave
// receives offline earnings. Quick Save is an exact, user-owned snapshot.
function menu(over = false) {
  playing = false;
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
  home.querySelector("[data-act=title]").hidden = !over;
  const rescue=!!recoveryCandidate();
  home.querySelector("[data-act=recover]").hidden=!rescue;
  $("#result").hidden = !over;
  if (over)
    write("#fallen", "Stage " + progress() + " · " + E.spirits[E.spirit(s)]);
  const resume =
    over || E.playable(readSlot(key)) || E.playable(readSlot(quickKey));
  for (const b of $$(".commands button"))
    b.classList.toggle("primary", b.dataset.act === (rescue?"recover":resume ? "load" : "new"));
  $("#wordmark").focus({ preventScroll: true });
}
function gameOver() {
  pending.length = 0;
  markDefeat();
  fallenState=structuredClone(s);
  fallenState.time=Date.now();
  try {localStorage.setItem(fallenKey,JSON.stringify(fallenState));} catch {}
  menu(true);
}
function requestRetreat(state,label="Current expedition") {
  if(!state || state.training) return;
  if(state===s && playing) {
    for(const {hit} of pending.splice(0)) E.land(s,hit);
  }
  retreatFrom=structuredClone(state);
  show("retreat","Retreat & train",
    title(label,"Regroup in a safe practice area. Recover the whole party and keep all purchased levels, upgrades, experience, crystals and previously earned scales.")+
    data("Light penalty (25%)","−"+rate(E.retreatCost(state)))+
    data("Light remaining",rate(state.light-E.retreatCost(state)))+
    data("Return to","Stage "+(E.retreatStage(state)+1))+
    "<p>Practice repeats this stage safely with full passive Light and XP, half chest rewards and no extra Drake scales. When you are ready, tap the atlas to resume the expedition. Your Quick Save remains untouched.</p>"+
    gold("confirmRetreat","Accept setback & train")+button("close","Cancel"));
}
function acceptRetreat(){
  const state=retreatFrom;
  retreatFrom=null;
  if(!state || !E.retreat(state)) return;
  saved=true;
  waitingForCounter=false;
  begin(state);
  notice("Training · Earn Light and XP safely · Tap atlas to deploy");
}
function exitPractice(){
  if(!s.training) return;
  close();
  pending.length=0;
  if(E.leaveTraining(s)){resetCombat(); lastAction=Date.now(); idleFrom={run:s.run,kills:s.allKills};panel();save();notice("Expedition resumed · Stage "+progress());}
}

function lastCounter(state) {
  return (
    !state.training && !state.camp &&
    E.canCounter(state) &&
    state.levels.filter((_, i) => E.standing(state, i)).length === 1 &&
    E.health(state, state.leader) <= E.incomingDamage(state)
  );
}
function begin(state, away = false) {
  if (!E.playable(state)) return loadMenu();
  // Give the player time to act if the saved instant is the last
  // counter window. Do not rewind the enemy clock or grant health.
  waitingForCounter = !away && lastCounter(state);
  close();
  s = state;
  clearFallen();
  retreatFrom=null;
  clearTimeout(quickTimer);
  $("#quickSave").classList.remove("done");
  write("#quickSave span", "Quick Save");
  tab = 0;
  qty = 1;
  taps = [];
  lead = -1;
  resetCombat();
  playing = true;
  lastAction = Date.now();
  idleFrom = { run: s.run, kills: s.allKills };
  $("#scene").append($("#appActions"), $("#tip"));
  $("#tip").classList.remove("on");
  $("#opening").hidden = true;
  $("main").hidden = false;
  syncSound();
  panel();
  if (away) collect((last - s.time) / 1000);
  else save();
  if (playing) paint();
  if (waitingForCounter) notice("Paused · Guard, Strike or retreat via the atlas");
}
function newRun() {
  const { music, effects, mute, calm } = s;
  saved = true;
  begin({ ...E.fresh(), music, effects, mute, calm });
  notice("Strike for Light · Guard glows during enemy windup");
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
  if (!E.playable(state)) {
    return (
      '<div class="slot empty"><b>' +
      label +
      "</b><small>Game Over · Recovery available</small></div>"
    );
  }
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
    name === quickKey
      ? "Resume at the saved moment"
      : isLastSave(state)
        ? "Before Game Over · Saved HP and timers"
        : "Includes offline progress";
  return button(
    name === key ? "autoLoad" : "quickLoad",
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
    (recoveryCandidate()?gold("recover","Recover defeated expedition"):"")+
    slot(key, "Autosave") +
      (readSlot(key)&&!readSlot(key).training?button("recoverAuto","Retreat from autosave","chip rescue-slot"):"")+
      slot(quickKey, "Quick Save") +
      (readSlot(quickKey)&&!readSlot(quickKey).training?button("recoverQuick","Retreat from Quick Save","chip rescue-slot"):"") +
      "<p>Loading a game replaces your autosave. Only the Quick Save button writes to the quick slot.</p>" +
      button("import", "Import file") +
      button("close", "Back"),
  );
}
function resume(name) {
  const state = readSlot(name);
  if (!E.playable(state)) {
    if(state) return requestRetreat(state,name===key?"Autosave":"Quick Save");
    loadMenu();
    return;
  }
  saved = true;
  begin(state, name === key && !isLastSave(state));
}
function act(a, i) {
  switch (a) {
    case "title":
      if (playing) {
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
      return requestRetreat(recoveryCandidate(),"Defeated expedition");
    case "recoverAuto":
      return requestRetreat(readSlot(key),"Autosave");
    case "recoverQuick":
      return requestRetreat(readSlot(quickKey),"Quick Save");
    case "confirmRetreat":
      return acceptRetreat();
    case "retreat":
      if(playing) return requestRetreat(s);
      return;
    case "leaveTraining":
      if(playing) return exitPractice();
      return;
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
    !s.camp &&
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
    case "resumeBattle":
      return resumeBattle();
    case "forgeAuto":
      if (E.automationUnlocked(s)) {
        s.forgeAuto = !s.forgeAuto;
        panel();
      }
      break;
    case "priority":
      if (E.automationUnlocked(s) && E.priorities[i]) {
        s.forgeOrder = i;
        panel();
      }
      break;
    case "doctrines":
      return show(
        "doctrines",
        "Dawn paths",
        "<p>Choose a path before the first dragon of each run. More paths unlock with Rebirths.</p>" +
          E.doctrines
            .map(
              ([name, desc, runs], j) =>
                '<div class="row"><div>' +
                title(name, desc) +
                "</div>" +
                (E.doctrineUnlocked(s, j) && E.furthest(s) < 6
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
      tab = i;
      panel();
      break;
    case "qty":
      qty = i;
      panel();
      break;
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
        notice(heroes[i][0] + " joined · Tap portrait to change leader");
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
          title(E.arts[i][0] + " · Third strike", E.arts[i][1]) +
          (s.levels[i]
            ? "<p>Tap the Focus bar to switch leaders. Reserves heal over time. KO allies cannot earn or level until they return at full HP.</p>" +
              gold("lead:" + i, "Lead with " + heroes[i][0])
            : "<p>Hire " +
              heroes[i][0] +
              " from Heroes to unlock this technique and add them to Echoes.</p>" +
              button("close", "Back to Heroes")),
      );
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
      if (E.overdrive(s)) {
        play("loot");
        notice("Overdrive · ×4 Light!");
      } else
        notice(
          s.boost
            ? "Overdrive is active"
            : "Tap or wait to charge · " + Math.floor(s.charge) + "%",
        );
      break;
    case "buy":
      if (E.buy(s, i)) play("buy");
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
    case "note":
      if (!E.changeNote(s, i)) return;
      panel();
      play("note", s.chain[i]);
      break;
    case "guide":
      show(
        "guide",
        "Choose your refrain",
        title(
          "Three distinct notes",
          "The first note adds Focus, mends or charges. The second wards the party, heals reserves or marks the finisher. The third triggers the special move. Editing a note restarts the phrase.",
        ) +
          E.arts
            .map(([name, desc], i) => title(heroes[i][0] + " · " + name, desc))
            .join("") +
          title(
            "Solo · three identical notes",
            "Double that hero’s production.",
          ) +
          title(
            "Duet · two matching notes",
            "Boost every tap by 60%, including your echo.",
          ) +
          title(
            "Harmony · all three in order",
            "Kael → Mira → Syl, starting anywhere. Gain 25% more hero output.",
          ) +
          title(
            "Rhapsody · reverse order",
            "Syl → Mira → Kael, starting anywhere. Earn 60% more Light from chests.",
          ) +
          button("close", "Back"),
      );
      break;
    case "rebirth":
      askRebirth();
      break;
    case "confirm":
      if (E.rebirth(s)) {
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
    case "map":
      show(
        "map",
        "Sky atlas",
        (s.training?block(title("Safe practice","Repeat stage "+progress()+" to build Light, XP and levels. No injury or stage progress. When ready, resume at the beginning of this stage.")+gold("leaveTraining","Resume expedition")):block(title("Need to grow stronger?","Retreat one stage and train safely in exchange for 25% of your current Light.")+button("retreat","Retreat & train")))+
        "<p>Clear six spirits per stage. Every four stages reveal a new island. The sky repeats at higher stakes after stage 16.</p>" +
          E.islands
            .map((name, j) => {
              let n = Math.floor(E.zone(s) / 16) * 16 + j * 4 + 1;
              return (
                '<div class="location ' +
                (E.island(s) === j ? "active" : "") +
                '" style="background-image:url(art/sky' +
                j +
                '.webp)">' +
                title(
                  name,
                  "Stages " +
                    n +
                    " – " +
                    (n + 3) +
                    (E.island(s) === j ? " · You are here" : ""),
                ) +
                "</div>"
              );
            })
            .join("") +
          title(E.regions[E.island(s)][0], E.regions[E.island(s)][1]) +
          data(
            "Current spirit",
            E.spirits[E.spirit(s)] +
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
document.addEventListener("click", (e) => {
  start();
  if (playing) {
    lastAction = Date.now();
    idleFrom = { run: s.run, kills: s.allKills };
  }
  if (e.target.closest("#appActions")) return;
  const b = e.target.closest("[data-act]");
  if (b) {
    const [a, n] = b.dataset.act.split(":");
    act(a, Number(n));
  } else if (e.target.closest("#scene") && !dialog.open) hit();
});
document.addEventListener("keydown", (e) => {
  if (!playing || dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.code === "KeyG") {
    lastAction = Date.now();
    idleFrom = { run: s.run, kills: s.allKills };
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
      lastAction = Date.now();
      idleFrom = { run: s.run, kills: s.allKills };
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
    const name = heroes[blow.victim][0];
    notice(
      name +
        " KO · " +
        (E.down(s)
          ? "Tap Rally to recover"
          : heroes[s.leader][0] + " takes over"),
    );
  }
  play("enemy");
  scene();
}
function advance(now) {
  const dt = Math.max(0, (now - last) / 1000);
  last = now;
  if (!dt) return;
  const unattended = now - lastAction > 20000;
  if (dt > 1) {
    E.tick(s, dt, undefined, undefined, unattended);
    autoCasting = enemyCasting = false;
    resetEffects();
    scene();
  } else E.tick(s, dt, impact, incoming, unattended);
  if (E.defeated(s)) gameOver();
  else if (s.camp) {
    pending.length = 0;
    save();
    campSummary(
      s.run - idleFrom.run,
      s.allKills - idleFrom.kills,
      (now - lastAction) / 1000,
    );
  }
}
function update() {
  if (!playing || document.hidden) return;
  if (dialog.open || s.camp) {
    last = Date.now();
    return;
  }
  if (waitingForCounter) {
    if (lastCounter(s)) return;
    waitingForCounter = false;
    last = Date.now();
  }
  const now = Date.now();
  while (pending.length && pending[0].at <= now) {
    const item = pending.shift();
    advance(item.at);
    if (!playing || s.camp) return;
    const landed = E.land(s, item.hit);
    if (landed) impact(landed);
  }
  advance(now);
  if (!playing || s.camp) return;
  const until = E.untilAttack(s),
    enemy = E.threat(s);
  if (!autoCasting && until <= 0.28 && until <= enemy) {
    autoCasting = true;
    windup(s.leader, false, false, until * 1000);
  }
  if (!enemyCasting && enemy <= 0.36) {
    enemyCasting = true;
    enemyCast(E.spirit(s), enemy * 1000);
  }
  if (now - lastPaint >= 90) {
    paint();
    lastPaint = now;
  } else $("#focus").style.width = s.focus * 100 + "%";
  if (now - lastSave > 3000) save();
}
window.addEventListener("pagehide", () => {
  if (!document.hidden) save();
});
document.addEventListener("visibilitychange", () => {
  if (!playing) {
    syncSound();
    return;
  }
  if (document.hidden) {
    s = snapshot();
    save();
    resetCombat();
  } else {
    last = lastAction = Date.now();
    idleFrom = { run: s.run, kills: s.allKills };
    if (!waitingForCounter && !dialog.open) collect((last - s.time) / 1000);
    else save();
    if (playing) paint();
  }
  syncSound();
});
syncSound();
menu();
setupPWA({ show, notice, save });
setInterval(update, 1000 / 30);
