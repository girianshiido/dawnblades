import test from "node:test";
import assert from "node:assert/strict";
import {makeLandscapeLoader,makeLandscapeSwitch} from "./backdrop.js";

function deferred() {
 let resolve,reject;
 const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
 return {promise,resolve,reject};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));

test("an old landscape stays visible until its replacement has decoded",async()=>{
 const pending=new Map(), rendered=[];
 const change=makeLandscapeSwitch({
   ready:id=>{const wait=deferred();pending.set(id,wait);return wait.promise;},
   display:(img,id)=>rendered.push([img,id])
 });
 const first=change.show(0);await settle();
 pending.get(0).resolve("meadow");assert(await first);
 const second=change.show(4);await settle();
 assert.equal(change.visible,0);assert.deepEqual(rendered,[["meadow",0]]);
 pending.get(4).resolve("wood");assert(await second);
 assert.equal(change.visible,4);assert.deepEqual(rendered,[["meadow",0],["wood",4]]);
});

test("a failed request leaves the previous landscape intact and can be retried",async()=>{
 let fail=true;
 const rendered=[];
 const change=makeLandscapeSwitch({
   ready:async id=>{if(id===4&&fail)throw new Error("failed");return id;},
   display:(_,id)=>rendered.push(id)
 });
 assert(await change.show(0));
 assert.equal(await change.show(4),false);
 assert.equal(change.visible,0);assert.deepEqual(rendered,[0]);
 fail=false;
 assert(await change.show(4));assert.deepEqual(rendered,[0,4]);
});

test("late obsolete completions cannot replace a newer scene",async()=>{
 const pending=new Map(), rendered=[];
 const change=makeLandscapeSwitch({
   ready:id=>{const wait=deferred();pending.set(id,wait);return wait.promise;},
   display:(_,id)=>rendered.push(id)
 });
 const a=change.show(1);await settle();
 const b=change.show(2);await settle();
 pending.get(2).resolve({});assert(await b);
 pending.get(1).resolve({});assert.equal(await a,false);
 assert.deepEqual(rendered,[2]);
});

test("same-region requests share a load; returning to the visible scene cancels obsolete selection",async()=>{
 const pending=new Map(), rendered=[];
 const change=makeLandscapeSwitch({
   ready:id=>{const wait=deferred();pending.set(id,wait);return wait.promise;},
   display:(_,id)=>rendered.push(id)
 });
 const a=change.show(0);assert.equal(change.show(0),a);await settle();
 pending.get(0).resolve({});assert(await a);
 const b=change.show(4);await settle();
 assert(await change.show(0));pending.get(4).resolve({});
 assert.equal(await b,false);assert.deepEqual(rendered,[0]);
});

test("preload shares downloaded image; presentation awaits a fresh decode of that exact element",async()=>{
 let count=0;const loads=[],decodes=[];
 const loader=makeLandscapeLoader({image:()=>{
   count++;const img={naturalWidth:800,naturalHeight:400,complete:false,
     decode:()=>{const wait=deferred();decodes.push(wait);return wait.promise;}};
   loads.push(img);return img;
 }});
 const warm=loader.preload(3);
 const ready=loader.ready(3);assert.equal(count,1);
 let displayed=false;ready.then(()=>{displayed=true;});
 loads[0].onload();await settle();
 assert.equal(decodes.length,1);assert(!displayed);
 decodes[0].resolve();assert(await warm);await settle();
 assert.equal(decodes.length,2);assert(!displayed);
 decodes[1].resolve();
 assert.equal(await ready,loads[0]);assert(displayed);
});

test("failed downloads are not cached as permanent failures",async()=>{
 const imgs=[];
 const loader=makeLandscapeLoader({image:()=>{const img={naturalWidth:1,naturalHeight:1,complete:false,decode:()=>Promise.resolve()};imgs.push(img);return img;}});
 const a=loader.preload(2);imgs[0].onerror();assert.equal(await a,false);
 const b=loader.ready(2);assert.equal(imgs.length,2);
 imgs[1].onload();assert.equal(await b,imgs[1]);
});
