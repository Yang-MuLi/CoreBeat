// 完整厂房与损毁厂房共用镜头和方位。切换组的可见性，不覆盖原有几何数据。
const hallRuin=new T.Group(),brokenWalls=[],sideFires=[],looseParts=[];
world.add(hallRuin);hallRuin.visible=false;
const cleanRings=world.children.filter(o=>o.geometry?.type==='TorusGeometry');
const workLights=world.children.filter(o=>o.isPointLight&&o.position.y===6);
const debrisMat=alloy(0x777069,.19,.88,cinder),buckled=alloy(0x524338,.59,.67,cinder);
const burnedWall=alloy(0x3b3532,.34,.89,cinder);
const stormDeck=tex(2048,2048,(g,w)=>{
 g.drawImage(deck.image,0,0,w,w);
 const p=g.getImageData(0,0,w,w),d=p.data;
 for(let y=0;y<w;y+=2)for(let x=0;x<w;x+=2){
  const u=(x/w-.5)*48,v=(y/w-.5)*48,r=Math.hypot(u,v);
  const s=fractal(u*.47,v*.47)+.36*noise(Math.atan2(u,v)*32,r*.19);
  const factor=clamp(.28+s*.84+.17*Math.sin(r*2+s*4),.15,.88);
  for(let j=0;j<2;j++)for(let k=0;k<2;k++){
   let b=4*((y+j)*w+x+k),l=rand()*19+8;
   d[b]=l+d[b]*factor;d[b+1]=l*.88+d[b+1]*factor*.85;d[b+2]=l*.81+d[b+2]*factor*.79
  }
 }
 g.putImageData(p,0,0);
 g.translate(w/2,w/2);
 for(let i=0;i<390;i++){
  g.save();g.rotate(rand()*tau);g.translate(420+rand()*412,0);
  g.beginPath();g.moveTo(0,0);let x=0,y=0;
  for(let j=0;j<6+rand()*9;j++){
   x+=rand()*19;y+=rand()*27-13;g.lineTo(x,y)
  }
  g.lineWidth=rand()*4+.7;g.strokeStyle='#100c0ad9';g.stroke();
  g.translate(1.6,2);g.strokeStyle='#bca58b30';g.lineWidth=.8;g.stroke();g.restore()
 }
 for(let i=0;i<5100;i++){
  const x=rand()*w-w/2,y=rand()*w-w/2,s=.4+rand()**4*11;
  g.fillStyle='#120e0cc7';g.fillRect(x,y,s*.8,s*.53);g.fillStyle='#978c7a8c';g.fillRect(x,y,s*.6,1)
 }
});
ruined.map=stormDeck;ruined.bumpMap=stormDeck;ruined.bumpScale=.065;
const ruinBatch=new Map();
function wreckBox(mat,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
 if(!ruinBatch.has(mat))ruinBatch.set(mat,[]);
 ruinBatch.get(mat).push(dummy.matrix.clone())
}
function placeWreck(group){
 for(const [mat,arr] of ruinBatch){
  const inst=new T.InstancedMesh(cube,mat,arr.length);
  arr.forEach((m,i)=>inst.setMatrixAt(i,m));inst.castShadow=inst.receiveShadow=true;group.add(inst)
 }
 ruinBatch.clear()
}
// 每一面墙都有不同的断口、斜撑、塌下的走道与悬吊的线缆。
for(let k=0;k<4;k++){
 const a=k*tau/4,side=new T.Group(),base=new T.Group();
 side.rotation.y=base.rotation.y=a;brokenWalls.push(side);world.add(side);hallRuin.add(base);
 side.visible=false;
 wreckBox(black,0,7.2,24.9,49,16,.8);
 for(let j=0;j<12;j++){
  const x=j*4-22,h=3+rand()*12,tilt=(rand()-.5)*.33;
  wreckBox(burnedWall,x,h/2,23.93,3.86,h,.23,0,tilt*.35,tilt*.3);
  wreckBox(ashSteel,x-1.95,h*.45,23.2,.48,h+2,.45,tilt,0,tilt*.45);
  for(let i=0;i<8;i++){
   const y=rand()*h;
   wreckBox(i%3?buckled:iron,x+rand()*3-1.5,y,23.22,.26+rand()*1.34,.6+rand()*1.8,.15,rand()*.38,rand()*.39,rand()*.56)
  }
  if(j%3!==1){
   const r=(rand()-.5)*.83;
   wreckBox(ashSteel,x,5.2,21.8,4.3,.28,2.4,.45,0,r);
   wreckBox(buckled,x,5.8,20.9,4.2,.09,.13,.4,0,r);
   for(let i=-1;i<=1;i++)wreckBox(buckled,x+i,5.52+r*i,20.91,.08,1,.08,.19,0,r)
  }
  if(j%2)pipe([[x,9,23],[x+.4,6.5,22.6],[x+1,3.4,21.8],[x+1.3,1.6,21],[x+2,1,21.1]],.08,black,side);
  for(let i=0;i<3;i++){
   let y=3.5+i*.33;
   pipe([[x-2,y,22.6],[x-.7,y+.11,22.2],[x+.44,y-.2,21.9],[x+rand()*2,y-rand()*3,21.3]],.105,i===1?oxide:ashSteel,side)
  }
 }
 placeWreck(side);
 for(let i=-18;i<18;i+=2){
  const x=i+.3,z=16+rand()*.8;
  const r=(rand()-.5)*.83;
  wreckBox(buckled,x,.15+Math.abs(r),z,2.26,.22,.25,0,r,r);
  wreckBox(ashSteel,x,.28+Math.abs(r),z+.09,2.25,.084,.31,0,r,r);
  if(rand()<.73){
   const lean=.21+rand()*1.2;
   wreckBox(ashSteel,x,.58,18.1,.108,1.5,.107,lean,0,r);
   wreckBox(rand()<.3?yellow:oxide,x+.77,.68+.63*Math.cos(lean),18.1+.65*Math.sin(lean),1.91,.076,.084,.53,r,r)
  }
 }
 for(let j=0;j<6;j++){
  const x=-17+j*6+rand()*2,z=17.5+rand()*3,tilt=rand()*1.4;
  wreckBox(ashSteel,x,.67,z,1.41,1.46,1.05,tilt,rand(),.25);
  wreckBox(buckled,x+.5,.43,z-1.4,1.26,.09,1.38,.35,rand(),.14);
  const angle=.26+rand()*.52;
  for(const s of [-1,1])wreckBox(ashSteel,x+.48*s,1.44,20,.12,.28,6,angle,.28,.24);
  for(let i=-2;i<=2;i++)wreckBox(oxide,x+i*.22,1.44-Math.sin(angle)*i,20+i*Math.cos(angle),1.15,.08,.1,angle,.28,.24)
 }
 placeWreck(base)
}
// 地坪碎片成簇堆叠，避开南侧主控盘，保证控制区仍可使用。
function clearDesk(x,z){return Math.abs(x)<11.6&&z>11.4&&z<16.5}
const piles=[];
for(let n=0;n<20;n++){
 let a=rand()*tau,r=11.4+rand()*11.7,x=Math.sin(a)*r,z=Math.cos(a)*r;
 if(clearDesk(x,z))continue;
 for(let i=0;i<17;i++){
  const f=rand(),u=x+(rand()-.5)*6*f,v=z+(rand()-.5)*6*f;
  if(clearDesk(u,v))continue;
  const size=.09+rand()**2*.84,h=Math.min(.75*size,(1-f)*(.16+rand()*.56));
  dummy.position.set(u,h,v);dummy.scale.set(size,.135+size*.84,size*1.35);dummy.rotation.set(rand()*tau,rand()*tau,rand()*tau);
  dummy.updateMatrix();piles.push(dummy.matrix.clone())
 }
}
const pileMesh=new T.InstancedMesh(rubble,debrisMat,piles.length);
piles.forEach((m,i)=>{pileMesh.setMatrixAt(i,m);pileMesh.setColorAt(i,color.setScalar(.19+rand()*.95))});
pileMesh.castShadow=pileMesh.receiveShadow=true;hallRuin.add(pileMesh);
for(let i=0;i<58;i++){
 const a=rand()*tau,r=10.3+rand()**1.35*11,x=r*Math.cos(a),z=r*Math.sin(a);
 if(clearDesk(x,z))continue;
 const length=.8+rand()*2.1,angle=rand()*.82;
 wreckBox([ashSteel,oxide,debrisMat,iron][i%4],x,.03+length*Math.sin(angle)*.36,z,.6+rand()*1.48,.07+rand()*.14,length,angle,rand()*tau,rand()*.42);
 looseParts.push([x,z,length,a+angle])
}
placeWreck(hallRuin);
for(const [x,z] of [[-13,-6],[14,4],[-6,-17],[9,-13],[-15,9],[16,-14],[-18,-15],[5,18]]){
 const lamp=new T.PointLight(0xff5614,0,6,1.7);lamp.position.set(x,1.25,z);sideFires.push(lamp);
 // 同已有局部火点共用动态灯数量，避免大量额外的逐像素灯光计算。
 for(let j=0;j<4;j++){
  const fire=j<2;
  const p=new T.Sprite(new T.SpriteMaterial({map:fogMaps[(fire?0:4)+j%4],transparent:true,depthWrite:false,blending:fire?T.AdditiveBlending:T.NormalBlending}));
  hallRuin.add(p);
  clouds.push({p,fire,persistent:true,a:rand()*tau,r:1,d:rand(),v:rand(),source:[x+rand()-.5,z+rand()-.5]})
 }
}
const deskDust=tex(960,192,(g,w,h)=>{
 for(let i=0;i<1200;i++){
  const x=rand()*w,y=rand()*h;
  if(x>297&&x<650&&y<140)continue;
  const r=.8+rand()**4*9;circle(g,x,y,r,'#26170d25')
 }
 for(let i=0;i<4;i++){
  let x=305+rand()*329,y=10;
  g.beginPath();g.moveTo(x,y);
  for(let j=0;j<6;j++){x+=rand()*14-7;y+=rand()*6;g.lineTo(x,y)}
  g.strokeStyle='#cde1d782';g.lineWidth=.7;g.stroke()
 }
});
function updateHall(t){
 updateWorkshop(t);
 const hit=t>.43;
 intactWorks.visible=!hit;cleanRings.forEach(m=>m.visible=!hit);
 hallRuin.visible=hit;
 for(let i=0;i<4;i++){
  brokenWalls[i].visible=hit&&i%2===0&&walls[i].visible;
  if(hit&&i%2===0)walls[i].visible=false
 }
 key.intensity=hit?1.74:2.45;
 workLights.forEach((l,i)=>{
  if(hit){
   const f=sideFires[i];l.position.copy(f.position);l.color.setHex(0xff681e);l.intensity=47+11*Math.sin(t*16+i)
  }else{
   l.position.set(i?9:-9,6,-5);l.color.setHex(i?0xc4f2ff:0xffc87f);l.intensity=72
  }
 });
 world.fog.color.setHex(hit?0x413831:0x283742);
 world.fog.density=(hit?.011:.009)/fit;
 if(hit){
  const f=clamp((t-.43)*1.9,0,1);hallRuin.scale.y=.07+.93*(1-(1-f)**3)
 }
}

// 外层封闭壳体覆盖所有允许的观察位置，内墙不再因相机接近而消失。
const shellMat=new T.MeshBasicMaterial({color:0x2d3536,side:T.BackSide,map:worn});
const enclosure=add(new T.BoxGeometry(112,72,112),shellMat,0,28,0);
for(const w of [...walls,...brokenWalls])w.scale.set(1.77,2.45,1.77);
const paving=tex(512,512,(g,w)=>{
 g.fillStyle='#454e4d';g.fillRect(0,0,w,w);
 for(let i=0;i<w;i+=64){
  g.fillStyle='#212929';g.fillRect(i,0,2,w);g.fillRect(0,i,w,2);
  g.fillStyle='#838a83';g.fillRect(i+2,0,1,w);g.fillRect(0,i+2,w,1)
 }
 for(let i=0;i<220;i++){
  const x=rand()*w,y=rand()*w,r=rand()*50;
  const s=g.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,'#1418155a');s.addColorStop(1,'#12171900');circle(g,x,y,r,s)
 }
 grain(g,w,w,24)
});
paving.wrapS=paving.wrapT=T.RepeatWrapping;paving.repeat.set(7,7);
const outerFloor=new T.PlaneGeometry(112,112,28,28),indices=outerFloor.index.array,keep=[];
for(let i=0;i<indices.length;i+=6){
 const tile=i/6,dx=tile%28-13.5,dz=Math.floor(tile/28)-13.5;
 if(Math.abs(dx)>5.5||Math.abs(dz)>5.5)keep.push(...indices.slice(i,i+6))
}
outerFloor.setIndex(keep);
const apron=add(outerFloor,alloy(0xb2bab4,.16,.8,paving),0,-.005,0);apron.rotation.x=-Math.PI/2;apron.receiveShadow=true;
for(let i=0;i<4;i++){
 const a=i*tau/4;
 for(let j=-48;j<=48;j+=6){
  const x=51*Math.sin(a)+j*Math.cos(a),z=51*Math.cos(a)-j*Math.sin(a);
  box(iron,x,30,z,.8,61,1.2,a);
  for(let y of [12,27,42,56])box(steel,x,y,z,6,.4,1.4,a);
  for(let y of [11,26,41])box(light,x-Math.sin(a),y,z-Math.cos(a),3.6,.22,.28,a)
 }
 for(let r of [26,34,38])radial(black,a,r,.03,2*r,.07,.32)
}
for(let i=-48;i<49;i+=8){box(iron,i,59,0,.7,1.8,108);box(iron,0,60,i,108,1.3,.9)}
const distant=new T.Group();world.add(distant);finishBatch(distant);
distant.traverse(m=>{m.castShadow=false});
