// 离线检查两种渲染模式的启停、急停和反向衔接。
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try{
  for(const mode of ['','#compat']){
   const p=await browser.newPage({offline:true,viewport:{width:1100,height:720}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL((process.argv[2]||require('node:path').resolve(__dirname,'../dist'))+'/CoreBeat.html').href+mode);
   await p.waitForFunction(()=>areas.length&&music.duration>0&&flatRods);
   assert.equal(await p.evaluate(()=>!!renderer.compat),!!mode);
   await p.evaluate(()=>{
    activate('end');
    window.records=[];
    function measure(){
     if(!records.length||records.at(-1).start!==drive.start){
      records.push({start:drive.start,duration:drive.duration,first:drive.mix,steps:0,valid:true,peak:0})
     }
     const sample=records.at(-1);
     if(drive.mix>0&&drive.mix<1){
      sample.steps++;
      for(const o of data){
       const target=drive.running?o.signal:.14;
       if(!(Math.abs(o.h-(o.from+(target-o.from)*drive.mix))<1e-7))sample.valid=false;
       sample.peak=Math.max(sample.peak,o.h-.14)
      }
     }
     requestAnimationFrame(measure)
    }
    requestAnimationFrame(measure)
   });
   const full=()=>p.waitForFunction(()=>drive.running&&drive.mix===1&&data.some(o=>o.h>.2));
   const idle=()=>p.waitForFunction(()=>flatRods&&music.paused&&data.every(o=>o.h===.14)&&stripLevels.every(v=>v===1));
   await p.keyboard.press('Space');await full();
   await p.keyboard.press('Space');await idle();
   assert(await p.evaluate(()=>!emergencyLatched&&drive.duration===1750));
   await p.keyboard.press('Space');await full();
   await p.evaluate(()=>activate('stop'));await idle();
   assert(await p.evaluate(()=>emergencyLatched&&drive.duration===950&&since<0));
   await p.keyboard.press('Space');await full();
   await p.evaluate(()=>{
    const g=guards.get('play');g.open=true;g.angle=1.97;activate('play')
   });
   await p.waitForFunction(()=>!drive.running&&drive.mix>.2&&drive.mix<.9);
   await p.keyboard.press('Space');await full();
   assert(await p.evaluate(()=>!emergencyLatched&&data.some(o=>o.from>.15)));
   const log=await p.evaluate(()=>records.filter(s=>s.duration));
   console.log(mode||'WebGL',log.map(s=>[s.duration,s.steps,s.peak.toFixed(2)]));
   assert.deepEqual(log.map(s=>s.duration),[1600,1750,1600,950,1600,1750,1600]);
   assert(log.every(s=>s.first===0&&s.valid&&s.steps>=2&&s.peak>0));
   assert.deepEqual(errors,[]);
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
