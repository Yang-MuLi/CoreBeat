// 无 WebGL 时使用同一套棒体高度、摄像机和音频逻辑，单独投影到 2D 画布。
function useCanvas(reason){
 if(renderer.compat)return;
 console.warn('切换到 Canvas 兼容模式',reason);
 renderer=canvasRenderer();renderer.prepareRubble();lastPanel=-100;resize();wake()
}
function canvasRenderer(){
 const output=document.createElement('canvas');
 output.style.cssText='position:absolute;inset:0;pointer-events:none';
 // 使用独立画布，原画布即使已经绑定 WebGL 也能继续接收拖动和缩放。
 $('screen3d').after(output);
 const ctx=output.getContext('2d',{alpha:false});
 if(!ctx)throw new Error('浏览器未提供 Canvas 2D 绘图能力');
 let ratio=1,damagedDeck,bayPlan,tiles,previousYaw=NaN,previousScale=NaN;
 const cachedLayer=document.createElement('canvas'),copy=cachedLayer.getContext('2d');
 let cacheKey='',lastKey='';
 const aim=new T.Vector3();
 // 将外围碎石的切面和阴影一次性烘到兼容模式的地坪上。
 function paintedRubble(){
  if(damagedDeck)return damagedDeck;
  damagedDeck=document.createElement('canvas');damagedDeck.width=damagedDeck.height=2048;
  const g=damagedDeck.getContext('2d');g.drawImage(stormDeck.image,0,0);
  g.translate(1024,1024);g.scale(2048/48,2048/48);
  for(const m of piles){
   const e=m.elements,s=Math.hypot(e[0],e[1],e[2]);
   g.save();g.translate(e[12],e[14]);g.rotate(Math.atan2(e[1],e[0]));g.scale(s,s);
   g.fillStyle='#080504af';g.fillRect(-.75,-.6,1.85,1.62);
   const b=g.createLinearGradient(-.8,-.7,.5,.83);
   b.addColorStop(0,'#817667');b.addColorStop(.31,'#59524b');b.addColorStop(.33,'#423f39');b.addColorStop(.7,'#34302c');b.addColorStop(.72,'#1b1716');
   g.fillStyle=b;g.beginPath();g.moveTo(-.85,-.73);g.lineTo(.34,-1);g.lineTo(.9,-.45);
   g.lineTo(.67,.75);g.lineTo(-.15,.91);g.lineTo(-.92,.29);g.fill();g.restore()
  }
  for(const [x,z,d,a] of looseParts){
   g.save();g.translate(x,z);g.rotate(a);g.fillStyle='#0f0a08ae';g.fillRect(-d*.53,-.36,d,.84);
   g.drawImage(cinder.image,-d*.5,-.42,d,.72);
   g.fillStyle=d>1.9?'#261913d9':'#101110e6';g.fillRect(-d*.5,-.42,d,.72);
   g.fillStyle='#756961';g.fillRect(-d*.5,-.42,d,.03);g.restore()
  }
  return damagedDeck
 }
 const order=[],slag=[],chips=[],shaftAtlas=document.createElement('canvas');
 const shaftColors=[0xc8d0d1,0xeeb32f,0xd16b46,0x78878f].map(tint=>
  Array.from({length:20},(_,i)=>new T.Color(tint).multiplyScalar(i/16).getStyle()));
 let shaftKey='',unit=0,cell=0,row=0;
 // 每个色阶只绘制一次完整的棒体，逐棒根据当前行程取对应长度。
 function cacheShafts(half,tilt,up,sin,cos,hot){
  const id=[Math.round(sin*320),Math.round(cos*320),Math.round(tilt*360),Math.round(half*2),hot].join('/');
  if(id===shaftKey)return;
  shaftKey=id;unit=clamp(Math.ceil(half*1.45),8,23);
  cell=Math.ceil(unit*1.55)*2+4;row=cell+Math.ceil(20*unit*(hot?1:up))+5;
  if(shaftAtlas.width!==20*cell||shaftAtlas.height!==row*4){
   shaftAtlas.width=cell*20;shaftAtlas.height=row*4
  }
  const g=shaftAtlas.getContext('2d');
  g.resetTransform();g.clearRect(0,0,shaftAtlas.width,shaftAtlas.height);
  const dx=[-cos+sin,cos+sin,cos-sin,-cos-sin].map(x=>x*unit);
  const dy=[-sin-cos,sin-cos,sin+cos,-sin+cos].map(y=>y*unit*tilt);
  const front=dy.indexOf(Math.max(...dy)),left=(front+1)%4,right=(front+3)%4;
  for(let i=0;i<4;i++)for(let j=0;j<20;j++){
   g.setTransform(1,0,0,1,(j+.5)*cell,i*row+cell/2);
   g.beginPath();g.moveTo(dx[left],dy[left]);g.lineTo(dx[left],row-cell/2-1);
   g.lineTo(dx[right],row-cell/2-1);g.lineTo(dx[right],dy[right]);g.lineTo(dx[front],dy[front]);g.closePath();
   g.fillStyle=hot?'#784425':'#263032';g.fill();
   g.fillStyle=shaftColors[i][j];
   g.beginPath();g.moveTo(dx[0],dy[0]);for(let k=1;k<4;k++)g.lineTo(dx[k],dy[k]);
   g.closePath();g.fill();g.lineWidth=unit*.11;g.strokeStyle='#171c1ead';g.stroke();
   g.beginPath();g.moveTo(dx[left],dy[left]);g.lineTo(dx[front],dy[front]);g.lineWidth=unit*.095;g.strokeStyle='#eaf2fd80';g.stroke();
   g.fillStyle='#2328279c';g.fillRect(-.18*unit,-.18*unit*tilt,.36*unit,.36*unit*tilt)
  }
 }
 function drawChip(g,a,b,fill,edge,width){
  g.beginPath();g.moveTo(-a,-b*.77);g.lineTo(a*.75,-b);g.lineTo(a*.88,-b*.42);g.lineTo(a,b*.72);g.lineTo(-a*.59,b);g.lineTo(-a,b*.45);g.closePath();
  g.fillStyle=fill;g.fill();
  g.strokeStyle='#100f0e';g.lineWidth=width;g.stroke();
  g.beginPath();g.moveTo(-a,-b*.77);g.lineTo(a*.75,-b);g.lineTo(a,b*.72);
  g.strokeStyle=edge;g.stroke()
 }
 function prepareRubble(){
  paintedRubble();
   if(!slag.length){
    for(let j=0;j<6;j++){
     const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');
     g.drawImage(cinder.image,0,0,192,192);g.globalCompositeOperation='multiply';
     const b=g.createLinearGradient(0,0,178,95);
     b.addColorStop(0,['#60625f','#868681','#614a3f','#7d6e5c','#636e72','#584639'][j]);b.addColorStop(.41,'#54524d');b.addColorStop(.44,'#312d2b');b.addColorStop(1,'#1e1c1c');
     g.fillStyle=b;g.fillRect(0,0,192,192);
     slag.push(ctx.createPattern(c,'repeat'))
     // 环绕时地面缓存每帧失效，提前画好小碎石的纹理、轮廓和高光。
     for(const edge of ['#72695c8c','#d95b1f']){
      const tile=document.createElement('canvas');tile.width=tile.height=64;
      const pen=tile.getContext('2d');pen.translate(32,32);
      drawChip(pen,30,22.2,pen.createPattern(c,'repeat'),edge,2);
      chips.push(tile)
     }
    }
   }
 }
 function draw(){
  const now=performance.now()/1000;

  const t=since<0?-1:Math.max(0,now-since);
  const w=output.width,h=output.height;
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  const distance=Math.max(1,camera.position.distanceTo(aim.set(aimX,aimY,aimZ)));
  const elevate=Math.asin(clamp((camera.position.y-aimY)/distance,.16,1));
  const tilt=Math.sin(elevate),up=Math.cos(elevate);
  const scale=camera.zoom*h/(.65*distance),cx=w/2+(aimZ*sin-aimX*cos)*scale,cy=h/2-(aimZ*cos+aimX*sin)*scale*tilt+aimY*scale*up;
  const k=scale*up;
  ctx.setTransform(1,0,0,1,cx,cy);
  // 视角稳定时一次性缓存地坪和残骸，烟火、控制台和棒体单独逐帧更新。
  const key=(t<0||t>5.1)?[t<0,w,h,Math.round(cx*16),Math.round(cy*16),Math.round(yaw*1e4),Math.round(scale*1000),Math.round(tilt*1e4)].join('/'):''; 
  if(key&&key===cacheKey){
   ctx.save();ctx.resetTransform();ctx.drawImage(cachedLayer,0,0);ctx.restore()
  }else{
  ctx.fillStyle='#152220';ctx.fillRect(-3*w,-3*h,6*w,6*h);
  ctx.save();ctx.scale(scale,scale*tilt);ctx.rotate(-yaw);
  tiles??=ctx.createPattern(paving.image,'repeat');
  ctx.save();ctx.scale(.032,.032);ctx.fillStyle=tiles;ctx.fillRect(-50000,-50000,100000,100000);ctx.restore();
  ctx.drawImage(hallRuin.visible?paintedRubble():deck.image,-24,-24,48,48);
  // 兼容模式缓存设备俯视图，避免逐帧投影所有管件。
  if(!bayPlan){
   bayPlan=document.createElement('canvas');bayPlan.width=bayPlan.height=2048;
   const g=bayPlan.getContext('2d');g.translate(1024,1024);g.scale(25.6,25.6);
   const roundParts=new Set(drums.map(v=>v[0]));
   const plan=[...equipment,...drums].sort((a,b)=>a[0].elements[13]-b[0].elements[13]);
   for(const [matrix,tint] of plan){
    const m=matrix.elements,round=roundParts.has(matrix);
    const dx=(Math.abs(m[0])+Math.abs(m[8]))*(round?2:1)+Math.abs(m[4]);
    const dz=(Math.abs(m[2])+Math.abs(m[10]))*(round?2:1)+Math.abs(m[6]);
    g.fillStyle='#'+tint.toString(16).padStart(6,'0');
    g.fillRect(m[12]-dx/2,m[14]-dz/2,dx,dz);
    g.fillStyle='#11191677';g.fillRect(m[12]-dx/2,m[14]+dz*.14,dx,.36*dz)
   }
  }
  ctx.globalAlpha=hallRuin.visible?.57:1;ctx.drawImage(bayPlan,-40,-40,80,80);ctx.globalAlpha=1;
  // 轨道和环形灯组
  if(!hallRuin.visible)for(let j=0;j<4;j++){
   ctx.rotate(Math.PI/2);
   ctx.fillStyle='#141b1d';ctx.fillRect(-15,15.3,30,.8);
   ctx.fillStyle='#8d9493';ctx.fillRect(-15,15.58,30,.2);
   for(let a=-15;a<=15;a++){ctx.fillStyle='#283033';ctx.fillRect(a,15.2,.14,.34)}
  }
  if(!hallRuin.visible)for(let j=0;j<24;j++){
   ctx.rotate(tau/24);ctx.fillStyle='#151b1c';ctx.fillRect(-.28,9.97,.56,.15)
  }
  if(coreBase.visible){
   ctx.drawImage(soot.image,-16,-16,32,32);
   ctx.beginPath();ctx.arc(0,0,9.86,0,tau);ctx.clip();ctx.drawImage(wells.image,-9.87,-9.87,19.74,19.74)
  }
  ctx.restore();
  if(coreBase.visible){
   // 兼容模式沿用三维碎片的位置和角度，减少每帧需要绘制的几何面数。
   wreckage.forEach(({mesh,parts},kind)=>{
    const m=mesh.instanceMatrix.array;
    for(let i=0;i<parts.length;i++){
     const j=16*i,x=m[j+12],y=m[j+13],z=m[j+14],size=parts[i].s[0];
     if(size<.085||Math.abs(x)+Math.abs(z)<.02)continue;
     const px=(x*cos-z*sin)*scale,py=(x*sin+z*cos)*tilt*scale-Math.max(-.55,y)*k;
     const len=scale*size,angle=parts[i].rot[1]+yaw;
     const a=kind===0?len:len*.54,b=kind===0?len*.74:parts[i].s[2]*scale*.48;
     if(px+cx< -a-b||px+cx>w+a+b||py+cy< -a-b||py+cy>h+a+b)continue;
     ctx.save();ctx.translate(px,py);ctx.rotate(angle);
     if(kind===0&&len<=30){
      const r=len*32/30;
      ctx.drawImage(chips[2*(i%6)+(i%13?0:1)],-r,-r,2*r,2*r)
     }else drawChip(ctx,a,b,slag[i%6],i%13?'#72695c8c':'#d95b1f',.8);
     ctx.restore()
    }
   });
   ctx.save();ctx.scale(scale,scale*tilt);ctx.rotate(-yaw);ctx.drawImage(scars.image,-18,-18,36,36);ctx.restore();
   if(snapped.visible)for(const {x,z,h,a,len} of stubs){
    if(h>40)continue;
    ctx.save();ctx.translate((x*cos-z*sin)*scale,(x*sin+z*cos)*tilt*scale-h*k);
    ctx.scale(scale,scale*tilt);ctx.rotate(a+yaw);
    ctx.fillStyle='#090904b8';ctx.fillRect(-len/2,-.16,len,.52);
    ctx.fillStyle='#44494a';ctx.fillRect(-len/2,-.21,len,.4);
    ctx.fillStyle='#a1a4a4';ctx.fillRect(-len/2,-.16,len,.063);
    ctx.fillStyle='#e5a444';ctx.fillRect(len/2-.32,-.21,.09,.41);
    ctx.fillStyle='#c7c5b8';ctx.fillRect(len/2-.15,-.22,.16,.43);ctx.restore()
   }
   for(const child of rimCables){
    if(child.geometry?.type!=='TubeGeometry')continue;
    const path=child.geometry.parameters.path;
    ctx.beginPath();
    for(const pt of path.points)ctx.lineTo((pt.x*cos-pt.z*sin)*scale,(pt.x*sin+pt.z*cos)*tilt*scale-pt.y*k);
    ctx.lineWidth=Math.max(1,child.geometry.parameters.radius*scale*2);
    ctx.strokeStyle=child.material===oxide?'#603b29':'#171412';ctx.stroke()
   }
  }
  if(key&&key===lastKey){
   if(cachedLayer.width!==w||cachedLayer.height!==h){cachedLayer.width=w;cachedLayer.height=h}
   copy.drawImage(output,0,0);cacheKey=key
  }
  }
  lastKey=key;
  if(!hallRuin.visible){
   ctx.save();ctx.scale(scale,scale*tilt);ctx.rotate(-yaw);
   for(let i=0;i<24;i++){
    ctx.globalAlpha=Math.sqrt(stripLevels[i]);ctx.fillStyle=i%3?'#eafaff':'#ffaf26';
    ctx.fillRect(-.24,9.99,.48,.095);ctx.rotate(-tau/24)
   }
   ctx.restore()
  }
  if(t>=0&&t<1.7){
   ctx.save();ctx.scale(1,tilt);
   const r=scale*(4+9*t),b=ctx.createRadialGradient(0,0,0,0,0,r);
   b.addColorStop(0,'#fff5b9');b.addColorStop(.4,'#ff7517');b.addColorStop(1,'#ff390000');
   ctx.globalAlpha=1-t/1.7;ctx.fillStyle=b;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore()
  }
  function drawDesk(){
   ctx.save();
   const x=desk.position.z,z=desk.position.y;
   ctx.translate(-sin*x*scale,cos*x*scale*tilt-z*k);
   const a=scale*panelWidth/W, b=scale*panelHeight/H;
   ctx.transform(a*cos,a*sin*tilt,-b*sin*Math.sin(1.02),b*(up*Math.cos(1.02)+cos*tilt*Math.sin(1.02)),0,0);
   ctx.translate(-W/2,-H/2);
   ctx.fillStyle='#18211f';ctx.fillRect(-27,-20,W+54,H+75);
   ctx.fillStyle='#77847d';ctx.fillRect(-16,-15,W+32,H+30);
   if(ctx.getTransform().a*ctx.getTransform().d-ctx.getTransform().b*ctx.getTransform().c>0){
    screenMatrix={inv:ctx.getTransform().inverse(),width:w,height:h};
    if(since<0)for(const {side,dial,pointer} of meters){
     const x=side<0?-138:W+138;
     ctx.fillStyle='#40524a';ctx.fillRect(x-107,-6,214,H+16);
     circle(ctx,x,141,96,'#171e1c');circle(ctx,x,141,85,'#a19880');
     ctx.drawImage(dial.image,x-79,62,158,158);
     ctx.save();ctx.translate(x,151);ctx.rotate(-pointer.rotation.z);ctx.fillStyle='#661609';ctx.fillRect(-2,-63,4,67);circle(ctx,0,0,7,'#232323');ctx.restore();
     ctx.fillStyle='#1c2320';for(let j=0;j<7;j++)ctx.fillRect(x-80,265+j*15,160,7)
    }
    ctx.drawImage(panelMap.image,0,0);
    if(since<0)ctx.drawImage(crtMap.image,604,25);
    if(since<0)keys.forEach(([id,x,,,c],i)=>{
     if(id==='stop'){
      circle(ctx,x,172,68,'#171411');circle(ctx,x,172,65,'#e2a82b');circle(ctx,x,172,54,'#181614');
      const y=172+caps[i].plunger.position.z*39;
      circle(ctx,x,y+6,55,'#540900');
      const b=ctx.createRadialGradient(x-16,y-29,1,x,y,58);
      b.addColorStop(0,'#ffe5c4');b.addColorStop(.17,'#fc5145');b.addColorStop(.69,'#bd160c');b.addColorStop(1,'#650800');
      circle(ctx,x,y-3,54,b);ctx.beginPath();ctx.arc(x,y-3,44,0,tau);ctx.lineWidth=1.6;ctx.strokeStyle='#790e0a';ctx.stroke();return
     }
     circle(ctx,x,172,67,'#141918');circle(ctx,x,172,60,'#9c9d91');circle(ctx,x,172,51,'#1e2424');
     const b=ctx.createRadialGradient(x-15,151,1,x,172,49);b.addColorStop(0,'#fffae1');b.addColorStop(.25,'#'+c.toString(16).padStart(6,'0'));b.addColorStop(1,'#17191c');circle(ctx,x,172,45,b)
    })
   }else screenMatrix=null;
   if(screenMatrix&&since<0)drawCovers(ctx);
   ctx.restore()
  }
  if(cos<0)drawDesk();
  if(!hallRuin.visible)drawBeacons(ctx,scale,tilt,up,sin,cos,false);
  if(rods.visible){
   // 镜头转动或棒体飞散时按实际位置重排遮挡顺序。
   const half=.1975*scale;
   cacheShafts(half,tilt,up,sin,cos,t>=0&&t<1.45);
   const factor=half/unit,offset=cell*.5*factor,base=(Math.abs(cos)+Math.abs(sin))*unit*tilt;
   if(!order.length)for(let i=0;i<data.length;i++){
    const d=data[i],tint=d.c===0xc8d0d1?0:d.c===0xeeb32f?1:d.c===0xd16b46?2:3;
    order.push({id:i,tint,shade:10*d.v+2*Math.cos(d.x*.5+d.z*.23)})
   }
   const mat=rods.instanceMatrix.array;
   if(inFlight||previousYaw!==yaw||previousScale!==scale){
    for(const o of order){
     const j=o.id*16,x=mat[j+12],z=mat[j+14];
     o.x=(cos*x-sin*z)*scale;o.depth=sin*x+cos*z
    }
    if(inFlight||previousYaw!==yaw)order.sort((a,b)=>a.depth-b.depth);
    previousYaw=inFlight?NaN:yaw;previousScale=scale
   }
   for(const o of order){
    const j=o.id*16,height=mat[j+13],x=o.x,y=o.depth*scale*tilt-height*k;
    const angled=inFlight&&mat[j+5]<1;
    const margin=offset+(angled?3.9*scale:0);
    let drop=Math.min(3.9,height)*k;
    if(y+drop+margin< -cy||y-margin>h-cy||x<-cx-margin||x>w-cx+margin)continue;
    if(angled){
     const u=cos*mat[j+4]-sin*mat[j+6];
     const v=mat[j+5]*up-(sin*mat[j+4]+cos*mat[j+6])*tilt;
     drop=3.9*scale*Math.hypot(u,v);
     ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(u,v))
    }
    const shade=clamp(Math.round(o.shade*data[o.id].shade+Math.min(height,3)+3*Math.cos((x-y)*.011)),0,19);
    const heightPx=Math.min(row-1,cell*.5+base+drop/factor+.6);
    ctx.drawImage(shaftAtlas,shade*cell,o.tint*row,cell,heightPx,(angled?0:x)-offset,(angled?0:y)-offset,2*offset,heightPx*factor)
    if(angled)ctx.restore()
   }
  }
  if(t>=0){
   ctx.save();ctx.globalCompositeOperation='lighter';
   for(const {p,fire} of clouds){
    if(!p.visible)continue;
    const {x,y,z}=p.position,px=(x*cos-z*sin)*scale,py=(x*sin+z*cos)*scale*tilt-y*k,r=p.scale.x*scale*.5;

    ctx.globalCompositeOperation=fire?'lighter':'source-over';
    ctx.globalAlpha=p.material.opacity*(fire?.85:.7);
    ctx.drawImage(p.material.map.image,px-r,py-r,2*r,2*r)
   }
   ctx.globalCompositeOperation='lighter';
   ctx.globalAlpha=Math.max(0,1-t/2);ctx.fillStyle='#ffac44';
   if(sparks.visible)for(let i=0;i<sparks.count;i++){
    const j=i*16,a=sparks.instanceMatrix.array,x=a[j+12],y=a[j+13],z=a[j+14];
    if(y>0)ctx.fillRect((x*cos-z*sin)*scale,(x*sin+z*cos)*scale*tilt-y*k,2,5)
   }
   ctx.restore()
  }
  if(!hallRuin.visible)drawBeacons(ctx,scale,tilt,up,sin,cos,true);
  if(cos>=0)drawDesk();
 }
 return {compat:true,prepareRubble,setPixelRatio(v){ratio=Math.min(v,1.25)},setSize(w,h){output.width=w*ratio;output.height=h*ratio},render:draw}
}

