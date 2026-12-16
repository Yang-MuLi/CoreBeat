let since=-1,explode=true,clock=0,started=false,reduced=false;
// 破损版地面有真实开口，内壁低于地板，斜视时可以看到断层。
const coreBase=new T.Group();world.add(coreBase);coreBase.visible=false;
const floorClean=floor.material,ruined=floorClean.clone();
ruined.alphaMap=tex(1024,1024,g=>{g.fillStyle='white';g.fillRect(0,0,1024,1024);circle(g,512,512,209,'black')});
ruined.alphaTest=.5;
const noiseGrid=Float32Array.from({length:65536},()=>rand());
function noise(x,y){
 const ix=Math.floor(x),iy=Math.floor(y);
 let u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);
 const a=((iy&255)<<8)+(ix&255),b=((iy&255)<<8)+((ix+1)&255);
 return (noiseGrid[a]*(1-u)+noiseGrid[b]*u)*(1-v)+(noiseGrid[(a+256)&65535]*(1-u)+noiseGrid[(b+256)&65535]*u)*v
}
function fractal(x,y){
 let f=0;
 for(let j=0;j<6;j++){f+=noise(x,y)*(.51/2**j);x=x*2.08+12;y=y*2.08+31}
 return f
}
// 同一张炭化纹理也供低配置的 2D 路径采样。
const wells=tex(1024,1024,(g,w)=>{
 const im=g.createImageData(w,w),p=im.data;
 for(let i=0;i<w*w;i++){
  const x=i%w/32,y=(i/w|0)/32,r=Math.hypot(x-16,y-16)/16;
  const n=fractal(x,y),hot=Math.max(0,(.064-Math.abs(n-.52))*16)*Math.max(0,(noise(x*.38,y*.38)-.42)*2);
  const edge=clamp((r-.57)*3,0,1);
  let c=2+edge*(18+88*n*n+rand()*25)+rand()*6;
  p[4*i]=c+hot*(55+edge*226);p[i*4+1]=c*.89+hot**2*(19+edge*89);p[i*4+2]=c*.82+hot**4*20;
  p[i*4+3]=255*clamp((1.2-r)*5,0,1)
 }
 g.putImageData(im,0,0);
 for(let i=0;i<1850;i++){
  let a=rand()*tau,r=rand()**.48*506,x=512+Math.cos(a)*r,y=512+Math.sin(a)*r;
  g.save();g.translate(x,y);g.rotate(a+rand());g.fillStyle=rand()<.05?'#f57028':'#0d0c0bea';
  g.fillRect(0,0,rand()**3*39+1,rand()*12);g.restore()
 }
});
function depth(x,z){
 const r=Math.hypot(x,z);
 return -Math.min(6.7,Math.max(0,9.98-r)*(1.08+noise(x*.42,z*.42)*.64))-.06
}
const crater=new T.PlaneGeometry(20.8,20.8,110,110);crater.rotateX(-Math.PI/2);
const vertex=crater.attributes.position;
for(let i=0;i<vertex.count;i++){
 const x=vertex.getX(i),z=vertex.getZ(i);
 vertex.setY(i,depth(x,z)-rand()*.32)
}
crater.computeVertexNormals();
const pit=new T.Mesh(crater,new T.MeshBasicMaterial({map:wells}));coreBase.add(pit);
const soot=tex(1024,1024,(g,w)=>{
 const im=g.createImageData(w,w),p=im.data;
 for(let i=0;i<w*w;i++){
  const x=(i%w-512)/32,z=((i/w|0)-512)/32,r=Math.hypot(x,z);
  if(r<9.78)continue;
  const a=Math.atan2(z,x);
  const stain=(12.6-r)*.36+noise(a*37,r*.37)*.54+fractal(x,z)*.65-.68;
  p[4*i]=16;p[4*i+1]=12;p[4*i+2]=10;p[4*i+3]=clamp(stain,0,.96)*255
 }
 g.putImageData(im,0,0)
});
const char=new T.Mesh(new T.PlaneGeometry(32,32),new T.MeshBasicMaterial({map:soot,transparent:true,depthWrite:false}));
char.rotation.x=-Math.PI/2;char.position.y=.025;coreBase.add(char);
// 不规则碎石、扭曲的钢板、断裂的框架。落点在生成后固定，重建前不会消失。
const wreckage=[];
const cinder=tex(512,512,(g,w)=>{
 const im=g.createImageData(w,w),p=im.data;
 for(let i=0;i<w*w;i++){
  const x=i%w,y=Math.floor(i/w),u=fractal(x/44,y/44),v=noise(x*.2,y*.2);
  const c=clamp(45+156*u+v*63+rand()*71-(noise(x*.08,y*.08)<.15?65:0),12,250);
  p[i*4]=c;p[i*4+1]=c*.98;p[i*4+2]=c*.94;p[i*4+3]=255
 }
 g.putImageData(im,0,0)
});
function scatter(geometry,count,kind){
 const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({map:cinder,bumpMap:cinder,bumpScale:.1,roughness:.86,metalness:kind===0?.06:.52,side:T.DoubleSide}),count);
 mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const parts=[];
 for(let i=0;i<count;i++){
  let a=rand()*tau,r=kind===1?8.6+rand()*1.8:kind===2?7.9+rand()*2:rand()**.32*12.4;
  let x=r*Math.cos(a),z=r*Math.sin(a);
  const size=kind===0?.04+rand()**3*(r>10?.24:.38):.16+rand()*.45;
  const y=r>9.8?size*.26:depth(x,z)+size*.32;
  const s=kind===0?[size,.34*size+rand()*size*.55,size*(.56+rand())]:kind===1?[.24+rand()*1.3,.062+rand()*.13,.8+rand()*2.6]:[.09,.09,1+rand()*3.6];
  const rot=kind===1?[rand()*1.45,-a+1.5,rand()-.5]:[rand()*1.35,rand()*tau,rand()*1.6];
  parts.push({x,y,z,s,rot,delay:rand()*.29,flight:.75+rand()*1.85,arc:1+rand()*6,thrown:kind===0&&i<450});
  let tint=kind===0?(rand()<.42?0x817b72:0x423e37):(rand()<.72?0x5c6769:0x684b38);
  mesh.setColorAt(i,color.setHex(tint).multiplyScalar(.16+rand()*.96))
 }
 coreBase.add(mesh);wreckage.push({mesh,parts,previous:-1})
}
const rubble=new T.IcosahedronGeometry(1,0),rock=rubble.attributes.position;
for(let i=0;i<rock.count;i++){
 const x=rock.getX(i),y=rock.getY(i),z=rock.getZ(i);
 const radius=.47+.83*noise(8*x+5*z,9*y+11*z);
 rock.setXYZ(i,x*radius,y*radius,z*radius)
}
rubble.computeVertexNormals();scatter(rubble,710,0);
const bent=new T.BoxGeometry(1,1,1,1,1,6),pos=bent.attributes.position;
for(let i=0;i<pos.count;i++){const z=pos.getZ(i);pos.setY(i,pos.getY(i)+4*z*z+Math.sin(z*16)*.42+pos.getX(i)*z*2)}
bent.computeVertexNormals();scatter(bent,34,1);scatter(cube,36,2);
function fragments(t){
 for(const batch of wreckage){
  const {mesh,parts,previous}=batch;
  let changed=false;
  // 只更新还在运动的碎片。重建后第一帧重新写入所有实例。
  for(let i=0;i<parts.length;i++){
   const {x,y,z,s,rot,delay,flight,arc,thrown}=parts[i];
   if(previous>=(thrown?delay+.18+flight:.36+1/3))continue;
   const u=clamp((t-delay-.18)/flight,0,1),f=thrown?1-u:0;
   dummy.position.set(x*(1-f*.56),y*(1-f)+4*arc*f*u,z*(1-f*.56));
   dummy.rotation.set(rot[0]+5*f,rot[1]+9*f,rot[2]+2*f,'YXZ');
   dummy.scale.set(s[0],s[1],s[2]).multiplyScalar(thrown?Math.min(1,u*14):clamp((t-.36)*3,0,1));
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);changed=true
  }
  if(changed)mesh.instanceMatrix.needsUpdate=true;
  batch.previous=t
 }
}
// 分形噪声产生有细碎边沿和明暗层次的烟团，避免单色圆形光斑。
function plumeMap(index,fire){
 return tex(192,192,(g,w)=>{
  const im=g.createImageData(w,w),p=im.data;
  for(let i=0;i<w*w;i++){
   const x=(i%w-96)/96,y=((i/w|0)-96)/96;
   const n=fractal(2*x+index*7,2*y+3),b=fractal(5*x+index*13,5*y);
   let mass=clamp((.59-Math.hypot(x,y)+.94*(n-.39)+.42*(b-.5))*2.45,0,1);
   const v=fire?clamp(1.6*n+b*.6-.42,0,1):clamp(.2+n*.78+b*.27-y*.16,0,1);
   p[i*4]=fire?255:154*v;p[i*4+1]=fire?46+194*v*v:147*v;p[i*4+2]=fire?12+148*v**5:139*v;
   p[i*4+3]=mass*clamp((1-Math.hypot(x,y))*7,0,1)*255
  }
  g.putImageData(im,0,0)
 })
}
const fogMaps=Array.from({length:8},(_,i)=>plumeMap(i,i<4));
const vents=Array.from({length:13},()=>{const a=rand()*tau,r=6.6+rand()*2.3;return [r*Math.sin(a),r*Math.cos(a)]});
const clouds=Array.from({length:96},(_,i)=>{
 const fire=i<36||i>=70&&i<84,persistent=i>=70;
 const p=new T.Sprite(new T.SpriteMaterial({map:fogMaps[(fire?0:4)+i%4],transparent:true,depthWrite:false,blending:fire?T.AdditiveBlending:T.NormalBlending}));
 world.add(p);p.visible=false;
 return {p,fire,persistent,extra:!persistent&&i%3===0,a:rand()*tau,r:rand()**.5*9,d:rand(),v:rand(),source:vents[i%vents.length]}
});
const sparks=new T.InstancedMesh(cube,glow(0xffb04d),420);sparks.frustumCulled=false;world.add(sparks);
sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
// 从整个圆盘等距采样。火星的水平方向与速度在飞行中保持不变。
const sparkPaths=Array.from({length:sparks.instanceMatrix.count},(_,i)=>{
 const o=data[Math.floor(i*data.length/sparks.instanceMatrix.count)];
 return {o,angle:Math.atan2(o.vx,o.vz),speed:Math.hypot(o.vx,o.vz)}
});
const fires=vents.slice(0,3).map(([x,z])=>{const l=new T.PointLight(0xff5819,0,5,1.6);l.position.set(x,.45,z);world.add(l);return l});
let settled=false;
function burst(){
 wake();
 if(!explode||since>=0)return;
 for(const guard of guards.values()){guard.open=false;guard.closeAt=0}
 for(const batch of wreckage)batch.previous=-1;
 since=performance.now()/1000;music.pause();messageUntil=0;settled=false;
 playAccident()
}
function rebuild(){
 if(since<0)return;
 silenceAccident();wake();lastShadow=-1;since=-1;coreBase.visible=false;floor.material=floorClean;rods.visible=true;
 for(const o of data)o.h=.14;
 drive.running=false;drive.duration=0;drive.mix=1;emergencyLatched=false;
 clearSignal();started=false;reduced=false;
 if(music.ended)music.currentTime=0;
 resetTrip();
 notice('机组复原完毕　·　闭锁解除')
}
function fx(t){
 updateHall(t);
 coreBase.visible=t>.27;
 floor.material=coreBase.visible?ruined:floorClean;
 if(coreBase.visible&&!settled){fragments(t);settled=t>3.2}
 const flicker=.8+.13*Math.sin(t*18)+.07*Math.sin(t*31);
 blastLight.position.y=2+clamp(t*5,0,6);
 blastLight.intensity=t<0?0:Math.max(0,1-t/1.85)**2*5200*flicker;
 fires.forEach((l,i)=>{
  if(i<2){
   const deskOn=t<0;
   if(l.userData.deskOn!==deskOn){
    l.userData.deskOn=deskOn;
    l.position.copy(deskOn?l.userData.seat:l.userData.vent);
    l.color.setHex(deskOn?l.userData.tint:0xff5819);
    l.distance=deskOn?6.5:5
   }
  }
  l.intensity=t<0?(i<2?11:0):clamp(t-1,0,1)*(18+10*Math.sin(t*9+i)+6*Math.sin(t*17+i*4))
 });
 sparks.visible=t>=0&&t<2.75;
 if(sparks.visible){
  let live=0;
  for(let i=0;i<sparks.instanceMatrix.count;i++){
   if(lightBlast&&i%3===1)continue;
   const {o,angle,speed}=sparkPaths[i],v=t-o.delay*2;
   if(v<0)continue;
   const x=o.x*.38+o.vx*v,z=o.z*.38+o.vz*v,y=1+o.vy*v-11*v*v;
   if(y<=0)continue;
   dummy.position.set(x,y,z);dummy.rotation.set(-Math.atan2(o.vy-22*v,speed),angle,0,'YXZ');
   dummy.scale.set(.023,.023,.44*o.v);dummy.updateMatrix();sparks.setMatrixAt(live++,dummy.matrix)
  }sparks.count=live;sparks.instanceMatrix.needsUpdate=true
 }
 for(const {p,fire,persistent,extra,a,r,d,v,source} of clouds){
  p.visible=false;if(t<0||lightBlast&&extra)continue;
  let u,size,opacity;
  if(persistent){
   if(t<1.4)continue;
   u=(t/(fire?.7+v*.55:5+v*3)+d)%1;
   let [x,z]=source;
   const drift=fire?.4:2.3;
   p.position.set(x+Math.sin(a+t*.7)*u*drift+u*u*drift,fire?-.55+u*(1.25+v):u*(4+v*4),z+Math.cos(a)*u*drift);
   size=fire?(.68+v*1.85)*(1-.53*u):1+u*(3+v*2);
   opacity=Math.sin(u*Math.PI)*clamp((t-1.4)*.7,0,1)*(fire?flicker*.91:.29)
  }else{
   const s=t-d*(fire?.45:.85);
   u=s/(fire?1.25+v*.75:4.2+v*3.9);if(u<0||u>1)continue;
   const distance=r*(.41+1.16*Math.sqrt(u));
   p.position.set(Math.cos(a)*distance+u*u*2,.48+s*(fire?4+v*6:1.25+v*3),Math.sin(a)*distance);
   size=(fire?3.7+v*5:4+v*8)*Math.sqrt(u+.045);
   opacity=Math.min(1,s*8)*Math.pow(1-u,fire?1.2:.78)*(fire?1.55:1.12)
  }
  if(opacity<.014)continue;
  if(lightBlast&&!persistent)opacity*=1.22;
  p.visible=true;p.scale.set(size,size*(fire&&persistent?1.72:1.04),1);
  p.material.rotation=a+u*(v-.5)*2;p.material.opacity=Math.min(1,opacity);
  if(!fire)p.material.color.setScalar(persistent?.32:.11+u*.47)
 }
}
