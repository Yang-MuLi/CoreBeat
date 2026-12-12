// 操作场景中的面板验证 内置演示、进度、音量、停堆及移动端交互。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
try{
 const p=await b.newPage({viewport:{width:1366,height:840}});
 p.setDefaultTimeout(25000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 for(const mode of ['','#compat']){
  await p.setViewportSize({width:1366,height:840});
  await p.goto(pathToFileURL(require('node:path').resolve(__dirname,'../dist')+'/CoreBeat.html').href+mode);
  await p.reload();
  await p.waitForTimeout(1000);
  const hit=async id=>{
   const [x,y]=await p.evaluate(id=>{
    const a=areas.find(a=>a.id===id);let x=a.x+a.w*.5,y=a.y+a.h*.5;
    if(renderer.compat){
     const q=new DOMPoint(x,y).matrixTransform(screenMatrix.inv.inverse());
     return [q.x*innerWidth/screenMatrix.width,q.y*innerHeight/screenMatrix.height]
    }
    const q=panel.localToWorld(new T.Vector3(sx(x),sy(y),0)).project(camera);
    return [(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2]
   },id);
   console.log(mode,id,Math.round(x),Math.round(y));
   const closed=await p.evaluate(id=>(!compactDesk()||selected==='focus')&&since<0&&guards.has(id)&&(!guards.get(id).open||!!guards.get(id).closeAt),id);
   if(closed){
    await p.waitForTimeout(530);
    const old=await p.evaluate(()=>[since,music.paused]);
    await p.mouse.click(x,y);await p.waitForTimeout(470);
    assert.deepEqual(await p.evaluate(()=>[since,music.paused]),old,'抬起护盖不应执行动作');
    assert(await p.evaluate(id=>guards.get(id).open,id),'护盖打开 '+id);
   }
   await p.mouse.click(x,y)
  };
  await hit('play');
  await p.waitForFunction(()=>music.currentTime>.2);
  await hit('seek');assert(await p.evaluate(()=>Math.abs(music.currentTime/music.duration-.5)<.05));
  await hit('vol');assert(await p.evaluate(()=>Math.abs(volumeSetting-.5)<.04));
  await hit('gain');assert(await p.evaluate(()=>Math.abs(amplitude-1.25)<.05));
  await p.evaluate(()=>Math.random=()=>.22);await hit('stop');
  assert(await p.evaluate(()=>since<0&&music.paused));
  await hit('play');await p.waitForFunction(()=>!music.paused);
  await p.evaluate(()=>Math.random=()=>.12);await hit('stop');
  assert(await p.evaluate(()=>since>=0&&music.paused));
  await p.keyboard.press('r');await p.waitForFunction(()=>areas.some(a=>a.id==='play'));await hit('play');await p.evaluate(()=>seek(1-.55/music.duration));
  await p.waitForFunction(()=>since>=0);await p.keyboard.press('r');
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(600);await hit('play');await p.waitForTimeout(1600);
  assert(await p.evaluate(()=>selected==='focus'&&bay===-1));
  await hit('play');await p.waitForFunction(()=>!music.paused);
  await p.mouse.move(310,300);await p.mouse.down();await p.mouse.move(80,300,{steps:5});await p.mouse.up();
  assert(await p.evaluate(()=>bay===0));
  await p.keyboard.press('Home');await p.waitForTimeout(1450);
  await p.evaluate(()=>Math.random=()=>.9);
  await hit('stop');assert(await p.evaluate(()=>music.paused&&selected==='home'&&since<0));
  console.log('PASS mobile',mode);
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
})()
