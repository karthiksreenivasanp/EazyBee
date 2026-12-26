// Short synthesized interface sounds. No samples, melody or network.
let ctx;
export function cue(kind){
 try{
   ctx??=new AudioContext();
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   const ping=(offset,start,end,length,gain,type='sine')=>{
     const o=ctx.createOscillator(),level=ctx.createGain(),t=ctx.currentTime+offset;
     o.type=type;o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+length*.75);
     level.gain.setValueAtTime(.00001,t);level.gain.linearRampToValueAtTime(gain,t+.01);
     level.gain.exponentialRampToValueAtTime(.00001,t+length);
     o.connect(level).connect(ctx.destination);o.start(t);o.stop(t+length+.01);
   };
   if(kind==='tap')return ping(0,455,355,.085,.038,'triangle');
   if(kind==='splash'){
     for(let i=0;i<3;i++)ping(.07*i,340+i*153,973+160*i,.145,.042);
   }else if(kind===false)ping(0,353,237,.22,.044,'triangle');
   else{
     ping(0,629,796,.16,.061);ping(.098,997,1108,.29,.046);
     if(kind==='reward'){
       ping(.05,182,90,.29,.067,'triangle');ping(.18,1580,1575,.54,.019);
     }
   }
 }catch{ /* A muted browser or device can still display every outcome. */ }
}
