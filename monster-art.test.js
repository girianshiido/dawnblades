import test from "node:test";
import assert from "node:assert/strict";
import {nearbyAtlases,makeAtlasPrefetch} from "./monster-art.js";
import {realms} from "./bestiary.js";
import {makeLandscapeLoader} from "./backdrop.js";

const turn=()=>new Promise(resolve=>setImmediate(resolve));

test("current encounter is first, then its actual region and successor without duplicate atlases",()=>{
  for(let i=0;i<realms.length;i++){
    const current=realms[i].roster[3],ids=nearbyAtlases(i,current);
    assert.equal(ids[0],current);
    assert.deepEqual(new Set(ids),new Set([...realms[i].roster,...realms[(i+1)%realms.length].roster]));
    assert.equal(ids.length,new Set(ids).size);
    assert(ids.length<=12);
  }
  assert.deepEqual(nearbyAtlases(0,0),[0,1,2,3,4,5,14,6,16,26,28]);
});

test("speculative loads are bounded, deduplicated and reprioritized on a realm change",async()=>{
  const started=[],jobs=new Map();
  const prefetch=makeAtlasPrefetch(id=>{
    started.push(id);
    return new Promise(resolve=>jobs.set(id,resolve));
  });
  prefetch.warm(0,0);await turn();
  assert.deepEqual(started,[0,1]);
  prefetch.warm(0,3);await turn();assert.deepEqual(started,[0,1]);
  prefetch.warm(1,14);await turn();assert.deepEqual(started,[0,1]);
  jobs.get(0)(true);await turn();assert.deepEqual(started,[0,1,14]);
  jobs.get(1)(true);await turn();assert.deepEqual(started,[0,1,14,6]);
  jobs.get(14)(false);await turn();assert.deepEqual(started,[0,1,14,6,16]);
});

test("an atlas can be rendered synchronously only after decoding the same image",async()=>{
  let finish;
  const imgs=[];
  const loader=makeLandscapeLoader({
    source:id=>"art/anim"+id+".webp",maxEntries:2,
    image:()=>{
      const img={complete:false,naturalWidth:512,naturalHeight:512,decode:()=>new Promise(resolve=>{finish=resolve;})};
      imgs.push(img);return img;
    }
  });
  const a=loader.preload(4);assert.equal(imgs[0].src,"art/anim4.webp");
  assert.equal(loader.peek(4),null);
  imgs[0].onload();await turn();assert.equal(loader.peek(4),null);
  finish();assert(await a);assert.equal(loader.peek(4),imgs[0]);
  assert(await loader.preload(4));assert.equal(imgs.length,1);
});
