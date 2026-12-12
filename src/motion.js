const stage=$('stage'),canvas=$('screen3d');
let yaw=0,pitch=.76,zoom=1,target=[0,.76,1],orbit=false,fit=1;
let crescendo=false,inFlight=false,irregularity=.5;
// 过渡只控制可见行程。音频、进度条和事故计时仍使用原始播放时间。
const drive={running:false,start:0,duration:0,mix:1,lights:new Float32Array(24)};
function updateDrive(running,ms){
 if(drive.running!==running){
  drive.running=running;
  drive.start=ms;
  drive.duration=running?1600:emergencyLatched?950:1750;
  drive.lights.set(stripLevels);
  // 再次启停时从屏幕上的实际高度衔接，不强制先回到端点。
  for(const o of data)o.from=o.signal=o.h;
 }
 const p=drive.duration?clamp((ms-drive.start)/drive.duration,0,1):1;
 drive.mix=p*p*(3-2*p)
}
// 以棒帽为原点，起飞时一次对齐固定方向。重建时还原单位旋转。
function orientRod(m,j,x,c,z){
 const k=1/(1+c);
 m[j]=1-x*x*k;m[j+1]=-x;m[j+2]=-x*z*k;
 m[j+4]=x;m[j+5]=c;m[j+6]=z;
 m[j+8]=-x*z*k;m[j+9]=-z;m[j+10]=1-z*z*k
}
// 自动行程直接写入手动滑杆的同一设定值。二次曲线从零起步，斜率随时间增加。
const maxStroke=2.5;
function syncStroke(){
 if(!crescendo)return;
 const duration=music.duration;
 const progress=Number.isFinite(duration)&&duration>0?clamp(music.currentTime/duration,0,1):0;
 amplitude=maxStroke*progress*progress
}
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 const ratio=Math.min(1.45,devicePixelRatio,Math.sqrt(2150000/(w*h)))*renderScale;
 if(renderer.compat){renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)}
 else renderer.setDrawingBufferSize(w,h,ratio);
 camera.aspect=w/h;camera.updateProjectionMatrix();fit=Math.max(1,1.24/camera.aspect);world.fog.density=.009/fit
}
new ResizeObserver(()=>{wake();resize()}).observe(stage);

let last=0,renderUntil=performance.now()+3000,renderScale=1,lastShadow=-1;
let slowFrames=0,lightBlast=false,flatRods=false;
let quality=1,loadWindow=0,frameCount=0,lastShift=0,shadowUntil=0;
let asleep=false;
function wake(){
 renderUntil=performance.now()+1700;
 if(asleep){asleep=false;requestAnimationFrame(animate)}
}
function trackLoad(ms,elapsed,playing){
 // 只在持续慢帧时降档，交互结束或稳定播放时再恢复。
 if(!playing||elapsed>250||document.hidden){
  frameCount=loadWindow=0;
  if(!playing)quality=1;
  return
 }
 frameCount++;loadWindow+=elapsed;
 if(loadWindow<650)return;
 const avg=loadWindow/frameCount;
 if(ms-lastShift>1600&&avg>21&&quality>.75){
  quality=quality===1?.86:.74;lastShift=ms
 }else if(ms-lastShift>6500&&avg<17.6&&quality<1){
  quality=quality<.8?.86:1;lastShift=ms
 }
 frameCount=loadWindow=0
}
for(const type of ['pointerdown','pointerup','pointercancel','wheel','keydown','resize','change','visibilitychange','fullscreenchange','drop'])window.addEventListener(type,wake,true);
for(const type of ['play','pause','loadedmetadata','seeked','error','ended'])$('music').addEventListener(type,wake);

function animate(ms){
 if(last>0&&flatRods&&ms>renderUntil&&music.paused&&!orbit&&since<0&&ms>messageUntil+400&&!drag){asleep=true;return}
 const playing=!music.paused&&!music.ended;
 trackLoad(ms,ms-last*1000,playing);
 const sec=ms/1000,dt=Math.min(.06,sec-last);last=sec;
 const t=since<0?-1:Math.max(0,sec-since);
 if(t<0)updateDrive(playing,ms);
 // 只在连续慢帧时降低一次粒子密度与分辨率，爆炸结束后恢复。
 if(t<0){slowFrames=0;lightBlast=false}
 else if(t<2.7&&!lightBlast){
  slowFrames=dt>.036?slowFrames+1:Math.max(0,slowFrames-1);
  lightBlast=slowFrames>=5
 }
 // 在烟尘覆盖期间给填充和混合留出余量，之后恢复原分辨率。
 const scale=t>=0&&t<3.4?(lightBlast?.64:.78):quality;
 if(renderScale!==scale){renderScale=scale;resize()}
 if(renderer.shadowMap){
  renderer.shadowMap.autoUpdate=false;
  if(!flatRods||drag||ms<feedbackEnd+250||ms<renderUntil-1050)shadowUntil=ms+150;
  const period=t<0?(ms<shadowUntil?(quality===1?50:84):Infinity):t<3.55?(lightBlast?310:180):Infinity;
  if(ms-lastShadow>period||t<0&&lastShadow<0){renderer.shadowMap.needsUpdate=true;lastShadow=ms}
 }
 if(orbit)yaw+=dt*.18;
 if(target){let k=1-Math.exp(-dt*6);yaw+=Math.atan2(Math.sin(target[0]-yaw),Math.cos(target[0]-yaw))*k;pitch+=(target[1]-pitch)*k;zoom+=(target[2]-zoom)*k}
 positionCamera(t,dt,sec);
 if(playing){clock=music.currentTime;analyse(dt)}


 // 按投影大小选择细节，近景保留完整的八边形倒角。
 const widthPx=canvas.height*.395*camera.zoom/(.65*Math.max(1,camera.position.length()));
 rods.geometry=widthPx>29?geo:farRod;
 const rise=1-Math.exp(-dt*22),decay=1-Math.exp(-dt*9);
 syncStroke();
 const amp=amplitude*(reduced ? .2 : 1);
 const low=bands[0],mid=bands[1],high=bands[2];
 const energy=low+mid*.65+high*.4;
 rods.visible=t<1.85;
 // 日常律动只改高度，飞散时才写入倾角和水平位移。
 const matrices=rods.instanceMatrix.array;
 const resetPose=inFlight&&t<0;
 inFlight=t>=0;
 let liftSum=0;
 const writeRods=rods.visible&&(playing||t>=0||!flatRods||resetPose);
 if(writeRods)for(let i=0;i<data.length;i++){
  const o=data[i],r=o.r,az=o.a;let y;
  const j=16*i;
  if(resetPose){
   orientRod(matrices,j,0,1,0);matrices[j+12]=o.x;matrices[j+14]=o.z
  }
  if(t>=0){
   // 三个坐标共用同一个路程参数，全程匀速直飞。
   const distance=Math.max(0,t-o.launch)*o.speed;
   if(distance>0&&matrices[j+5]===1&&o.dirY<1)orientRod(matrices,j,o.dirX,o.dirY,o.dirZ);
   matrices[j+12]=o.x+o.dirX*distance;
   matrices[j+14]=o.z+o.dirZ*distance;
   y=o.h+o.dirY*distance
  }else if(!playing){
   y=o.h=drive.mix===1 ? .14 : .14+(o.from-.14)*(1-drive.mix);
   liftSum+=y-.14
  }else{
   const local=bands[o.band],gain=amp*o.fall;
   const wave=Math.sin(r*21-clock*5.8+.65*Math.sin(az*3+clock)*r+low*2);
   const fine=Math.sin(r*39-clock*8+az*2);
   const raw=gain*(low*(1.5+wave)*.83+mid*(1+wave)*.5+high*(1+fine)*.36+local*.66+.42*pulseField[o.pulse]*Math.min(1,energy*3));
   // 大行程下压缩最强的波峰，避免一大片棒帽同时顶到行程上限。
   const excess=Math.max(0,raw-2.15);
   const lift=raw-excess*excess/(1.45+excess);
   // 偏差跟随局部波高收放，波谷不抬底，强拍接近上限时仍保留错落。
   const spread=2*irregularity*Math.min(.4,.46*lift,.16*lift+.145*Math.min(1,gain*(energy+local)));
   const variation=.45*o.bias+.55*Math.sin(clock*o.rate+o.phase);
   const base=Math.min(lift,3.6-.65*spread);
   const height=.14+base+Math.min(spread,variation>0?3.6-base:base)*variation;
   o.signal+=(height-o.signal)*(height>o.signal?rise:decay);
   o.h=drive.mix===1?o.signal:o.from+(o.signal-o.from)*drive.mix;
   y=o.h;liftSum+=o.h-.14
  }
  matrices[16*i+13]=y
 }
 if(playing||(!flatRods&&!inFlight)||resetPose){
  updateStrip(playing,drive.mix,drive.lights);shadeRods(playing||drive.mix<1)
 }
 // 回落最后一帧强制刷新状态，防止休眠时停留在“停堆中”。
 if(!flatRods&&!playing&&t<0&&drive.mix===1)lastScope=-100;
 flatRods=!playing&&t<0&&drive.mix===1;
 if(writeRods)rods.instanceMatrix.needsUpdate=true;
 updateBeacons(dt,t,liftSum/data.length,playing);
 fx(t);if(smokeBatch&&!renderer.compat)smokeBatch.sync(t);animateHardware(dt,ms);updatePanel(ms);
 try{renderer.render(world,camera)}
 catch(error){if(renderer.compat)throw error;useCanvas(error)}
 if(playing&&t<0)advanceTrip(liftSum/data.length);
 requestAnimationFrame(animate)
}

