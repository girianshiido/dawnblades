import {atlasInfo,motion,camera,poseRegistration} from "./battle-art.js";
import {realms} from "./bestiary.js";
import {makeAtlasPrefetch} from "./monster-art.js";
import {makeLandscapeLoader,makeLandscapeSwitch} from "./backdrop.js";
const $ = (q) => document.querySelector(q);
const canvas = $("#effects"),
  ctx = canvas.getContext("2d"),
  actors = [...document.querySelectorAll(".party-actor")],
  foe = $("#foe"),
  mob = $("#mob"),
  monsterFrame = $("#mob .monster-frame");
const colors = ["#ff983d", "#42edff", "#b68aff", "#ffdf58"];
let w,
  h,
  dpr,
  particles = [],
  started = false,
  ac,
  volume = 0,
  attacks = [null,null,null],
  calm = false;
const sheets = colors.slice(0, 3).map((_, i) => {
  const img = new Image();
  img.src = "art/action" + i + ".webp";
  return img;
});
const tau = Math.PI * 2;
const bound = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => 1 - (1 - bound(t)) ** 3;
const scene = $("#scene"), ground=$("#ground"), sky=$("#sky");
const partyNames=["Kael","Mira","Syl"];
let backdrop=0, unit=0, partySignature="", recruited=[0], partyLeader=0;
let creature=null, enemyMotion=null, recoilMotion=null, poseTimer=[], recoilTimer, currentFrame=0;
// Two six-species rosters (usually fewer after deduplication) fit in this
// bounded LRU. The active image also remains attached to the battlefield.
const atlases=makeLandscapeLoader({source:id=>"art/anim"+id+".webp",maxEntries:12});
const atlasPrefetch=makeAtlasPrefetch(atlases.preload);
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let activeAtlas=null, targetCreature=null, pendingAtlas=null, atlasGeneration=0, retryAt=0, targetArrival=null;
export function preloadMonsters(region,id){atlasPrefetch.warm(region,id);}
export async function prepareMonster(next) {
  try {await atlases.ready(next.id);return true;}catch{return false;}
}
export const monsterReady=()=>targetCreature===creature;
function relativeRect(el){
  const r=el.getBoundingClientRect(), c=canvas.getBoundingClientRect();
  return {x:r.left-c.left,y:r.top-c.top,left:r.left-c.left,top:r.top-c.top,
    right:r.right-c.left,bottom:r.bottom-c.top,width:r.width,height:r.height};
}
function arrangeParty() {
  const cw=scene.clientWidth;
  if(!cw||!unit)return;
  const step=Math.min(cw*.12,unit*.82), mid=cw*.225;
  recruited.forEach((i,j)=>{
    const a=actors[i], depth=recruited.length===3&&j===1?unit*.035:0;
    a.style.setProperty("--party-x",(mid+(j-(recruited.length-1)/2)*step)+"px");
    a.style.setProperty("--depth",depth+"px");
    a.style.setProperty("--order",String(j===1&&recruited.length===3?1:j+2));
    a.style.setProperty("--idle-offset",(-i*.67)+"s");
  });
}
function layoutBattle(){
  const cw=scene.clientWidth,ch=scene.clientHeight;
  if(!cw||!ch)return;
  const geometry=camera(cw,ch,innerWidth,innerHeight,backdrop);
  unit=geometry.unit;
  scene.style.setProperty("--hud-top",geometry.hudTop+"px");
  scene.style.setProperty("--hud-height",geometry.hudHeight+"px");
  scene.style.setProperty("--combat-unit",unit+"px");
  scene.style.setProperty("--battle-ground",(ch-geometry.ground)+"px");
  arrangeParty();
}
const landscapes=makeLandscapeLoader();
let frontLandscape=null, previousLandscape=null, landscapeFade=null;
function displayLandscape(img,id) {
  // Always keep a fully opaque image behind the incoming layer, even
  // if another region is reached during a fade.
  if(landscapeFade) {
    landscapeFade.cancel();landscapeFade=null;
    previousLandscape?.remove();previousLandscape=null;
  }
  const old=frontLandscape;
  img.className="sky-landscape";
  img.dataset.sky=String(id);
  sky.append(img);
  frontLandscape=img;
  backdrop=id;
  layoutBattle();
  // Reusing a cached element cannot leave an obsolete opacity animation.
  if(old&&old!==img) {
    if(!reduced.matches&&!calm&&typeof img.animate==="function"&&scene.clientWidth) {
      previousLandscape=old;
      const fade=img.animate([{opacity:0},{opacity:1}],{duration:260,easing:"ease-out"});
      landscapeFade=fade;
      fade.onfinish=()=>{
        if(landscapeFade!==fade)return;
        old.remove();previousLandscape=null;landscapeFade=null;
      };
    } else old.remove();
  }
}
const landscapeSwitch=makeLandscapeSwitch({ready:landscapes.ready,display:displayLandscape});
let retryTimer=null, retryId=null, lastPrefetched=null;
export const hasBackdrop=()=>landscapeSwitch.visible!==null;
export function preloadBackdrop(id) {
  // The sky ids are not numerically ordered: use the actual realm itinerary.
  if(lastPrefetched===id)return;
  lastPrefetched=id;
  const index=realms.findIndex(realm=>realm.sky===id);
  if(index<0)return;
  void landscapes.preload(id);
  void landscapes.preload(realms[(index+1)%realms.length].sky);
}
export function setBackdrop(id) {
  if(retryId!==id){clearTimeout(retryTimer);retryTimer=null;retryId=null;}
  const result=landscapeSwitch.show(id);
  preloadBackdrop(id);
  // A transient failure must leave the current image intact. Retry once
  // automatically if the expedition has not moved to another realm.
  result.then(ok=>{
    if(ok||landscapeSwitch.target!==id||retryId===id)return;
    retryId=id;
    retryTimer=setTimeout(()=>{
      if(landscapeSwitch.target===id)void landscapeSwitch.show(id);
    },1800);
  });
  return result;
}
export function setParty(levels, rest, leader){
  partyLeader=leader;
  const sig=levels.map((n,i)=>n?(rest[i]>0?2:1):0).join("")+":"+leader;
  if(sig===partySignature)return;
  partySignature=sig;
  recruited=levels.flatMap((n,i)=>n?[i]:[]);
  actors.forEach((a,i)=>{
    const ko=rest[i]>0, im=a.querySelector("img");
    a.hidden=!levels[i];
    a.classList.toggle("ko",ko);
    a.classList.toggle("leader",leader===i&&!!levels[i]&&!ko);
    a.setAttribute("aria-label",partyNames[i]+(ko?" · KO":leader===i?" · Leader":""));
    if(ko||!levels[i])endAttack(i);
    const src="art/"+(ko?"ko":"h")+i+".webp";
    if(im.getAttribute("src")!==src)im.src=src;
  });
  arrangeParty();
}
function resize() {
  dpr = Math.min(devicePixelRatio, 2);
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  layoutBattle();
  // Resizing should not freeze a casting enemy or remove its telegraph.
  particles=[];
  attacks.forEach((_,i)=>endAttack(i));
}
new ResizeObserver(resize).observe(canvas);
function changePose(frame) {
  currentFrame=frame;
  mob.dataset.pose=frame;
  mob.style.setProperty("--atlas-x",frame%2?"-100%":"0%");
  mob.style.setProperty("--atlas-y",frame>=2?"-100%":"0%");
  const {scale,anchor,shift}=poseRegistration(creature?.id??0,frame);
  mob.style.setProperty("--pose-scale",scale);
  mob.style.setProperty("--pose-anchor",anchor*100+"%");
  mob.style.setProperty("--pose-shift",shift*100+"%");
}
function clearRecoil(){
  clearTimeout(recoilTimer);recoilMotion?.cancel();recoilMotion=null;
}
function clearEnemyMotion() {
  poseTimer.forEach(clearTimeout);poseTimer=[];
  enemyMotion?.cancel();enemyMotion=null;
  clearRecoil();changePose(0);
}
function displayMonster(next,img,delay) {
  clearEnemyMotion();
  creature=next;
  const style=motion[next.id], [aw,ah]=atlasInfo[next.id];
  foe.dataset.motion=next.style;
  foe.dataset.species=next.id;
  foe.dataset.evolution=next.evolution;
  foe.dataset.airborne=String(style.air);
  ground.style.setProperty("--enemy-scale",next.height);
  ground.style.setProperty("--enemy-aspect",aw/ah);
  mob.style.setProperty("--hue",next.hue+"deg");
  mob.style.setProperty("--saturation",next.evolution?1.18:1);
  // A true flying creature has a permanent altitude and a separate floor shadow.
  mob.style.setProperty("--idle-period",style.period+"s");
  mob.style.setProperty("--idle-x",style.dx+"%");
  mob.style.setProperty("--idle-y",style.dy+"%");
  mob.style.setProperty("--idle-tilt",style.tilt+"deg");
  mob.style.setProperty("--idle-sx",style.sx);
  mob.style.setProperty("--idle-sy",style.sy);
  mob.setAttribute("aria-label",next.name);
  if(activeAtlas!==img){
    img.className="monster-atlas";img.dataset.atlas=next.id;
    monsterFrame.replaceChildren(img);activeAtlas=img;
  }
  foe.classList.remove("loading");
  changePose(0);
  if(delay!==null)enter(delay);
}
function requestAtlas() {
  const next=targetCreature,token=atlasGeneration;
  const img=activeAtlas&&creature?.id===next.id?activeAtlas:atlases.peek(next.id);
  if(img){displayMonster(next,img,targetArrival);return;}
  foe.classList.add("loading");
  foe.getAnimations().forEach(a=>a.cancel());
  clearEnemyMotion();
  pendingAtlas=atlases.ready(next.id).then(img=>{
    if(token===atlasGeneration)displayMonster(next,img,targetArrival);
  }).catch(()=>{if(token===atlasGeneration)retryAt=Date.now()+1800;})
    .finally(()=>{if(token===atlasGeneration)pendingAtlas=null;});
}
export function setMonster(next,delay=null) {
  if(targetCreature===next&&pendingAtlas){targetArrival=delay;return;}
  targetCreature=next;targetArrival=delay;atlasGeneration++;retryAt=0;pendingAtlas=null;
  requestAtlas();
}
export function retryMonster() {
  if(!monsterReady()&&!pendingAtlas&&Date.now()>=retryAt)requestAtlas();
}
function endAttack(i){
  attacks[i]=null;
  actors[i].classList.remove("acting");
  actors[i].querySelector("img").style.visibility="";
}
export function cancelMonsterRequest() {
  atlasGeneration++;pendingAtlas=null;targetCreature=creature;targetArrival=null;
  foe.classList.remove("loading");
}
export function resetEffects() {
  particles = [];
  attacks.forEach((_,i)=>endAttack(i));
  clearEnemyMotion();
  foe.getAnimations().forEach((a) => a.cancel());
  actors.forEach(a=>a.getAnimations().forEach(anim=>anim.cancel()));
  ctx.clearRect(0, 0, w, h);
}
function enqueue(p) {
  particles.push(p);
  if (particles.length > 220) particles.splice(0, particles.length - 220);
  if (!started) {
    started = true;
    requestAnimationFrame(draw);
  }
}
function label(text, x, y, t, color, small = false) {
  if (!text) return;
  if (calm)
    particles = particles.filter(
      (p) => p.kind !== "label" || p.small !== small,
    );
  enqueue({
    kind: "label",
    text,
    x,
    y,
    t,
    color,
    small,
    life: small ? 920 : 645,
  });
}
const center = () => {
  const r = relativeRect(mob);
  return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, r };
};
// Hand-drawn key poses, aligned to the actor's planted foot on each sheet.
const feet = [
  [470, 475, 465, 466, 466, 466],
  [480, 480, 480, 460, 460, 460],
  [470, 470, 470, 468, 468, 468],
];
const centerX = [
  [310, 245, 268, 202, 233, 252],
  [250, 248, 255, 207, 187, 235],
  [215, 230, 240, 190, 224, 220],
];
function pose(t) {
  // The actual actor advances; other recruited heroes remain on the field.
  for(let i=0;i<3;i++){
    const attack=attacks[i];
    if(!attack)continue;
    const {start,duration,finisher}=attack, sheet=sheets[i], a=relativeRect(actors[i]);
    const u=(t-start)/duration;
    if(u>=1||!sheet.naturalWidth||actors[i].hidden||actors[i].classList.contains("ko")){endAttack(i);continue;}
    if(u<0)continue;
    actors[i].classList.add("acting");
    actors[i].querySelector("img").style.visibility="hidden";
    const frame=u<.115?0:u<.234?1:u<.35?2:u<.55?3:u<.71?4:5;
    const target=center();
    // Kael rushes into melee, while Mira and Syl step out of formation to cast.
    const near=target.r.left-a.left-a.width*.45;
    const dash=i===0?Math.max(0,near-a.height*.07):Math.min(a.height*.40,Math.max(0,near-a.height*.32));
    const windup=u<.13?-.05*a.height*Math.sin(u/.13*Math.PI):0;
    const run=ease((u-.17)/.23)*(1-ease((u-.63)/.37));
    const jump=i===0?Math.sin(bound((u-.16)/.27)*Math.PI)*a.height*.11:0;
    const size=a.height*[1.22,1.22,1.15][i];
    const anchorX=a.left+a.width/2+run*dash+windup,anchorY=a.bottom;
    const x=anchorX-size*centerX[i][frame]/512,y=anchorY-size*feet[i][frame]/512-jump;
    ctx.save();ctx.globalAlpha=.7-jump/a.height;
    const shadow=ctx.createRadialGradient(anchorX,anchorY,0,anchorX,anchorY,a.width*.42);
    shadow.addColorStop(0,"#17101bbb");shadow.addColorStop(1,"#17101b00");
    ctx.fillStyle=shadow;ctx.beginPath();ctx.ellipse(anchorX,anchorY,a.width*.42,a.height*.041,0,0,tau);ctx.fill();ctx.restore();
    const stamp=dx=>ctx.drawImage(sheet,(frame%3)*512,Math.floor(frame/3)*512,512,512,x+dx,y,size,size);
    if(finisher&&frame>=2&&frame<=4){ctx.save();ctx.globalAlpha=.17;stamp(-a.height*.16);ctx.globalAlpha=.31;stamp(-a.height*.085);ctx.restore();}
    stamp(0);
  }
}
function spark(x, y, t, color, scale = 1) {
  const angle = Math.random() * tau,
    speed = (0.3 + Math.random()) * Math.min(108, w * 0.14) * scale;
  enqueue({
    kind: "spark",
    x,
    y,
    t,
    dx: Math.sin(angle) * speed,
    dy: Math.cos(angle) * speed,
    color,
    life: 290 + Math.random() * 340,
    size: Math.random() * 3 + 1,
  });
}
// The combat clock owns the instant of contact. The pose and projectile lead it.
export function windup(i, finisher, manual, deadline) {
  if (calm||actors[i].hidden||actors[i].classList.contains("ko")) return 0;
  const attack=attacks[i], { x, y } = center(),
    a = relativeRect(actors[i]),
    now = performance.now();
  const color = colors[i],
    active = attack && now - attack.start < attack.duration;
  const duration = manual ? (finisher ? 510 : 375) : 540;
  const canPose =
    !active ||
    (manual && !attack.manual) ||
    (manual && finisher && now - attack.start > 115) ||
    (manual && now - attack.start > attack.duration * 0.62);
  const delay =
    deadline ?? (canPose ? duration * 0.36 + (i === 0 ? 15 : 80) : 70);
  if (canPose && sheets[i].naturalWidth) {
    attacks[i] = {
      i,
      start: now + delay - (duration * 0.36 + (i === 0 ? 15 : 80)),
      duration,
      finisher,
      manual,
    };
  }
  enqueue({ kind: "wind", t: now, life: delay + 10, x, y });
  const sy = a.top + a.height * (i === 0 ? 0.35 : i === 1 ? 0.26 : 0.3),
    sx = a.left + a.width * 0.96;
  if (i !== 0) {
    const arrows = i === 2 && finisher ? 3 : 1;
    const travel = Math.min(delay, canPose ? 110 : 60);
    for (let j = 0; j < arrows; j++)
      enqueue({
        kind: "flight",
        i,
        x,
        y: y + j * 9,
        sx,
        sy,
        t: now + delay - travel + j * 18,
        life: travel * 1.5,
        color,
        finisher,
      });
  }
  return delay;
}
export function strikeFx(i, text, finisher, manual) {
  const { x, y, r } = center(),
    t = performance.now(),
    color = colors[i];
  label(
    text,
    Math.min(w * 0.8, x + (Math.random() - 0.5) * r.width * 0.4),
    y,
    t,
    finisher ? color : "#ffef9a",
  );
  if (calm) return;
  if(!enemyMotion){
    clearRecoil();changePose(3);
    const recoil=motion[creature?.id??0].recoil*r.width;
    recoilMotion=mob.animate([
      {transform:"translateX("+Math.max(3,recoil)+"px)",opacity:.78},
      {transform:"none",opacity:1}
    ],{duration:165,easing:"ease-out"});
    recoilTimer=setTimeout(()=>{if(!enemyMotion){clearRecoil();changePose(0);}},165);
  }else{
    // Do not cancel the visible enemy warning merely because a hero lands a hit.
    foe.animate([{filter:"brightness(1.8)"},{filter:"none"}],{duration:140});
  }
  enqueue({
    kind: "impact",
    x,
    y,
    t,
    i,
    life: finisher ? 385 : 235,
    finisher,
    color,
    size: Math.min(r.width * 0.76, h * 0.18) * (finisher ? 1.32 : 1),
  });
  for (let n = 0; n < (finisher ? 15 : manual ? 7 : 4); n++)
    spark(x, y, t, color, finisher ? 1.35 : 1);
}
const enemyColors = [
  "#60cdff",
  "#ff6f46",
  "#db7aff",
  "#53ffc5",
  "#ff5321",
  "#fed147",
];
export function enemyCast(i, ms) {
  if(calm || !creature) return;
  clearEnemyMotion();
  const {x:sx,y:sy,r}=center(), a=relativeRect(actors[partyLeader]), art=motion[creature.id];
  const target=a.left+a.width*.55;
  const reach=Math.min(r.width*.85,Math.max(8,sx-target-r.width*.31))*art.reach;
  const lift=art.lift*r.height;
  changePose(1);
  // The illustrated limbs/weapon change pose; a separately tuned trajectory
  // supplies the weight, leap, swipe or recoil appropriate to this species.
  const windup="translateX("+Math.min(r.width*.08,14)+"px) rotate("+(-art.slash*.45)+"deg)";
  const contact="translate("+(-reach)+"px,"+(-lift)+"px) rotate("+art.slash+"deg)";
  enemyMotion=mob.animate([
    {transform:"none",offset:0},
    {transform:windup,offset:.48},
    {transform:contact,offset:.96},
    {transform:contact,offset:1}
  ],{duration:Math.max(50,ms),fill:"forwards",easing:"ease-in-out"});
  poseTimer.push(setTimeout(()=>changePose(2),Math.max(0,ms*.68)));
  if(art.ranged)poseTimer.push(setTimeout(()=>{
    // The chosen leader can change during the anticipation.
    const b=relativeRect(actors[partyLeader]),x=b.left+b.width*.55,y=b.top+b.height*.46;
    enqueue({kind:"flight",enemy:true,i:1,x,y,sx,sy,t:performance.now(),
      life:Math.max(70,ms*.42),color:enemyColors[i],finisher:i>=4});
  },ms*.57));
}
export function stopCast() {
  particles=particles.filter(p=>!p.enemy);
  clearEnemyMotion();
}
export function enemyHit(i, { amount, ko, victim }) {
  const actor=actors[victim??partyLeader],a=relativeRect(actor),
    x=a.left+a.width*.55,y=a.top+a.height*.43,t=performance.now();
  const color=enemyColors[i];
  label("−"+amount+" HP"+(ko?" · KO":""),x,y,t, "#ffb0a4");
  if (calm) return;
  poseTimer.forEach(clearTimeout);poseTimer=[];
  const from=getComputedStyle(mob).transform;
  enemyMotion?.cancel();changePose(2);
  enemyMotion=mob.animate([{transform:from},{transform:"none"}],{duration:300,easing:"ease-out"});
  poseTimer.push(setTimeout(()=>changePose(0),100),setTimeout(()=>{clearEnemyMotion()},300));
  endAttack(victim??partyLeader);
  const push=i===4?-.15:-.08;
  actor.animate([
    {transform:"none"},
    {transform:"translateX("+push*a.width+"px) rotate(-5deg)",filter:"brightness(1.7)",offset:.18},
    {transform:"none"}
  ],{duration:350,easing:"ease-out"});
  enqueue({kind:"impact",x,y,t,i:1,life:300,finisher:false,color,size:a.height*(i===4?.56:.35)});
  for(let n=0;n<12;n++)spark(x,y,t,color);
}
function star(radius) {
  ctx.beginPath();
  ctx.moveTo(0, -radius * 1.35);
  ctx.lineTo(radius * 0.28, -radius * 0.28);
  ctx.lineTo(radius, 0);
  ctx.lineTo(radius * 0.28, radius * 0.28);
  ctx.lineTo(0, radius * 1.35);
  ctx.lineTo(-radius * 0.28, radius * 0.28);
  ctx.lineTo(-radius, 0);
  ctx.lineTo(-radius * 0.28, -radius * 0.28);
  ctx.closePath();
  ctx.fill();
}
// Capture the outgoing spirit before its element is reused. Each column has
// a different dissolve boundary. Only opaque portions of the art emit shards.
export function vanish(text, delay = 0, boss = false) {
  const origin = center(), t = performance.now() + delay;
  label(text, origin.x - origin.r.width * 0.33, origin.y - origin.r.height * 0.27, t + 65, "#ffec92", true);
  if (calm || !creature || !monsterReady()) return;
  const atlas=activeAtlas;
  if(!atlas?.complete||!atlas.naturalWidth)return;
  changePose(3);
  // Capture the same enlarged, foot-anchored cell that the player sees.
  const r=relativeRect(monsterFrame),x=r.left+r.width/2,y=r.top+r.height/2;
  const tex = document.createElement("canvas"),
    size = Math.max(1, Math.min(480, Math.round(r.width * dpr)));
  tex.width = size;
  tex.height = Math.max(1, Math.round((size * r.height) / r.width));
  const c = tex.getContext("2d", { willReadFrequently: true });
  if(creature?.hue)c.filter="hue-rotate("+creature.hue+"deg) saturate(1.18)";
  const cellW=atlas.naturalWidth/2,cellH=atlas.naturalHeight/2;
  c.drawImage(atlas,cellW,cellH,cellW,cellH,0,0,size,tex.height);
  const data = c.getImageData(0, 0, size, tex.height).data;
  const life = boss ? 610 : 455;
  const seeds = Array.from(
    { length: 48 },
    (_, j) => 0.09 * Math.sin(j * 0.37) + 0.15 * Math.random(),
  );
  enqueue({
    kind: "vanish",
    t: t - delay,
    delay,
    life: life + delay,
    x,
    y,
    r,
    tex,
    seeds,
  });
  const dest = relativeRect($("#wallet .sun"));
  for (let n = 0; n < (boss ? 160 : 96); n++) {
    const u = Math.random(),
      v = Math.random();
    if (
      data[4 * (Math.floor(u * size) + Math.floor(v * tex.height) * size) + 3] <
      90
    )
      continue;
    const start = t + life * (0.17 + 0.54 * (1 - v));
    const px = r.left + r.width * u,
      py = r.top + r.height * v;
    if (n % 7 === 0)
      enqueue({
        kind: "loot",
        x: px,
        y: py,
        t: start,
        life: 610 + 220 * Math.random(),
        color: "#ffda58",
        dx: dest.left + dest.width * 0.5 - px,
        dy: dest.top + dest.height * 0.5 - py,
        bend: (Math.random() - 0.5) * w * 0.36,
      });
    else
      enqueue({
        kind: "shard",
        x: px,
        y: py,
        t: start,
        life: 400 + 450 * Math.random(),
        dx: (u - 0.5) * r.width * 0.95,
        dy: -r.height * (0.26 + Math.random() * 0.88),
        size: 2 + Math.random() * 6,
        color: ["#fffcd0", "#fff", "#ffd658", "#78fcff"][n % 4],
      });
  }
}
export function enter(delay) {
  if (calm) return;
  foe.getAnimations().forEach((a) => a.cancel());
  foe.animate(
    [
      { opacity: 0, translate: "-36% -9%" },
      { opacity: 1, translate: "-50% 0" },
    ],
    {
      duration: 285,
      delay: delay + 320,
      fill: "backwards",
      easing: "ease-out",
    },
  );
}
function dissolve(p, u) {
  const a = bound((u * p.life - p.delay) / (p.life - p.delay));
  const { tex, r } = p;
  const dx = r.width / 48,
    sw = tex.width / 48;
  if (a < 0.14) {
    ctx.drawImage(tex, -r.width / 2, -r.height / 2, r.width, r.height);
    return;
  }
  ctx.translate(Math.sin(a * Math.PI) * r.width * 0.048, -a * r.height * 0.085);
  ctx.filter = "brightness(" + (1 + 2.9 * Math.sin(a * Math.PI)) + ")";
  // Draw the sprite once through an irregular mask instead of filtering each strip.
  ctx.beginPath();
  ctx.moveTo(-r.width / 2, -r.height / 2);
  ctx.lineTo(r.width / 2, -r.height / 2);
  for (let j = 47; j >= 0; j--) {
    const f = bound(1.27 - a * 1.6 + p.seeds[j]);
    ctx.lineTo((j + 1) * dx - r.width / 2, (f - 0.5) * r.height);
    ctx.lineTo(j * dx - r.width / 2, (f - 0.5) * r.height);
  }
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(tex, -r.width / 2, -r.height / 2, r.width, r.height);
}
function impact(p, u) {
  const r = p.size;
  ctx.globalAlpha = 1 - u * u;
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.22, p.color + "cc");
  g.addColorStop(1, p.color + "00");
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.strokeStyle = p.color;
  ctx.lineWidth = (1 - u) * 5;
  ctx.beginPath();
  ctx.arc(0, 0, r * ease(u), 0, tau);
  ctx.stroke();
  ctx.fillStyle = "white";
  ctx.rotate(-0.78);
  if (p.i === 0) {
    ctx.scale(ease(u * 4), 1);
    ctx.translate(0, r * (u - 0.5) * 0.24);
    for (let k = 0; k < (p.finisher ? 2 : 1); k++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(-r * 1.52, 0);
      ctx.quadraticCurveTo(0, r * 0.5, r * 1.52, -r * 0.25);
      ctx.quadraticCurveTo(0, r * 0.12, -r * 1.52, 0);
      ctx.fill();
    }
  } else {
    ctx.rotate(3 * u);
    star(r * (1 - u) * 0.73);
    if (p.i === 1)
      for (let k = 0; k < 8; k++) {
        ctx.rotate(tau / 8);
        ctx.fillRect(-1.5, r * ease(u) * 0.6, 3, r * 0.44);
      }
  }
}
function draw(t) {
  ctx.clearRect(0, 0, w, h);
  particles = particles.filter((p) => t - p.t < p.life);
  pose(t);
  for (const p of particles) {
    const u = (t - p.t) / p.life;
    if (u < 0 || p.kind === "wind") continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.color;
    if (p.kind === "vanish") dissolve(p, u);
    else if (p.kind === "impact") impact(p, u);
    else if (p.kind === "label") {
      const size = Math.max(18, Math.min(35, w * 0.029)) * (p.small ? 0.79 : 1);
      ctx.font = size + "px Nunito";
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.globalAlpha = bound((1 - u) * 3);
      ctx.translate(
        0,
        calm ? -30 : -Math.min(85, h * 0.17) * ease(u * 0.85) - 7,
      );
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#211737";
      ctx.strokeText(p.text, 0, 0, Math.min(w * 0.38, 320));
      ctx.fillText(p.text, 0, 0, Math.min(w * 0.38, 320));
    } else if (p.kind === "flight") {
      const pos = (v) => [
        (p.sx - p.x) * (1 - v),
        (p.sy - p.y) * (1 - v) -
          Math.sin(v * Math.PI) * (p.i === 1 ? h * 0.12 : 0),
      ];
      const end = bound(u * 1.5),
        start = bound(u * 1.5 - 0.5);
      ctx.beginPath();
      for (let j = 0; j < 13; j++)
        ctx.lineTo(...pos(start + ((end - start) * j) / 12));
      ctx.lineWidth = p.finisher ? 10 : 6;
      ctx.strokeStyle = p.color;
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "white";
      ctx.stroke();
      ctx.translate(...pos(end));
      ctx.fillStyle = "#fff";
      ctx.shadowBlur = 10;
      ctx.shadowColor = p.color;
      if (p.i === 1) star(14);
      else {
        ctx.beginPath();
        ctx.moveTo(7, 0);
        ctx.lineTo(-8, -5);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-8, 5);
        ctx.fill();
      }
    } else if (p.kind === "loot") {
      ctx.translate(
        p.dx * u * u + p.bend * Math.sin(Math.PI * u),
        p.dy * u - h * 0.12 * Math.sin(Math.PI * u),
      );
      ctx.shadowColor = "#ffba24";
      ctx.shadowBlur = 8;
      star(8 - 3 * u);
      ctx.fillStyle = "#fff";
      star(4);
    } else {
      ctx.globalAlpha = bound(2 * (1 - u));
      ctx.translate(p.dx * u, p.dy * u + (p.kind === "spark" ? 45 * u * u : 0));
      ctx.rotate(u * 5);
      if (p.kind === "shard") {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        star(p.size * (1 - u * 0.6));
      } else ctx.fillRect(-1.3, -p.size, 2.6, p.size * 2);
    }
    ctx.restore();
  }
  if (particles.length || attacks.some(Boolean)) requestAnimationFrame(draw);
  else started = false;
}
// Original generated recordings. Audio never enters combat calculations.
const music=$("#theme"), tracks={title:"title",journey:"journey",battle:"battle",rebirth:"rebirth"};
const cues=["sword","star","claw","parry","vanish","coin","surge","roar"];
const buffers=new Map(), pendingAudio=new Map(), voices=new Set();
let audioEnabled=false,musicLevel=0,wanted="title",current="title",trackTimer,fadeTimer;
let lastCue=0;
function playMusic(){
  if(audioEnabled&&musicLevel>0&&music.paused)music.play().catch(()=>{});
}
function musicVol(v){music.volume=Math.max(0,Math.min(1,v));}
function transition(track){
  clearInterval(fadeTimer);
  if(current===track){musicVol(musicLevel);playMusic();return;}
  if(!audioEnabled||!musicLevel){
    current=track;music.src="audio/"+tracks[track]+".mp3";musicVol(musicLevel);return;
  }
  const startLevel=music.volume;
  let step=0;
  fadeTimer=setInterval(()=>{
    if(++step<6){musicVol(startLevel*(1-step/6));return;}
    clearInterval(fadeTimer);current=track;music.src="audio/"+tracks[track]+".mp3";musicVol(0);
    playMusic();let enter=0;
    fadeTimer=setInterval(()=>{musicVol(musicLevel*Math.min(1,++enter/8));if(enter>=8)clearInterval(fadeTimer);},40);
  },40);
}
export function setMusicScene(track){
  if(!tracks[track]||wanted===track)return;
  wanted=track;clearTimeout(trackTimer);
  // Very short boss encounters should not cause musical stuttering.
  trackTimer=setTimeout(()=>transition(wanted),track==="battle"?1600:track==="journey"?500:0);
}
function getBuffer(name){
  if(buffers.has(name))return Promise.resolve(buffers.get(name));
  if(!ac)return Promise.resolve(null);
  if(!pendingAudio.has(name)){
    const ctx=ac;
    pendingAudio.set(name,fetch("audio/"+name+".mp3").then(r=>{
      if(!r.ok)throw Error("Missing audio");return r.arrayBuffer();
    }).then(b=>ctx.decodeAudioData(b)).then(b=>{buffers.set(name,b);return b;})
      .catch(()=>null).finally(()=>pendingAudio.delete(name)));
  }
  return pendingAudio.get(name);
}
export function configure(s,active){
  calm=s.calm||reduced.matches;
  if(calm||!active)resetEffects();
  audioEnabled=active&&!s.mute;
  musicLevel=audioEnabled?s.music*.80:0;
  volume=audioEnabled?s.effects:0;
  musicVol(musicLevel);
  if(audioEnabled&&musicLevel)playMusic();
  else music.pause();
  if(!volume)for(const voice of voices){try{voice.stop();}catch{}}
  if(active&&volume){
    try{
      ac??=new AudioContext();
      if(ac.state==="suspended")ac.resume().catch(()=>{});
      cues.forEach(getBuffer);
    }catch{}
  }
}
export function play(type,n=0){
  if(!ac||!volume||ac.state!=="running")return;
  const name=type==="hit"?(n===0?"sword":"star"):
    type==="enemy"?(n===5?"roar":"claw"):
    type==="parry"?"parry":type==="loot"?"vanish":
    type==="overdrive"?"surge":"coin";
  const now=ac.currentTime;
  // A fast clicker can create hundreds of overlapping sounds. Bound the load
  // and avoid a permanent wash of repeated sword swings.
  if((type==="hit"||type==="note")&&now-lastCue<.075)return;
  if(type==="hit"||type==="note")lastCue=now;
  const buf=buffers.get(name);if(!buf){getBuffer(name);return;}
  if(voices.size>=6){
    if(type==="hit"||type==="note")return;
    try{voices.values().next().value.stop();}catch{}
  }
  const source=ac.createBufferSource(), gain=ac.createGain();
  source.buffer=buf;
  source.playbackRate.value=(type==="hit"&&n===1?.79:1)*(0.94+Math.random()*.12);
  gain.gain.value=volume*(type==="hit"?.36:type==="enemy"?.60:type==="note"?.26:.55);
  // Mira uses the generated arcane impact with a rounded water-like timbre.
  if(type==="hit"&&n===1){
    const filter=ac.createBiquadFilter();filter.type="lowpass";filter.frequency.value=1850;
    source.connect(filter);filter.connect(gain);
  }else source.connect(gain);
  gain.connect(ac.destination);voices.add(source);
  source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();};
  source.start();
}
