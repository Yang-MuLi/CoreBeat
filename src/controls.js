// 护盖的转轴与开关分离，掀盖的点击不会继续传给按键。
const guards=new Map(),physicalKeys=new Map(),meters=[],sliders=new Map();
// 旋压件沿局部 Z 轴成形，剖面上的弧边在转动镜头时产生窄高光。
function turned(profile,material,parent,x=0,y=0,z=0){
 const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),64);
 g.rotateX(Math.PI/2);
 return hardware(g,material,x,y,z,parent)
}
function bevel(parent,m,x,y,z,w,h,d,r=.035){
 const a=w/2-r,b=h/2-r,s=new T.Shape();
 s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
 const g=new T.ExtrudeGeometry(s,{depth:d,bevelThickness:r,bevelSize:r,bevelSegments:3});
 return hardware(g,m,x,y,z,parent)
}
function buildButton([id,x,,,colour]){
 const stop=id==='stop',base=new T.Group(),plunger=new T.Group();
 desk.add(base);base.position.set(sx(x),sy(172),0);base.add(plunger);
 const rubber=alloy(0x171915,.09,.67,worn);
 turned([[0,0],[.61,0],[.623,.04],[.613,.077],[.57,.084],[0,.084]],rubber,base);
 turned([[.38,.07],[.56,.07],[.586,.1],[.586,.132],[.56,.153],[.46,.153],[.44,.125],[.38,.12]],stop?yellow:brightSteel,base);
 turned([[.31,.08],[.45,.08],[.458,.132],[.442,.17],[.396,.187],[.36,.179],[.34,.12]],gunmetal,base);
 const mat=new T.MeshPhysicalMaterial({color:colour,roughness:stop?.28:.19,roughnessMap:brushed,clearcoat:.8,clearcoatRoughness:.14,emissive:colour,envMapIntensity:1.65});
 const dark=alloy(stop?0x73150f:0x1d2420,.14,.39);
 const grip=new T.InstancedMesh(cube,stop?dark:gunmetal,56);
 for(let j=0;j<56;j++){
  let a=j*tau/56,r=stop?.505:.566;
  dummy.position.set(r*Math.sin(a),r*Math.cos(a),stop?.432:.116);
  dummy.rotation.set(0,0,-a);dummy.scale.set(.018,.045,stop?.085:.055);
  dummy.updateMatrix();grip.setMatrixAt(j,dummy.matrix)
 }
 (stop?plunger:base).add(grip);
 if(stop){
  // 红色急停常露，窄颈与宽帽独立于底座，按下后保持低位。
  turned([[0,.03],[.27,.03],[.27,.28],[.3,.31],[.37,.335],[.47,.355],[.512,.39],[.512,.475],[0,.475]],dark,plunger);
  turned([[.49,.46],[.523,.485],[.524,.517],[.513,.548],[.491,.573],[.455,.593],[.36,.608],[.21,.624],[0,.63]],mat,plunger);
  hardware(new T.TorusGeometry(.409,.008,8,64),dark,0,0,.601,plunger);
 }else{
  turned([[0,.03],[.35,.03],[.376,.2],[.376,.255],[.365,.273],[0,.273]],dark,plunger);
  turned([[.362,.232],[.381,.26],[.382,.295],[.363,.326],[.319,.343],[.233,.359],[0,.371]],mat,plunger);
  hardware(new T.TorusGeometry(.346,.011,8,64),mat,0,0,.333,plunger)
 }
 const lamp=new T.MeshPhysicalMaterial({color:0x222219,emissive:stop?0xff2410:0x8bff55,clearcoat:1,roughness:.18});
 const lens=hardware(new T.SphereGeometry(.06,18,12),lamp,sx(x+61),sy(211),.054);
 cylinder(x+61,211,.078,.037,.064,gunmetal);
 return {id,mat,plunger,lamp,stop}
}
let clickSound,feedbackEnd=0,feedbackKey='';
function clack(opening=false){
 if(muted||volumeSetting===0)return;
 try{
  const ac=context||(clickSound??=new AudioContext());if(ac.state==='suspended')ac.resume();
  for(const hz of opening?[420,1130]:[255,715]){
   const v=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime;
   v.type='triangle';v.frequency.setValueAtTime(hz,t);v.frequency.exponentialRampToValueAtTime(hz*.42,t+.032);
   gain.gain.setValueAtTime(.088*volumeSetting,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.055);
   v.connect(gain).connect(ac.destination);v.start(t);v.stop(t+.057)
  }
 }catch{}
}
function addGuard(id,x,y,w,h,pivotHeight,colour){
 const pivot=new T.Group();pivot.position.set(sx(x),sy(y),pivotHeight);desk.add(pivot);
 const span=w*panelWidth/W,depth=h*panelHeight/H;
 const tint=new T.MeshPhysicalMaterial({color:colour,roughness:.145,metalness:.14,clearcoat:1,clearcoatRoughness:.1,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.8});
 const rim=alloy(colour,.41,.31,worn);
 const lid=bevel(pivot,tint,0,-depth*.5,-.009,span,depth,.018,.013);
 lid.castShadow=false;lid.renderOrder=3;
 for(const sign of [-1,1]){
  bevel(pivot,rim,sign*(span*.5-.02),-depth*.5,-.021,.055,depth,.038,.012);
  const skirt=slab(tint,sign*(span*.5-.01),-depth*.5,-pivotHeight*.4,.024,depth,pivotHeight*.8,pivot);
  skirt.castShadow=false;
  slab(gunmetal,sign*(span*.39),0,-pivotHeight*.5,.13,.12,pivotHeight,pivot.parent).position.set(sx(x)+sign*span*.39,sy(y),pivotHeight*.5)
 }
 for(let i=-2;i<=2;i++){
  const hinge=hardware(new T.CylinderGeometry(.05,.05,span*.18,18),i%2?gunmetal:brightSteel,0,0,0,i%2?desk:pivot);
  hinge.rotation.z=Math.PI/2;
  if(i%2)hinge.position.copy(pivot.position);
  hinge.position.x+=i*span*.195
 }
 bevel(pivot,rim,0,-depth,-.022,span,.07,.045,.014);
 bevel(pivot,Bakelite,0,-depth,.028,span*.48,.095,.061,.015);
 for(let j=-2;j<=2;j++)slab(yellow,j*.079,-depth,.1,.04,.082,.012,pivot).rotation.z=-.48;
 guards.set(id,{id,x,y,w,h,pivot,lid,tint,colour,angle:0,open:false,closeAt:0})
}
function flipGuard(g){
 g.open=!g.open;g.closeAt=0;lastPanel=-100;
 clack(g.open);notice(g.open?'护盖开启　/　待执行　·　铰链复位':'护盖复位　/　LOCK')
}
function guardHit(e){
 const p=panelPoint(e);
 if(!renderer.compat){
  for(const g of guards.values()){
   if(g.id==='burst'&&since>=0)continue;
   if(g.angle>.6&&ray.intersectObject(g.lid,false).length)return {id:'lid-'+g.id}
  }
 }
 if(p)for(const g of guards.values()){
  if(g.id==='burst'&&since>=0)continue;
  if(g.open&&Math.abs(p[0]-g.x)<g.w*.53&&p[1]>g.y-40&&p[1]<g.y+10)return {id:'lid-'+g.id}
 }
}
function drawCovers(c){
 for(const g of guards.values()){
  if(g.id==='burst'&&since>=0)continue;
  const {x,y,w,h,angle}=g,visibleHeight=h*Math.cos(angle);
  c.save();c.translate(x,y);
  const glass=c.createLinearGradient(-w/2,0,w/2,visibleHeight);
  glass.addColorStop(0,'#dbfaff50');glass.addColorStop(.41,'#93dfff19');glass.addColorStop(.42,'#ffffff55');glass.addColorStop(.57,'#ffffff14');glass.addColorStop(1,'#97d7ff35');
  c.fillStyle=glass;c.fillRect(-w/2,0,w,visibleHeight);c.lineWidth=5;
  c.strokeStyle=g.id==='play'?'#83aca6':'#c39643';c.strokeRect(-w/2,0,w,visibleHeight);
  for(let i=-2;i<=2;i++){c.fillStyle=i%2?'#303330':'#c2c7bf';c.fillRect(i*w*.19-w*.084,-5,w*.18,10)}
  c.fillStyle='#161918';c.fillRect(-28,visibleHeight-5,56,10);
  for(let i=-2;i<=2;i++){c.fillStyle='#ffbd35';c.fillRect(i*10,visibleHeight-5,5,10)}
  c.restore()
 }
}
function embossKey(id,x,y,w,h){
 if(physicalKeys.has(id))return;
 const width=w*panelWidth/W,height=h*panelHeight/H;
 const group=new T.Group();desk.add(group);group.position.set(sx(x+w/2),sy(y+h/2),0);
 const base=bevel(desk,Bakelite,group.position.x,group.position.y,.024,width+.04,height+.04,.026,.02);
 lostControls.add(base);
 const rocker=['end','random','crescendo','mute'].includes(id);
 bevel(group,rocker?brass:gunmetal,0,0,.049,width-.026,height-.026,.056,rocker?.022:.034);
 const face=new T.PlaneGeometry(width-.088,height-.088);
 const uv=face.attributes.uv;
 for(let i=0;i<4;i++)uv.setXY(i,(x+w*uv.getX(i))/W,1-(y+h*(1-uv.getY(i)))/H);
 const top=hardware(face,keyFace,0,0,.141,group);top.castShadow=false;
 physicalKeys.set(id,group)
}
function analogMeter(side){
 const x=side*10.05;
 slab(iron,x,0,-.32,1.99,3.86,.55);
 slab(enamel,x,0,-.04,1.91,3.73,.09);
 const dial=tex(384,384,(g,w)=>{
  const aged=g.createRadialGradient(193,219,59,192,192,192);
  aged.addColorStop(0,'#f0e7ce');aged.addColorStop(.74,'#dfd5b9');aged.addColorStop(1,'#6e6553');
  circle(g,192,192,192,aged);
  g.translate(192,216);g.textAlign='center';g.fillStyle='#2d2e29';
  g.font='bold 32px Consolas';g.fillText(side<0?'VU':'Δ dB',0,52);
  g.font='16px Consolas';g.fillText('М-04    1.5',0,93);
  for(let j=0;j<=40;j++){
   const a=(j/40-.5)*2.95;
   g.save();g.rotate(a);g.fillStyle=j>32?'#9b3124':'#202522';g.fillRect(-2,-151,j%5?2:5,j%5?13:27);
   if(!(j%5)){g.font='bold 23px Consolas';g.fillText(String((j-30)/5),0,-98)}
   g.restore()
  }
  g.beginPath();g.arc(0,0,163,-3.04,-.1);g.strokeStyle='#32332b';g.lineWidth=2;g.stroke();
  g.beginPath();g.arc(0,0,158,-.67,-.1);g.strokeStyle='#a03423';g.lineWidth=7;g.stroke();grain(g,w,w,24)
 });
 function round(r,z,m){const p=hardware(new T.CylinderGeometry(r,r,.086,64),m,x,.47,z);p.rotation.x=Math.PI/2}
 round(.887,.06,Bakelite);round(.806,.135,brightSteel);round(.765,.19,black);
 hardware(new T.CircleGeometry(.703,64),new T.MeshBasicMaterial({map:dial}),x,.47,.24);
 const pointer=new T.Group();pointer.position.set(x,.384,.256);desk.add(pointer);
 slab(rust,0,.241,0,.022,.565,.012,pointer);
 const hub=hardware(new T.CylinderGeometry(.07,.07,.032,24),gunmetal,x,.384,.28);hub.rotation.x=Math.PI/2;
 turned([[.716,.17],[.774,.17],[.78,.26],[.762,.296],[.735,.31],[.711,.286],[.707,.223]],brightSteel,desk,x,.47);
 const glass=hardware(new T.SphereGeometry(.718,36,16),new T.MeshPhysicalMaterial({roughness:.12,transparent:true,opacity:.115,depthWrite:false,clearcoat:1}),x,.47,.307);
 glass.scale.z=.078;glass.castShadow=false;
 meters.push({side,pointer,dial,v:0});
 for(let i=0;i<7;i++)slab(black,x,-.64-.135*i,.026,1.41,.068,.034)
}
function fitHardware(){
 // 控制台两侧的工作灯在压圈及胶木键帽上留下局部高光。
 // 爆炸后复用台灯照亮坑缘，所有阶段的光源数保持一致。
 desk.updateMatrixWorld();
 for(const [i,x] of [-8,6.25].entries()){
  const lamp=fires[i];
  lamp.userData.seat=new T.Vector3(x,1.95,2.92).applyMatrix4(desk.matrixWorld);
  lamp.userData.vent=lamp.position.clone();
  lamp.userData.tint=x<0?0xffebcb:0xd3ecff
 }
 addGuard('play',108,111,142,123,.464,0x82b8b3);
 addGuard('reduce',277,111,142,123,.464,0xc69c4b);
 addGuard('burst',396.5,301,247,68,.215,0xeab343);
 for(const side of [-1,1])analogMeter(side);
 for(const x of [18,534,577,1317,1360,1902])for(const y of [18,365]){
  cylinder(x,y,.086,.02,.038,gunmetal);cylinder(x,y,.064,.046,.029,brightSteel);
  slab(black,sx(x),sy(y),.064,.096,.015,.006).rotation.z=rand()*3
 }
 for(const [,x] of keys){
  for(let j=0;j<4;j++){
   const a=j*tau/4+.785;
   cylinder(x+Math.cos(a)*62,172+Math.sin(a)*62,.034,.093,.03,brass)
  }
 }
 for(const x of [598,1294])bevel(desk,Bakelite,sx(x),sy(146),.025,.132,2.46,.112,.032);
 for(const y of [18,275])bevel(desk,Bakelite,sx(946),sy(y),.025,6.48,.116,.112,.031);
 const screenGlass=bevel(desk,new T.MeshPhysicalMaterial({color:0xbedace,roughness:.12,clearcoat:1,transparent:true,depthWrite:false,opacity:.065}),sx(946),sy(146),.052,6.29,2.26,.027,.023);
 screenGlass.castShadow=false;
 for(const id of ['vol','gain','spread']){
  const s=new T.Group();desk.add(s);sliders.set(id,s);
  bevel(s,Bakelite,0,0,.04,.27,.407,.102,.032);bevel(s,brightSteel,0,0,.178,.225,.381,.055,.016);
  slab(black,0,0,.254,.032,.37,.014,s);
  for(const x of [-.075,.075])for(let i=-3;i<=3;i++)slab(gunmetal,x,i*.044,.252,.074,.012,.01,s)
 }
}
function animateHardware(dt,ms){
 if(since>=0)return;
 for(const g of guards.values()){
  if(g.closeAt&&ms>=g.closeAt){g.open=false;g.closeAt=0}
  g.pivot.visible=g.id!=='burst'||since<0;
  g.angle+=((g.open?1.97:0)-g.angle)*(1-Math.exp(-dt*14));
  g.pivot.rotation.x=-g.angle;
  g.tint.opacity=hover===g.id||hover==='lid-'+g.id?.31:.155;
 }
 for(const [id,p] of physicalKeys){
  const push=(pressed===id&&(!guards.has(id)||guards.get(id).angle>1.28))||(feedbackKey===id&&ms<feedbackEnd);
  if(id==='random'||id==='end'||id==='crescendo'||id==='mute'){
   const engaged=id==='random'?randomTrip&&explode:id==='end'?explode:id==='crescendo'?crescendo:!muted;
   p.rotation.x+=((engaged?-.074:.074)-p.rotation.x)*(1-Math.exp(-dt*24))
  }
  p.position.z+=((push?-.064:0)-p.position.z)*(1-Math.exp(-dt*38))
 }
 for(const c of caps){
  const down=c.stop&&emergencyLatched||feedbackKey===c.id&&ms<feedbackEnd||pressed===c.id&&(c.stop||guards.get(c.id).angle>1.28);
  const z=down?(c.stop?-.143:-.081):0;
  c.plunger.position.z+=(z-c.plunger.position.z)*(1-Math.exp(-dt*34))
 }
 for(const m of meters){
  let v=music.paused?0:drive.mix*clamp(Math.sqrt(bands[m.side<0?0:1])*.98,0,1);
  m.v+=(v-m.v)*(1-Math.exp(-dt*(v>m.v?19:5)));m.pointer.rotation.z=1.47-2.94*m.v
 }
}

// 镜头选键使用冷色背光和取景符号，运行开关保留机械拨块与状态窗。
const cameraPaths={
 home:[[[-17,11],[-17,-10],[6,-10],[6,11],[-17,11]],[[6,-4],[17,-11],[17,11],[6,4]]],
 top:[[[-15,-15],[15,-15],[15,15],[-15,15],[-15,-15]],[[0,-9],[0,9]],[[-9,0],[9,0]]],
 low:[[[-18,12],[18,12]],[[-14,5],[14,-13],[14,5],[-14,5]]],
 orbit:[[[7,-15],[15,-9],[9,-2]],[[-7,15],[-15,9],[-9,2]]],
 focus:[[[-16,-5],[-16,-15],[-6,-15]],[[6,15],[16,15],[16,5]],[[-16,5],[-16,15],[-6,15]],[[6,-15],[16,-15],[16,-5]]],
 full:[[[-6,-15],[-16,-15],[-16,-5]],[[6,15],[16,15],[16,5]],[[-16,-15],[-4,-3]],[[16,15],[4,3]]]
};
function cameraKey(id,x,y,label,on){
 const w=156,h=64;
 embossKey(id,x,y,w,h);bind(id,x,y,w,h);
 pc.save();pc.translate(x,y);
 rect(0,0,w,h,'#0a151b');
 const face=pc.createLinearGradient(0,0,0,h);
 face.addColorStop(0,on?'#9ce4ea':hover===id?'#537587':'#3b5762');face.addColorStop(1,on?'#54a1b6':'#16272f');
 rect(3,3,w-6,h-6,face);rect(7,4,w-14,2,'#d1f6fa70');
 const ink=on?'#091c24':'#d9edf0';
 print(label,104,34,29,ink);
 pc.translate(34,32);pc.strokeStyle=ink;pc.lineWidth=3.5;pc.lineJoin='round';pc.beginPath();
 for(const path of cameraPaths[id])path.forEach(([u,v],i)=>i?pc.lineTo(u,v):pc.moveTo(u,v));
 if(id==='orbit'){pc.moveTo(18,0);pc.ellipse(0,0,18,9,0,0,tau)}
 pc.stroke();if(id==='focus'||id==='orbit')circle(pc,0,0,4,ink);pc.restore()
}
function switchKey(id,x,label,on,locked=false){
 const y=247,w=118,h=110;
 embossKey(id,x,y,w,h);bind(id,x,y,w,h);
 pc.save();pc.translate(x,y);
 const lit=on&&!locked,hot=id==='mute'?'#a6e6bb':'#ffc357';
 rect(0,0,w,h,'#111613');rect(3,3,w-6,h-6,hover===id&&!locked?'#635943':'#34352c');
 rect(4,4,w-8,4,lit?hot:'#737367');
 print(label,w/2,31,28,locked?'#938f84':'#f2ead6','center',w-10);
 rect(6,54,w-12,48,'#10120f');
 const a=lit?60:10;
 rect(a,58,48,39,lit?hot:locked?'#494942':'#85867b');
 rect(a+2,59,44,4,'#ffffff77');rect(a+2,92,44,4,'#11100d80');
 for(let i=0;i<4;i++)rect(a+9+9*i,66,4,22,'#29291e77');
 print(locked?'锁':lit?'开':'关',lit?33:85,79,27,lit?hot:'#bfc0af');
 pc.restore()
}
