import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {species} from "./bestiary.js";
import {camera,atlasInfo,motion,skyMetrics} from "./battle-art.js";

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
