// 使用离线浏览器，检查面板、音频响应、直线飞行及重建。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
try{
const url=pathToFileURL((process.argv[2]||require('node:path').resolve(__dirname,'../dist'))+'/CoreBeat.html').href;
for(const suffix of ['','#compat']){
const p=await browser.newPage({offline:true,viewport:{width:1280,height:800}});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
await p.goto(url+suffix);
await p.waitForFunction(()=>!document.getElementById('boot')&&areas.length>0);
assert.equal(await p.evaluate(()=>!!renderer.compat),!!suffix);
await p.waitForFunction(()=>music.duration>0);
async function click(id,v=.5){
 const point=await p.evaluate(([id,fraction])=>{
  const a=areas.find(v=>v.id===id),x=a.x+a.w*fraction,y=a.y+a.h/2;
  if(renderer.compat){
   const q=new DOMPoint(x,y).matrixTransform(screenMatrix.inv.inverse());
   return [q.x*innerWidth/screenMatrix.width,q.y*innerHeight/screenMatrix.height]
  }
  const v=panel.localToWorld(new T.Vector3(sx(x),sy(y),0)).project(camera);
  return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2]
 },[id,v]);
 await p.mouse.click(...point)
}
assert(await p.evaluate(()=>!crescendo&&amplitude===1));
await click('spread',.05);assert(await p.evaluate(()=>irregularity===0&&amplitude===1));
await click('spread',.95);assert(await p.evaluate(()=>irregularity===1));
await click('spread');assert(await p.evaluate(()=>irregularity===.5));
await p.keyboard.press('BracketLeft');assert(await p.evaluate(()=>irregularity===.45));
await p.keyboard.press('BracketRight');await p.keyboard.press('KeyF');await p.waitForTimeout(1350);
await click('spread');await p.mouse.wheel(0,-120);await p.waitForFunction(()=>irregularity===.51);
await p.keyboard.press('Home');await p.waitForTimeout(1400);
await click('end');await click('crescendo');
assert(await p.evaluate(()=>!explode&&crescendo&&amplitude===0));
for(const f of [.25,.5,.75,.98,.5]){
 await p.evaluate(f=>seek(f),f);
 await p.waitForFunction(f=>!music.seeking&&Math.abs(amplitude-2.5*f*f)<.001,f);
 await p.waitForTimeout(120);
 assert(await p.evaluate(f=>Math.abs(sliders.get('gain').position.x-sx(586+19+194*f*f))<.005,f));
}
await click('crescendo');
assert(await p.evaluate(()=>!crescendo&&Math.abs(amplitude-.625)<.001));
await click('crescendo');await click('gain');
assert(await p.evaluate(()=>!crescendo&&Math.abs(amplitude-1.25)<.05));
await click('crescendo');await click('end');
await p.evaluate(()=>seek(0));
await p.waitForFunction(()=>amplitude===0&&explode&&crescendo);
await p.keyboard.press('Space');
await p.waitForFunction(()=>music.currentTime>.25&&amplitude>0&&data.some(o=>o.h>.14));
await p.waitForFunction(()=>beatCursor>0&&pulseField.some(v=>v>0)&&stripLevels.some(v=>v<.9));
await p.keyboard.press('KeyD');await p.waitForFunction(()=>music.paused&&music.currentTime===0&&flatRods);
await p.keyboard.press('Space');await p.waitForFunction(()=>music.currentTime>.1);
const wav=Buffer.alloc(48044);
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(24000,24);wav.writeUInt32LE(48000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(48000,40);
for(let i=0;i<24000;i++)wav.writeInt16LE(Math.sin(i*.033)*15000,44+2*i);
await p.evaluate(()=>{
 const draw=renderer.render.bind(renderer);
 window.trajectory={frames:0,maxError:0,maxAxisError:0,maxAngle:0};
 renderer.render=(...args)=>{
  if(since>=0&&rods.visible){
   const m=rods.instanceMatrix.array,r=trajectory;r.frames++;
   for(let i=0;i<data.length;i++){
    const o=data[i],j=i*16,dx=m[j+12]-o.x,dy=m[j+13]-o.h,dz=m[j+14]-o.z;
    if(dy<1e-4)continue;
    const d=dy/o.dirY;
    r.maxError=Math.max(r.maxError,Math.abs(dx-o.dirX*d),Math.abs(dz-o.dirZ*d));
    r.maxAxisError=Math.max(r.maxAxisError,Math.abs(m[j+4]-o.dirX),Math.abs(m[j+5]-o.dirY),Math.abs(m[j+6]-o.dirZ));
    if(dy>1)r.maxAngle=Math.max(r.maxAngle,Math.atan2(Math.hypot(dx,dz),dy)*180/Math.PI);
   }
  }
  return draw(...args)
 }
});
await p.setInputFiles('#file',{name:'sample.wav',mimeType:'audio/wav',buffer:wav});
await p.waitForFunction(()=>songName==='sample.wav'&&music.ended&&since>0&&hallRuin.visible&&activeFX);
await p.waitForFunction(()=>!rods.visible);
const result=await p.evaluate(()=>trajectory);console.log(result);
assert(result.frames>8&&result.maxError<.00001&&result.maxAxisError<.000001&&result.maxAngle<10.001&&result.maxAngle>9.9);
await p.keyboard.press('KeyM');await p.waitForFunction(()=>muted&&level.gain.value<.001);
await p.keyboard.press('KeyM');await p.keyboard.press('r');
await p.waitForFunction(()=>since<0&&!activeFX&&intactWorks.visible);
await p.waitForFunction(()=>!inFlight&&rods.visible&&amplitude===0);
assert(await p.evaluate(()=>data.every((o,i)=>Math.abs(rods.instanceMatrix.array[i*16+12]-o.x)<.001&&Math.abs(rods.instanceMatrix.array[i*16+14]-o.z)<.001&&rods.instanceMatrix.array[i*16+5]===1&&o.h===.14)));
assert.deepEqual(errors,[]);
console.log(suffix||'3D','offline PASS');
await p.close()
}
}finally{await browser.close()}
})()
