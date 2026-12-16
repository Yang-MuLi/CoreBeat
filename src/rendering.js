// 在首帧前提交所有材质，包括不可见的废墟和备用地面。
// 让显卡并行编译并预传大纹理，避免第一次爆炸时临时上传。
function prepareScene(){
 resize();
 if(renderer.compat)renderer.prepareRubble();
 else try{
  setupBatches();
  const spare=new T.Mesh(floor.geometry,ruined);
  spare.visible=false;world.add(spare);
  try{
   renderer.compile(world,camera);
   for(const texture of [stormDeck,ruined.alphaMap,cinder,wells,soot,scars,resetSurface,deadPanel,smokeBatch.atlas]){
    renderer.initTexture(texture)
   }
  }finally{world.remove(spare)}
  primeDamage();
 }catch(error){useCanvas(error)}
 requestAnimationFrame(ms=>{
  wake();animate(ms);
  $('boot')?.remove()
 })
}

// 兼容路径投影仍然使用各段的中心线。
const rimCables=coreBase.children.filter(m=>m.geometry?.type==='TubeGeometry');
let smokeBatch;
// 以裁剪区域预热深度程序和几何缓存，不推进音乐、不执行爆炸事件。
function primeDamage(){
 const r=renderer;
 r.setScissor(0,0,1,1);r.setScissorTest(true);
 try{
  positionCamera(0);
  fx(1.61);smokeBatch.sync(1.61);
  rods.visible=false;
  rebuildKey.visible=true;
  r.render(world,camera)
 }finally{
  r.setScissorTest(false);
  rebuildKey.visible=false;
  rods.visible=true;
  fx(-1);smokeBatch.sync(-1);
  r.shadowMap.needsUpdate=true
 }
}
function setupBatches(){
 smokeBatch=packSmoke();
 for(const fader of sliders.values())joinFixedMeshes(fader);
 for(const root of [coreBase,intactWorks,...brokenWalls,desk]){
  joinFixedMeshes(root)
 }
}

// 只合并同一父级下、相同材质和显隐规则的静态零件，保留按钮、护盖和指针的独立运动。
function joinFixedMeshes(root){
 const sets=new Map();
 for(const part of root.children){
  if(!part.isMesh||part.isInstancedMesh||part.material.transparent||part.children.length||!part.visible)continue;
  const key=[part.material.id,part.castShadow,part.receiveShadow,lostControls.has(part)].join('/');
  if(!sets.has(key))sets.set(key,[]);
  sets.get(key).push(part)
 }
 for(const list of sets.values()){
  if(list.length<2)continue;
  const first=list[0],joined=new T.BufferGeometry(),indices=[];
  let n=0;
  for(const m of list)n+=m.geometry.attributes.position.count;
  const attrs={position:3,normal:3,uv:2};
  for(const [name,size] of Object.entries(attrs))joined.setAttribute(name,new T.BufferAttribute(new Float32Array(n*size),size));
  let start=0;
  for(const m of list){
   m.updateMatrix();
   const g=m.geometry.clone().applyMatrix4(m.matrix),count=g.attributes.position.count;
   for(const [name,size] of Object.entries(attrs))joined.attributes[name].array.set(g.attributes[name].array,start*size);
   if(g.index){for(const j of g.index.array)indices.push(j+start)}
   else for(let j=0;j<count;j++)indices.push(start+j);
   start+=count;root.remove(m)
  }
  joined.setIndex(indices);joined.computeBoundingSphere();
  const mesh=new T.Mesh(joined,first.material);
  mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
  if(lostControls.has(first)){
   list.forEach(m=>lostControls.delete(m));lostControls.add(mesh)
  }
  root.add(mesh)
 }
}

// 八种烟火纹理合为一张图。按深度排列实例，预乘透明度让火光叠加和烟雾遮挡共用一次绘制。
function packSmoke(){
 const atlas=tex(768,384,g=>fogMaps.forEach((map,i)=>g.drawImage(map.image,i%4*192,(i>>2)*192)));
 atlas.anisotropy=1;
 const quad=new T.PlaneGeometry(),geometry=new T.InstancedBufferGeometry();
 geometry.setIndex(quad.index);
 for(const name of ['position','uv'])geometry.setAttribute(name,quad.attributes[name]);
 const fields=['centerSize','turnShade','tileBlend'].map(name=>{
  const a=new T.InstancedBufferAttribute(new Float32Array(4*clouds.length),4);
  a.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,a);return a
 });
 const mat=new T.ShaderMaterial({
  uniforms:{atlas:{value:atlas},mist:{value:world.fog.color},density:{value:world.fog.density}},
  transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`
   attribute vec4 centerSize,turnShade,tileBlend;
   varying vec2 coords;
   varying vec4 effect;
   void main(){
    vec4 v=modelViewMatrix*vec4(centerSize.xyz,1.);
    vec2 d=position.xy*vec2(centerSize.w,turnShade.x);
    v.xy+=mat2(turnShade.y,turnShade.z,-turnShade.z,turnShade.y)*d;
    gl_Position=projectionMatrix*v;
    coords=(tileBlend.xy+uv)*vec2(.25,.5);
    effect=vec4(turnShade.w,tileBlend.zw,-v.z);
   }`,
  fragmentShader:`
   uniform sampler2D atlas;
   uniform vec3 mist;
   uniform float density;
   varying vec2 coords;
   varying vec4 effect;
   void main(){
    vec4 px=texture2D(atlas,coords);
    float a=px.a*effect.y;
    gl_FragColor=vec4(px.rgb*effect.x,1.);
    #include <colorspace_fragment>
    float z=density*effect.w;
    gl_FragColor=vec4(mix(mist,gl_FragColor.rgb,exp(-z*z))*a,a*effect.z);
   }`
 });
 const mesh=new T.Mesh(geometry,mat),visible=[];
 mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=1;world.add(mesh);
 for(const o of clouds){
  o.tile=fogMaps.indexOf(o.p.material.map);
  o.p.removeFromParent()
 }
 const direction=new T.Vector3();
 function sync(t){
  mesh.visible=t>=0;
  if(t<0)return;
  camera.getWorldDirection(direction);visible.length=0;
  for(const o of clouds)if(o.p.visible){
   o.distance=o.p.position.dot(direction);visible.push(o)
  }
  visible.sort((a,b)=>b.distance-a.distance);
  for(let i=0;i<visible.length;i++){
   const {p,tile,fire}=visible[i],m=p.material;
   fields[0].setXYZW(i,p.position.x,p.position.y,p.position.z,p.scale.x);
   fields[1].setXYZW(i,p.scale.y,Math.cos(m.rotation),Math.sin(m.rotation),m.color.r);
   fields[2].setXYZW(i,tile%4,1-(tile>>2),m.opacity,fire?0:1)
  }
  geometry.instanceCount=visible.length;mesh.visible=visible.length>0;
  mat.uniforms.density.value=world.fog.density;
  for(const a of fields)a.needsUpdate=true
 }
 return {atlas,sync}
}
