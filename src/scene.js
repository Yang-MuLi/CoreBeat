'use strict';
const $=id=>document.getElementById(id), T=THREE, tau=Math.PI*2, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let seed=1985;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let renderer;
function startRenderer(){
 const surface=$('screen3d');
 try{
  if(location.hash==='#compat')return canvasRenderer();
  const gl=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:false});
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
  surface.addEventListener('webglcontextlost',()=>useCanvas('WebGL 上下文丢失'),{once:true});
  return gl
 }catch(error){
  console.warn('WebGL 启动失败，使用 Canvas 兼容模式',error);
  return canvasRenderer()
 }
}
renderer=startRenderer();
// 光源数量不随事故状态变化。跳过熄灭或超出照射距离的点光源的金属反射计算。
T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace(
 /(getPointLightInfo\([\s\S]*?)(RE_Direct\( directLight,)/,
 '$1if (directLight.visible) $2'
);
const world=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.12,240);
world.background=new T.Color(0x243038);world.fog=new T.FogExp2(0x283742,.009);
const dummy=new T.Object3D(),color=new T.Color();
function add(geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);world.add(m);return m
}
function tex(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
 const t=new T.CanvasTexture(c);if(renderer.capabilities)t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());t.colorSpace=T.SRGBColorSpace;return t
}
function grain(g,w,h,n){
 const im=g.getImageData(0,0,w,h),d=im.data;
 for(let i=0;i<d.length;i+=4){const v=(rand()-.5)*n;d[i]+=v;d[i+1]+=v;d[i+2]+=v}g.putImageData(im,0,0)
}
function circle(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
const phong=(c,shine=25,map=null)=>new T.MeshPhongMaterial({color:c,map,shininess:shine,specular:0x41494c});
const glow=c=>new T.MeshBasicMaterial({color:c});
const steel=alloy(0xbac0bc,.71,.31),iron=alloy(0x545e5b,.55,.59),black=alloy(0x1e2625,.36,.64),yellow=alloy(0xe7a426,.17,.48),light=glow(0xeafffa),amber=glow(0xffae32);
const enamel=alloy(0x697e72,.23,.45),rust=alloy(0x924c35,.34,.78),cream=alloy(0xc1bfaa,.21,.58),redLamp=glow(0xff4220);
const cube=new T.BoxGeometry(), batches=new Map();
function box(mat,x,y,z,w,h,d,angle=0){
 if(!batches.has(mat))batches.set(mat,[]);
 dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);dummy.scale.set(w,h,d);dummy.updateMatrix();batches.get(mat).push(dummy.matrix.clone())
}
function radial(mat,a,r,y,w,h,d){box(mat,Math.sin(a)*r,y,Math.cos(a)*r,w,h,d,a)}
function ring(r,t,y,mat){const m=add(new T.TorusGeometry(r,t,8,180),mat,0,y);m.rotation.x=Math.PI/2;return m}
// 组合地板纹理，保留检修盖板、螺钉和刻度的细节
const deck=tex(3072,3072,(g,w)=>{
 g.translate(w/2,w/2);g.scale(64,64);
 for(let i=-12;i<12;i++)for(let j=-12;j<12;j++){
  g.save();g.translate(i*2,j*2);g.fillStyle='#20272b';g.fillRect(0,0,2,2);g.fillStyle='#a5adae';g.fillRect(.024,.024,1.976,1.976);
  const v=85+rand()*28;g.fillStyle='rgb('+v+','+(v+9)+','+(v+6)+')';g.fillRect(.04,.04,1.96,1.96);
  for(let a of [.14,1.86])for(let b of [.14,1.86]){circle(g,a,b,.047,'#262c30');circle(g,a,b,.025,'#83888a')}
  if(rand()<.36){g.fillStyle='#20262a';g.fillRect(.82,.19,.36,.055)}
  g.restore()
 }
 for(let k=0;k<4;k++){
  g.rotate(tau/4);
  for(let x of [11.7,14.2]){g.fillStyle='#161d20';g.fillRect(x,-11.6,.85,23.2);g.fillStyle='#657077';for(let i=-11.55;i<11.6;i+=.105)g.fillRect(x,i,.85,.038)}
  g.fillStyle='#dca639';g.fillRect(11.44,-11.4,.08,22.8);
  g.textAlign='center';g.font='bold .74px monospace';g.fillStyle='#d5d3bd';g.fillText('UNIT   04',0,13.45);
  for(let s of [-1,1])for(let i=0;i<10;i++){g.save();g.translate(s*(2.6+i*.48),12.87);g.transform(1,0,.42*s,1,0,0);g.fillStyle='#e6ac33';g.fillRect(0,0,.25,.54);g.restore()}
 }
 circle(g,0,0,11.3,'#182027');circle(g,0,0,11.12,'#91999b');circle(g,0,0,10.12,'#111a20');
 for(let i=0;i<80;i++){
  g.rotate(tau/80);g.fillStyle='#343e41';g.fillRect(0,10.12,.022,1);
  for(let y of [10.27,10.96]){circle(g,.11,y,.064,'#20272a');circle(g,.11,y,.038,'#cad0d1')}
  g.fillStyle='#313b3f';g.font='bold .29px monospace';g.fillText(String(i+1).padStart(2,'0'),.48,10.73)
 }
 // 油迹、锈斑和轮轨磨损，使用多尺度噪声打破重复的地砖纹理。
 g.save();
 for(let k=0;k<4;k++){
  g.rotate(tau/4);
  for(let x of [15.7,18,21.9]){
   let b=g.createLinearGradient(x-1.3,0,x+1.3,0);
   b.addColorStop(0,'#12141100');b.addColorStop(.5,'#160f08af');b.addColorStop(1,'#12141100');
   g.fillStyle=b;g.fillRect(x-1.3,-17,2.6,34)
  }
  for(let s of [-1,1]){
   g.fillStyle='#202525';g.fillRect(s*9.3-1.18,12.4,2.36,1.52);
   g.fillStyle='#83877b';g.fillRect(s*9.3-1.12,12.46,2.24,1.4);
   g.fillStyle='#363a34';g.font='bold .36px monospace';g.fillText('ЛЮК '+(k*2+(s>0?2:1)),s*9.3,13.22);
   for(let h of [12.65,13.63])for(let j of [-.9,.9])circle(g,s*9.3+j,h,.07,'#1d211f');
  }
 }
 for(let i=0;i<3300;i++){
  let x=rand()*45-22.5,y=rand()*45-22.5,r=.03+rand()**4*1.3;
  const b=g.createRadialGradient(x,y,0,x,y,r);
  b.addColorStop(0,i%3?'#0c0c093e':'#55250949');b.addColorStop(1,'#1a171300');
  g.fillStyle=b;g.fillRect(x-r,y-r,2*r,2*r)
 }
 for(let i=0;i<26000;i++){
  g.fillStyle=i%3?'#14171540':'#f4eccf40';
  g.fillRect(rand()*40-20,rand()*40-20,.012+rand()**5*.22,.018)
 }
 const fade=g.createRadialGradient(0,0,9,0,0,23);
 fade.addColorStop(0,'#09181800');fade.addColorStop(.8,'#06141154');fade.addColorStop(1,'#061411bc');
 g.fillStyle=fade;g.fillRect(-24,-24,48,48);g.restore();grain(g,w,w,37)
});
const floor=add(new T.PlaneGeometry(48,48),alloy(0xffffff,.34,.58,deck));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
floor.material.bumpMap=deck;floor.material.bumpScale=.016;
ring(11.25,.065,.035,steel);ring(10.1,.08,.06,steel);ring(9.96,.085,.03,black);
const intactWorks=new T.Group();world.add(intactWorks);
// 每盏外环灯对应一个频段，合并到一次实例绘制，停机时恢复固定照明。
const strip=new T.InstancedMesh(cube,glow(0xffffff),24);
const stripWarm=new T.Color(0xffae32),stripCool=new T.Color(0xeafffa);
const stripLevels=new Float32Array(24);
function updateStrip(running,mix=1,from=null){
 for(let i=0;i<24;i++){
  const target=running?.23+Math.min(.77,.85*bands[i+3]+.27*attack):1;
  const v=mix===1?target:from[i]+(target-from[i])*mix;
  stripLevels[i]=v;
  strip.setColorAt(i,color.copy(i%3?stripCool:stripWarm).multiplyScalar(v))
 }
 strip.instanceColor.needsUpdate=true
}
updateStrip(false);intactWorks.add(strip);
for(let i=0;i<120;i++){
 let a=i*tau/120;radial(i%15<4?yellow:iron,a,11.17,.065,.55,.08,.13);
 if(i%5===0){radial(black,a,10,.11,.66,.12,.23);dummy.rotation.set(0,a,0);dummy.position.set(Math.sin(a)*10,.18,Math.cos(a)*10);
  dummy.scale.set(.51,.03,.095);dummy.updateMatrix();strip.setMatrixAt(i/5,dummy.matrix)}
}
// 固定外环的螺母与钢制垫圈
for(let [r,h,mat,n] of [[.079,.038,iron,16],[.056,.087,steel,6]]){
 const bolts=new T.InstancedMesh(new T.CylinderGeometry(r,r,h,n),mat,160);
 for(let i=0;i<160;i++){
  const a=(Math.floor(i/2)+.13)*tau/80,d=i%2?10.96:10.27;
  bolts.setMatrixAt(i,new T.Matrix4().makeTranslation(Math.sin(a)*d,h/2,Math.cos(a)*d))
 }
 bolts.castShadow=true;intactWorks.add(bolts)
}
// 环形厂房、走道及双轨
const walls=[];
function finishBatch(group){
 for(const [mat,list] of batches){const m=new T.InstancedMesh(cube,mat,list.length);list.forEach((v,i)=>m.setMatrixAt(i,v));m.castShadow=m.receiveShadow=!mat.isMeshBasicMaterial;group.add(m)}
 batches.clear()
}
finishBatch(intactWorks);
for(let k=0;k<4;k++){
 let a=k*tau/4;
 function part(m,x,y,z,w,h,d){box(m,x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a),w,h,d,a)}
 part(iron,0,8,23.7,48,17,.5);
 part(enamel,0,1.45,23.33,46,2.9,.14);
 part(cream,0,2.9,23.24,46,.09,.16);
 part(black,0,6.3,21.8,46,.34,2.9);
 part(yellow,0,7.55,20.47,46,.07,.07);
 part(steel,0,6.96,20.47,46,.05,.05);
 for(let i=-22;i<=22;i++)part(iron,i,7,20.47,.06,1.15,.06);
 for(let i=-22;i<=22;i+=4){
  part(black,i,6,23, .74,13,1);part(steel,i,6,22.45,.48,13,.16);
  part(iron,i,.8,22.2,1.2,1.6,1.3);part(yellow,i,1.42,21.5,1.19,.22,.1);
  for(let y of [3.4,8.4]){part(black,i+2,y,23,3,.42,.6);part(light,i+2,y,22.65,2.65,.22,.12)}
  if(i<22){
   part(black,i+2,1.47,23.1,2.8,1.7,.16);
   for(let j=0;j<9;j++)part(iron,i+2,.78+j*.17,22.96,2.68,.09,.18);
   part(iron,i,7.9,22.54,.41,14,.3);
   for(let j=0;j<8;j++)part(black,i,1+j*1.5,22.27,.38,.12,.15);
   for(let j=0;j<5;j++)part(steel,i+.6+j*.69,11.2,23.19,.09,3.4,.16);
  }
 }
 for(let y of [5,5.5,10])part(steel,0,y,21.8,46,.24,.32);
 const side=new T.Group();walls.push(side);world.add(side);finishBatch(side);
 const pipeRack=new T.Group();pipeRack.rotation.y=a;side.add(pipeRack);
 for(let i=0;i<3;i++){
  let r=[.25,.18,.11][i],y=3.94+i*.46;
  let tube=new T.Mesh(new T.CylinderGeometry(r,r,43,20),[enamel,rust,cream][i]);tube.rotation.z=Math.PI/2;tube.position.set(0,y,21.72);pipeRack.add(tube);
  const collars=new T.InstancedMesh(new T.CylinderGeometry(r+.055,r+.055,.11,16),steel,22);
  for(let j=0;j<22;j++)collars.setMatrixAt(j,new T.Matrix4().makeRotationZ(Math.PI/2).setPosition(j*2-21,y,21.72));
  pipeRack.add(collars)
 }
 // 走道边缘的检修箱、分段警示标记和信号灯
 for(let x of [-12,0,12]){
  part(black,x,.09,16.98,1.88,.18,1.04);
  part(enamel,x,.76,16.98,1.72,1.28,.91);
  part(iron,x,1.43,16.98,1.82,.1,1.02);
  part(black,x,.79,16.51,1.52,1.05,.05);
  for(let s of [-1,1]){
   part(enamel,x+s*.374,.79,16.47,.72,1,.055);
   part(cream,x+s*.374,1.15,16.43,.38,.1,.02);
   part(steel,x+s*.13,.8,16.41,.045,.2,.05);
   for(let y=0;y<4;y++)part(iron,x+s*.374,.4+y*.06,16.43,.45,.036,.045)
  }
  part(iron,x,1.53,16.98,.32,.12,.32);part(redLamp,x,1.7,16.98,.21,.23,.21)
 }
 part(black,0,.06,15.7,30,.15,.7);part(steel,0,.26,15.7,30,.17,.25);
 for(let i=-15;i<=15;i++){part(iron,i,.12,15.7,.19,.24,1.05);part(black,i,.21,16.05,.1,.12,.1);part(steel,i,.24,15.32,.1,.12,.1)}
 part(black,0,.04,15.13,30,.08,.14);
 for(let i=-17;i<=17;i+=2)part(black,i,1.27,18,.36,.081,.081);
 for(let i=-18;i<=18;i+=2){part(iron,i,.65,18,.09,1.3,.09);part(steel,i,.09,18,.32,.18,.32)}
 for(let y of [.64,1.27])part(y>1?yellow:iron,0,y,18,36,.075,.075);
 for(let i of [-10,10]){part(iron,i,.75,19.2,1.4,1.5,1.4);part(yellow,i,1.25,19.2,1.45,.22,1.45);part(amber,i,1.62,19.2,.26,.25,.26)} finishBatch(intactWorks);
}
finishBatch(world);world.add(new T.HemisphereLight(0xd9efe9,0x5b6e78,1.02));
function sun(x,y,z,c,p){let s=new T.DirectionalLight(c,p);s.position.set(x,y,z);world.add(s);return s}
const key=sun(-15,27,-16,0xfff1cf,2.45);
key.castShadow=true;key.shadow.mapSize.set(1024,1024);
Object.assign(key.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.1,far:76});key.shadow.camera.updateProjectionMatrix();
key.shadow.normalBias=.022;key.shadow.bias=-.00013;
sun(8,5,4,0xc5e8ff,.61);
for(let x of [-9,9]){
 let l=new T.PointLight(x<0?0xffc87f:0xc4f2ff,72,22,2);l.position.set(x,6,-5);world.add(l)
}
const blastLight=new T.PointLight(0xff6814,0,42,1.4);blastLight.position.y=4;world.add(blastLight);
// 单张贴图上半为方帽，下半为带凹槽的棒身
const metal=tex(256,512,(g)=>{
 g.fillStyle='#525c65';g.fillRect(0,0,256,512);
 for(let x=0;x<256;x++){g.fillStyle='hsl(205,10%,'+(24+11*Math.sin(x*.08)+rand()*7)+'%)';g.fillRect(x,256,1,256)}
 for(let y of [258,274,286,346,422,480]){g.fillStyle='#12191f';g.fillRect(0,y,256,5);g.fillStyle='#a7adb0';g.fillRect(0,y+5,256,2)}
 for(let x of [24,202]){g.fillStyle='#181e23';g.fillRect(x,298,30,205)}
 g.fillStyle='#eef3f3';g.fillRect(3,3,248,248);g.fillStyle='#737d81';g.fillRect(10,10,244,244);
 const grad=g.createLinearGradient(0,0,240,256);grad.addColorStop(0,'#bac2c6');grad.addColorStop(.52,'#eff2ee');grad.addColorStop(1,'#939fa4');g.fillStyle=grad;g.fillRect(12,12,232,232);
 for(let [r,c] of [[45,'#f8faf9'],[42,'#667076'],[35,'#a4adb0'],[23,'#333b42'],[16,'#777f83']])circle(g,128,128,r,c);
 for(let x of [34,222])for(let y of [34,222])circle(g,x,y,7,'#60686d');
 for(let i=0;i<1400;i++){g.fillStyle=i%3?'#120e0817':'#faffff36';g.fillRect(rand()*256,rand()*256,rand()*94,rand()*1.7)}
 g.fillStyle='#464a46';g.font='bold 17px monospace';g.fillText('К–04',107,218);
 grain(g,256,512,35)
});
const geo=machineRod(),farRod=machineRod(false,true);
const data=[];
for(let i=-24;i<=24;i++)for(let j=-24;j<=24;j++){
 let r=Math.hypot(i,j);if(r>23.8)continue;
 let u=rand(),a=Math.atan2(j,i);
 data.push({x:i*.41,z:j*.41,r:r/24,a,h:0,c:u<.017?0xeeb32f:u<.022?0xd16b46:u<.16?0x78878f:0xc8d0d1,v:.72+rand()*.34,vy:10+rand()*17,vx:i*.36+rand()*14-7,vz:j*.36+rand()*14-7,delay:rand()*.13})
}
const rods=new T.InstancedMesh(geo,alloy(0xffffff,.48,.49,metal),data.length);rods.frustumCulled=false;rods.instanceMatrix.setUsage(T.DynamicDrawUsage);
rods.castShadow=true;rods.receiveShadow=true;
data.forEach((o,i)=>{
 rods.setColorAt(i,color.setHex(o.c).multiplyScalar(o.v));
 const j=16*i+12;rods.instanceMatrix.array[j]=o.x;rods.instanceMatrix.array[j+2]=o.z;
 o.pulse=Math.round(64*o.r);o.band=3+Math.floor(o.r*24);o.fall=Math.min(1,(1-o.r)*6);
 // 用独立种子分配每根棒的偏差和慢变化相位，不改变厂房及残骸的随机布局。
 let seed=Math.imul(i+1,0x9e3779b1);
 seed=Math.imul(seed^(seed>>>16),0x85ebca6b);
 seed^=seed>>>13;
 o.bias=(seed&1023)/511.5-1;
 o.phase=((seed>>>10)&4095)*tau/4096;
 o.rate=1.6+(seed>>>22)*.0024;
 // 每根棒的射线在建模时固定。中央垂直，边缘与竖直方向的夹角最多 10 度。
 const angle=clamp((o.r-.22)/.77,0,1)*Math.PI/18;
 o.dirX=Math.cos(o.a)*Math.sin(angle);
 o.dirY=Math.cos(angle);
 o.dirZ=Math.sin(o.a)*Math.sin(angle);
 o.speed=1.28*(20+o.vy);
 o.launch=(.085+o.r*.12+o.delay*.75)/1.28
});world.add(rods);

// 将相邻四根棒的索引预先存好，俯视时依据邻近遮挡加深谷底。
const capColors=rods.instanceColor.array.slice(),neighbors=new Uint16Array(data.length*4);
rods.instanceColor.setUsage(T.DynamicDrawUsage);
{
 const grid=new Map(),slot=o=>Math.round(o.x/.41)*64+Math.round(o.z/.41);
 data.forEach((o,i)=>grid.set(slot(o),i));
 data.forEach((o,i)=>{
  const k=slot(o);
  for(const [j,d] of [1,-1,64,-64].entries())neighbors[4*i+j]=grid.get(k+d)??i;
  o.shade=1
 })
}
function shadeRods(moving){
 const target=rods.instanceColor.array;
 for(let i=0;i<data.length;i++){
  const o=data[i];
  let shade=1;
  if(moving){
   let cover=0;
   for(let j=4*i;j<4*i+4;j++)cover+=clamp(data[neighbors[j]].h-o.h,0,.55);
   shade=1+Math.min(.24,(o.h-.14)*.12)-.2*cover
  }
  o.shade=shade;
  const k=i*3;
  target[k]=capColors[k]*shade;target[k+1]=capColors[k+1]*shade;target[k+2]=capColors[k+2]*shade
 }
 rods.instanceColor.needsUpdate=true
}
