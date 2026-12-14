// 320 x 200 environmental paintings. Actors use half-scale logical coordinates.
import { Pix, toDataURL } from './gba.js';
import { brush } from './wild.js';

const cache=new Map(), edges=new Map();
export function valleyEdges(name){ valleyURL(name); return edges.get(name); }
export function valleyURL(name){
  if(!cache.has(name)){
    const image=valley(name);
    edges.set(name,{top:image.get(160,0),bottom:image.get(160,199)});
    cache.set(name,toDataURL(image));
  }
  return cache.get(name);
}
export function valley(name){
  const p=new Pix(320,200),{box:B,oval:O,poly:P,line:L}=brush(p);
  let seed=213;
  const R=n=>{seed=(seed*16807)%2147483647;return Math.floor(seed*n/2147483647);};
  const wood='#593345', bark='#8C4B36', sun='#FFE29A', cream='#FFF0C2';
  const night=name==='night', desert=name==='desert', forest=name==='forest', pond=name==='pond';
  const greens=night?['#161D39','#1A2F4A','#1E4559','#226061','#43937D','#6EAEA0']:
    ['#163647','#185049','#22705B','#36945A','#74BC48','#B3DA4E'];
  function gradient(a,b,colors){
    for(let y=a;y<b;y++){
      const t=(y-a)*colors.length/(b-a),i=Math.floor(t);
      B(0,y,320,1,colors[i]);
      if(i && t-i<.14)for(let x=y%2;x<320;x+=2)B(x,y,1,1,colors[i-1]);
    }
  }
  function foliage(x,y,w,h,t=0){
    O(x,y,w,h,greens[t]);O(x,y-2,w-1,h-1,greens[t+1]);
    for(let i=0;i<w*1.4;i++){
      const dx=R(w*2)-w,dy=R(h*2)-h;
      if((dx/w)**2+(dy/h)**2>1)continue;
      const c=Math.min(4,t+1+(dy<1?1:0)+(dx<0?1:0)+R(2));
      B(x+dx,y+dy,3+R(4),2,greens[c]);B(x+dx+2,y+dy-2,3,2,greens[c+1]);
    }
  }
  function tree(x,y,h){
    const w=Math.floor(h*.18),d=night?greens[0]:wood;
    P(d,x-w,y,x-6,y-9,x-4,y-h+13,x+5,y-h+13,x+7,y-12,x+w,y);
    L(x-2,y-10,x-2,y-h+9,night?greens[1]:bark,5);
    L(x-5,y-12,x-4,y-h+10,night?greens[2]:'#C8733C',2);
    for(const s of [-1,1]){
      L(x,y-h*.34,x+s*w,y-h*.66,d,5);
      L(x,y-h*.34,x+s*w,y-h*.66,night?greens[2]:bark,2);
    }
    for(const [dx,dy,r] of [[0,0,2],[-1,-.35,1.35],[1,-.48,1.55],[.3,-1,1.6],[-.48,-1.65,1.35],[.7,-1.79,1],[0,-2.25,1]]){
      foliage(x+Math.round(dx*w),y-Math.round(h*.53)+Math.round(dy*w),Math.round(w*r),Math.round(w*r*.69),dy<-1?1:0);
    }
  }
  function house(x,y,w){
    B(x,y-24,w,24,wood);B(x+2,y-22,w-4,20,'#EDB973');B(x+4,y-20,w-8,17,cream);
    B(x+w-11,y-50,6,24,wood);B(x+w-10,y-49,3,15,'#AF5553');
    for(let i=0;i<12;i++){
      const a=x+9-i,b=y-46+i*2,m=w-18+2*i;
      B(a-3,b,m+6,3,wood);B(a-1,b,m+2,2,i%3===0?'#A03746':'#E65C3D');
      for(let j=1;j<m;j+=6)B(a+j+i%2*2,b,3,1,'#FF9C52');
    }
    for(const a of [x+4,x+w-13]){B(a,y-18,9,12,wood);B(a+1,y-17,7,9,'#4DA0B0');B(a+4,y-17,1,10,cream);B(a+1,y-13,7,1,cream);}
    B(x+w/2-5,y-17,10,17,wood);B(x+w/2-3,y-15,6,14,bark);B(x+w/2+1,y-8,2,2,sun);
  }
  function room(){
    const lab=name==='lab',cls=name==='class';
    B(0,0,320,200,lab?'#A8CACA':'#EBBB80');
    for(let y=0;y<143;y+=14)for(let x=0;x<320;x+=20){
      B(x,y,19,13,lab?'#D6E8DD':cls?'#F9DBA1':'#FFE1BC');B(x,y,19,1,cream);
      if(!cls)B(x+8,y+5,3,3,lab?'#BBD8D0':'#EDC899');
    }
    for(const x of [0,307]){B(x,0,13,155,wood);B(x+2,0,8,150,bark);B(x+2,0,2,150,'#DA8951');}
    B(0,0,320,10,wood);B(0,2,320,4,bark);B(0,3,320,1,'#EE9957');
    const pane=(x,y,w,h)=>{
      B(x-4,y-4,w+8,h+10,wood);B(x-2,y-2,w+4,h+5,'#B97047');
      B(x,y,w,h,'#81D8F2');B(x,y+h*.52,w,h*.48,'#B0E8EB');
      for(let i=0;i<w;i+=6)B(x+i,y+h-6-R(6),6,10,greens[3]);
      for(const a of [x,x+w/2,x+w-3])B(a,y,3,h,cream);
      B(x,y+h/2,w,3,cream);B(x-6,y+h,w+12,5,wood);B(x-6,y+h,w+12,2,'#DC9153');
    };
    if(cls){
      pane(14,35,30,51);B(50,14,221,85,wood);B(53,16,215,78,'#B97740');B(57,19,207,72,'#254946');B(60,22,204,69,'#32685B');
      for(let i=0;i<24;i++)B(68+R(175),25+R(55),R(9)+1,1,'#3B7262');
      B(47,92,226,6,wood);B(47,92,226,2,'#EBAB62');B(72,89,11,3,cream);B(90,89,9,3,sun);
      O(26,14,11,11,wood);O(26,14,9,9,cream);L(26,14,26,7,wood);L(26,14,32,16,wood);
      for(let x=0;x<320;x+=16){B(x,110,16,42,wood);B(x+1,113,14,36,bark);B(x+2,114,12,2,'#D78145');}
    }else{
      pane(205,22,78,56);
      for(const y of lab?[60,104]:[68]){
        B(21,y,126,8,wood);B(22,y,124,3,'#D18B49');
        for(let i=0;i<6;i++){
          const x=25+i*20,h=14+R(13),c=['#48BFAF','#E97555','#D4B54E','#9BBF51','#8F83EB','#48A3D6'][i];
          B(x,y-h,15,h,wood);B(x+2,y-h+1,11,h-2,'#EEF8E6');B(x+2,y-h+5,11,h-6,c);B(x+3,y-h+2,2,h-5,cream);
          B(x+3,y-h-4,9,4,wood);B(x+4,y-h-3,7,2,'#D18954');
        }
      }
      if(!lab)for(let x=36;x<134;x+=32){B(x,76,3,24,wood);O(x+1,104,11,12,wood);O(x+1,103,9,10,'#C4653C');O(x,101,8,7,'#F2A04C');}
      for(let i=0;i<7;i++){B(210+i*11,137-i%3*5,13,3,'#447486');B(211+i*11,136-i%3*5,11,2,cream);}
    }
    const y=cls?152:140;
    for(let j=y;j<200;j+=12){
      B(0,j,320,12,wood);B(0,j+1,320,10,lab?'#84B6B6':'#CC8053');B(0,j+1,320,2,lab?'#DFEFD7':'#F4AE68');
      for(let x=R(40);x<320;x+=50)B(x,j,1,12,wood);
      for(let i=0;i<22;i++)B(R(320),j+4+R(5),R(16)+1,1,lab?'#A3CFCA':'#DE9460');
    }
    B(0,y,320,3,cream);
  }
  if(['class','lab','kitchen'].includes(name)){room();return p;}
  if(name==='space'){
    gradient(0,200,['#141735','#211D4C','#332361','#3D2767','#292158']);
    for(let i=0;i<900;i++){
      const x=R(320),y=165-Math.floor(x*.47)+R(47)-R(47);
      B(x,y,1+R(6),1+R(3),['#4D3381','#463682','#62428F','#385796'][R(4)]);
    }
    for(let i=0;i<260;i++)B(R(320),R(200),1,1,i%2?cream:'#939AD6');
    O(252,140,18,18,'#6D397B');O(249,136,15,14,'#D5737B');O(247,132,12,9,'#FFAC78');
    L(225,151,280,127,'#F6BB96',2);L(233,149,274,131,cream);return p;
  }
  const ground={sky:144,pond:110,farm:104,forest:140,desert:132,night:150}[name]||144;
  gradient(0,ground,night?['#151942','#27205D','#383583','#475AA3','#757EC0']:desert?['#669DDC','#91C6E6','#FFDDAC','#FFCD88']:['#58ACEC','#6BBEF2','#84D0F5','#A1DFF3','#BFEBEB','#F8EFBE']);
  if(night){O(262,36,14,14,'#FFF3A7');O(268,32,12,12,'#383583');}
  else {
    if(pond||desert||name==='farm'){const x=pond?60:desert?256:272;O(x,32,16,16,'#FFE38C');O(x,31,13,13,'#FFF7BC');}
    for(const [x,y,w] of [[-6,32,62],[129,47,51],[230,18,46],[284,61,40]]){
      for(let i=0;i<16;i++){const u=R(w),h=4+R(13);O(x+u,y,10,h,'#C7E5FA');O(x+u,y-3,9,h-3,'#FFF6DE');}
      B(x-13,y+6,w+29,3,'#DEEFF6');B(x-17,y+12,w+8,1,'#FFF9DD');
    }
  }
  for(let j=0;j<3;j++){
    const colors=desert?['#E9996B','#D77458','#BB574B']:night?['#454179','#303366','#242653']:['#74AAC1','#558E9B','#347D77'];
    for(let x=0;x<320;x++){
      const t=Math.round(ground-23-12*(2-j)+Math.sin(x/32+j*2)*14+Math.sin(x/9+j*3)*5+R(3));
      B(x,t,1,ground-t,colors[j]);B(x,t,1,3,j===0&&!night&&!desert?'#A4D2CE':colors[j]);
    }
  }
  if(!desert)for(let x=0;x<325;x+=9)foliage(x,ground-8-R(9),10,9,1);
  if(name==='sky'||name==='farm'){house(226,ground-4,50);house(48,ground-2,36);}
  if(!desert){
    for(const x of forest?[2,28,62,243,273,316]:[9,307])tree(x,ground-1,forest?122+R(40):88+R(25));
    if(forest)for(let x=0;x<320;x+=23)foliage(x,2+R(12),28,19);
  }
  if(pond){
    gradient(110,200,['#78D9CB','#4CC6C4','#27A8BA','#228AB4','#346EA5']);
    for(let i=0;i<220;i++)B(R(320),111+R(88),1+R(12),1,['#94E7D5','#77D9DE','#398EAB'][R(3)]);
    for(const x of [8,37,289,303]){const y=172+R(26);O(x,y,16,4,greens[1]);O(x,y-2,15,3,greens[4]);O(x,y-4,6,3,'#F77A95');B(x-2,y-8,4,5,cream);}
    return p;
  }
  gradient(ground,200,desert?['#F3AA5F','#FEC578','#EBA460']:night?['#25536A','#21445C','#173B52']:forest?['#559D55','#458952','#327454']:['#84BF51','#95CC56','#83BC46']);
  if(name==='farm')for(let i=-6;i<=6;i++){
    P('#995039',154+i*22,114,167+i*22,114,174+i*35,200,146+i*35,200);
    L(154+i*22,114,146+i*35,200,'#EDAA59',3);
  }
  if(!desert && name!=='farm'){
    for(let y=ground;y<200;y++){
      const t=(y-ground)/(200-ground),x=155+Math.round(18*Math.sin(t*4)),w=8+Math.round(t*48)+R(4);
      B(x-w,y,w*2,1,night?'#57638A':'#DBA454');B(x-w+4,y,w*2-8,1,night?'#697292':'#F5CE7A');
      for(let i=0;i<4;i++)B(x-w+R(w*2),y,2+R(6),1,night?'#414D72':'#EDB766');
    }
  }
  for(let i=0;i<400;i++){
    const x=R(320),y=ground+R(200-ground);
    if(desert){B(x,y,R(8),1,i%2?'#FFDA88':'#DD8551');continue;}
    if(x>97&&x<211)continue;
    const c=greens[R(3)+2];B(x,y,5,1,c);B(x+1,y-2,1,3,c);B(x+3,y-1,2,1,c);
    if(i%8===0){B(x,y-4,5,2,i%3?'#FFF3AA':'#FC7169');B(x+2,y-5,2,4,sun);}
  }
  if(desert){
    for(const x of [3,271]){P('#A34642',x,164,x+4,120,x+15,93,x+36,94,x+46,162);B(x+14,95,21,8,'#F59A4E');B(x+8,128,32,5,'#E77542');}
  }else for(const x of [2,23,49,279,302,318])foliage(x,196-R(9),24,14);
  return p;
}
