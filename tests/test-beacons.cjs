// 离线核对启停、转色、总闸闭锁、随机预警和爆炸后的复位。
const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
 try{
  for(const mode of ['','#compat']){
   const p=await browser.newPage({offline:true,viewport:{width:1200,height:780}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.setDefaultTimeout(14000);
   await p.goto(pathToFileURL((process.argv[2]||require('node:path').resolve(__dirname,'../dist'))+'/CoreBeat.html').href+mode);
   const wait=f=>p.waitForFunction(f);
   const check=async f=>assert(await p.evaluate(f),f.toString());
   await wait(()=>areas.length>0&&flatRods);
   assert.equal(await p.evaluate(()=>!!renderer.compat),!!mode);
   await check(()=>!beacons.level&&!beacons.power&&beaconPosts.length===8);
   await p.keyboard.press('Space');
   await wait(()=>beacons.level===1&&beacons.speed>2&&beacons.power>.8);
   const a=await p.evaluate(()=>beaconPosts[0].angle);
   await p.waitForTimeout(150);
   assert.notEqual(a,await p.evaluate(()=>beaconPosts[0].angle));
   await p.evaluate(()=>amplitude=2);
   await wait(()=>beacons.level===2&&beacons.speed>5);
   await p.evaluate(()=>{activate('end');seek(.91)});
   await p.waitForTimeout(360);await check(()=>!explode&&beacons.level===2);
   await p.evaluate(()=>activate('end'));
   await wait(()=>beacons.level===3&&beacons.speed>7);
   await p.evaluate(()=>{activate('end');activate('stop')});
   await wait(()=>beacons.power>0&&beacons.power<.8&&beacons.level!==3);
   await wait(()=>flatRods&&beacons.power===0&&beacons.speed===0);
   await p.evaluate(()=>{seek(.25);amplitude=.23});
   await wait(()=>!music.seeking);
   await p.keyboard.press('Space');
   await wait(()=>beacons.level===1&&drive.mix===1);
   await p.evaluate(()=>{activate('end');activate('random');tripBudget=.006});
   await wait(()=>beacons.level===3&&randomTrip&&since<0);
   await p.evaluate(()=>activate('random'));
   await wait(()=>beacons.level===1);
   await p.evaluate(()=>seek(.986));
   await wait(()=>beacons.level===3);
   await wait(()=>since>0&&!intactWorks.visible&&beacons.power===0);
   await p.keyboard.press('KeyR');
   await wait(()=>since<0&&flatRods&&intactWorks.visible&&!beacons.level);
   assert.deepEqual(errors,[]);
   console.log(mode||'WebGL','beacons PASS');await p.close()
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
