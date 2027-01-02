// The presentation clock is intentionally separate from saved combat state.
// A boss intro advances only while the scene is active and the sprite is ready.
export function makeBossIntro({lead=1.65,timeout=3.5}={}) {
  let key=null,active=false,elapsed=0,audible=0;
  return {
    enter(id){
      if(key===id)return false;
      key=id;active=true;elapsed=audible=0;return true;
    },
    clear(){key=null;active=false;elapsed=audible=0;},
    advance(dt,spriteReady,musicReady){
      if(!active||!spriteReady)return active;
      dt=Math.max(0,Math.min(dt,.25));
      elapsed+=dt;
      if(musicReady)audible+=dt;
      if(audible>=lead||elapsed>=timeout)active=false;
      return active;
    },
    get active(){return active;},
    get progress(){return Math.min(1,Math.max(audible/lead,elapsed/timeout));}
  };
}

const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
// Keyframes are registered at the same foot position. Short blends avoid
// visible cuts while preserving crisp silhouettes through the actual contact.
const poseTimes=[0,.10,.23,.34,.52,.70,.90,1];
const frames=[-1,0,1,2,3,4,5,-1];
export function heroFrame(u){
  u=clamp(u);
  for(let i=1;i<poseTimes.length;i++){
    if(u<=poseTimes[i]){
      const a=poseTimes[i-1],b=poseTimes[i];
      // Blend late in the segment; stable illustrations remain sharp.
      const mix=smooth((u-(b-(b-a)*.48))/((b-a)*.48));
      return {from:frames[i-1],to:frames[i],mix};
    }
  }
  return {from:-1,to:-1,mix:0};
}
// Separate movement curves for the swordsman, mage and archer. Distances are
// fractions of the measured dash; the foot anchor returns exactly to its rest.
const paths=[
  [[0,0],[.12,-.065],[.40,1],[.52,.98],[.68,.78],[1,0]],
  [[0,0],[.17,-.045],[.48,.76],[.64,1],[1,0]],
  [[0,0],[.16,-.08],[.38,.55],[.55,.88],[.69,.67],[1,0]]
];
function curve(keys,u){
  for(let i=1;i<keys.length;i++){
    if(u<=keys[i][0]){
      const [a,x]=keys[i-1],[b,y]=keys[i];
      return x+(y-x)*smooth((u-a)/(b-a));
    }
  }
  return keys.at(-1)[1];
}
export function heroTrajectory(id,u){
  u=clamp(u);
  const x=curve(paths[id],u);
  const lift=id===0?.105*Math.sin(Math.PI*clamp((u-.17)/.43)):
    id===1?.035*Math.sin(Math.PI*clamp((u-.23)/.51)):0;
  return {x,lift};
}

// Manual input leads the impact by only a few frames. Compress the anticipation
// without skipping its first pose; the recovery can keep its full animation.
export function manualAttackTiming(hero,finisher,alreadyActing=false){
  return {
    contact:alreadyActing?55:[82,105,92][hero]+(finisher?12:0),
    duration:finisher?430:340,
    phase:[.40,.50,.50][hero],
  };
}
export function attackPhase(elapsed,duration,contact,phase){
  if(elapsed<0||elapsed>=duration||contact==null)return elapsed/duration;
  return elapsed<=contact ? phase*(elapsed/contact) :
    phase+(1-phase)*(elapsed-contact)/(duration-contact);
}

// The fill retains the exact HP fraction. A separate minimum-width visual
// indicator is enabled only for a living enemy, never an empty health bar.
export function healthDisplay(max,damage){
  const remaining=Math.max(0,Math.min(max,max-damage));
  const fraction=max>0?remaining/max:0;
  return {remaining,fraction,alive:remaining>0};
}
