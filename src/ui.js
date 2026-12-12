// 场景坐标的北方为 -Z。控制台始终固定在南侧的检修通道上。
const desk=new T.Group(),panelWidth=17.6,panelHeight=3.52;
desk.position.set(0,2.05,13.62);desk.rotation.x=-1.02;world.add(desk);
const W=1920,H=384,areas=[];
function hardware(g,m,x,y,z,parent=desk){
 const part=new T.Mesh(g,m);part.position.set(x,y,z);part.castShadow=part.receiveShadow=true;parent.add(part);return part
}
function slab(m,x,y,z,w,h,d,parent){return hardware(new T.BoxGeometry(w,h,d),m,x,y,z,parent)}
for(let x of [-6.9,-2.3,2.3,6.9]){
 slab(iron,x,.12,13.5,4.52,.24,2.25,world);
 slab(enamel,x,.65,13.05,4.48,1.09,1.23,world);
 slab(iron,x,.69,12.4,4.2,.83,.08,world);
 for(let i=0;i<6;i++)slab(black,x,.4+i*.105,12.344,3.5,.056,.04,world)
}
slab(iron,0,0,-.29,18.32,3.96,.54);
slab(enamel,0,0,-.08,18.12,3.82,.15);
for(let x of [-9,9])slab(steel,x,0,.03,.1,3.85,.22);
for(let y of [-1.875,1.875])slab(steel,0,y,.03,18.06,.09,.16);
const plate=tex(W,H,(g,w,h)=>{
 let grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#87958d');grad.addColorStop(.3,'#68776f');grad.addColorStop(1,'#414f4a');
 g.fillStyle=grad;g.fillRect(0,0,w,h);
 for(let x of [554,1338]){g.fillStyle='#17201c';g.fillRect(x,0,3,H);g.fillStyle='#a9b7ad';g.fillRect(x+3,0,2,H)}
 for(let x of [18,534,577,1317,1360,1902])for(let y of [18,365]){
  circle(g,x,y,9,'#25312d');circle(g,x,y-1,7,'#b2b8ae');g.fillStyle='#424542';g.fillRect(x-6,y-2,12,3)
 }
 for(let j=0;j<1100;j++){g.fillStyle=j%2?'#d5e6d520':'#05080733';g.fillRect(rand()*W,rand()*H,rand()*18,rand()*2)}
 for(let i=0;i<3600;i++){
  const x=rand()*w,y=rand()*h;
  const edge=Math.min(x,w-x,y,h-y,Math.abs(x-554),Math.abs(x-1338));
  if(edge>17&&rand()>.12)continue;
  const r=rand()*5+.3;circle(g,x,y,r,'#191f1e9a');circle(g,x,y-1,r*.81,rand()<.5?'#a09073':'#494331')
 }
 for(const x of [108,277,446]){
  const b=g.createRadialGradient(x,177,48,x,177,83);b.addColorStop(0,'#060905da');b.addColorStop(1,'#1b151300');circle(g,x,177,86,b)
 }
 grain(g,w,h,38)
});
const panelMap=tex(W,H,()=>{});panelMap.generateMipmaps=false;panelMap.minFilter=T.LinearFilter;
const panel=hardware(new T.PlaneGeometry(panelWidth,panelHeight),new T.MeshStandardMaterial({map:panelMap,emissiveMap:panelMap,emissive:0xffffff,emissiveIntensity:.34,roughness:.61,metalness:.24,bumpMap:plate,bumpScale:.005,envMapIntensity:.64}),0,0,.006);
panel.castShadow=false;
const keyFace=new T.MeshPhysicalMaterial({map:panelMap,emissiveMap:panelMap,emissive:0xffffff,emissiveIntensity:.36,clearcoat:.32,roughness:.4,envMapIntensity:.78});

const panelPaint=panelMap.image.getContext('2d');
let pc=panelPaint;
const sx=x=>(x/W-.5)*panelWidth,sy=y=>(.5-y/H)*panelHeight;
function cylinder(x,y,r,z,h,mat){
 let m=hardware(new T.CylinderGeometry(r,r,h,40),mat,sx(x),sy(y),z);
 m.rotation.x=Math.PI/2;return m
}
const keys=[['play',108,'ПУСК','开启反应堆',0x149066],['reduce',277,'АЗ-3','限幅投入',0xe59c21],['stop',446,'АЗ-5','紧急停堆',0xce2319]];
const caps=keys.map(buildButton);
let selected='home',hover='',pressed='',lastPanel=-1,screenMatrix=null;
fitHardware();
function rect(x,y,w,h,fill){pc.fillStyle=fill;pc.fillRect(x,y,w,h)}
function print(str,x,y,size=27,c='#eae9d9',align='center',max=1900){
 pc.font='bold '+size+'px "Microsoft YaHei",Arial,sans-serif';pc.fillStyle=c;pc.textAlign=align;pc.textBaseline='middle';pc.fillText(str,x,y,max)
}
function bind(id,x,y,w,h){areas.push({id,x,y,w,h})}
function keycap(id,x,y,w,h,str,active=false,alarm=false){
 embossKey(id,x,y,w,h);
 bind(id,x,y,w,h);
 const lit=active||hover===id;
 rect(x-2,y-2,w+4,h+6,'#141a18');rect(x,y,w,h,lit?'#ffe0a1':'#9aa59f');
 const grad=pc.createLinearGradient(0,y,0,y+h);
 grad.addColorStop(0,lit?'#ffca64':alarm?'#934235':'#485451');grad.addColorStop(1,lit?'#c88b30':alarm?'#50241f':'#242c2a');
 rect(x+2,y+(pressed===id?6:3),w-4,h-4,grad);
 rect(x+4,y+4,w-8,2,'#ffffff5b');rect(x+4,y+h-5,w-8,3,'#0a0a0877');
 print(str,x+w/2,y+h/2+2,28,lit?'#231e14':'#f4f1de','center',w-14)
}
// 三根推子独立于显示器。滑块与点击投影共用刻度起止点。
const faderInset=19;
function slider(id,x,label,v,value,tint){
 const y=286,w=232,h=88,left=x+faderInset,len=w-2*faderInset;
 bind(id,x,y,w,h);
 rect(x,y,w,h,'#111715');rect(x+3,y+3,w-6,h-6,pressed===id?'#3a453f':'#27302c');
 rect(x+5,y+4,w-10,2,'#5a655e');rect(x+10,y+11,6,22,tint);
 print(label,x+24,y+23,26,'#f3efdc','left');
 print(value,x+w-12,y+23,26,tint,'right',92);
 for(let i=0;i<=20;i++)rect(left+i*len/20,y+40,1.5,i%5?6:12,i===10?'#ffcc78':'#b3afa0');
 const pos=left+len*v;
 rect(left,y+56,len,12,'#0e110e');rect(left,y+59,len*v,5,tint);
 rect(pos-12,y+44,24,35,'#141a17');rect(pos-9,y+45,18,31,'#c8d1c7');rect(pos-2,y+45,4,31,'#323b38');
 sliders.get(id).position.set(sx(pos),sy(y+61),0)
}
// 示波器用独立的小纹理，避免每次采样都上传整块台面。
const crtMap=tex(684,241,()=>{}),crtPaint=crtMap.image.getContext('2d');
crtMap.generateMipmaps=false;crtMap.minFilter=T.LinearFilter;
const crt=hardware(new T.PlaneGeometry(panelWidth*684/W,panelHeight*241/H),
 new T.MeshBasicMaterial({map:crtMap}),sx(946),sy(145.5),.014);
crt.castShadow=crt.receiveShadow=false;
crtPaint.setTransform(1,0,0,1,-604,-25);
let lastScope=-100,lastFace='';
function drawScreen(ms,running){
 pc=crtPaint;
 rect(594,14,704,264,'#19201d');rect(604,25,684,241,'#081612');
 for(let x=610;x<1288;x+=24)rect(x,26,1,238,'#1b3328');
 for(let y=30;y<266;y+=24)rect(605,y,682,1,'#1b3328');
 const green='#bfefb7',warn='#ff9f68';
 const status=drive.mix<1?(running?'启动中  /  RISE':emergencyLatched?'急停回落  /  AZ-5':'停堆中  /  DOWN'):
  running?(reduced?'限幅运行  /  LIM':'并网运行  /  RUN'):music.ended?'信号终止  /  END':emergencyLatched?'紧急停堆  /  AZ-5':started?'已暂停  /  HOLD':'启动就绪  /  RDY';
 print(status,624,54,27,emergencyLatched?warn:green,'left',280);
 print(fmt(music.currentTime)+'  /  '+fmt(music.duration),1263,54,27,green,'right');
 const title=ms<messageUntil?message:songName;
 pc.save();pc.beginPath();pc.rect(623,75,642,46);pc.clip();pc.font='bold 32px "Microsoft YaHei",Arial,sans-serif';
 const scroll=Math.max(0,pc.measureText(title).width-637);
 print(title,624-scroll*(.5-.5*Math.cos(ms*.001)),98,32,ms<messageUntil?warn:green,'left',9000);pc.restore();
 if(analyser&&running)analyser.getByteTimeDomainData(scope);
 pc.beginPath();
 for(let i=0;i<320;i++){
  let v=running?(scope[i*3]-128)/128:0;pc.lineTo(625+2*i,155+v*40)
 }
 // 绿色磷光轨迹，强拍时短暂提亮。
 pc.lineWidth=8;pc.strokeStyle='#59d99635';pc.stroke();
 pc.lineWidth=2.8;pc.strokeStyle=attack>.42?'#edffbb':'#9bf6ae';pc.stroke();
 for(let i=0;i<12;i++){
  const h=running?Math.round(3+23*Math.min(1,bands[3+i*2])):3;
  rect(917+7*i,66-h,4,h,h>21?'#f0b04b':'#70c797')
 }
 let pos=Number.isFinite(music.duration)&&music.duration>0?music.currentTime/music.duration:0;
 rect(625,201,640,11,'#455b4e');rect(625,201,pos*640,11,green);rect(622+pos*640,193,8,26,'#efd894');
 const hint=compactDesk()?'急停直按　／　横滑换盘　／　双击归位':'空格启停　／　急停直按　／　F 近控';
 const ramp='行程自控　／　'+(reduced?'限幅输出 '+Math.round(amplitude*20)+'%':'拖动行程切换手动');
 const adjusting=drag?.a?.id||(hover==='spread'?hover:'');
 const tips={spread:'高低差　／　左齐　·　右散　／　[  ] 微调',gain:'行程调节　／　手动',vol:'电平调节　／　音乐与环境声',seek:'音轨定位　／　'+fmt(music.currentTime)};
 print(tips[adjusting]||(crescendo?ramp:hint)+(renderer.compat?'  /  2D':''),945,242,22,'#90be9a','center',636);
 for(let y=27;y<265;y+=5)rect(605,y,682,1,'#02070338');
 const sheen=pc.createLinearGradient(608,26,735,264);sheen.addColorStop(0,'#ccf9e42b');sheen.addColorStop(.53,'#cdf7ed0b');sheen.addColorStop(.54,'#ffffff00');
 rect(605,26,682,238,sheen);
 pc=panelPaint;crtMap.needsUpdate=true;lastScope=ms
}
function updatePanel(ms){
 deskState();
 if(failureShown){
  if(lastPanel>=0)return;
  lastPanel=ms;areas.length=0;bind('burst',732,114,456,156);
  if(renderer.compat){
   pc.drawImage(deadPanel.image,0,0);pc.drawImage(resetSurface.image,720,112,480,160)
  }
  return
 }
 const running=!music.paused&&!music.ended;
 const force=lastPanel<0;
 if(!force&&ms-lastScope<40)return;
 drawScreen(ms,running);
 const face=[running,started,emergencyLatched,hover,pressed,selected,!!document.fullscreenElement,explode,randomTrip,muted,reduced,crescendo,guards.get('burst').open,Math.round(amplitude*100),irregularity,volumeSetting].join('|');
 if(!force&&face===lastFace)return;
 lastFace=face;lastPanel=ms;areas.length=0;
 pc.drawImage(plate.image,0,0);
 rect(36,8,480,44,'#202926');print('▲ 北　 主控盘　/　БЛОК № 04',276,31,26);
 for(let i=0;i<3;i++){
  const [id,x,tag,label]=keys[i],active=[running,reduced,emergencyLatched][i];
  bind(id,x-79,64,158,215);
  const cap=caps[i];cap.mat.emissiveIntensity=active?.34:.035;cap.lamp.emissiveIntensity=active?2.1:.04;
  rect(x-66,57,132,33,hover===id?'#ffd57a':'#e4dfc9');print(tag,x,74,25,'#17221f');
  rect(x-78,245,156,46,'#222c27');print(i===0&&running?'平稳停堆':i===1&&reduced?'限幅解除':label,x,269,27,'#f6f2dc');
  circle(pc,x+61,211,10,'#19211e');circle(pc,x+61,211,7,active?(i===2?'#ff5030':'#9cff8b'):'#69736c')
 }
 keycap('load',37,308,222,56,'音源接入',true);
 keycap('burst',277,308,239,56,!explode?'试演闭锁':guards.get('burst').open?'试演执行':'事故试演',false,true);
 rect(594,14,704,264,'#19201d');bind('seek',618,123,657,110);
 slider('gain',586,'行程',amplitude/maxStroke,Math.round(amplitude*100)+'%','#f7c267');
 slider('spread',830,'高低差',irregularity,Math.round(irregularity*100)+'%','#99dfd7');
 slider('vol',1074,'电平',volumeSetting,muted?'静音':Math.round(volumeSetting*100)+'%','#b8dd96');
 rect(1376,12,502,42,'#14272e');print('镜头选通   /   CAM–06',1627,34,25,'#cbe9ea');
 const buttons=[['home','正向'],['top','顶视'],['low','低位'],['orbit','环扫'],['focus','近控'],['full','全幅']];
 buttons.forEach(([id,s],i)=>cameraKey(id,1376+i%3*173,66+Math.floor(i/3)*78,s,id==='full'?!!document.fullscreenElement:id===selected));
 rect(1376,226,502,5,'#242922');rect(1376,231,502,2,'#b7b7a4');
 switchKey('end',1376,'爆炸总闸',explode);
 switchKey('random',1504,'随机爆炸',randomTrip,!explode);
 switchKey('crescendo',1632,'渐强',crescendo);
 switchKey('mute',1760,'监听',!muted);

 panelMap.needsUpdate=true
}
const scope=new Uint8Array(1024),ray=new T.Raycaster();
function panelPoint(e){
 const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
 if(renderer.compat){
  if(!screenMatrix)return null;
  const p=new DOMPoint(x*screenMatrix.width,y*screenMatrix.height).matrixTransform(screenMatrix.inv);
  return [p.x,p.y]
 }
 ray.setFromCamera(new T.Vector2(2*x-1,1-2*y),camera);
 const hit=ray.intersectObject(panel,false)[0];
 return hit?[W*hit.uv.x,H*(1-hit.uv.y)]:null
}
function locate(e){
 if(since>=0){const p=panelPoint(e);return p&&areas.find(a=>a.id==='burst'&&Math.abs(p[0]-960)<228&&Math.abs(p[1]-192)<78)}
 const lid=guardHit(e);
 if(!renderer.compat&&ray.intersectObject(caps[2].plunger,true).length)return {id:'stop'};
 if(lid)return lid;
 const p=panelPoint(e);if(!p)return null;
 return areas.find(a=>p[0]>=a.x&&p[0]<a.x+a.w&&p[1]>=a.y&&p[1]<a.y+a.h)
}
const variableKeys=new Set(['gain','spread','vol','seek']);
function setFader(id,v){
 v=clamp(v,0,1);
 if(id==='spread')irregularity=Math.round(v*100)/100;
 if(id==='vol'){volumeSetting=v;muted=false;volume()}
 if(id==='gain'){
  if(crescendo){crescendo=false;notice('手动接管　／　渐强解除')}
  amplitude=v*maxStroke
 }
 lastPanel=-100;wake()
}
function adjust(a,e){
 if(!variableKeys.has(a.id))return;
 const p=panelPoint(e);if(!p)return;
 const v=clamp((p[0]-a.x-faderInset)/(a.w-2*faderInset),0,1);
 if(a.id==='seek')seek((p[0]-625)/640);
 else setFader(a.id,a.id==='spread'&&Math.abs(v-.5)<.026?.5:v)
}
function view(id){
 wake();
 selected=id;orbit=id==='orbit';
 target=({home:[0,.76,1],top:[0,1.565,1.15],low:[.93,.31,.91],focus:[0,.704,1]})[id]||null
}
function activate(id){
 if(since>=0){if(id==='burst')rebuild();return}
 if(!explode&&['burst','lid-burst','random'].includes(id)){
  notice('爆炸总闸断开　／　联锁闭锁');return
 }
 if(id.startsWith('lid-')){flipGuard(guards.get(id.slice(4)));return}
 const guard=guards.get(id);
 if(guard&&since<0){
  if(!guard.open){flipGuard(guard);return}
  if(guard.angle<1.28)return;
  guard.closeAt=performance.now()+340;messageUntil=0
 }
 if(!variableKeys.has(id)){clack();feedbackKey=id;feedbackEnd=performance.now()+165}
 if(id==='load')$('file').click();
 if(id==='play')toggle();
 if(id==='stop')emergencyStop();
 if(id==='reduce'&&since<0)reduced=!reduced;
 if(id==='crescendo'){
  crescendo=!crescendo;syncStroke();
  notice(crescendo?'渐强投入　／　自动行程 0 → 250%':'渐强解除　／　保持当前行程')
 }
 if(id==='end'){
  explode=!explode;
  if(!explode){const lid=guards.get('burst');lid.open=false;lid.closeAt=0}
  resetTrip();notice(explode?'总闸投入　／　曲终必爆'+(randomTrip?'　·　随机投入':''):'总闸断开　／　全部爆炸闭锁')
 }
 if(id==='random'){
  randomTrip=!randomTrip;resetTrip();
  notice(randomTrip?'随机投入　／　进度 × 行程':'随机解除　／　曲终必爆')
 }
 if(id==='burst')burst();
 if(id==='mute'){muted=!muted;volume()}
 if(id==='full')(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notice('全幅切换  /  F11'));
 if(['home','low','top','orbit','focus'].includes(id))view(id===selected?'home':id);
 lastPanel=-100
}
let drag=null,pointers=new Map(),pinch=0,lastTap=0,bay=0,aimX=0;
function compactDesk(){return stage.clientWidth<760}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
 const panelXY=panelPoint(e);
 if(since<0&&compactDesk()&&selected!=='focus'&&locate(e)?.id!=='stop'&&panelXY&&panelXY[0]>=0&&panelXY[0]<=W&&panelXY[1]>=0&&panelXY[1]<=H){
  bay=panelXY[0]<554?-1:panelXY[0]>1338?1:0;
  view('focus');drag=null;return
 }
 const a=locate(e);pressed=a?.id||'';drag={a,x:e.clientX,y:e.clientY,moved:false};
 if(pointers.size>1){drag.a=null;drag.moved=true;pressed='';return}
 if(a)adjust(a,e)
};
canvas.onpointermove=e=>{
 if(!pointers.has(e.pointerId)){
  const next=locate(e)?.id||'';
  if(next!==hover){hover=next;wake();canvas.style.cursor=variableKeys.has(hover)?'ew-resize':hover?'pointer':'grab'}
  return
 }
 const p=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(!drag)return;
 if(pointers.size===2){
  let [a,b]=pointers.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(pinch&&d){view('free');zoom=clamp(zoom*pinch/d,.35,1.6)}pinch=d;drag.moved=true;return
 }
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;
 if(compactDesk()&&selected==='focus'&&!variableKeys.has(drag.a?.id)){
  const dx=e.clientX-drag.x;
  if(Math.abs(dx)>42&&!drag.swiped){bay=clamp(bay-Math.sign(dx),-1,1);drag.swiped=true}
  return
 }
 if(drag.a){adjust(drag.a,e);return}
 if(drag.moved){view('free');yaw-=(e.clientX-p[0])*.007;pitch=clamp(pitch+(e.clientY-p[1])*.006,.15,1.569)}
};
canvas.onpointerup=e=>{
 const d=drag;drag=null;pressed='';pointers.delete(e.pointerId);pinch=0;
 if(!d||d.moved)return;
 if(d.a){activate(d.a.id);return}
 const now=performance.now();if(now-lastTap<380)view('home');lastTap=now
};
canvas.onpointerleave=()=>{if(hover&&!drag){hover='';wake()}};
canvas.onpointercancel=()=>{pointers.clear();drag=null;pressed='';pinch=0};
canvas.onwheel=e=>{
 e.preventDefault();
 const id=locate(e)?.id;
 if(selected==='focus'&&variableKeys.has(id)&&id!=='seek'&&!e.ctrlKey){
  const val=id==='spread'?irregularity:id==='vol'?volumeSetting:amplitude/maxStroke;
  setFader(id,val-Math.sign(e.deltaY)*.01);return
 }
 target=null;zoom=clamp(zoom*Math.exp(e.deltaY*.0008),.35,1.6)
};
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
 if(since<0&&(e.code==='BracketLeft'||e.code==='BracketRight')){
  setFader('spread',irregularity+(e.code==='BracketRight'?.05:-.05));
  notice('棒位高低差　／　'+Math.round(irregularity*100)+'%');return
 }
 if(e.repeat)return;
 if(e.code==='KeyM'){muted=!muted;volume();lastPanel=-100;return}
 if(e.code==='KeyD'&&since<0){restoreDemo();return}
 if(since>=0&&e.code!=='KeyR'&&e.code!=='Home'&&e.code!=='Escape')return;
 const id=({KeyF:'focus',KeyO:'load',KeyR:'rebuild',Home:'home',Escape:'home',Digit1:'home',Digit2:'top',Digit3:'low',Digit4:'orbit'})[e.code];
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(id==='rebuild')rebuild();else if(id==='home')view('home');else if(id)activate(id)
};
let aimZ=4,aimY=0,focusMix=0;
function positionCamera(t,dt,sec){
 const pull=t<0?0:clamp(5-t,0,1),shake=t<0?0:.36*Math.max(0,1-t/.06);
 const ease=1-Math.exp(-dt*6);
 focusMix+=((selected==='focus'?1:0)-focusMix)*ease;
 aimZ+=((selected==='home'?4:selected==='focus'?13.62:0)-aimZ)*ease;
 aimY+=((selected==='focus'?2.05:0)-aimY)*ease;
 const angle=pitch+(Math.min(pitch,.51)-pitch)*pull;
 const narrow=compactDesk();
 aimX+=((narrow&&selected==='focus'?bay*6.25:0)-aimX)*ease;
 const d=zoom*((1-focusMix)*34*fit+focusMix*Math.max(7.3,(narrow?11.6:35.7)/camera.aspect))*(1+pull*.29);
 // 远景改用镜头变焦，防止相机退到封闭厂房外。
 const reach=Math.min(d,Math.min(32,36-Math.max(Math.abs(aimX),Math.abs(aimZ)))/Math.cos(angle),49/Math.sin(angle));
 const radius=Math.max(Math.cos(angle)*reach,13*pull),lift=pull*4;
 camera.zoom=reach/d;camera.updateProjectionMatrix();
 const z=aimZ*(1-pull),y=aimY+lift;
 camera.position.set(aimX+Math.sin(yaw)*radius+shake*Math.sin(sec*138),Math.sin(angle)*reach+y+shake*Math.sin(sec*101),z+Math.cos(yaw)*radius);
 camera.lookAt(aimX,y,z);
 walls.forEach(side=>side.visible=true)
}
// 面板失效后只保留中央的机械复原开关，所有电子显示和可操作区域一同断开。
const deadPanel=tex(W,H,(g,w,h)=>{
 g.drawImage(plate.image,0,0);g.fillStyle='#150f0bcc';g.fillRect(0,0,w,h);
 for(const [x,y,a,b] of [[38,40,480,298],[581,22,731,340],[1373,38,508,300]]){
  g.fillStyle='#090b0b';g.fillRect(x,y,a,b);g.fillStyle='#252823';g.fillRect(x+8,y+8,a-16,b-16)
 }
 for(let i=0;i<28;i++){
  const x=rand()*w,y=rand()*h;
  g.fillStyle='#090906aa';g.fillRect(x,y,rand()*90,rand()*12)
 }
 for(let i=0;i<3;i++){circle(g,106+164*i,163,64,'#121211');circle(g,106+164*i,163,48,'#3e3530')}
 for(let i=0;i<6;i++) {g.fillStyle='#111413';g.fillRect(1390+i%3*158,70+Math.floor(i/3)*100,134,82)}
 for(let i=0;i<40;i++){
  let x=rand()*w,y=rand()*h;
  g.beginPath();g.moveTo(x,y);for(let j=0;j<10;j++){x+=rand()*32-14;y+=rand()*31-14;g.lineTo(x,y)}
  g.strokeStyle=i%3?'#080606':'#aba29277';g.lineWidth=rand()*3;g.stroke()
 }
 g.drawImage(deskDust.image,0,0,w,h);grain(g,w,h,30)
});
const lostControls=new Set(desk.children.slice(desk.children.indexOf(panel)+1));
let failureShown=false;
function deskState(){
 const broken=since>=0;
 if(failureShown===broken)return;
 failureShown=broken;lastPanel=-100;
 panel.material.map=panel.material.emissiveMap=broken?deadPanel:panelMap;
 for(const part of lostControls)part.visible=!broken;
 for(const key of physicalKeys.values())key.visible=!broken;
 rebuildKey.visible=broken;
 if(broken){pressed='';hover='';drag=null}
}
const rebuildKey=new T.Group();desk.add(rebuildKey);rebuildKey.visible=false;
bevel(rebuildKey,Bakelite,0,0,.06,4.39,1.56,.06,.057);
const resetSurface=tex(480,160,(g,w,h)=>{
 g.fillStyle='#161611';g.fillRect(0,0,w,h);
 for(let x=-200;x<490;x+=45){
  g.beginPath();g.moveTo(x,0);g.lineTo(x+23,0);g.lineTo(x+183,h);g.lineTo(x+160,h);g.fillStyle='#dda32c';g.fill()
 }
 g.fillStyle='#121714';g.fillRect(13,15,454,130);g.fillStyle='#ecb04a';g.fillRect(21,23,438,114);
 g.fillStyle='#231f18';g.textAlign='center';g.font='bold 53px "Microsoft YaHei"';g.fillText('重建',240,82);
 g.font='bold 23px Consolas';g.fillText('БЛОК 04   /   RESET',240,118);grain(g,w,h,19)
});
hardware(new T.PlaneGeometry(4.32,1.44),new T.MeshBasicMaterial({map:resetSurface}),0,0,.2,rebuildKey);

const demoTrack=demo();
source(demoTrack);prepareScene();

