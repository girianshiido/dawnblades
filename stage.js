const $ = (q) => document.querySelector(q);
const canvas = $("canvas"),
  ctx = canvas.getContext("2d");
let w,
  h,
  dpr,
  particles = [],
  started = false,
  ac,
  volume = 0;
function resize() {
  dpr = Math.min(devicePixelRatio, 2);
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
new ResizeObserver(resize).observe(canvas);
const colors = ["#ff983d", "#42edff", "#b68aff", "#ffdf58"];
let swing = 0;
export function fx(i, text, manual, calm) {
  const el = $("#foe"),
    r = el.getBoundingClientRect(),
    hero = $("#player"),
    a = hero.getBoundingClientRect();
  const x = r.left + r.width * 0.5,
    y = r.top + r.height * 0.5,
    t = performance.now(),
    color = colors[i];
  if (text)
    particles.push({
      type: "num",
      x: x + (i === 3 ? -r.width * 0.62 : Math.random() * 38 - 19),
      y: y + (i === 3 ? -12 : 0),
      t,
      color,
      life: 820,
      text,
      calm,
    });
  if (!calm) {
    if (i < 3) {
      particles.push({
        type: "ray",
        x,
        y,
        from: a.right - 20,
        sy: a.top + a.height * 0.46,
        t,
        color,
        life: 320,
        i,
      });
      if (manual) {
        hero.getAnimations().forEach((b) => b.cancel());
        hero.animate(
          [
            { transform: "translateX(0)" },
            {
              transform: "translateX(" + Math.min(50, w * 0.06) + "px)",
              offset: 0.28,
            },
            { transform: "translateX(0)" },
          ],
          { duration: 270, easing: "ease-out" },
        );
        el.animate(
          [
            { filter: "brightness(1.7)", transform: "translateX(8px)" },
            { filter: "brightness(1)", transform: "translateX(0)" },
          ],
          { duration: 185 },
        );
        particles.push({
          type: "slash",
          x,
          y,
          t,
          color,
          life: 260,
          flip: ++swing % 2 ? 1 : -1,
        });
      }
    }
    for (let n = 0; n < (manual ? 12 : i === 3 ? 24 : 5); n++) {
      const angle = Math.random() * 6.28,
        speed = (0.4 + Math.random()) * Math.min(120, w * 0.14);
      particles.push({
        type: "spark",
        x,
        y,
        t: t + (manual ? 20 : 95),
        dx: Math.sin(angle) * speed,
        dy: Math.cos(angle) * speed,
        color,
        life: 300 + Math.random() * 350,
      });
    }
  }
  if (!started) animate();
}
export function animate() {
  started = true;
  requestAnimationFrame(draw);
}
function draw(t) {
  ctx.clearRect(0, 0, w, h);
  particles = particles.filter((p) => t - p.t < p.life);
  for (const p of particles) {
    const u = (t - p.t) / p.life;
    if (u < 0) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, 2.1 * (1 - u));
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 9;
    ctx.translate(p.x, p.y);
    ctx.strokeStyle = "#fff";
    ctx.fillStyle = p.color;
    if (p.type === "num") {
      const size =
        Math.max(19, Math.min(38, w * 0.027)) *
        (p.text.includes("Chest") ? 0.74 : 1);
      ctx.font = size + "px Nunito";
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.translate(0, p.calm ? -30 : -Math.min(90, h * 0.19) * u - 10);
      ctx.shadowBlur = 0;
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#211737";
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = "#ffed9a";
      ctx.fillText(p.text, 0, 0);
    } else if (p.type === "spark") {
      ctx.translate(p.dx * u, p.dy * u + 45 * u * u);
      ctx.rotate(8 * u);
      ctx.fillRect(-2, -5, 4, 10);
    } else if (p.type === "slash") {
      ctx.rotate(p.flip * 0.9);
      ctx.scale(1, Math.min(h * 0.26, 145) / 100);
      ctx.beginPath();
      ctx.moveTo(0, -110);
      ctx.quadraticCurveTo(9, 0, 0, 110);
      ctx.quadraticCurveTo(-8, 0, 0, -110);
      ctx.fillStyle = "white";
      ctx.fill();
    } else {
      const pos = (v) => [
        (p.from - p.x) * (1 - v),
        (p.sy - p.y) * (1 - v) -
          Math.sin(v * Math.PI) * (p.i === 1 ? h * 0.16 : 15),
      ];
      const end = Math.min(1, u * 2.7),
        start = Math.max(0, 2 * u - 0.7);
      if (start <= end) {
        ctx.beginPath();
        for (let i = 0; i < 20; i++)
          ctx.lineTo(...pos(start + ((end - start) * i) / 19));
        ctx.lineWidth = 6;
        ctx.strokeStyle = p.color;
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "white";
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  if (particles.length) requestAnimationFrame(draw);
  else started = false;
}
export function configure(s, active) {
  const music = $("#theme");
  volume = active && !s.mute ? s.effects : 0;
  music.volume = s.music * 0.59;
  if (active && !s.mute && s.music) {
    if (music.paused) music.play().catch(() => {});
  } else music.pause();
  if (active && volume) {
    try {
      ac ??= new AudioContext();
      if (ac.state === "suspended") ac.resume();
    } catch {}
  }
}
export function play(type, n = 0) {
  if (!ac || !volume) return;
  const seq =
    type === "hit"
      ? [310 + Math.random() * 55]
      : type === "note"
        ? [[440, 554, 659][n]]
        : type === "buy"
          ? [587, 880]
          : [659, 880, 1109];
  seq.forEach((f, i) => {
    const t = ac.currentTime + i * 0.06,
      o = ac.createOscillator(),
      v = ac.createGain();
    o.type = type === "hit" ? "triangle" : "sine";
    o.frequency.setValueAtTime(f, t);
    if (type === "hit") o.frequency.exponentialRampToValueAtTime(90, t + 0.08);
    v.gain.setValueAtTime(0.001, t);
    v.gain.exponentialRampToValueAtTime(volume * 0.14, t + 0.006);
    v.gain.exponentialRampToValueAtTime(
      0.0001,
      t + (type === "hit" ? 0.12 : 0.35),
    );
    o.connect(v);
    v.connect(ac.destination);
    o.start(t);
    o.stop(t + 0.4);
  });
}
