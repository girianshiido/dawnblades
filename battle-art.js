import {species} from "./bestiary.js";
// Fixed-camera art metrics. Written from the normalized animation atlases.
export const atlasInfo = [[502,284],[449,284],[449,284],[447,284],[405,284],[398,284],[454,284],[508,284],[508,284],[441,284],[508,284],[413,284],[469,284],[413,284],[382,284],[441,284],[508,284],[446,284],[413,284],[508,284],[400,284],[476,284],[413,284],[370,284],[508,284],[413,284],[413,284],[413,284],[413,284],[413,284]];
// Pose-specific image registration: uniform scale and a horizontal anatomical
// anchor (fraction of the frame width). The y anchor stays on the planted feet.
// The lunges retain a longer silhouette; do not normalize the bounding box,
// since wings and outstretched limbs legitimately change its dimensions.
const registrations=Object.freeze({
  // Lunar Wyvern: neutral, anticipation, extended attack, recoil.
  25:Object.freeze([[1,.59],[1.30,.59],[1.22,.72],[1.27,.58]]),
  // Ancient Treant: keep the trunk and rear support aligned on all four poses.
  26:Object.freeze([[1,.68],[1.15,.68],[1.13,.79],[1.18,.68]]),
});
export function poseRegistration(id,frame){
  const poses=registrations[id];
  if(!poses)return {scale:1,anchor:.5,shift:0};
  const [scale,anchor]=poses[frame]??poses[0];
  return {scale,anchor,shift:poses[0][1]-anchor};
}

export const skyMetrics = [
 [1942,809,.835],[1254,414,.855],[1254,414,.855],[1254,414,.835],
 [883,439,.840],[883,439,.840],[883,440,.840],[883,440,.840],
 [883,439,.845],[883,439,.835],[883,440,.835],[883,440,.835],
];
// [idle period, stretch x/y, drift x/y %, tilt degrees, reach, lift,
// attack tilt, recoil, ranged, airborne]. Unique motion for each species.
// Grounded idle motions pivot at the feet; aerial ones hover above the floor.
const m=(period,sx,sy,dx,dy,tilt,reach,lift,slash,recoil,ranged=false,air=false)=>Object.freeze({period,sx,sy,dx,dy,tilt,reach,lift,slash,recoil,ranged,air});
export const motion = Object.freeze([
 m(1.7,1.08,.88,0,0,0,1.0,.22,-3,.12), // slime
 m(2.4,1.02,.985,0,0,1,1.0,.27,-9,.15), // fox
 m(1.8,1.05,1.025,0,-6,3,.77,.31,-8,.10,true,true), // owl
 m(3.0,1.012,.98,0,0,-1,.85,.05,-12,.14), // guardian
 m(3.4,1.009,1.022,0,0,1,.65,0,-9,.07), // titan
 m(2.9,1.02,1.018,0,0,2,.48,.03,-5,.08,true), // drake
 m(2.1,1.015,.97,0,0,1,1.06,.22,-10,.16), // wolf
 m(2.2,1.035,.97,-1,0,-2,.75,.10,-15,.14), // mantis
 m(2.8,1.02,.99,1,0,1,.96,0,-6,.12), // scarab
 m(2.8,1.05,.95,2,-5,-3,.58,.13,-13,.18,true,true), // wraith
 m(3.1,1.009,.99,0,0,1,.83,0,-14,.13), // knight
 m(2.1,1.045,1.035,0,-5,2,.60,.23,-7,.14,true,true), // phoenix
 m(2.65,1.03,.96,-1,0,-2,.92,.07,-10,.19), // serpent
 m(3.6,1.007,1.012,0,0,0,.68,0,-6,.08), // sentinel
 m(1.9,1.07,.90,0,0,1,.82,.29,-8,.19), // sporeling
 m(2.3,1.025,.975,0,0,0,1.04,.06,-5,.20), // boar
 m(2.0,1.045,.95,1,0,1,.87,.10,-5,.14), // spider
 m(2.55,1.04,.97,0,0,2,.77,.20,-12,.13), // gargoyle (perched)
 m(3.2,1.015,.982,0,0,-1,.78,.02,-13,.13), // bear
 m(2.1,1.035,.96,-1,0,2,.73,0,-8,.15), // carapace
 m(2.0,1.02,1.04,1,-7,-3,.92,.18,-18,.16,false,true), // spectral blade
 m(2.7,1.045,.95,0,0,2,.48,0,-7,.11,true), // bloom
 m(3.1,1.018,1.012,0,0,-1,.69,.08,-13,.13), // sphinx
 m(3.7,1.012,1.02,0,0,2,.65,.02,-14,.09), // fiend
 m(1.85,1.07,.90,0,-8,2,.54,.15,-7,.21,true,true), // jelly
 m(2.6,1.025,1.015,0,0,2,.48,.09,-9,.15,true), // wyvern is grounded
 m(4.0,1.014,.986,0,0,-1,.55,0,-9,.06), // treant
 m(3.25,1.024,1.01,0,0,1,.47,.03,-7,.14,true), // frostwyrm
 m(2.65,1.018,.98,0,0,1,.93,.20,-9,.16), // lion
 m(3.05,1.035,1.018,1,0,-1,.54,.06,-11,.14,true,false), // grounded astral leviathan
]);

// Fit the fixed scene against the complete bestiary and terrain roster,
// so selecting another enemy, a new frame or a new leader cannot change unit.
export function terrainFloor(id,width,height,controlTop){
 const [iw,ih,line]=skyMetrics[id];
 return Math.min(height-ih*Math.max(width/iw,height/ih)*(1-line),controlTop);
}
export function camera(width,height,vw,vh,id){
 const portrait=vw/vh<=1.3, compact=vh<=560&&!portrait;
 const hudTop=portrait?(vh<=700?82:96):compact?42:Math.max(76,Math.min(106,height*.17));
 const hudHeight=compact?49:portrait?65:68;
 const controls=portrait?(vh<=700?40:Math.max(42,Math.min(54,height*.09))):compact?34:Math.max(54,Math.min(84,height*.09));
 const floorLimit=height*.953-controls-8;
 const minFloor=Math.min(...skyMetrics.map((_,i)=>terrainFloor(i,width,height,floorLimit)));
 const maxWidthFactor=Math.max(...species.map((s,i)=>s.height*atlasInfo[i][0]/atlasInfo[i][1]));
 const unit=Math.max(16,Math.min(height*.25,width*.18,width*.56/maxWidthFactor,(minFloor-hudTop-hudHeight-8)/2.52));
 return {unit,ground:terrainFloor(id,width,height,floorLimit),hudTop,hudHeight};
}
