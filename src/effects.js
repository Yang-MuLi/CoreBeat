// 按实际播放进度累计概率，跳转不补算跳过的时间，暂停时不增加。
// 以整首歌为单位归一化，避免长曲和高刷新率设备过早触发。
let randomTrip=false,tripCursor=0,tripBudget=Infinity;
function resetTrip(){
 tripCursor=music.currentTime||0;
 tripBudget=explode&&randomTrip?-Math.log1p(-Math.random()):Infinity
}
function tripRate(progress,lift){
 return (.18+4.8*progress**3)*(.18+1.75*clamp(lift/1.8,0,1.9))
}
function advanceTrip(lift){
 if(!explode||!randomTrip||since>=0||music.paused||music.seeking)return;
 const duration=music.duration,now=music.currentTime,step=now-tripCursor;
 tripCursor=now;
 if(step<=0||!Number.isFinite(duration)||!duration)return;
 tripBudget-=tripRate((now-step*.5)/duration,lift)*step/duration;
 if(tripBudget<=0)burst()
}
for(const event of ['seeking','seeked','playing'])music.addEventListener(event,()=>{tripCursor=music.currentTime});

// 在进入页面时合成一次瞬态、低沉尾响和不规则计数脉冲，播放时交给音频线程。
const fxRate=24000;
function synthEffects(){
 const boom=new Float32Array(fxRate*4),ticks=new Float32Array(fxRate*43);
 let state=73651,low=0,mid=0;
 const sample=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<boom.length;i++){
  const t=i/fxRate,n=sample()*2-1;
  low+=.029*(n-low);mid+=.21*(n-mid);
  const thud=Math.sin(tau*(34*t+7.8*(1-Math.exp(-17*t))))*.87*Math.exp(-3.7*t);
  const hit=n*.85*Math.exp(-25*t)+mid*1.25*Math.exp(-4.1*t)+low*3.9*Math.exp(-1.46*t);
  const echo=(boom[i-3311]||0)*.27+(boom[i-6151]||0)*.18;
  boom[i]=.91*Math.tanh((hit+thud)*Math.min(1,t*900)+echo)*Math.min(1,(4-t)*4)
 }
 const clicks=synthCounterClips(fxRate);
 let prev=-1;
 for(let i=fxRate*.23;i<ticks.length-fxRate*.28;){
  let index=sample()<.085?6:Math.floor(sample()*6);
  if(index===prev)index=(index+1)%6;
  prev=index;
  const sound=clicks[index],amp=.19+.13*sample();
  for(let j=0;j<sound.length;j++)ticks[i+j]+=sound[j]*amp;
  // 单击为主，偶尔双响或稍长停顿。
  const r=sample(),gap=r<.14?.105+.05*sample():r>.85?.48+.38*sample():.19+.21*sample();
  i+=Math.round(gap*fxRate)
 }
 return [boom,ticks]
}
const effectPCM=synthEffects();
let effectBuffers,activeFX;
function prepareEffects(){
 if(effectBuffers)return;
 effectBuffers=effectPCM.map(pcm=>{
  const buffer=context.createBuffer(1,pcm.length,fxRate);buffer.copyToChannel(pcm,0);return buffer
 })
}
function playAccident(){
 try{
  connect().catch(()=>{});
  const bus=context.createGain(),at=context.currentTime;
  bus.connect(level);
  const sources=effectBuffers.map((buffer,i)=>{
   const node=context.createBufferSource();node.buffer=buffer;node.loop=i===1;
   node.connect(bus);node.start(at+(i?1.65:0));return node
  });
  activeFX={bus,sources}
 }catch{ /* 音频设备不可用时仍继续画面 */ }
}
function silenceAccident(){
 if(!activeFX)return;
 const {bus,sources}=activeFX,t=context.currentTime;
 activeFX=null;
 bus.gain.setTargetAtTime(0,t,.006);
 sources[1].onended=()=>bus.disconnect();
 for(const node of sources)node.stop(t+.04)
}
