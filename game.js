import * as E from "./engine.js";
import { icon } from "./icons.js";
import { fx, animate, play, configure } from "./stage.js";
const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)];
const write = (q, t) => {
  const a = $(q);
  if (a && a.textContent !== String(t)) a.textContent = t;
};
const key = "dawnblades-v1";
let s = E.fresh(),
  tab = 0,
  qty = 1,
  mode = "",
  noteTimer,
  taps = [],
  last = Date.now(),
  lastSave = last,
  lastBeat = 0,
  saved = true,
  started = false;
const { fmt, rate, heroes, forge, gifts, goals } = E;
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
  if (E.valid(state)) s = state;
  else if (state) saved = false;
  else s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
} catch {
  saved = false;
}
function save() {
  if (!saved) return;
  s.time = Date.now();
  try {
    localStorage.setItem(key, JSON.stringify(s));
    lastSave = s.time;
  } catch {
    saved = false;
    notice("Storage unavailable. Export your run in Settings.");
  }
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
          "</span></button>" +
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
function echoPanel() {
  const [name, effect] = E.refrain(s.chain);
  return (
    '<div class="wrap">' +
    block(
      row(
        title(
          "Refrain · <em>" + name + "</em>",
          effect + ". Tap a portrait below to change its note.",
        ),
        button("guide", "All refrains"),
      ) +
        '<div class="row">' +
        s.chain
          .map((h, i) =>
            button(
              "note:" + i,
              '<img alt="" src="art/face' + h + '.webp">' + heroes[h][0],
              "choice c" + h,
            ),
          )
          .join("") +
        "</div>",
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
  return (
    '<div class="wrap">' +
    block(
      row(
        title(
          "Rebirth · <em>Run " + (s.runs + 1) + "</em>",
          "Return to the meadows with permanent crystals and a tap echo. Earn 85K Light in a run to unlock rebirth.",
        ),
        gold("rebirth", "Rebirth " + gem + '<span id="gain"></span>'),
      ) +
        row(
          '<p>Run total · <em id="run"></em> &nbsp; Lifetime boost · <em>×' +
            rate(E.aura(s)) +
            "</em></p>",
          button("gifts", "Crystal shop " + gem + " " + s.shards),
        ),
    ) +
    block(
      title(
        "A lasting legacy",
        "Every crystal ever earned boosts all production, even after you spend it. Keep your gifts, goals, records and refrain. Hero levels and forge upgrades reset.",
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
  $("#panel").innerHTML = [
    heroesPanel,
    () => '<div class="wrap">' + store(false) + "</div>",
    echoPanel,
    prestigePanel,
  ][tab]();
  $("#panel").scrollTop = 0;
  paint();
}
let old = -1,
  lead = -1;
function scene() {
  if (old !== s.kills) {
    const k = E.spirit(s),
      n = E.island(s);
    $("#sky").style.backgroundImage = "url(art/sky" + n + ".webp)";
    write(
      "#stage",
      "Stage " + progress() + "  ·  " + ((s.kills % 6) + 1) + " / 6",
    );
    write("#isle", E.islands[n] + "  ›");
    $("#trail").innerHTML = Array.from(
      { length: 6 },
      (_, i) =>
        '<i class="' +
        (i < s.kills % 6 ? "done" : i === s.kills % 6 ? "here" : "") +
        '"></i>',
    ).join("");
    $("#mob").src = "art/m" + k + ".webp";
    $("#foe").classList.toggle("boss", k === 5);
    write("#monster", E.spirits[k]);
    if (old >= 0 && !s.calm)
      $("#foe").animate(
        [
          { opacity: 0, translate: "-20% 0" },
          { opacity: 1, translate: "-50% 0" },
        ],
        { duration: 280, easing: "ease-out" },
      );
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
  const life = E.hp(s) - s.progress;
  $("#hp").style.width = Math.max(0, (100 * life) / E.hp(s)) + "%";
  $("#health").ariaLabel =
    E.spirits[E.spirit(s)] + ", " + fmt(life) + " Light left";
}
function paint() {
  const st = E.stats(s);
  scene();
  write("#light", fmt(s.light));
  write("#gems", fmt(s.shards));
  write("#income", "+" + rate(st.ps) + " / sec");
  const amount = "+" + rate(st.tap);
  if ($("#tapgain").textContent !== amount)
    $("#tapgain").innerHTML = amount + coin;
  $("#charge").style.width =
    (s.boost ? (100 * s.boost) / (12 + 3 * s.gifts[4]) : s.charge) + "%";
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
    tab !== 1 && forge.some((_, i) => E.cost(s, i) <= s.light),
  );
  $$("nav button")[3].classList.toggle("badge", tab !== 3 && E.gain(s) > 0);
  if (tab === 0)
    heroes.forEach(([name], i) => {
      const [n, c] = E.quote(s, i, qty);
      write("#level" + i, "Lv. " + s.levels[i]);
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
        !n ? "Max" : s.levels[i] ? "+" + n : n > 1 ? "+" + n : "Hire",
      );
      write("#cost" + i, n ? fmt(c) : "");
      const btn = $("#num" + i).parentElement;
      btn.classList.toggle("dim", c > s.light || !n);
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
      a.textContent = c === Infinity ? "MAX" : fmt(c);
      a.parentElement.classList.toggle("dim", c > (perm ? s.shards : s.light));
    });
  }
  if (tab === 2) {
    write("#best", s.best + " taps");
    write("#ghost", rate(st.ghost) + " /s");
    $$(".choice").forEach((a, i) => a.classList.toggle("active", i === s.step));
  }
  if (tab === 3) {
    write("#gain", "+" + fmt(E.gain(s)));
    write("#run", fmt(s.run));
    $("#gain").parentElement.classList.toggle("dim", !E.gain(s));
  }
}
const dialog = $("#dialog");
function show(id, name, html) {
  mode = id;
  write("h2", name);
  $("#content").innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  paint();
}
function close() {
  mode = "";
  dialog.close();
}
dialog.onclose = () => {
  if (!dialog.open) mode = "";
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
    "<p>Choose one companion. Each encounter strengthens its bond at 1, 3, 7, 15, 31… clears. Bonds survive rebirth. Switch freely.</p>" +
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
      button("stats", "Statistics") +
      button("help", "How to play") +
      "<p>" +
      (saved
        ? "Saved automatically on this device."
        : "Storage unavailable. Export your save before leaving.") +
      " Earn up to eight hours of offline Light.</p>",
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
      "Tap anywhere on the landscape or press Space. Each point of Light also fills your spirit chest. Clearing a spirit adds a bonus, and every sixth spirit doubles its chest reward.",
    ) +
      title(
        "2 · Invest",
        "Hire heroes and buy levels to generate Light automatically. Output doubles every 15 levels. The ×10 and Max buttons buy as many levels as you can afford, up to the selected amount.",
      ) +
      title(
        "3 · Multiply",
        "Spend Light in the Forge. Change the three notes in Echoes to suit your build. A full Overdrive meter makes all Light gains four times as fast for a short time.",
      ) +
      title(
        "4 · Rebirth",
        "Earn 85K Light in a run to start again with permanent crystals. A copy of your fastest tapping burst joins every future run.",
      ) +
      gold("close", "Back to the sky"),
  );
}
function collect(dt) {
  const before = s.run;
  E.tick(s, dt);
  if (dt > 60 && s.run - before >= 1) {
    show(
      "away",
      "Welcome back",
      title(
        "Your heroes kept going",
        "In " +
          Math.floor(Math.min(28800, dt) / 60) +
          " minutes of offline time, your team earned",
      ) +
        "<h2>" +
        coin +
        " " +
        fmt(s.run - before) +
        " Light</h2>" +
        gold("close", "Continue"),
    );
  }
  save();
}
function hit() {
  const now = performance.now();
  if (now - taps.at(-1) < 55) return;
  taps = taps.filter((t) => now - t < 10000);
  taps.push(now);
  s.best = Math.min(120, Math.max(s.best, taps.length));
  const { amount, loot } = E.strike(s);
  fx(s.leader, "+" + rate(amount), true, s.calm);
  play("hit");
  if (loot) reward(loot);
  paint();
  if (s.taps === 8 && s.levels[0] === 0)
    notice("Hire Kael below for automatic Light");
}
function reward(loot) {
  fx(3, "Chest +" + rate(loot), false, s.calm);
  play("loot");
  if (s.kills === 6 && !s.bond)
    notice("Spirits unlocked · Choose a companion!");
  else if (s.kills % 24 === 0) notice(E.islands[E.island(s)] + " unlocked!");
}
function askRebirth() {
  if (!E.gain(s))
    return notice(fmt(Math.ceil(85000 - s.run)) + " more Light to rebirth");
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
        "Your Light balance, hero levels, stage and forge upgrades will reset.",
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
      const val = JSON.parse(await file.files[0].text());
      if (!E.valid(val)) throw Error();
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
        "Choose a Dawnblades JSON save file." + button("settings", "Back"),
      );
    }
  };
  file.click();
}
function act(a, i) {
  switch (a) {
    case "strike":
      return hit();
    case "tab":
      tab = i;
      panel();
      break;
    case "qty":
      qty = i;
      panel();
      break;
    case "up":
      if (!E.recruit(s, i, qty))
        return notice(
          s.levels[i] === 1800
            ? "Level cap reached"
            : fmt(Math.ceil(E.price(s, i) - s.light)) + " more Light needed",
        );
      play("buy");
      if (s.levels[i] === 1) notice(heroes[i][0] + " joined · " + heroes[i][4]);
      break;
    case "hero":
      show(
        "hero",
        heroes[i][0] + " · " + heroes[i][1],
        '<img src="art/h' +
          i +
          '.webp" style="width:42%;margin:auto" alt="">' +
          data("Current Light / sec", rate(E.stats(s).each[i])) +
          data(
            "Next ×2 milestone",
            "Level " + 15 * (1 + Math.floor(s.levels[i] / 15)),
          ) +
          "<p>Choose who appears on the field. All hired heroes keep producing Light.</p>" +
          gold("lead:" + i, "Show " + heroes[i][0]),
      );
      break;
    case "lead":
      s.leader = i;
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
      s.chain[i] = (s.chain[i] + 1) % 3;
      panel();
      play("note", s.chain[i]);
      break;
    case "guide":
      show(
        "guide",
        "Choose your refrain",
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
          data("Current spirit", rate(E.hp(s) - s.progress) + " Light left"),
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
    case "close":
      close();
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
        new Blob([JSON.stringify({ ...s, time: Date.now() })], {
          type: "application/json",
        }),
      );
      l.download = "dawnblades-save.json";
      l.click();
      setTimeout(() => URL.revokeObjectURL(l.href), 5000);
      break;
    }
    case "import":
      loadFile();
      break;
    case "replace":
      if (imported) {
        s = imported;
        imported = null;
        saved = true;
        taps = [];
        tab = 0;
        close();
        syncSound();
        panel();
      }
      break;
  }
  paint();
  save();
}
document.addEventListener("click", (e) => {
  start();
  const b = e.target.closest("[data-act]");
  if (b) {
    const [a, n] = b.dataset.act.split(":");
    act(a, Number(n));
  } else if (e.target.closest("#scene") && !dialog.open) hit();
});
document.addEventListener("keydown", (e) => {
  if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (
    e.code === "Space" &&
    (!e.target.matches("button") || e.target.id === "strike")
  ) {
    e.preventDefault();
    start();
    if (!e.repeat) hit();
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
function update() {
  if (document.hidden) return;
  const now = Date.now(),
    dt = Math.max(0, (now - last) / 1000);
  last = now;
  const loot = E.tick(s, dt);
  if (loot) reward(loot);
  if (now - lastBeat > 1050 && E.stats(s).ps > 0) {
    lastBeat = now;
    if (!s.calm && now - performance.timeOrigin - (taps.at(-1) || -2000) > 500)
      fx(s.chain[s.step], "", false, false);
  }
  paint();
  if (now - lastSave > 3000) save();
}
window.addEventListener("pagehide", () => {
  if (!document.hidden) save();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) save();
  else {
    last = Date.now();
    collect((last - s.time) / 1000);
    paint();
  }
  syncSound();
});
syncSound();
panel();
if (saved) collect((last - s.time) / 1000);
else notice("Storage unavailable. Use Export to keep your progress.");
paint();
animate();
setInterval(update, 100);
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
