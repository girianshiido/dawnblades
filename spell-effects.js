// Original, time-parametric battle effects: no frame-dependent randomness,
// external textures or full-screen flashes. Coordinates are normalized to size.
export const spellColors=["#ff9850","#ffda83","#70f7ab","#73eaff","#d79bff","#b5a2ff","#f27bff"];
const TAU=Math.PI*2;
const palette=[
 ["#ff6430","#ffc457","#fff6d0"],["#d99542","#ffdc87","#fff8cf"],
 ["#3ddd8d","#a0ffb3","#f1ffe2"],["#28aafc","#74f4ff","#e1ffff"],
 ["#8748f6","#dfaaff","#fff3ff"],["#745dff","#c9b2ff","#f6f1ff"],
 ["#bd2efa","#ff70d8","#fff0ff"]
];
const ease=u=>1-(1-u)**3;
const rand=n=>((Math.sin(n*127.1+311.7)*43758.5453)%1+1)%1;
function glow(c,x,y,rx,ry,col,alpha=.8){
 c.save();c.translate(x,y);c.scale(rx,ry);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,col+"bb");g.addColorStop(.31,col+"66");g.addColorStop(1,col+"00");
 c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function ellipse(c,x,y,rx,ry,col,line=.014,angle=0,start=0,end=TAU){
 c.beginPath();c.ellipse(x,y,Math.max(.001,rx),Math.max(.001,ry),angle,start,end);
 c.strokeStyle=col;c.lineWidth=line;c.stroke();
}
function streak(c,x,y,dx,dy,col,width=.025){
 const g=c.createLinearGradient(x,y,x+dx,y+dy);
 g.addColorStop(0,col+"00");g.addColorStop(.8,col);g.addColorStop(1,"#fff");
 const l=Math.hypot(dx,dy)||1,nx=-dy/l*width,ny=dx/l*width;
 c.fillStyle=g;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*.75+nx,y+dy*.75+ny);c.lineTo(x+dx,y+dy);c.lineTo(x+dx*.75-nx,y+dy*.75-ny);c.closePath();c.fill();
}
function diamond(c,x,y,r,col){
 c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.36,y);c.lineTo(x,y+r);c.lineTo(x-r*.36,y);c.closePath();c.fillStyle=col;c.fill();
}
function seal(c,y,r,spin,p){
 ellipse(c,0,y,r,r*.29,p[0],.035);
 ellipse(c,0,y,r*.92,r*.26,p[2],.013);
 ellipse(c,0,y,r*.73,r*.21,p[1],.012);
 for(let i=0;i<12;i++){
  const q=i*TAU/12+spin,x=Math.cos(q)*r*.83,yy=y+Math.sin(q)*r*.24;
  diamond(c,x,yy,.045,p[1]);
 }
}
function arc(c,r,turn,p,width=.15){
 c.save();c.rotate(turn);
 const g=c.createLinearGradient(-r,0,r,0);
 g.addColorStop(0,p[0]+"00");g.addColorStop(.4,p[0]);g.addColorStop(.82,p[1]);g.addColorStop(1,p[2]);
 c.fillStyle=g;c.beginPath();c.moveTo(-r,.15*r);
 c.bezierCurveTo(-.5*r,-.92*r,.52*r,-.96*r,r,-.15*r);
 c.bezierCurveTo(.36*r,-.50*r,-.46*r,-.52*r,-r,.15*r);c.closePath();c.fill();
 c.strokeStyle=p[2];c.lineWidth=width*.10;c.beginPath();c.moveTo(-r*.64,-r*.28);c.quadraticCurveTo(.12*r,-r*.94,r,-.15*r);c.stroke();c.restore();
}
function motes(c,u,p,n=20,r=1,up=false){
 for(let i=0;i<n;i++){
  const q=i*TAU/n+rand(i+9)*.6,dist=r*(.18+ease(u)*(.36+.7*rand(i+20)));
  const x=Math.cos(q)*dist,y=Math.sin(q)*dist*(up?.60:1)-(up?u*.78:0);
  const a=.016+.027*rand(i+33);
  streak(c,x-Math.cos(q)*.21,y-Math.sin(q)*.21,x-(x-Math.cos(q)*.21),y-(y-Math.sin(q)*.21),p[i%3],a);
  diamond(c,x,y,a*1.6,p[2]);
 }
}
function lightning(c,x,y,x2,y2,id,p){
 c.beginPath();c.moveTo(x,y);
 for(let j=1;j<=7;j++){const f=j/7,offset=(rand(id*17+j)-.5)*.24*(j===7?0:1);c.lineTo(x+(x2-x)*f+offset,y+(y2-y)*f);}
 c.strokeStyle=p[0];c.lineWidth=.07;c.stroke();c.strokeStyle=p[2];c.lineWidth=.014;c.stroke();
}
export function drawSpellEffect(c,e,u){
 const p=palette[e.id]||palette[6],a=e.size,v=ease(u);
 const casting=e.kind==="magiccast",travel=e.kind==="magictravel";
 c.save();c.globalCompositeOperation="lighter";c.lineCap="round";c.lineJoin="round";
 c.globalAlpha=casting?.28+.72*Math.sin(Math.PI*Math.min(.94,u))**.65:travel?.9:Math.min(1,(1-u)*2.8);
 if(travel){
  const progress=ease(u),dx=(e.sx-e.x)*(1-progress),dy=(e.sy-e.y)*(1-progress)-Math.sin(Math.PI*progress)*a*.9;
  c.translate(dx,dy);c.scale(a,a);
  glow(c,0,0,.7,.56,p[0]);glow(c,0,0,.32,.32,p[1]);
  const vector=Math.atan2(e.y-e.sy,e.x-e.sx);
  c.rotate(vector);for(let j=0;j<5;j++)streak(c,-1.05,-.3+j*.15,1.08,-(-.3+j*.15),p[j%3],.038);
  diamond(c,0,0,.18,p[2]);c.restore();return;
 }
 c.scale(a,a);
 if(casting){
  const r=.70+.28*v;glow(c,0,0,r*.91,1.10,p[0],.56);
  seal(c,.53,r,u*1.8,p);
  for(let i=0;i<8;i++){
   const q=i*TAU/8+u*1.9,rad=r*(1-.63*u),x=Math.cos(q)*rad,y=Math.sin(q)*rad*.58-.17-u*.13;
   streak(c,x*1.45,y*1.45,x*-.45,y*-.45,p[i%3],.03);
  }
  for(let j=0;j<4;j++)ellipse(c,0,-.04,.38+u*.36,.50+u*.30,p[j%3],.011,j*TAU/4+u,0,Math.PI*.78);
  glow(c,0,-.17,.22+.18*u,.26+.18*u,p[2],.8);
  diamond(c,0,-.17,.08+.08*u,p[2]);c.restore();return;
 }
 const r=.42+.66*v;glow(c,0,0,r*1.15,r*1.17,p[0],.78);glow(c,0,-.05,r*.62,r*.70,p[1],.38*(1-u));
 if(e.id===0){
  // Fire: broad white-hot blades, tongues of flame and ascending embers.
  for(let j=0;j<3;j++)arc(c,r*(1.12-j*.12),-.82+u*.72+j*.47,p);
  for(let j=0;j<8;j++){
   const x=(j-3.5)*.16*r,dy=-r*(.58+rand(j+40)*.55),bend=(rand(j+12)-.5)*.48;
   const g=c.createLinearGradient(x,.26,x+bend,dy);
   g.addColorStop(0,p[0]+"00");g.addColorStop(.33,p[0]);g.addColorStop(.75,p[1]);g.addColorStop(1,p[2]+"00");
   c.fillStyle=g;c.beginPath();c.moveTo(x-.16*r,.3);c.bezierCurveTo(x-.3,-.08,x+.25,dy*.58,x+bend,dy);c.bezierCurveTo(x+.10,dy*.52,x+.22,-.04,x+.14*r,.3);c.fill();
  }
  motes(c,u,p,24,r,true);
 }else if(e.id===1){
  // Full-party protective dome, curved facets and a luminous ground rim.
  const rx=e.rx?a?e.rx/a:1:1,ry=e.ry?a?e.ry/a:1:1;
  c.scale(rx,ry);glow(c,0,0,1,1,p[1],.65);
  ellipse(c,0,0,r,r,p[0],.045);ellipse(c,0,0,r*.965,r*.965,p[2],.014);
  for(let j=0;j<6;j++){
   const q=j*TAU/6+u*.32,qq=q+TAU/6;
   c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(q)*r,Math.sin(q)*r);c.lineTo(Math.cos(qq)*r,Math.sin(qq)*r);c.closePath();
   c.fillStyle=p[j%2]+"10";c.fill();c.strokeStyle=p[1]+"60";c.lineWidth=.008;c.stroke();
   diamond(c,Math.cos(q)*r*.96,Math.sin(q)*r*.96,.05,p[2]);
  }
  ellipse(c,0,r*.83,r*.71,r*.16,p[1],.024);
 }else if(e.id===2||e.id===3){
  // Heal: soft pillars and leaf-shaped light. Wellspring: flowing water ribbons.
  seal(c,.55,r,u*1.6,p);
  for(let j=0;j<7;j++){
   const x=(j-3)*.18*r,top=-r*(.72+rand(j+6)*.52);
   const g=c.createLinearGradient(x,.55,x,top);
   g.addColorStop(0,p[2]+"90");g.addColorStop(.35,p[1]+"a0");g.addColorStop(1,p[0]+"00");
   c.fillStyle=g;c.beginPath();c.moveTo(x-.055,.55);c.quadraticCurveTo(x-.14,-.25,x+Math.sin(u*4+j)*.2,top);c.quadraticCurveTo(x+.13,-.25,x+.055,.55);c.fill();
  }
  for(let j=0;j<12;j++){
   let q=j*TAU/12+u*3.1,x=Math.cos(q)*r*.73,y=Math.sin(q)*r*.31+.38-u*1.2;
   if(e.id===2){c.save();c.translate(x,y);c.rotate(q);c.fillStyle=p[1];c.beginPath();c.moveTo(0,-.12);c.quadraticCurveTo(.12,0,0,.11);c.quadraticCurveTo(-.12,0,0,-.12);c.fill();c.restore();}
   else {glow(c,x,y,.095,.15,p[1],.8);diamond(c,x,y,.07,p[2]);}
  }
  for(let i=0;i<3;i++)ellipse(c,0,.32-u*.58,r*(.5+i*.16),r*.20,p[i],.023,0,u*TAU+i*2,u*TAU+i*2+Math.PI*1.25);
 }else if(e.id===4||e.id===6){
  // Nova and hostile astral magic: starfall, cosmic rings, branching bolts.
  for(let j=0;j<3;j++)ellipse(c,0,0,r*(.68+j*.2),r*(.48+j*.18),p[j],.018,j*.83+u*.55);
  for(let j=0;j<(e.id===6?10:7);j++){
   const q=j*TAU/7+u*.3,x=Math.cos(q)*r,y=Math.sin(q)*r;
   streak(c,x*1.55,y*1.55-.42,-x*.85,.42-y*.85,p[j%3],.05);
   if(j%2===0)lightning(c,x,y,x*.31,y*.31,j+Math.floor(u*12),p);
  }
  if(e.id===6)for(let j=0;j<3;j++)streak(c,(j-1)*.43,-1.6,(j-1)*-.06,1.99,p[1],.14);
  diamond(c,0,0,.38*(1-u)+.06,p[2]);motes(c,u,p,24,r);
 }else{
  // Surge: charged aura, looping arcs and electric filaments.
  seal(c,.55,r,u*2.4,p);
  for(let j=0;j<5;j++){const q=j*TAU/5+u*.85;lightning(c,Math.cos(q)*r*.8,-r*.97,Math.cos(q+1)*r,.38,j+Math.floor(u*10),p);}
  for(let j=0;j<3;j++)ellipse(c,0,0,r,r*.54,p[j],.028,j*.83+u*1.5,0,Math.PI*1.25);
  motes(c,u,p,19,r,true);
 }
 c.restore();
}
