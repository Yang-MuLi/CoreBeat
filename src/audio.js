const music=$('music'),bands=new Float32Array(27);
let context,analyser,level,bins,url;
let message='',messageUntil=0,songName='内置信号　 /　 PULSE–01',amplitude=1,volumeSetting=.65,muted=false;
function notice(msg){wake();message=msg;messageUntil=performance.now()+2600}
// 频带边界只在音频设备就绪时计算一次。
const bandEdges=new Uint16Array(54),pulseField=new Float32Array(65);
const beats=Array.from({length:5},()=>({time:-10,power:0}));
let baseline=0,beatCursor=0,lastBeat=-10,attack=0;
function prepareBands(){
 const binsPerHz=analyser.fftSize/context.sampleRate;
 for(let i=0;i<27;i++){
  const lo=i<3?[36,155,1500][i]:45*1.246**(i-3);
  const hi=i<3?[155,1500,10500][i]:lo*1.246;
  bandEdges[2*i]=Math.max(1,Math.floor(lo*binsPerHz));
  bandEdges[2*i+1]=Math.min(bins.length,Math.ceil(hi*binsPerHz))
 }
}
function clearSignal(){
 bands.fill(0);pulseField.fill(0);
 baseline=attack=0;lastBeat=-10;
 for(const beat of beats)beat.power=0
}
music.addEventListener('seeking',clearSignal);
music.addEventListener('pause',clearSignal);
function analyse(dt){
 analyser.getByteFrequencyData(bins);
 const rise=1-Math.exp(-dt*38),fall=1-Math.exp(-dt*9);
 let onset=0;
 for(let i=0;i<27;i++){
  const start=bandEdges[i*2],end=bandEdges[i*2+1];
  let sum=0;
  for(let j=start;j<end;j++)sum+=bins[j]*bins[j];
  const value=Math.min(1.25,sum*(i===0?1.24:i===2?3.8:2.1)/(65025*Math.max(1,end-start)));
  if(i<3)onset+=value*(i===0?.72:i===1?.21:.07);
  bands[i]+=(value-bands[i])*(value>bands[i]?rise:fall)
 }
 // 只响应突然增强的鼓点。按音轨时间移动波前，保持长音平稳、弱拍清晰。
 const jump=onset-baseline;
 baseline+=jump*(1-Math.exp(-dt*5.5));
 attack*=Math.exp(-dt*10);
 if(jump>.065+.12*baseline&&clock-lastBeat>.19){
  const beat=beats[beatCursor++%beats.length];
  lastBeat=beat.time=clock;beat.power=attack=clamp(jump*2.6,0,1)
 }
 pulseField.fill(0);
 for(const beat of beats){
  const age=clock-beat.time;
  if(!beat.power||age<0||age>.66)continue;
  const center=age*116,power=beat.power*(1-age*.92);
  for(let i=Math.max(0,Math.ceil(center-10));i<=Math.min(64,center+10);i++){
   const v=(i-center)*.1;
   pulseField[i]+=power*(1-v*v)**2
  }
 }
}
// 合成一段离线演示音轨，演示和导入文件使用相同的频谱分析
function demo(){
 const rate=22050,n=32*rate,buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
 function str(i,s){for(let c of s)v.setUint8(i++,c.charCodeAt(0))}
 str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true);
 let prev=0;
 for(let i=0;i<n;i++){
  let t=i/rate,b=t%.5,h=t%.25,q=t%.125,j=Math.floor(t*8),f=[55,41.203,49,36.708][Math.floor(t/2)%4],noise=rand()-.5;
  let kick=Math.sin(tau*(49*b+2.6*(1-Math.exp(-46*b))))*Math.exp(-13*b);
  let bass=Math.sin(tau*f*h)*Math.sin(4*Math.PI*h);
  let hat=(noise-prev)*Math.exp(-62*q),snare=noise*Math.exp(-24*b)*(t%1>.5?1:0);prev=noise;
  let a=f*[4,6,8,12,9,8,6,12][j%8];
  let arp=Math.sin(a*tau*q)*Math.exp(-22*q)*Math.min(1,q*900);
  let sample=.67*kick+.26*bass+.11*hat+.48*snare+.18*arp;
  v.setInt16(44+2*i,Math.tanh(sample)*28500*Math.min(1,(32-t)*5),true)
 }
 return new Blob([buf],{type:'audio/wav'})
}
function restoreDemo(){
 songName='内置信号　 /　 PULSE–01';source(demoTrack);notice('内置信号就绪　／　空格启动')
}
function connect(){
 if(!context){
  context=clickSound??new AudioContext();analyser=context.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.48;analyser.minDecibels=-88;analyser.maxDecibels=-14;bins=new Uint8Array(analyser.frequencyBinCount);
  prepareBands();level=context.createGain();level.gain.value=muted?0:volumeSetting;context.createMediaElementSource(music).connect(analyser).connect(level).connect(context.destination);volume();prepareEffects()
 }
 return context.resume()
}
// 仅用于音乐可视化的随机事件，与真实设备无关。
const stopBurstChance=.20;
let emergencyLatched=false;
function source(blob){
 emergencyLatched=false;
 music.pause();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);music.src=url;clearSignal();clock=0;started=false;resetTrip();
}
async function startMusic(){
 if(since>=0){notice('事故闭锁　·　待机组复原');return}
 if(!music.paused)return;
 try{
  if(music.ended){music.currentTime=0;resetTrip()}
  await connect();if(since<0)await music.play()
 }catch(e){if(e.name!=='AbortError')notice('音源接入失败　／　O 换曲　·　D 内置')}
}
function emergencyStop(){
 if(music.paused||music.ended||since>=0)return;
 emergencyLatched=true;
 music.pause();bands.fill(0);
 if(explode&&Math.random()<stopBurstChance){burst();return}
 
}
function toggle(){
 if(music.paused)startMusic();
 else{emergencyLatched=false;music.pause()}
}
function loadSong(f){
 if(!f||since>=0)return;
 songName=f.name;source(f);startMusic()
}
$('file').onchange=e=>{loadSong(e.target.files[0]);e.target.value=''};
window.ondragover=e=>e.preventDefault();window.ondrop=e=>{e.preventDefault();loadSong(e.dataTransfer.files[0])};
function fmt(t){return isFinite(t)?[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':'):'--:--'}
music.onerror=()=>notice('解码故障　／　O 换曲　·　D 内置音源');
music.onplay=()=>{started=true;emergencyLatched=false};
music.onended=()=>{bands.fill(0);if(explode)burst()};
function seek(f){if(isFinite(music.duration))music.currentTime=music.duration*clamp(f,0,1)}
function volume(){if(level)level.gain.setTargetAtTime(muted?0:volumeSetting,context.currentTime,.012)}
