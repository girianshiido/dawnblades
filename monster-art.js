import {realms} from "./bestiary.js";

// Warm nearby encounters first, then the remaining species and the next
// realm. Evolved/rare variants share the same atlas. Wrap at the final realm.
export function nearbyAtlases(index,currentId) {
  const realm=realms[index];
  if(!realm)return [];
  const order=realm.roster;
  const start=Math.max(0,order.indexOf(currentId));
  return [...new Set([...order.slice(start),...order.slice(0,start),
    ...realms[(index+1)%realms.length].roster])];
}

// Bound speculative work independently of the urgent on-demand loader.
// A change of region discards queued work from the previous itinerary.
export function makeAtlasPrefetch(preload,parallel=2) {
  let index=null,queue=[],active=0;
  const inFlight=new Set();
  function drain() {
    while(active<parallel&&queue.length) {
      const id=queue.shift();
      if(inFlight.has(id))continue;
      active++;inFlight.add(id);
      Promise.resolve().then(()=>preload(id)).catch(()=>false).finally(()=>{
        active--;inFlight.delete(id);drain();
      });
    }
  }
  return {
    warm(region,currentId) {
      if(region===index)return;
      index=region;
      queue=nearbyAtlases(region,currentId);
      drain();
    }
  };
}
