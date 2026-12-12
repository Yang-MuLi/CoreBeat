// 棒帽、沟槽沿用原棒的贴图，残段单独实例化，避免增加逐件绘制开销。
const stubs=[
 [-8.2,-8.1,.24,2.06],[-6.1,-10.7,2.35,1.69],[-5.7,-11.5,2.6,2.23],
 [-2,-11.6,-.47,2.14],[1.2,-13.3,1.85,1.39],[4.1,-10.6,.54,2.04],
 [7.8,-9.1,-.82,1.66],[8.55,-9.7,-.56,2.06],[10.8,-5.8,1.98,2.3],
 [12,-2.3,-.47,1.89],[11.55,1,1.21,1.89],[12.2,1.6,1.04,1.47],
 [10.6,5.5,2.8,2.15],[8.15,8.9,2.13,1.92],[-8.9,8.1,.39,2.04],
 [-10.45,5.4,-1.31,2.23],[-11.6,3.4,-2.02,1.81],[-11.65,-.74,1.85,2.28],
 [-12.6,-4.3,.12,1.77],[-10.4,-6,.59,1.58],[-14.3,7,1.2,2.29],[14.4,-7,.18,2.13]
].map(([x,z,a,len],i)=>({x,z,a,len,start:1.44+(i*7%17)*.047,h:0}));
const snapped=new T.InstancedMesh(machineRod(true),rods.material,stubs.length);
const bandsMetal=new T.InstancedMesh(cube,brightSteel,stubs.length*3);
for(const obj of [snapped,bandsMetal]){
 obj.frustumCulled=false;obj.castShadow=obj.receiveShadow=true;world.add(obj)
}
stubs.forEach((p,i)=>{
 snapped.setColorAt(i,color.setHex([0xe3d9c4,0x9a978a,0xf1eeeb,0xbebdb3][i%4]));
 for(let j=0;j<3;j++)bandsMetal.setColorAt(3*i+j,color.setHex(j===2?0x393330:j===1?0xf0ae43:0xf4f2e8))
});
let fragmentsDown=false;
function updateWorkshop(t){
 const broken=t>.43;
 if(broken!==workshopDamage){
  workshopDamage=broken;
  equipmentMat.color.setHex(broken?0x96847a:0xffffff);
  equipmentMat.map=broken?grime:worn;
  equipmentMat.roughness=broken?.85:.49;
  stationLights.visible=!broken;
 }
 snapped.visible=bandsMetal.visible=t>=1.44;
 if(!snapped.visible){fragmentsDown=false;return}
 if(fragmentsDown)return;
 for(let i=0;i<stubs.length;i++){
  const p=stubs[i],u=(t-p.start)/.73;
  const lift=u<0?80:u<1?29*(1-u*u):u<1.28?.31*Math.sin((u-1)*Math.PI/.28):0;
  p.h=lift+.205;
  const a=p.a+Math.min(0,u-1)*2.2,c=Math.cos(a),s=Math.sin(a);
  // 局部 Y 轴沿地面，断口在负 Y 端，落地后金属箍贴合地坪。
  dummy.rotation.set(0,-a,-Math.PI/2,'YXZ');
  function at(off,w,h,d,mesh,n){
   dummy.position.set(p.x+c*off,p.h,p.z+s*off);
   dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix)
  }
  at(p.len*.5,1,p.len/3.9,1,snapped,i);
  at(p.len*.5-.13,.41,.105,.41,bandsMetal,i*3);
  at(p.len*.5-.29,.39,.086,.39,bandsMetal,i*3+1);
  at(-p.len*.5+.23,.385,.135,.385,bandsMetal,i*3+2)
 }
 snapped.instanceMatrix.needsUpdate=bandsMetal.instanceMatrix.needsUpdate=true;
 fragmentsDown=t>3.2
}

// 四个作业区共用两批几何体，沿厂房外圈布置，保持中心视线畅通。
const equipmentMat=alloy(0xffffff,.4,.49,worn);
let workshopDamage=false;
const stationLights=new T.Group();world.add(stationLights);
const equipment=[],drums=[],bulbs=[];
const bays=['04 / S','02 / E','01 / N','03 / W'];
{
 const dark=0x232c2e,grey=0x56605e,silver=0xa8b3b3,green=0x577c72,ochre=0xd9972b,red=0x9f4632;
 const local=new T.Object3D(),turn=new T.Matrix4();
 const part=(list,col,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
  local.position.set(x,y,z);local.rotation.set(rx,ry,rz,'YXZ');local.scale.set(w,h,d);local.updateMatrix();
  list.push([local.matrix.clone().premultiply(turn),col])
 };
 const block=(...args)=>part(equipment,...args);
 const tube=(col,x,y,z,r,len,axis='x')=>part(drums,col,x,y,z,r,len,r,axis==='z'?Math.PI/2:0,0,axis==='x'?Math.PI/2:0);
 for(let k=0;k<4;k++){
  turn.makeRotationY(k*Math.PI/2);
  // 编号检修门、灯眉和防撞墩
  const gate=[-7,8,0,-10][k];
  block(dark,gate,4,36,11,8,.8);
  for(let j=0;j<19;j++)block(j%2?grey:green,gate,.2+j*.36,35.5,9,.32,.22);
  for(let s of [-1,1]){
   block(silver,gate+s*4.7,3.6,35.32,.28,7.2,.38);
   for(let j=0;j<8;j++)block(j%2?dark:ochre,gate+s*5.1,.17+j*.32,34.5,.51,.32,.51);
   part(bulbs,0xffe2a3,gate+s*3.65,7.45,35.4,1.35,.16,.21)
  }
  const label=tex(512,128,(g,w,h)=>{
   g.fillStyle='#15221f';g.fillRect(0,0,w,h);g.fillStyle='#ddb052';g.fillRect(5,5,10,118);
   g.fillStyle='#e4debf';g.font='bold 108px monospace';g.textAlign='center';g.fillText(bays[k],256,103);grain(g,w,h,30)
  });
  const sign=new T.Mesh(new T.PlaneGeometry(5,1.25),alloy(0xffffff,.13,.69,label));
  sign.position.set(gate,7.44,35.47).applyMatrix4(turn);sign.rotation.y=Math.PI+k*Math.PI/2;world.add(sign);
  // 外侧设备基础和地坪黄线
  for(let x=-12;x<=12;x+=3)block(ochre,x,.013,21.3,2,.02,.095);
  for(let x of [-9,0,9]){
   block(dark,x,.13,24,7.25,.26,3.9);
   block(grey,x,.32,24,7,.15,3.74);
   for(let s of [-1,1])block(ochre,x+s*3.38,.42,24,.09,.04,3.6);
   if(k===0){
    // 双轮卷扬机及排绳槽
    for(let s of [-1,1]){
     block(green,x+s*2.42,1.2,24,.48,1.68,2.54);
     tube(ochre,x+s*1.98,1.76,24,1.32,.18);
     tube(silver,x+s*2.7,1.76,24,.46,.23)
    }
    tube(dark,x,1.76,24,.93,3.96);
    for(let j=-11;j<=11;j++)tube(grey,x+j*.16,1.76,24,.99,.11);
   }else if(k===1){
    // 成排开关柜，百叶、指示窗和门锁
    for(let i=-2;i<=2;i++){
     const u=x+i*1.32;
     block(green,u,2,24,1.28,3.2,2);
     block(dark,u,2.84,22.97,.92,.51,.09);
     block(silver,u+.44,1.79,22.91,.056,.38,.076);
     for(let j=0;j<6;j++)block(dark,u,.68+j*.1,22.96,.86,.042,.1);
     for(let j=0;j<3;j++)part(bulbs,j===2?0xf6a642:0x9cd8c5,u-.29+j*.29,2.85,22.9,.13,.13,.08)
    }
   }else if(k===2){
    // 带法兰的卧式罐、顶管和检修孔
    tube(green,x,1.96,24,1.31,5.75);
    for(let s of [-1,1]){
     block(dark,x+s*1.78,.8,24,.48,.84,2.56);
     tube(silver,x+s*1.78,1.96,24,1.35,.15);
     tube(grey,x+s*2.91,1.96,24,1.37,.22);
     tube(red,x+s*3.19,1.96,24,.45,.48);
     tube(silver,x+s*1.2,3.58,24,.17,.94,'y')
    }
    tube(red,x,4,24,.17,2.72);tube(grey,x,1.96,22.7,.64,.32,'z');tube(dark,x,1.96,22.48,.49,.17,'z');
    for(let i=0;i<10;i++)tube(silver,x+.55*Math.sin(i*tau/10),1.96+.55*Math.cos(i*tau/10),22.48,.055,.13,'z')
   }else{
    // 高低错落的立式风管
    for(let i=-1;i<=1;i++){
     const h=4.6+i*.79,u=x+i*2;
     tube(i?grey:green,u,h/2+.4,24,.82,h,'y');
     for(let y of [.62,h*.6,h+.36])tube(silver,u,y,24,.89,.14,'y');
     tube(red,u,h-.5,23,.37,1.34,'z');tube(dark,u,h-.5,22.3,.46,.14,'z')
    }
   }
  }
  // 近处的移动工装车和盘绕的电缆轴，南侧让出控制台。
  if(k!==0)for(let x of [-8.6,6.9]){
   block(dark,x,.24,13.92,2.82,.2,1.38);
   for(let s of [-1,1])tube(dark,x+s*1.09,.19,13.92,.19,1.48,'z');
   if((x>0)===(k===2)){
    // 工具抽屉、护角、把手和顶面散热栅。
    block(k===1?green:red,x,.89,13.92,2.68,1.12,1.28);
    block(grey,x,1.49,13.92,2.78,.12,1.37);
    for(let j=0;j<4;j++){
     block(dark,x,.53+.24*j,13.26,2.42,.215,.06);
     block(silver,x,.58+.24*j,13.21,1.86,.046,.06)
    }
    for(let j=0;j<11;j++)block(dark,x-.9+j*.125,1.56,13.92,.065,.04,.89);
    for(let s of [-1,1])block(ochre,x+s*1.27,.89,13.26,.073,1.12,.099);
    block(ochre,x+.92,1.56,13.91,.44,.034,.7);
    for(let j=0;j<3;j++)block(dark,x+.92,1.58,13.71+.2*j,.46,.02,.082,0,.32);
    continue
   }
   for(let s of [-1,1]){
    tube(k===2?ochre:green,x+s*.79,.94,13.92,.69,.095)
   }
   tube(dark,x,.94,13.92,.49,1.52);
   for(let i=-4;i<=4;i++)tube(k===1?red:grey,x+.16*i,.94,13.92,.53,.095);
   block(ochre,x+1.17,.8,13.92,.12,1.44,1.22)
  }
 }
 function batch(list,geometry,material,parent){
  const mesh=new T.InstancedMesh(geometry,material,list.length);
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.setHex(c))});
  mesh.receiveShadow=mesh.castShadow=parent===world;parent.add(mesh)
 }
 batch(equipment,cube,equipmentMat,world);
 batch(drums,new T.CylinderGeometry(1,1,1,14),equipmentMat,world);
 batch(bulbs,cube,glow(0xffffff),stationLights)
}
