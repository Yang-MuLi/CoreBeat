const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
for(const mode of ['default','noGL']){
 const b=await chromium.launch({channel:'chrome',headless:true,args:mode==='default'?['--mute-audio']:['--mute-audio','--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1366,height:840}});
  p.setDefaultTimeout(25000);
  p.on('pageerror',e=>console.log(mode,e.stack.slice(0,180)));
  p.on('console',m=>{if(m.type()==='error') console.log(m.text().slice(0,500))});
  await p.goto(pathToFileURL(require('node:path').resolve(__dirname,'../dist')+'/CoreBeat.html').href);
  await p.waitForFunction(()=>areas.length>0);await p.waitForTimeout(600);
  const position=async id=>p.evaluate(id=>{
   const a=areas.find(a=>a.id===id);let x=a.x+a.w*.5,y=a.y+a.h*.5;
   if(renderer.compat){
    const q=new DOMPoint(x,y).matrixTransform(screenMatrix.inv.inverse());
    return [q.x*innerWidth/screenMatrix.width,q.y*innerHeight/screenMatrix.height]
   }
   const q=panel.localToWorld(new T.Vector3(sx(x),sy(y),0)).project(camera);
   return [(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2]
  },id);
  async function hit(id){
   const [x,y]=await position(id);
   console.log(mode,id,x.toFixed(0),y.toFixed(0));assert(x>=0&&x<1366&&y>=0&&y<840);
   
   const closed=await p.evaluate(id=>since<0&&guards.has(id)&&(!guards.get(id).open||!!guards.get(id).closeAt),id);
   if(closed){
    await p.waitForTimeout(530);
    const old=await p.evaluate(()=>[since,music.paused]);
    await p.mouse.click(x,y);await p.waitForTimeout(470);
    assert.deepEqual(await p.evaluate(()=>[since,music.paused]),old,'抬起护盖不应执行动作');
    assert(await p.evaluate(id=>guards.get(id).open,id),'护盖打开 '+id);
   }
   await p.mouse.click(x,y)
  }
  const ok=async f=>assert(await p.evaluate(f),f.toString());
  await ok(()=>explode&&!randomTrip&&rods.instanceMatrix.array[0]===1);
  await hit('end');await ok(()=>!explode);
  await hit('random');await p.mouse.click(...await position('burst'));
  await ok(()=>!randomTrip&&!explode&&since<0&&!guards.get('burst').open);
  await p.keyboard.press('Space');await p.waitForFunction(()=>music.currentTime>.14);
  await p.evaluate(()=>{window.saveRandom=Math.random;Math.random=()=>.01});
  await hit('stop');await ok(()=>music.paused&&since<0);
  await p.evaluate(()=>{Math.random=saveRandom;seek(.991)});
  await p.keyboard.press('Space');await p.waitForFunction(()=>music.ended);await p.waitForTimeout(120);
  await ok(()=>since<0&&!activeFX);
  await hit('end');await ok(()=>explode);
  await hit('random');await ok(()=>randomTrip&&tripRate(.9,.6)>tripRate(.2,.6)&&tripRate(.5,1)>tripRate(.5,.25));
  await hit('end');await ok(()=>!explode&&tripBudget===Infinity);
  await hit('random');await ok(()=>randomTrip&&!explode);
  await hit('end');await ok(()=>randomTrip&&explode&&isFinite(tripBudget));
  await hit('mute');await ok(()=>muted);await hit('mute');await ok(()=>!muted);
  await p.evaluate(()=>{tripBudget=0.00005});
  await p.keyboard.press('Space');await p.waitForFunction(()=>!music.paused);
  await p.evaluate(()=>{tripBudget=.0001});
  await p.waitForFunction(()=>since>0);
  await ok(()=>activeFX.sources[1].loop&&!activeFX.sources[0].loop&&context.state==='running');
  // 在静音的测试浏览器内直接采集混音总线，分别检测爆炸声和尾响结束后的计数声。
  await p.evaluate(()=>{
   const meter=context.createAnalyser();meter.fftSize=4096;level.connect(meter);
   const wave=new Float32Array(4096);
   window.peak=()=>{meter.getFloatTimeDomainData(wave);let max=0;for(const v of wave)max=Math.max(max,Math.abs(v));return max}
  });
  await p.waitForFunction(()=>peak()>.04);
  await p.waitForTimeout(4050);
  await p.waitForFunction(()=>peak()>.05);
  await ok(()=>effectBuffers.every(b=>b.getChannelData(0).some(x=>x>.1)));
  await p.keyboard.press('r');await p.waitForFunction(()=>since<0&&!activeFX&&areas.length>1);
  await p.waitForTimeout(250);await ok(()=>peak()<.0001);
  await hit('random');await ok(()=>!randomTrip);
  await p.evaluate(()=>seek(.98));await p.keyboard.press('Space');
  await p.waitForFunction(()=>music.ended&&since>0&&!!activeFX);
  await p.keyboard.press('r');await p.waitForFunction(()=>since<0&&!activeFX);
  console.log('PASS',mode)
 }finally{await b.close()}
}
})()
