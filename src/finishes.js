// 独立控制底色、粗糙度、磨损和反射，所有纹理都在本地生成。
function alloy(color,metalness,roughness,map=null){
 return new T.MeshStandardMaterial({color,metalness,roughness,map,envMapIntensity:1.14})
}
function machineRod(fracture=false,far=false){
 // 八边形倒角截面，保留棒身与方帽各自的 UV 区域。
 const xyz=[],st=[];
 function face(a,b,c,u,v,w){xyz.push(...a,...b,...c);st.push(...u,...v,...w)}
 function band(r,y){
  // 远景省略不到一个像素的四角小切面，保留帽沿和贴图。
  if(far)return [[-r,y,-r],[-r,y,r],[r,y,r],[r,y,-r]];
  const s=r-.024;
  return [[-r,y,-s],[-r,y,s],[-s,y,r],[s,y,r],[r,y,s],[r,y,-s],[s,y,-r],[-s,y,-r]]
 }
 const sections=[band(.188,-3.9),band(.188,-.126),band(.1975,-.11),band(.1975,-.019),band(.18,0)];
 if(fracture)sections[0].forEach((v,i)=>{v[1]+=[.13,-.28,.24,-.09,.35,-.16,.06,-.33][i]});
 const sides=sections[0].length;
 for(let i=0;i<sides;i++){
  const j=(i+1)%sides;
  for(let k=1;k<sections.length;k++){
   const a=sections[k-1],b=sections[k],v=.496+a[i][1]*.125,w=.496+b[i][1]*.125;
   face(a[i],a[j],b[i],[0,v],[1,v],[0,w]);
   face(b[i],a[j],b[j],[0,w],[1,v],[1,w])
  }
  const top=sections[4],uv=p=>[.5+p[0]*2.74,.75-p[2]*1.35];
  face([0,0,0],top[i],top[j],[.5,.75],uv(top[i]),uv(top[j]));
  face([0,fracture?-3.54:-3.9,0],sections[0][j],sections[0][i],[.5,.24],[0,.01],[1,.01])
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.computeVertexNormals();return g
}
// 反射环境对应厂房上方的采光带、侧墙灯和地坪。只作用于材质，不绘制背景。
if(!renderer.compat){
 const reflection=tex(1024,512,(g,w,h)=>{
  const b=g.createLinearGradient(0,0,0,h);
  for(const [v,c] of [[0,'#667174'],[.21,'#2a3638'],[.47,'#10181a'],[.6,'#727570'],[1,'#272928']])b.addColorStop(v,c);
  g.fillStyle=b;g.fillRect(0,0,w,h);
  for(let i=0;i<16;i++){
   const x=i*64;
   g.fillStyle=i%4?'#303b3e':'#f3f8fb';g.fillRect(x,55,51,117);
   g.fillStyle=i%4===1?'#ffe1ad':'#c7dbe7';g.fillRect(x,194,55,10);
   g.fillStyle='#0f1619';g.fillRect(x+54,50,5,207);
   for(let y=79;y<178;y+=30)g.fillRect(x,y,60,4);
   g.fillStyle='#f9ffff';g.fillRect(x,218,49,4)
  }
 });
 reflection.mapping=T.EquirectangularReflectionMapping;world.environment=reflection
}
const worn=tex(512,512,(g,w)=>{
 const im=g.createImageData(w,w),p=im.data;
 for(let i=0;i<w*w;i++){
  const x=i%w,y=Math.floor(i/w),edge=Math.min(x,y,w-x,w-y);
  const n=fractal(x/61,y/61),scrape=noise(x*.14,y*.15);
  const patina=clamp((.41-n)*4.5,0,1),chip=edge<4+n*7&&scrape>.55;
  const c=191+58*n+rand()*23-93*patina;
  p[i*4]=chip?226:c+28*patina;p[i*4+1]=chip?221:c-5*patina;p[i*4+2]=chip?209:c-25*patina;p[i*4+3]=255
 }
 g.putImageData(im,0,0);
 for(let i=0;i<2700;i++){
  g.fillStyle=i%4?'#302d2433':'#f9f7ee74';g.fillRect(rand()*w,rand()*w,1+rand()**5*59,rand()*1.5)
 }
});
const brushed=tex(512,512,(g,w)=>{
 g.fillStyle='#cdcdcd';g.fillRect(0,0,w,w);
 for(let j=0;j<9200;j++){g.fillStyle=rand()>.5?'#35353523':'#ffffff58';g.fillRect(rand()*w-60,rand()*w,rand()*213,.4+rand())}
 grain(g,w,w,20)
});
brushed.colorSpace=T.NoColorSpace;
for(const m of [steel,black,yellow,enamel,rust,cream,iron]){
 m.map=worn;m.roughnessMap=brushed;m.bumpMap=worn;m.bumpScale=m===steel?.001:.005
}
const brightSteel=alloy(0xe2dfd3,.85,.255,worn);brightSteel.roughnessMap=brushed;
const Bakelite=alloy(0x232622,.07,.39,worn);
const brass=alloy(0xc7a166,.72,.36,worn);
const gunmetal=alloy(0x414644,.78,.37,worn);
rods.material.roughnessMap=brushed;rods.material.bumpMap=metal;rods.material.bumpScale=.0022;
const grime=tex(1024,1024,(g,w)=>{
 const im=g.createImageData(w,w),p=im.data;
 for(let i=0;i<w*w;i++){
  const x=i%w,y=Math.floor(i/w),v=clamp(158+111*fractal(x/32,y/42)+rand()*32-110*noise(x/73,y/36)**4,55,255);
  p[4*i]=p[4*i+1]=p[4*i+2]=v;p[4*i+3]=255
 }
 g.putImageData(im,0,0)
});
grime.colorSpace=T.NoColorSpace;
for(const m of [floorClean,ruined]){m.roughnessMap=grime;m.roughness=.72;m.bumpScale=.023}
const surface=deck.image.getContext('2d');
surface.save();surface.resetTransform();surface.translate(1536,1536);surface.scale(64,64);
for(let k=0;k<4;k++){
 surface.rotate(Math.PI/2);
 for(let x of [11.7,14.2]){
  surface.fillStyle='#0e1515';surface.fillRect(x,-11.6,.85,23.2);
  for(let j=0;j<9;j++){
   surface.fillStyle='#414b48';surface.fillRect(x+.096*j,-11.6,.032,23.2)
  }
  for(let j=0;j<220;j++){
   const y=-11.6+j*.105;
   surface.fillStyle='#737978';surface.fillRect(x,y,.85,.026);
   surface.fillStyle='#2d3838';surface.fillRect(x,y+.026,.85,.026)
  }
 }
 for(let j=0;j<490;j++){
  const x=11.3+rand()*5,y=rand()*28-14;
  surface.fillStyle=j%3?'#231c1324':'#ecdbb838';surface.fillRect(x,y,.01+rand()*.024,.12+rand()**4*2)
 }
}
surface.restore();deck.needsUpdate=true;
// 外环分段压板、扳手孔和嵌入式警示条
for(let i=0;i<80;i++){
 const a=i*tau/80;
 radial(gunmetal,a,11.04,.047,.205,.068,.195);
 radial(brightSteel,a,11.04,.092,.096,.03,.094);
 radial(black,a,11.04,.111,.061,.014,.017);
 if(i%10===0){
  for(let j=-3;j<=3;j++)radial(j%2?yellow:black,a+.012*j,10.16,.095,.119,.046,.12)
 }
}
finishBatch(intactWorks);
function pipe(points,r,mat,parent=world){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 const tube=new T.Mesh(new T.TubeGeometry(curve,points.length*4,r,7,false),mat);
 tube.receiveShadow=tube.castShadow=true;parent.add(tube);return tube
}
for(let side of [-1,1]){
 for(let j=0;j<4;j++){
  const x=side*(15.01-j*.09);
  pipe([[x,.11,-12],[x,.17,-7],[x,.11,4],[x,.09,9.3],[x-.5*side,.12,10.7],[side*10,.11,11.7+j*.11],[side*8,.17,12.22+j*.13]],.042,j===2?rust:black,intactWorks)
 }
 for(let j=-11;j<=9;j+=2){
  box(steel,14.88*side,.172,j,.44,.038,.12);box(iron,14.88*side,.095,j,.52,.14,.15)
 }
}
finishBatch(intactWorks);
// 废墟中悬垂的电缆、烧蚀梁、断裂的小型管束和带残漆的扭曲面板。
const ashSteel=alloy(0x423c36,.55,.79,cinder),oxide=alloy(0x774b35,.47,.76,cinder);
for(let i=0;i<12;i++){
 const a=i*tau/12+rand()*.12,co=Math.cos(a),si=Math.sin(a),span=1+rand()*1.8;
 const point=(r,h,w)=>[co*r-si*w,h,si*r+co*w];
 const bend=rand()*2-1;
 for(let j=0;j<2+i%3;j++){
  const o=.096*j;
  pipe([point(10.4,.04,o),point(9.8,.25,o),point(9,.3+rand()*.64,o+bend*.32),point(8,-.65+rand()*.25,o+bend*.6),point(9-span,-.75-rand()*.8,o+bend)],j===0?.065:.03,j===0?oxide:black,coreBase)
 }
 if(i%2){
  const girder=new T.Group();coreBase.add(girder);
  girder.position.set(...point(8,.12,0));girder.rotation.order='YXZ';girder.rotation.y=-a+.1*bend;girder.rotation.z=(rand()-.36)*.65;girder.rotation.x=bend;
  for(let j of [-1,0,1]){
   const b=new T.Mesh(new T.BoxGeometry(span,j?.052:.27,j?.31:.06),ashSteel);
   b.position.y=j*.155;b.receiveShadow=b.castShadow=true;girder.add(b)
  }
 }
}
const scars=tex(1024,1024,(g,w)=>{
 g.translate(w/2,w/2);
 for(let i=0;i<185;i++){
  g.save();g.rotate(rand()*tau);g.translate(265+rand()*44,0);g.lineWidth=rand()*2.1+.35;g.strokeStyle='#160f0ac9';g.beginPath();g.moveTo(0,0);
  let x=0,y=0;
  for(let j=0;j<3+rand()*11;j++){x+=rand()*14;y+=rand()*21-10;g.lineTo(x,y)}
  g.stroke();g.restore()
 }
});
const cracks=new T.Mesh(new T.PlaneGeometry(36,36),new T.MeshBasicMaterial({map:scars,transparent:true,depthWrite:false}));
cracks.rotation.x=-Math.PI/2;cracks.position.y=.033;coreBase.add(cracks);

