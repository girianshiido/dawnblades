// Download and decode an image before handing the very same element to the renderer.
export function makeLandscapeLoader({image=()=>new Image(),timeout=12000,maxEntries=4,source=id=>"art/sky"+id+".webp"}={}) {
  const cache=new Map();
  function within(promise) {
    let timer;
    return Promise.race([
      promise,
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("Landscape timed out")),timeout);}),
    ]).finally(()=>clearTimeout(timer));
  }
  async function decode(img) {
    // Older WebKit versions without decode() still wait for the full load.
    if(typeof img.decode==="function") await within(img.decode());
    if(!img.naturalWidth||!img.naturalHeight) throw new Error("Landscape unavailable");
    return img;
  }
  function load(id) {
    if(cache.has(id)) {
      const entry=cache.get(id);cache.delete(id);cache.set(id,entry);return entry.promise;
    }
    const img=image();
    img.alt="";img.draggable=false;img.decoding="async";
    const loaded=new Promise((resolve,reject)=>{
      img.onload=()=>resolve(img);
      img.onerror=()=>reject(new Error("Landscape unavailable"));
      img.src=source(id);
      if(img.complete&&img.naturalWidth)resolve(img);
    });
    const entry={img:null,promise:null};
    entry.promise=within(loaded).then(decode).then(decoded=>{entry.img=decoded;return decoded;}).catch(error=>{
      if(cache.get(id)===entry)cache.delete(id);
      throw error;
    }).finally(()=>{img.onload=img.onerror=null;});
    cache.set(id,entry);
    while(cache.size>maxEntries)cache.delete(cache.keys().next().value);
    return entry.promise;
  }
  return {
    // Only return a fully loaded and decoded image, never an in-flight one.
    peek(id){
      const entry=cache.get(id);
      if(!entry?.img)return null;
      cache.delete(id);cache.set(id,entry);return entry.img;
    },
    preload(id){return load(id).then(()=>true,()=>false);},
    // Decode once more when displaying: a browser may discard previously
    // decoded pixels under memory pressure, even with cached image bytes.
    ready(id){
      const task=load(id),entry=cache.get(id);
      return task.then(decode).catch(error=>{
        if(cache.get(id)===entry)cache.delete(id);
        throw error;
      });
    },
  };
}

// A slow, failed or out-of-order load must never evict a visible landscape.
export function makeLandscapeSwitch({ready,display}) {
  let visible=null,target=null,pending=null,generation=0;
  function show(id) {
    if(target===id&&pending)return pending;
    const token=++generation;
    target=id;pending=null;
    if(visible===id)return Promise.resolve(true);
    const task=Promise.resolve().then(()=>ready(id)).then(img=>{
      if(token!==generation)return false;
      display(img,id);
      visible=id;
      return true;
    }).catch(()=>false).finally(()=>{if(token===generation)pending=null;});
    pending=task;
    return task;
  }
  return {show,get visible(){return visible;},get target(){return target;}};
}
