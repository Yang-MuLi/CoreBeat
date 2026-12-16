// 用相同的帧时间回放有无爆炸的场景，比较相机轨迹与交互。
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const url=pathToFileURL(process.argv[2]||path.join(__dirname,'../dist/CoreBeat.html')).href;
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try{
  for(const mode of ['','#compat']){
   const page=await browser.newPage({offline:true,viewport:{width:1200,height:800}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url+mode,{timeout:60000});
   await page.waitForFunction(()=>areas.length>0&&flatRods);
   assert.equal(await page.evaluate(()=>!!renderer.compat),!!mode);
   const failures=await page.evaluate(()=>{
    const wall=typeof wp!=='undefined',errors=[];
    explode=true;muted=true;
    if(wall){wp.autoReset=false;wp.fps=60;wp.scale=1.09}
    const pose=()=>[...camera.position.toArray(),...camera.quaternion.toArray(),camera.zoom,yaw,pitch,zoom,aimX,aimY,aimZ,focusMix];
    const raf=window.requestAnimationFrame;
    // 同一任务内手动推进主循环，模拟长帧以及爆炸后第 6 秒的帧率限制。
    window.requestAnimationFrame=()=>0;
    let ms=last*1000+10000;
    last=ms/1000;performance.now=()=>ms;
    function frame(delta,age){
     ms+=delta;
     if(age!==undefined)since=ms/1000-age;
     animate(ms);
     if(Math.abs(last*1000-ms)>.01)errors.push('missed frame '+age)
    }
    function run(id,blast){
     if(wall){wp.next=0;lensScale=1}
     view('home');yaw=0;pitch=.76;zoom=1;aimX=aimY=focusMix=0;aimZ=4;
     if(id==='free'){yaw=.23;pitch=.64;zoom=.85;aimZ=0}
     view(id);frame(17);frame(17);
     const scale=renderScale,frames=[];
     if(blast)burst();
     for(const [dt,age] of [[17,0],[17,.15],[33,.31],[83,.48],[17,1.6],[17,3.3],[17,6.1],[17,6.12],[17,8]]){
      if(id==='orbit'&&age>=6)renderUntil=0;
      frame(dt,blast?age:undefined);
      if(blast&&age<3.4&&scale!==renderScale)errors.push('resized at '+age);
      frames.push(pose())
     }
     if(blast)rebuild();
     frame(17);frames.push(pose());
     return frames
    }
    try{
     for(const id of ['home','low','top','focus','orbit','free']){
      const base=run(id,false),test=run(id,true);
      if(test.some((pose,i)=>pose.some((n,j)=>!Number.isFinite(n)||Math.abs(n-base[i][j])>1e-7)))errors.push(id+' path');
      if(id==='orbit'&&test.some((pose,i)=>i&&pose[8]<=test[i-1][8]))errors.push('orbit paused')
     }
     const pointer={pointerId:8,clientX:32,clientY:32,button:0};
     pointers.set(8,[32,32]);drag={a:null,x:32,y:32,moved:true};
     burst();frame(17,.1);
     const start=yaw;
     canvas.onpointermove({...pointer,clientX:62});
     if(Math.abs(yaw-start+.21)>1e-7)errors.push('drag interrupted');
     canvas.onpointerup(pointer);
     const beforeZoom=zoom;
     canvas.onwheel({...pointer,deltaY:100,preventDefault(){}});
     if(zoom<=beforeZoom)errors.push('wheel');
     if(wall)applySettings({cam:{value:'orbit'}});
     else window.onkeydown({code:'Digit4'});
     frame(17,7);
     if(!orbit)errors.push('orbit command');
     view('home');frame(17,7.1);
     if(orbit||selected!=='home')errors.push('home command');
     if(wall){
      view('free');wp.autoReset=true;wp.delay=6;
      frame(17,7);
      if(since>=0||selected!=='free')errors.push('auto rebuild')
     }
    }finally{window.requestAnimationFrame=raf;delete performance.now}
    return errors
   });
   assert.deepEqual(failures,[]);
   assert.deepEqual(errors,[]);
   console.log(mode||'3D','camera PASS');
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
