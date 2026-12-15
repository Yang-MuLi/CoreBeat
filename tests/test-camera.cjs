// 检查爆炸全程的机位，并验证手动归位仍然可用。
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
   const changes=await page.evaluate(async()=>{
    explode=true;muted=true;
    if(typeof wp!=='undefined'){wp.autoReset=false;wp.scale=1.09}
    const frame=()=>new Promise(r=>requestAnimationFrame(r));
    // 同时检查兼容渲染的控制台投影，忽略降分辨率产生的像素取整。
    // Canvas 不经过 WebGL 的矩阵刷新，直接读取本帧的位置、朝向和镜头倍率。
    const pose=()=>[...camera.position.toArray(),...camera.quaternion.toArray(),camera.zoom,yaw,pitch,zoom,aimX,aimY,aimZ,focusMix];
    function panelXY(){
     if(!renderer.compat||!screenMatrix)return null;
     const q=new DOMPoint(960,192).matrixTransform(screenMatrix.inv.inverse());
     return [q.x/screenMatrix.width,q.y/screenMatrix.height]
    }
    const failures=[];
    for(const id of ['low','top','focus','orbit','free']){
     view(id);
     if(id==='free'){yaw=.23;pitch=.64;zoom=.85}
     for(let i=0;i<6;i++)await frame();
     const before=pose(),point=panelXY();
     burst();
     for(const age of [0,.3,1.2,4.5,5.6,8]){
      since=performance.now()/1000-age;
      await frame();await frame();
      const now=pose(),xy=panelXY();
      if(now.some((n,i)=>Math.abs(n-before[i])>1e-7)||
        (point&&xy&&xy.some((n,i)=>Math.abs(n-point[i])>.004))){
       failures.push([id,age]);break
      }
     }
     if(id==='free'){
      view('home');await frame();await frame();
      if(Math.abs(yaw-.23)<.001)failures.push(['manual home'])
     }
     rebuild();await frame()
    }
    return failures
   });
   console.log(mode||'3D','unexpected camera changes',JSON.stringify(changes));
   assert.deepEqual(changes,[]);
   assert.deepEqual(errors,[]);
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
