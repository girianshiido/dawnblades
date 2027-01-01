import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {species} from "./bestiary.js";
import {camera,atlasInfo,motion,skyMetrics,poseRegistration} from "./battle-art.js";

test("all thirty species have four illustrated states and individually tuned trajectories",()=>{
 assert.equal(atlasInfo.length,species.length);
 assert.equal(motion.length,species.length);
 assert.equal(new Set(motion.map(p=>JSON.stringify(p))).size,30);
 for(let i=0;i<species.length;i++){
  const path=new URL("./art/anim"+i+".webp",import.meta.url),file=readFileSync(path);
  assert.equal(file.subarray(0,4).toString(),"RIFF");
  assert.equal(file.subarray(8,12).toString(),"WEBP");
  assert.ok(atlasInfo[i].every(n=>Number.isSafeInteger(n)&&n>0));
  assert.ok(file.length>10000);
 }
 for(let i=0;i<3;i++)assert.ok(readFileSync(new URL("./art/ko"+i+".webp",import.meta.url)).length>10000);
});
test("camera scale never changes with a foe, a region, or a new pose at the same viewport",()=>{
 const viewports=[[320,326,320,568],[375,425,375,667],[430,568,430,932],[667,244,667,375],[1024,530,1024,768],[1440,575,1440,900]];
 for(const [w,h,vw,vh] of viewports){
  const first=camera(w,h,vw,vh,0);
  for(let id=0;id<skyMetrics.length;id++){
   const c=camera(w,h,vw,vh,id);
   assert.equal(c.unit,first.unit);
   assert.equal(c.hudTop,first.hudTop);
   assert.equal(c.hudHeight,first.hudHeight);
   for(let i=0;i<species.length;i++){
    const s=species[i],p=motion[i],width=c.unit*s.height*atlasInfo[i][0]/atlasInfo[i][1];
    const top=c.ground-c.unit*s.height-(p.air?c.unit*.17:0);
    assert.ok(top>=c.hudTop+c.hudHeight-1,`HUD over ${s.name} at ${vw}×${vh}`);
    assert.ok(width<=w*.56+1,`too wide: ${s.name}`);
   }
  }
 }
});
test("terrestrial beasts have no idle upwards drift",()=>{
 for(const profile of motion)if(!profile.air)assert.equal(profile.dy,0);
});

test("Wyvern and Treant poses preserve their normal size and planted rear support",()=>{
  // Opaque sprite heights measured from the existing 413x284 cells (alpha >128).
  const heights={25:[275,207,209,207],26:[276,239,234,231]};
  for(const [id,frames] of Object.entries(heights)){
    const neutral=poseRegistration(id,0);
    assert.equal(neutral.scale,1);
    for(let i=0;i<4;i++){
      const {scale,anchor,shift}=poseRegistration(id,i);
      const corrected=frames[i]*scale;
      assert.ok(corrected>=frames[0]*.91&&corrected<=frames[0]*1.01,`inconsistent silhouette for ${id}, pose ${i}`);
      assert.ok(Math.abs(anchor+shift-neutral.anchor)<1e-9);
    }
  }
  for(let id=0;id<30;id++)if(id!==25&&id!==26)for(let f=0;f<4;f++)
    assert.deepEqual(poseRegistration(id,f),{scale:1,anchor:.5,shift:0});
});

test("all seven boss species have distinct six-pose art and detail images",async()=>{
 const {bossAtlasInfo,atlasGrid,detailedBoss,bossAtlasSource}=await import("./boss-art.js");
 assert.deepEqual(Object.keys(bossAtlasInfo).map(Number),[5,11,22,25,27,28,29]);
 for(let id=0;id<species.length;id++){
  const isBoss=detailedBoss(id);
  assert.deepEqual(atlasGrid(id),isBoss?[3,2]:[2,2]);
  assert.equal(bossAtlasSource(id),"art/"+(isBoss?"boss":"anim")+id+".webp");
  if(!isBoss)continue;
  assert.ok(bossAtlasInfo[id].every(n=>Number.isSafeInteger(n)&&n>0));
  for(const name of ["boss","bossface"]){
   const f=readFileSync(new URL("./art/"+name+id+".webp",import.meta.url));
   assert.equal(f.subarray(0,4).toString(),"RIFF");
   assert.equal(f.subarray(8,12).toString(),"WEBP");
   assert.ok(f.length>10000);
  }
 }
});
