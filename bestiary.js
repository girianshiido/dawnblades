import {detailedBoss} from "./boss-art.js";
// Display species are independent of the six bonded spirit archetypes.
// Each region has an intentional roster; repeated expeditions evolve the
// same recognizable species without changing the saved encounter index.
const beast = (name, family, height, style, tempo=1, power=1) =>
  Object.freeze({name,family,height,style,tempo,power});
export const species = Object.freeze([
  beast("King Slime",0,.43,"slime"),
  beast("Cinder Fox",1,.77,"pounce"),
  beast("Twilight Owl",2,.78,"flight"),
  beast("Jade Guardian",3,1.32,"heavy"),
  beast("Magma Titan",4,2.25,"heavy"),
  beast("Aether Drake",5,2.05,"dragon"),
  beast("Briar Wolf",1,.88,"pounce",.94,.97),
  beast("Frost Mantis",1,1.04,"pounce",.88,.94),
  beast("Sunscarab",3,.76,"heavy",1.08,1.06),
  beast("Veil Wraith",2,1.04,"flight",.96,1.02),
  beast("Hollow Knight",3,1.16,"heavy",1.02,1.08),
  beast("Solar Phoenix",5,1.85,"flight",.98,1.04),
  beast("Tide Serpent",1,.99,"pounce",.95,1.03),
  beast("Brass Sentinel",4,1.75,"heavy",1.12,1.10),
  beast("Sporeling",0,.52,"slime",1.02,.92),
  beast("Ember Boar",1,.82,"pounce",1.03,1.10),
  beast("Prism Spider",2,.80,"pounce",.91,.95),
  beast("Night Gargoyle",2,1.08,"flight",1.02,1.10),
  beast("Glacier Bear",4,1.65,"heavy",1.10,1.11),
  beast("Reef Carapace",3,.91,"heavy",1.12,1.08),
  beast("Spectral Blade",2,.99,"flight",.91,1.04),
  beast("Venom Bloom",0,.85,"slime",1.08,1.05),
  beast("Star Sphinx",5,1.94,"flight",1.03,1.06),
  beast("Obsidian Fiend",4,2.15,"heavy",1.10,1.14),
  beast("Moon Jelly",0,.61,"flight",.94,.95),
  beast("Lunar Wyvern",5,2.08,"dragon",.93,1.02),
  beast("Ancient Treant",4,2.28,"heavy",1.14,1.14),
  beast("Frostwyrm",5,2.18,"dragon",1.03,1.08),
  beast("Radiant Lion",5,1.75,"pounce",.96,1.08),
  beast("Astral Leviathan",5,2.35,"dragon",1.08,1.14),
]);
const region = (name, sky, roster, rule) => Object.freeze({name,sky,roster:Object.freeze(roster),rule});
export const realms = Object.freeze([
  region("Skyreach Meadows",0,[0,1,2,3,4,5],0),
  region("Whispering Woods",4,[14,6,16,3,26,28],0),
  region("Blossom Shrine",1,[21,6,2,8,26,11],1),
  region("Frostveil Peaks",5,[0,7,16,8,18,27],1),
  region("Emberfall Keep",2,[21,15,17,10,4,11],2),
  region("Sunken Sanctuary",6,[24,12,16,19,13,22],2),
  region("Sunscar Canyon",8,[14,15,20,8,13,28],3),
  region("Crimson Hollow",7,[21,6,9,10,23,25],3),
  region("Celestial Isles",9,[24,12,2,19,26,11],0),
  region("Moonlit Ruins",10,[0,7,20,10,18,25],0),
  region("Palace of Stars",3,[24,1,9,3,23,22],3),
  region("Astral Citadel",11,[14,15,17,19,23,29],3),
]);
export const stageSize = 32;
export const realmSpan = 2;
export const realmCycle = realms.length * realmSpan;
export const realmIndex = (kills, size=stageSize) => Math.floor(kills / size / realmSpan) % realms.length;
const cache=new Map();
export function encounter(kills, family, size=stageSize){
  const stage=Math.floor(kills/size), index=realmIndex(kills,size), realm=realms[index];
  const id=realm.roster[family], base=species[id];
  const evolution=Math.min(2,stage%realmSpan+(stage>=realmCycle?1:0));
  const rare=kills>=(size===6?12:19) && kills%19===7 && family!==5;
  const key=index*36+family*6+evolution*2+Number(rare);
  if(cache.has(key))return cache.get(key);
  const hue=rare?35:evolution===0?0:evolution===1?((id%2?1:-1)*60):((id%2?1:-1)*145);
  const name=(rare?"Gilded ":evolution===1?"Awakened ":evolution===2?"Ascendant ":"")+base.name;
  const result=Object.freeze({ ...base,id,name,evolution,hue,rare,sky:realm.sky,realm:realm.name,
    tempo:base.tempo*(evolution===1?.96:evolution===2?.90:1)*(rare?.94:1),
    power:base.power*(evolution===1?1.06:evolution===2?1.13:1)*(rare?1.15:1),
    art:detailedBoss(id)?"art/bossface"+id+".webp":id<6 && ![2,3,4].includes(id)?"art/m"+id+".webp":"art/beast"+id+".webp",
  });
  cache.set(key,result);return result;
}
