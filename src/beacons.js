// 外环旋转警示灯。灯体、扫光与光晕各自批量绘制，不增加实时光源和阴影贴图。
const beacons={level:0,peak:0,phase:0,power:0,speed:0,red:false};
const beaconColors=['#526068','#20ff79','#ffcb10','#ff2410'];
const beaconWhite=new T.Color(0xffffff);
const beaconPosts=Array.from({length:8},(_,i)=>{
 const a=tau*(i+.5)/8;
 return {x:10.63*Math.sin(a),z:10.63*Math.cos(a),offset:i*.79,angle:0}
});
function beaconGlass(){
 return tex(256,128,(g,w,h)=>{
  // 旋转反光罩和玻璃折射纹共用一张环绕贴图。
  for(let i=0;i<w;i++){
   const a=(i/w-.5)*tau,beam=Math.max(0,Math.cos(a));
   const v=Math.round(130+106*beam**6+16*beam**64+3*Math.sin(40*a));
   g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(i,0,1,h)
  }
  for(let j=14;j<101;j+=10){
   g.fillStyle='#00000038';g.fillRect(0,j,w,2);
   g.fillStyle='#ffffff63';g.fillRect(0,j+2,w,1)
  }
  g.fillStyle='#ffffff63';g.fillRect(0,104,w,3)
 })
}
// 贴在地面上的柔边光斑。近处保留漫反射，只有朝向反光板的一侧形成长光束。
function beaconLightMap(spot){
 return tex(192,192,(g,w)=>{
  const im=g.createImageData(w,w),p=im.data;
  for(let i=0;i<w*w;i++){
   const x=(i%w+.5)/96-1,y=(Math.floor(i/w)+.5)/96-1;
   const r=Math.hypot(x,y),f=Math.max(0,1-r);
   const v=spot ? .30*Math.exp(-22*r*r)+1.06*f**1.24*Math.max(0,y/Math.max(.001,r))**9 :
    .6*f**4+.4*Math.exp(-42*r*r);
   p[i*4]=p[i*4+1]=p[i*4+2]=255;p[i*4+3]=255*v
  }
  g.putImageData(im,0,0)
 })
}
const beaconBeamMap=beaconLightMap(true),beaconGlowMap=beaconLightMap(false);
const beaconRig=makeBeaconRig();
function makeBeaconRig(){
 if(renderer.compat)return null;
 const lathe=points=>new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),24);
 const stand=lathe([[.39,0],[.39,.14],[.32,.18],[.24,.19],[.24,.62],[.33,.68],[.33,.78],[.3,.8],[0,.8]]);
 const band=new T.CylinderGeometry(.246,.246,.155,20,1,true);
 const rim=lathe([[.34,.68],[.34,.715],[.29,.72],[.29,.78],[.33,.78],[.33,.81],[.29,.82]]);
 const cage=new T.CylinderGeometry(.014,.014,.49,5);
 function mount(geo,mat,x,y,z){
  const part=new T.Mesh(geo,mat);part.position.set(x,y,z);intactWorks.add(part)
 }
 for(const {x,z} of beaconPosts){
  mount(stand,gunmetal,x,0,z);mount(band,yellow,x,.43,z);mount(rim,brightSteel,x,0,z);
  for(let i=0;i<4;i++){
   const a=i*tau/4+.3;
   mount(cage,gunmetal,x+.298*Math.sin(a),1.045,z+.298*Math.cos(a))
  }
 }
 const lens=lathe([[.286,.80],[.295,.85],[.28,1.22],[.264,1.29],[.20,1.34],[.09,1.37],[0,1.37]]);
 function batch(geo,options){
  const m=new T.InstancedMesh(geo,new T.MeshBasicMaterial(options),beaconPosts.length);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;intactWorks.add(m);
  return m
 }
 const addLight={transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false};
 const glass=batch(lens,{map:beaconGlass()});
 const sweep=batch(new T.PlaneGeometry(7.4,7.4).rotateX(-Math.PI/2),{...addLight,map:beaconBeamMap});
 const glow=batch(new T.PlaneGeometry(3.6,3.6),{...addLight,map:beaconGlowMap});
 glow.setColorAt(0,color.setScalar(1));
 return {glass,sweep,glow,tint:new T.Color(),matrix:new T.Matrix4(),toward:new T.Vector3()}
}
// 无 WebGL 时复用同样的灯位、转角和光斑。各颜色首次使用时才生成缓存。
const beaconTints=[];
function drawBeacons(ctx,scale,tilt,up,sin,cos,front){
 const b=beacons;
 if(b.level&&!beaconTints[b.level]){
  beaconTints[b.level]=[beaconBeamMap,beaconGlowMap].map(map=>{
   const c=document.createElement('canvas');c.width=c.height=192;
   const g=c.getContext('2d');g.drawImage(map.image,0,0);
   g.globalCompositeOperation='source-in';g.fillStyle=beaconColors[b.level];g.fillRect(0,0,192,192);
   return c
  })
 }
 for(const {x,z,angle} of beaconPosts){
  const depth=x*sin+z*cos;
  if((depth>=0)!==front)continue;
  const a=angle-yaw;
  ctx.save();ctx.translate((x*cos-z*sin)*scale,depth*scale*tilt);ctx.scale(scale,scale);
  if(b.power){
   ctx.save();ctx.scale(1,tilt);ctx.rotate(-a);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=b.power;
   ctx.drawImage(beaconTints[b.level][0],-3.7,-3.7,7.4,7.4);ctx.restore()
  }
  function cap(y,r,c){
   ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,-y*up,r,r*tilt,0,0,tau);ctx.fill()
  }
  cap(0,.4,'#14181b');ctx.fillStyle='#242b2f';ctx.fillRect(-.26,-.8*up,.52,.8*up);
  ctx.fillStyle='#d69926';ctx.fillRect(-.26,-.53*up,.52,.16*up);
  cap(.78,.35,'#a7aba7');cap(.8,.315,'#242a2c');
  ctx.fillStyle=beaconColors[0];ctx.fillRect(-.29,-1.25*up,.58,.43*up);cap(1.25,.29,beaconColors[0]);
  if(b.power){
   ctx.globalAlpha=b.power;ctx.fillStyle=beaconColors[b.level];
   ctx.fillRect(-.29,-1.25*up,.58,.43*up);cap(1.25,.29,beaconColors[b.level]);
   circle(ctx,.21*Math.sin(a),-1.24*up+.21*tilt*Math.cos(a),.092,'#fffbd9');
   ctx.globalCompositeOperation='lighter';ctx.globalAlpha=b.power*(.42+.58*Math.max(0,Math.cos(a))**7);
   ctx.drawImage(beaconTints[b.level][1],-1.8,-1.8-1.1*up,3.6,3.6)
  }
  ctx.restore()
 }
}
function updateBeacons(dt,t,lift,playing){
 const b=beacons;
 if(t>=0){
  if(t>.43&&!b.level)return;
  b.level=0;b.red=false;b.peak=b.power=b.speed=0
 }else{
  // 快升慢降，黄灯进、退使用不同阈值，避免鼓点之间反复跳色。
  b.peak+=(lift-b.peak)*(1-Math.exp(-dt*(lift>b.peak?24:2.8)));
  const duration=music.duration,now=music.currentTime;
  const timed=explode&&Number.isFinite(duration)&&duration>0;
  const warning=timed?Math.min(3,duration*.12):0;
  // 只读随机事件预算。已进入预警时放宽退出门槛，弱拍不会立刻撤警。
  const imminent=timed&&randomTrip&&tripBudget<=tripRate(now/duration,b.peak)*warning*(b.red?1.45:1)/duration;
  b.red=timed&&playing&&(duration-now<=warning||imminent);
  const on=playing&&(lift>.0001||b.peak>.002||b.red);
  if(on){
   const strong=b.peak>=(b.level===2 ? .76 : .98);
   b.level=b.red?3:strong?2:1
  }else if(!explode&&b.level===3)b.level=b.peak>.8?2:1;
  const target=on?1:!playing&&drive.mix<1?Math.min(b.power,1-drive.mix):0;
  b.power+=(target-b.power)*(1-Math.exp(-dt*(on?15:8)));
  if(!on&&(b.power<.004||flatRods)){b.power=0;b.level=0}
  const rate=[0,.52,.87,1.32][b.level]*tau*b.power;
  b.speed=b.level?b.speed+(rate-b.speed)*(1-Math.exp(-dt*7)):0;
  b.phase=(b.phase+b.speed*dt)%tau
 }
 const rig=beaconRig;
 if(rig){
  rig.tint.set(beaconColors[b.level]);
  rig.glass.material.color.set(beaconColors[0]).lerp(rig.tint,b.power).multiplyScalar(1+.34*b.power);
  rig.toward.set(0,0,.35).applyQuaternion(camera.quaternion);
  rig.sweep.material.color.copy(rig.tint);
  rig.sweep.visible=rig.glow.visible=b.power>0;
  rig.sweep.material.opacity=rig.glow.material.opacity=b.power
 }
 for(let i=0;i<beaconPosts.length;i++){
  const post=beaconPosts[i],{x,z}=post,a=post.angle=b.phase+post.offset;
  if(!rig)continue;
  const m=rig.matrix;
  rig.glass.setMatrixAt(i,m.makeRotationY(a+Math.PI).setPosition(x,0,z));
  if(!b.power)continue;
  rig.sweep.setMatrixAt(i,m.makeRotationY(a).setPosition(x,.025,z));
  const v=rig.toward;
  rig.glow.setMatrixAt(i,m.makeRotationFromQuaternion(camera.quaternion).setPosition(x+v.x,1.12+v.y,z+v.z));
  const facing=Math.max(0,Math.cos(a-Math.atan2(camera.position.x-x,camera.position.z-z)));
  rig.glow.setColorAt(i,color.copy(rig.tint).lerp(beaconWhite,.035+.32*facing**12).multiplyScalar(.21+.79*facing**7))
 }
 if(rig){
  rig.glass.instanceMatrix.needsUpdate=true;
  if(b.power){
   rig.sweep.instanceMatrix.needsUpdate=rig.glow.instanceMatrix.needsUpdate=true;
   rig.glow.instanceColor.needsUpdate=true
  }
 }
}
