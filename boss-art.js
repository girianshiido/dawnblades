// Original six-pose boss sheets. Cell order: idle, wind-up, strike, recoil, breath, follow-through.
export const bossAtlasInfo=Object.freeze({"5":[449,384],"11":[400,384],"22":[430,384],"25":[434,384],"27":[460,384],"28":[443,384],"29":[448,384]});
export const detailedBoss=id=>Object.hasOwn(bossAtlasInfo,id);
export const bossAtlasSource=id=>"art/"+(detailedBoss(id)?"boss":"anim")+id+".webp";
export const atlasGrid=id=>detailedBoss(id)?[3,2]:[2,2];
