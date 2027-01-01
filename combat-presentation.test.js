import test from "node:test";
import assert from "node:assert/strict";
import {makeBossIntro,heroFrame,heroTrajectory} from "./combat-presentation.js";
test("boss clock waits for sprite and audible track, with a finite fallback",()=>{
  const gate=makeBossIntro();
  assert(gate.enter(5));assert(!gate.enter(5));
  for(let i=0;i<100;i++)assert(gate.advance(.1,false,true));
  for(let i=0;i<10;i++)assert(gate.advance(.1,true,false));
  for(let i=0;i<16;i++)assert(gate.advance(.1,true,true));
  assert.equal(gate.advance(.1,true,true),false);
  assert(!gate.enter(5));assert(gate.enter(11));
  for(let i=0;i<34;i++)assert(gate.advance(.1,true,false));
  assert.equal(gate.advance(.11,true,false),false);
  gate.clear();assert(gate.enter(11));assert(gate.active);
});
test("hero trajectories and blend endpoints return to rest and remain continuous",()=>{
  for(let hero=0;hero<3;hero++){
    assert(Math.abs(heroTrajectory(hero,0).x)<1e-8);
    assert(Math.abs(heroTrajectory(hero,1).x)<1e-8);
    for(let i=0;i<1000;i++){
      const u=i/1000,next=(i+1)/1000,t=heroTrajectory(hero,u),v=heroTrajectory(hero,next);
      assert(Math.abs(t.x-v.x)<.02);
      assert(t.lift>=-1e-8&&t.lift<=.11);
      const f=heroFrame(u);
      assert(f.from>=-1&&f.from<=5&&f.to>=-1&&f.to<=5);
      assert(f.mix>=0&&f.mix<=1);
      const a=heroFrame(u),b=heroFrame(next);
      // The end of one blend equals the first pose of the next.
      if(a.to===b.from)assert(a.mix>.99||b.mix<.01);
    }
  }
  assert.equal(heroFrame(0).from,-1);assert.equal(heroFrame(1).to,-1);
});
