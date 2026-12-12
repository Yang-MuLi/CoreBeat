// 纯合成计数器声。独立的伪随机序列保持每次构建的音色一致，也不改变事故触发概率。
function synthCounterClips(rate){
 let seed=0x44c011;
 const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1);
 return Array.from({length:7},(_,index)=>{
  const out=new Float32Array(Math.round(rate*.115));
  function click(start,gain){
   const offset=Math.round(start*rate),pitch=2350+noise()*450;
   let prev=0;
   for(let j=0;j<rate*.042;j++){
    const t=j/rate,n=noise(),attack=1-Math.exp(-t*18000);
    // 短促的高频脉冲后接衰减的壳体共鸣。
    const transient=(n-.72*prev)*Math.exp(-t*1050);
    const ring=.62*Math.sin(tau*pitch*t)*Math.exp(-t*520)
              +.29*Math.sin(tau*pitch*.43*t)*Math.exp(-t*235);
    out[offset+j]+=gain*attack*(transient+ring);
    prev=n
   }
  }
  click(0,1);
  if(index===6)click(.058,.74);
  let peak=.001;
  for(const v of out)peak=Math.max(peak,Math.abs(v));
  return out.map(v=>v/peak)
 })
}
