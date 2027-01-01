import {atlasInfo,motion,camera,poseRegistration} from "./battle-art.js";
import {realms} from "./bestiary.js";
import {bossAtlasInfo,detailedBoss,bossAtlasSource,atlasGrid} from "./boss-art.js";
import {heroFrame,heroTrajectory} from "./combat-presentation.js";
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
// A reusable, single-cell canvas blends the outgoing monster pose without
// duplicating image downloads or stretching its registered dimensions.
const poseGhost=document.createElement("canvas");
poseGhost.className="pose-ghost";poseGhost.hidden=true;poseGhost.setAttribute("aria-hidden","true");
mob.append(poseGhost);
const ghostCtx=poseGhost.getContext("2d");
let poseFade=null,frameFade=null;
const bound = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => 1 - (1 - bound(t)) ** 3;
const scene = $("#scene"), ground=$("#ground"), sky=$("#sky");
const partyNames=["Kael","Mira","Syl"];
let backdrop=0, unit=0, battleGeometry=null, partySignature="", recruited=[0], partyLeader=0;
let creature=null, enemyMotion=null, recoilMotion=null, poseTimer=[], recoilTimer, currentFrame=0;
// Two six-species rosters (usually fewer after deduplication) fit in this
// bounded LRU. The active image also remains attached to the battlefield.
const atlases=makeLandscapeLoader({source:bossAtlasSource,maxEntries:12});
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
  unit=geometry.unit;battleGeometry=geometry;
  scene.style.setProperty("--hud-top",geometry.hudTop+"px");
  scene.style.setProperty("--hud-height",geometry.hudHeight+"px");
  scene.style.setProperty("--combat-unit",unit+"px");
  scene.style.setProperty("--battle-ground",(ch-geometry.ground)+"px");
  arrangeParty();
  sizeCreature();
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
function stopPoseBlend(){
  poseFade?.cancel();frameFade?.cancel();poseFade=frameFade=null;
  poseGhost.hidden=true;
}
function changePose(frame,blend=true) {
  const previous=currentFrame;
  if(frame!==previous){
    stopPoseBlend();
    if(blend&&!calm&&!reduced.matches&&activeAtlas?.naturalWidth&&creature){
      const [cols,rows]=atlasGrid(creature.id),cw=activeAtlas.naturalWidth/cols,ch=activeAtlas.naturalHeight/rows;
      if(poseGhost.width!==cw)poseGhost.width=cw;
      if(poseGhost.height!==ch)poseGhost.height=ch;
      ghostCtx.clearRect(0,0,cw,ch);
      ghostCtx.drawImage(activeAtlas,(previous%cols)*cw,Math.floor(previous/cols)*ch,cw,ch,0,0,cw,ch);
      const old=bossRegistration(creature.id,previous);
      poseGhost.style.transformOrigin=old.anchor*100+"% 99%";
      poseGhost.style.transform="translateX("+old.shift*100+"%) scale("+old.scale+")";
      poseGhost.hidden=false;
      const duration=detailedBoss(creature.id)?(frame===2?85:frame===3?75:150):(frame===2?65:frame===3?55:105);
      const fade=poseGhost.animate([{opacity:.95},{opacity:0}],{duration,easing:"ease-out"});
      poseFade=fade;
      frameFade=monsterFrame.animate([{opacity:.5},{opacity:1}],{duration,easing:"ease-out"});
      fade.onfinish=()=>{if(poseFade===fade){poseGhost.hidden=true;poseFade=null;}};
    }
  }
  currentFrame=frame;
  mob.dataset.pose=frame;
  const id=creature?.id??0,[cols,rows]=atlasGrid(id);
  mob.style.setProperty("--atlas-cols",cols*100+"%");
  mob.style.setProperty("--atlas-rows",rows*100+"%");
  mob.style.setProperty("--atlas-x",-(frame%cols)*100+"%");
  mob.style.setProperty("--atlas-y",-Math.floor(frame/cols)*100+"%");
  const {scale,anchor,shift}=bossRegistration(id,frame);
  mob.style.setProperty("--pose-scale",scale);
  mob.style.setProperty("--pose-anchor",anchor*100+"%");
  mob.style.setProperty("--pose-shift",shift*100+"%");
}
function clearRecoil(){
  clearTimeout(recoilTimer);recoilMotion?.cancel();recoilMotion=null;
}
function clearEnemyMotion(blend=true) {
  poseTimer.forEach(clearTimeout);poseTimer=[];
  enemyMotion?.cancel();enemyMotion=null;
  clearRecoil();changePose(0,blend);
  if(!blend)stopPoseBlend();
}
function bossRegistration(id,frame){
  return detailedBoss(id)?{scale:1,anchor:.5,shift:0}:poseRegistration(id,frame);
}
function sizeCreature(){
  if(!creature||!battleGeometry||!unit)return;
  const [aw,ah]=bossAtlasInfo[creature.id]??atlasInfo[creature.id];
  const aspect=aw/ah,air=motion[creature.id].air;
  const {ground:floor,hudTop,hudHeight}=battleGeometry;
  const room=Math.max(16,floor-hudTop-hudHeight-8-(air?unit*.17:0));
  const size=detailedBoss(creature.id)?
    Math.min(creature.height*1.22,room/unit,scene.clientWidth*.56/(unit*aspect)):creature.height;
  ground.style.setProperty("--enemy-scale",size);
  ground.style.setProperty("--enemy-aspect",aspect);
}
function displayMonster(next,img,delay) {
  clearEnemyMotion(false);
  creature=next;
  const style=motion[next.id];
  foe.dataset.motion=next.style;
  foe.dataset.species=next.id;
  foe.dataset.evolution=next.evolution;
  foe.dataset.detailed=String(detailedBoss(next.id));
  foe.dataset.airborne=String(style.air);
  sizeCreature();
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
  changePose(0,false);
  if(delay!==null)enter(delay,foe.classList.contains("boss"));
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
// Alternate original breathing poses while the boss is at rest.
setInterval(()=>{
  if(!creature||!detailedBoss(creature.id)||!monsterReady()||calm||reduced.matches||
    document.hidden||document.querySelector("main").hidden||document.querySelector("dialog")?.open||
    enemyMotion||recoilMotion||(currentFrame!==0&&currentFrame!==4))return;
  changePose(currentFrame===4?0:4);
},1150);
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
  clearEnemyMotion(false);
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
  // Only the latest two hit numbers per side; rapid tap spam stays legible.
  const side=x<w*.5?0:1;
  const labels=particles.filter(p=>p.kind==="label"&&p.side===side&&p.small===small);
  if(labels.length>=(calm?1:2))particles=particles.filter(p=>p!==labels[0]);
  enqueue({
    kind: "label",
    text,
    x,
    y,
    t,
    color,
    small,side,
    life: small ? 720 : 520,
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
  for(let i=0;i<3;i++){
    const attack=attacks[i];
    if(!attack)continue;
    const {start,duration,finisher,a,dash}=attack,sheet=sheets[i];
    const u=(t-start)/duration,actor=actors[i],idle=actor.querySelector("img");
    if(u>=1||!sheet.naturalWidth||actor.hidden||actor.classList.contains("ko")){endAttack(i);continue;}
    if(u<0)continue;
    if(!actor.classList.contains("acting")){
      actor.classList.add("acting");idle.style.visibility="hidden";
    }
    const {from,to,mix}=heroFrame(u),path=heroTrajectory(i,u);
    const jump=path.lift*a.height,size=a.height*[1.22,1.22,1.15][i];
    const anchorX=a.left+a.width/2+path.x*dash,anchorY=a.bottom;
    // The shadow follows the actual feet, including the return to formation.
    ctx.save();ctx.globalAlpha=.72-jump/a.height;
    const shadow=ctx.createRadialGradient(anchorX,anchorY,0,anchorX,anchorY,a.width*.42);
    shadow.addColorStop(0,"#17101bbb");shadow.addColorStop(1,"#17101b00");
    ctx.fillStyle=shadow;ctx.beginPath();ctx.ellipse(anchorX,anchorY,a.width*.42,a.height*.041,0,0,tau);ctx.fill();ctx.restore();
    const stamp=(frame,dx=0,alpha=1)=>{
      if(alpha<=.005)return;
      ctx.save();ctx.globalAlpha=alpha;
      if(frame===-1){
        if(idle.naturalWidth)ctx.drawImage(idle,anchorX-a.width*.5+dx,anchorY-a.height-jump,a.width,a.height);
      }else{
        const x=anchorX-size*centerX[i][frame]/512+dx,y=anchorY-size*feet[i][frame]/512-jump;
        ctx.drawImage(sheet,(frame%3)*512,Math.floor(frame/3)*512,512,512,x,y,size,size);
      }
      ctx.restore();
    };
    // Two faint afterimages only on the rapid outward movement, never idle.
    if(i===0&&u>.20&&u<.52){
      const trail=Math.sin(Math.PI*(u-.20)/.32);
      stamp(to,-a.height*.20,.10*trail*(finisher?1.6:1));
      stamp(to,-a.height*.10,.19*trail*(finisher?1.6:1));
    }
    stamp(from,0,1-mix);stamp(to,0,mix);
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
  const duration = manual ? (finisher ? 570 : 460) : 590;
  // Rapid input may add real contacts, but must not repeatedly restart a
  // half-finished animation (the primary source of visual twitching).
  const canPose = !active;
  if(active&&finisher)attack.finisher=true;
  const delay =
    deadline ?? (canPose ? duration * 0.36 + (i === 0 ? 15 : 80) : 70);
  if (canPose && sheets[i].naturalWidth) {
    attacks[i] = {
      i,
      start: now + delay - (duration * 0.36 + (i === 0 ? 15 : 80)),
      duration,
      finisher,
      manual,
      a,
      dash:i===0?Math.max(0,center().r.left-a.left-a.width*.48-a.height*.10):
        Math.min(a.height*(i===1?.37:.25),Math.max(0,center().r.left-a.left-a.width*.32)),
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
    const from=getComputedStyle(mob).transform;
    clearRecoil();changePose(3);
    const recoil=motion[creature?.id??0].recoil*r.width;
    recoilMotion=mob.animate([
      {transform:from,offset:0},
      {transform:"translateX("+Math.max(3,recoil)+"px) scale(.99,.97)",offset:.22,easing:"cubic-bezier(.16,1,.3,1)"},
      {transform:"none",offset:1}
    ],{duration:230,easing:"ease-out"});
    recoilTimer=setTimeout(()=>{if(!enemyMotion){clearRecoil();changePose(0);}},230);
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
  for (let n = 0; n < (finisher ? 12 : manual ? 5 : 3); n++)
    spark(x, y, t, color, finisher ? 1.35 : 1);
}
// Each spell has a different visual language. The charging seal is tied
// to the actual active-time cast; the impact is emitted only when it lands.
const spellColors=["#ff9850","#ffda83","#70f7ab","#73eaff","#d79bff","#b5a2ff","#f27bff"];
export function magicCastFx(id,duration){
  const hero=Math.floor(id/2),actor=actors[hero];
  if(calm||!actor||actor.hidden||actor.classList.contains("ko"))return;
  const r=relativeRect(actor),x=r.left+r.width*.5,y=r.top+r.height*.66,t=performance.now();
  enqueue({kind:"magiccast",id,x,y,t,life:Math.max(90,duration*1000),color:spellColors[id],size:Math.max(20,r.height*.42)});
  actor.querySelector("img").animate([{filter:"brightness(1)"},{filter:"brightness(1.7) drop-shadow(0 0 7px "+spellColors[id]+")",offset:.65},{filter:"brightness(1)"}],{duration:Math.max(120,duration*1000),easing:"ease-in-out"});
}
function spellBloom(id,x,y,size,life=720,enemy=false){
  const t=performance.now(),color=spellColors[id];
  enqueue({kind:"magic",id,x,y,size:Math.max(14,size),t,life,color,enemy});
  for(let n=0;n<9;n++)spark(x,y,t,color,1.15);
}
export function magicImpactFx(hit){
  if(hit.fizzle)return;
  const id=hit.id;
  if(id===0||id===4){
    const c=center();
    // Ordinary contact/recoil remains visible, followed by the unique burst.
    strikeFx(hit.hero,hit.damageText||"−"+hit.dealt,true,true);
    if(!calm)spellBloom(id,c.x,c.y,Math.max(24,Math.min(c.r.width*.8,c.r.height*.85)),780);
  }else if(!calm){
    for(const i of hit.targets){
      const a=relativeRect(actors[i]);
      spellBloom(id,a.left+a.width*.55,a.top+a.height*.55,a.height*.52,850);
    }
  }
}
function drawMagic(p,u){
  const a=p.size,fade=p.kind==="magiccast"?Math.sin(Math.PI*Math.min(.97,u))*.8+.15:(1-u)**.9;
  ctx.globalAlpha=fade;ctx.globalCompositeOperation="lighter";
  ctx.strokeStyle=p.color;ctx.fillStyle=p.color;ctx.lineWidth=Math.max(1,a*.032);
  const glow=ctx.createRadialGradient(0,0,0,0,0,a*1.12);
  glow.addColorStop(0,p.color+"95");glow.addColorStop(.42,p.color+"44");glow.addColorStop(1,p.color+"00");
  ctx.fillStyle=glow;ctx.fillRect(-a*1.2,-a*1.2,a*2.4,a*2.4);
  const ring=(r,flat=1)=>{ctx.beginPath();ctx.ellipse(0,0,r,r*flat,0,0,tau);ctx.stroke();};
  const rays=(n,r,inner)=>{for(let k=0;k<n;k++){ctx.save();ctx.rotate(k*tau/n+u*.7);ctx.beginPath();ctx.moveTo(inner,0);ctx.lineTo(r,0);ctx.stroke();ctx.restore();}};
  if(p.kind==="magiccast"){
    ctx.rotate(u*tau*.42);let r=a*(.60+.30*u);ring(r,.75);ring(r*.79,.75);rays(8,r*1.1,r*.87);ctx.fillStyle="#fff";star(a*.12);
  }else if(p.id===0){
    // Expanding flame blade with two curved, tapered trails.
    ctx.rotate(-.8+u*.45);
    for(let k=0;k<2;k++){const r=a*(.5+.65*ease(u));ctx.beginPath();ctx.moveTo(-r*.96,r*.25);ctx.quadraticCurveTo(-r*.2,-r*.78,r,r*-.32);ctx.quadraticCurveTo(-r*.05,-r*.36,-r*.96,r*.25);ctx.closePath();ctx.fillStyle=k?"#fff1c1":p.color;ctx.fill();ctx.scale(.72,.72);ctx.rotate(.55);}
  }else if(p.id===1){
    const r=a*(.65+.32*ease(u));ring(r);ring(r*.86);
    ctx.beginPath();for(let k=0;k<=6;k++){let q=k*tau/6-Math.PI/2;ctx.lineTo(Math.cos(q)*r,Math.sin(q)*r);}ctx.stroke();ctx.fillStyle="#fff2b0";star(r*.23);
  }else if(p.id===2||p.id===3){
    let r=a*(.65+.4*ease(u));
    ctx.lineWidth=Math.max(1,a*.04);ctx.save();ctx.translate(0,a*.48);ring(r,.26);ring(r*.75,.25);ctx.restore();
    for(let k=0;k<6;k++){const q=k*tau/6+u*3;ctx.save();ctx.translate(Math.cos(q)*r*.62,Math.sin(q)*r*.31-a*u*.75);ctx.fillStyle=p.color;
      if(p.id===2){ctx.fillRect(-a*.065,-a*.19,a*.13,a*.38);ctx.fillRect(-a*.19,-a*.065,a*.38,a*.13);}
      else{ctx.beginPath();ctx.moveTo(0,-a*.18);ctx.quadraticCurveTo(a*.24,a*.12,0,a*.16);ctx.quadraticCurveTo(-a*.24,a*.12,0,-a*.18);ctx.fill();}
      ctx.restore();}
  }else if(p.id===4||p.id===6){
    const r=a*(.28+ease(u)*1.05);ring(r);ring(r*.68);rays(p.id===6?12:8,r*1.24,r*.72);
    ctx.rotate(u*1.2);ctx.fillStyle="#fff";star(a*.32*(1-u)+a*.06);
  }else{
    ctx.rotate(u*.8);const r=a*(.58+.42*ease(u));ring(r,.7);rays(6,r,r*.44);
    for(let k=0;k<3;k++){ctx.rotate(tau/3);ctx.beginPath();ctx.moveTo(-r*.3,-r*.55);ctx.lineTo(r*.17,-r*.2);ctx.lineTo(-r*.05,0);ctx.lineTo(r*.35,r*.45);ctx.stroke();}
  }
}
const enemyColors = [
  "#60cdff",
  "#ff6f46",
  "#db7aff",
  "#53ffc5",
  "#ff5321",
  "#fed147",
];
export function enemyCast(i, ms, area=false) {
  if(calm || !creature) return;
  const from=getComputedStyle(mob).transform;
  clearEnemyMotion(false);
  const {x:sx,y:sy,r}=center(), a=relativeRect(actors[partyLeader]), art=motion[creature.id];
  const target=a.left+a.width*.55;
  if(area){
    changePose(1);
    enemyMotion=mob.animate([{transform:from},{transform:"scale(1.035) translateY(-2%)",offset:.75},{transform:"scale(1.045)"}],{duration:Math.max(50,ms),fill:"forwards"});
    enqueue({kind:"magiccast",id:6,x:sx,y:sy,t:performance.now(),life:Math.max(50,ms),color:spellColors[6],size:Math.max(22,r.height*.55),enemy:true});
    for(const actor of actors)if(!actor.hidden&&!actor.classList.contains("ko")){
      const a=relativeRect(actor);
      enqueue({kind:"magiccast",id:6,x:a.left+a.width*.5,y:a.bottom-a.height*.12,t:performance.now(),life:Math.max(50,ms),color:spellColors[6],size:a.height*.45,enemy:true});
    }
    poseTimer.push(setTimeout(()=>changePose(2),Math.max(0,ms*.79)));
    return;
  }
  const reach=Math.min(r.width*.85,Math.max(8,sx-target-r.width*.31))*art.reach;
  const lift=art.lift*r.height;
  changePose(1);
  // The illustrated limbs/weapon change pose; a separately tuned trajectory
  // supplies the weight, leap, swipe or recoil appropriate to this species.
  const windup="translateX("+Math.min(r.width*.08,14)+"px) rotate("+(-art.slash*.40)+"deg) scale(1.015,.975)";
  const advance="translate("+(-reach*.45)+"px,"+(-lift*.78)+"px) rotate("+art.slash*.45+"deg)";
  const contact="translate("+(-reach)+"px,"+(-lift)+"px) rotate("+art.slash+"deg)";
  enemyMotion=mob.animate([
    {transform:from,offset:0,easing:"cubic-bezier(.22,.61,.36,1)"},
    {transform:windup,offset:.52,easing:"cubic-bezier(.65,0,.8,.5)"},
    {transform:advance,offset:.76,easing:"cubic-bezier(.15,.83,.3,1)"},
    {transform:contact,offset:.98},
    {transform:contact,offset:1}
  ],{duration:Math.max(50,ms),fill:"forwards"});
  poseTimer.push(setTimeout(()=>changePose(2),Math.max(0,ms*.66)));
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
export function enemyHit(i, blow) {
  const hits=blow.area?blow.hits:[blow],t=performance.now(),color=blow.area?spellColors[6]:enemyColors[i];
  for(const hit of hits){
    const actor=actors[hit.victim??partyLeader],a=relativeRect(actor);
    label("−"+hit.amount,a.left+a.width*.55,a.top+a.height*.43,t,"#ffb0a4");
  }
  if(calm)return;
  poseTimer.forEach(clearTimeout);poseTimer=[];
  const from=getComputedStyle(mob).transform;
  enemyMotion?.cancel();changePose(detailedBoss(creature?.id)?5:2);
  enemyMotion=mob.animate([{transform:from,offset:0},{transform:"none",offset:1}],{duration:390,easing:"cubic-bezier(.2,.8,.25,1)"});
  poseTimer.push(setTimeout(()=>changePose(0),180),setTimeout(()=>{clearEnemyMotion()},390));
  for(const hit of hits){
    const victim=hit.victim??partyLeader,actor=actors[victim],a=relativeRect(actor),x=a.left+a.width*.55,y=a.top+a.height*.43;
    endAttack(victim);
    const push=i===4?-.15:-.08;
    actor.animate([{transform:"none"},{transform:"translateX("+push*a.width+"px) rotate(-5deg)",filter:"brightness(1.7)",offset:.18},{transform:"none"}],{duration:350,easing:"ease-out"});
    if(blow.area)spellBloom(6,x,y,a.height*.62,740,true);
    else{
      enqueue({kind:"impact",x,y,t,i:1,life:300,finisher:false,color,size:a.height*(i===4?.56:.35)});
      for(let n=0;n<12;n++)spark(x,y,t,color);
    }
  }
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
  stopPoseBlend();
  const atlas=activeAtlas;
  if(!atlas?.complete||!atlas.naturalWidth)return;
  changePose(3,false);
  // Capture the same enlarged, foot-anchored cell that the player sees.
  const r=relativeRect(monsterFrame),x=r.left+r.width/2,y=r.top+r.height/2;
  const tex = document.createElement("canvas"),
    size = Math.max(1, Math.min(480, Math.round(r.width * dpr)));
  tex.width = size;
  tex.height = Math.max(1, Math.round((size * r.height) / r.width));
  const c = tex.getContext("2d", { willReadFrequently: true });
  if(creature?.hue)c.filter="hue-rotate("+creature.hue+"deg) saturate(1.18)";
  const [cols,rows]=atlasGrid(creature.id),cellW=atlas.naturalWidth/cols,cellH=atlas.naturalHeight/rows;
  c.drawImage(atlas,(3%cols)*cellW,Math.floor(3/cols)*cellH,cellW,cellH,0,0,size,tex.height);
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
export function enter(delay=0,boss=false) {
  if (calm) return;
  foe.getAnimations().forEach((a) => a.cancel());
  foe.animate(
    [
      {opacity:boss?.06:.30,translate:"-44% -4%",filter:"brightness(1.18)"},
      {opacity:1,translate:"-50% 0",filter:"brightness(1)"}
    ],
    {duration:boss?650:240,delay:Math.min(160,Math.max(0,delay)),fill:"backwards",easing:"cubic-bezier(.18,.75,.22,1)"}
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
function impact(p,u){
  const r=p.size,fade=(1-u)**1.35;
  ctx.globalAlpha=fade;ctx.globalCompositeOperation="lighter";
  const glow=ctx.createRadialGradient(0,0,0,0,0,r*.85);
  glow.addColorStop(0,"#ffffffe0");glow.addColorStop(.24,p.color+"a0");glow.addColorStop(1,p.color+"00");
  ctx.fillStyle=glow;ctx.fillRect(-r,-r,r*2,r*2);
  if(p.i===0){
    // Curved luminous blade trail, tapering from bright edge to warm afterglow.
    ctx.rotate(-.8+u*.36);const a=r*(.62+.58*ease(u));
    for(let k=0;k<(p.finisher?2:1);k++){
      ctx.save();if(k)ctx.rotate(Math.PI*.64);
      ctx.beginPath();ctx.moveTo(-a*1.1,a*.22);
      ctx.quadraticCurveTo(-a*.18,-a*.76,a*1.18,-a*.30);
      ctx.quadraticCurveTo(-a*.02,-a*.40,-a*1.1,a*.22);
      ctx.closePath();ctx.fillStyle=p.color;ctx.fill();
      ctx.beginPath();ctx.moveTo(-a*.92,a*.12);ctx.quadraticCurveTo(-a*.1,-a*.72,a*1.12,-a*.29);
      ctx.strokeStyle="#fff6da";ctx.lineWidth=Math.max(.7,r*.034*fade);ctx.stroke();ctx.restore();
    }
  }else if(p.i===1){
    const a=r*(.28+ease(u)*.9);ctx.rotate(u*.8);
    ctx.strokeStyle=p.color;ctx.lineWidth=Math.max(.6,r*.027*fade);
    ctx.beginPath();ctx.arc(0,0,a,0,tau);ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,a*.76,0,tau);ctx.stroke();
    for(let k=0;k<6;k++){ctx.rotate(tau/6);ctx.beginPath();ctx.moveTo(0,-a*.86);ctx.lineTo(a*.10,-a);ctx.lineTo(0,-a*1.09);ctx.lineTo(-a*.10,-a);ctx.closePath();ctx.stroke();}
    ctx.fillStyle="#fff";star(r*.24*(1-u));
  }else{
    ctx.rotate(-.18+u*.2);ctx.strokeStyle=p.color;ctx.lineWidth=Math.max(1,r*.07*fade);
    for(let k=0;k<(p.finisher?3:1);k++){ctx.beginPath();ctx.moveTo(-r*.9,-r*.19*k);ctx.lineTo(r*.7+r*.3*u,r*.06*k);ctx.stroke();}
    ctx.fillStyle="#fff";star(r*.25*(1-u));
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
    else if (p.kind === "magic"||p.kind === "magiccast") drawMagic(p,u);
    else if (p.kind === "label") {
      const size = Math.max(15, Math.min(28, w * 0.024)) * (p.small ? 0.85 : 1);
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
let battleStarted=null,battleWarm=false;
music.addEventListener("playing",()=>{if(current==="battle"&&battleStarted===null)battleStarted=performance.now();});
export function bossMusicReady(){
  return !audioEnabled||!musicLevel||(current==="battle"&&!music.paused&&!music.seeking&&music.readyState>=2&&music.currentTime>.04&&music.volume>=musicLevel*.24);
}
function warmBattle(){
  if(battleWarm)return;
  battleWarm=true;
  // Prime the browser's HTTP/PWA cache without an additional audible player.
  fetch("audio/battle.mp3",{cache:"force-cache"}).then(r=>r.ok?r.arrayBuffer():null).catch(()=>{battleWarm=false;});
}
let lastCue=0;
function playMusic(){
  if(audioEnabled&&musicLevel>0&&music.paused)music.play().catch(()=>{});
}
function musicVol(v){music.volume=Math.max(0,Math.min(1,v));}
function transition(track){
  clearInterval(fadeTimer);
  if(current===track){musicVol(musicLevel);playMusic();return;}
  const swap=()=>{
    current=track;if(track==="battle")battleStarted=null;
    music.src="audio/"+tracks[track]+".mp3";
    musicVol(0);
    if(!audioEnabled||!musicLevel)return;
    playMusic();let enter=0;
    fadeTimer=setInterval(()=>{musicVol(musicLevel*Math.min(1,++enter/7));if(enter>=7)clearInterval(fadeTimer);},25);
  };
  if(!audioEnabled||!musicLevel){swap();return;}
  // Boss playback begins immediately; the tiny crossfade is not a combat delay.
  const startLevel=music.volume,steps=track==="battle"?3:6;
  let step=0;
  fadeTimer=setInterval(()=>{
    if(++step<steps){musicVol(startLevel*(1-step/steps));return;}
    clearInterval(fadeTimer);swap();
  },25);
}
export function setMusicScene(track){
  if(!tracks[track]||wanted===track)return;
  wanted=track;clearTimeout(trackTimer);
  // A defeated boss's theme gets an audible tail. Consecutive fast bosses
  // share the ongoing battle track instead of restarting its first bar.
  if(track==="battle"){transition(track);return;}
  const linger=track==="journey"&&current==="battle"?
    Math.max(900,battleStarted===null?1500:4000-(performance.now()-battleStarted)):0;
  trackTimer=setTimeout(()=>transition(wanted),linger);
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
  if(audioEnabled&&musicLevel){warmBattle();playMusic();}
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
    type==="overdrive"?"surge":type==="magic"?(n===1?"parry":n===5?"surge":"star"):"coin";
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
  source.playbackRate.value=(type==="magic"?[.9,.72,1.25,1.12,.82,1.05][n]||1:type==="hit"&&n===1?.79:1)*(0.94+Math.random()*.12);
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
