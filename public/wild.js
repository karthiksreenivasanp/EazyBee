// Original pixel illustrations. All coordinates are hand-placed on a 48-unit grid.
import { Pix } from './gba.js';
const ink='#29203D', cream='#FFF1C4', gold='#FFBD37', red='#DF5748', rust='#A04349';
const fern=['#153D40','#1F6351','#33925B','#77B842','#B4D951','#E4EF86'];
export function brush(p) {
  const box=(x,y,w,h,c)=>p.rect(Math.round(x),Math.round(y),w,h,c);
  function line(x,y,u,v,c,n=1){
    const l=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
    for(let i=0;i<=l;i++) box(x+(u-x)*i/l,y+(v-y)*i/l,n,n,c);
  }
  function oval(x,y,w,h,c){
    for(let j=-h;j<=h;j++){
      const a=Math.round(w*Math.sqrt(1-(j/(h+.22))**2));
      box(x-a,y+j,2*a+1,1,c);
    }
  }
  function poly(c,...pts){
    const ys=pts.filter((_,i)=>i%2);
    for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
      const xs=[];
      for(let i=0;i<pts.length;i+=2){
        const j=(i+2)%pts.length,a=pts[i+1],b=pts[j+1];
        if((a<=y && b>y)||(b<=y && a>y))xs.push(Math.round(pts[i]+(y-a)*(pts[j]-pts[i])/(b-a)));
      }
      xs.sort((a,b)=>a-b);
      for(let k=0;k<xs.length;k+=2)box(xs[k],y,xs[k+1]-xs[k]+1,1,c);
    }
  }
  return {box,line,oval,poly};
}
export const wildlife='seed sprout tree leafNet leafPar shrub herb flower grain millet stalk cactus taproot fibrous frog bird fish ant camel worm tadpole mosquito larva pupa egg star magnifier spawn raft'.split(' ');
export function wildPix(name,f=0){
  const p=new Pix(48,48),{box:B,line:L,oval:O,poly:P}=brush(p);
  const eye=(x,y,blink=false)=>{
    if(blink){B(x-3,y,6,2,ink);return;}
    O(x,y,4,5,cream);O(x,y,3,4,ink);B(x-1,y-3,2,2,'#FFFFFF');B(x+1,y+2,1,1,'#9EECE6');
  };
  function bean(x,y){
    const arc=(c,...pts)=>P(c,...pts.map((n,i)=>n+(i%2?y:x)));
    arc('#692F3D',-17,-2,-14,-8,-8,-11,3,-11,10,-8,16,-1,17,6,13,11,6,12,2,9,-1,6,-9,8,-15,5);
    arc('#BF5540',-16,-3,-12,-8,-4,-10,4,-9,13,-3,15,5,11,9,6,9,0,3,-9,6,-14,3);
    arc('#ED8249',-15,-3,-10,-8,-3,-9,5,-8,11,-3,14,3,12,6,6,2,0,0,-10,3,-14,1);
    arc('#FFB959',-14,-4,-10,-7,-4,-8,3,-7,8,-4,-3,-5,-10,0,-14,0);
    arc('#652942',-7,4,-4,0,2,-1,8,3,9,7,6,8,1,4);
    arc('#FFDB89',-5,3,-2,0,2,0,6,3,7,6,4,5,1,3);
    B(x-10,y-6,5,2,cream);B(x-12,y-4,2,2,cream);B(x+9,y-3,2,2,'#FCB35E');
    B(x+12,y+6,2,2,'#F68B52');B(x-14,y+2,2,1,'#FBA557');
  }
  function leaf(x,y,d,w,h){
    const a=(c,...pts)=>P(c,...pts.map((n,i)=>Math.round(i%2?y-n*h/10:x+d*n*w/10)));
    a(fern[0],0,0,0,6,3,9,10,10,9,4,6,1,2,-1);
    a(fern[2],1,0,1,6,4,8,9,9,8,4,5,1);
    a(fern[4],1,2,1,6,4,8,9,9,5,5);
    L(x,y,x+d*w*.78,y-h*.74,fern[1]);
    L(x+d*w*.26,y-h*.68,x+d*w*.56,y-h*.76,fern[5]);
  }
  switch(name){
    case 'seed':bean(23,26);break;
    case 'sprout':case 'herb':case 'flower':case 'taproot':case 'fibrous':{
      const root=['taproot','fibrous'].includes(name),base=root?21:39;
      if(root)for(let i=-3;i<=3;i++){
        const a=name==='taproot'?2:0;
        L(23,base,23+i*4,43-Math.abs(i)*a,'#AC693F',2);
        L(23+i*2,base+10,23+i*5,36,'#FAAD57');
      }
      if(name==='taproot') P('#F89536',19,20,29,20,25,44,22,40);
      if(name==='sprout') {O(24,41,15,3,'#704042');O(22,39,10,2,'#A96943');}
      L(23,base,21,base-10,fern[0],4);L(22,base-10,25,7,fern[0],3);
      L(24,base,22,base-11,fern[3],2);L(23,base-10,26,8,fern[3]);
      leaf(23,root?17:24,-1,20,14);leaf(24,root?16:20,1,19,13);
      if(name==='herb'){leaf(23,34,1,15,10);leaf(23,35,-1,17,9);leaf(25,12,-1,10,10);}
      if(name==='flower'){
        for(let i=0;i<8;i++){const a=i*Math.PI/4;O(24+8*Math.cos(a),12+7*Math.sin(a),5,5,red);O(24+8*Math.cos(a),11+7*Math.sin(a),4,4,'#FF9775');}
        O(24,12,6,6,rust);O(24,11,5,5,gold);B(21,8,4,2,cream);
      }
      break;
    }
    case 'tree':case 'shrub':{
      const t=name==='tree';
      P('#522E3D',13,44,20,38,20,18,28,19,28,37,36,44);
      L(22,37,22,22,'#B66D3B',3);L(22,33,13,20,'#804337',3);L(25,29,33,17,'#804337',3);
      for(const [x,y,w] of [[12,24,10],[32,23,12],[22,22,13],[11,15,8],[33,14,9],[21,10,10],[23,16,8]]){
        const b=t?y:Math.floor(y*.77+16);
        O(x,b,w,8,fern[0]);O(x,b-1,w-1,7,fern[1]);O(x-1,b-3,w-2,5,fern[2]);
        for(let i=0;i<11;i++){
          const u=x-w+3+i*7%(2*w-5),v=b-6+(i*13+x)%7;
          B(u,v,3,2,fern[i%3+2]);B(u+2,v-1,2,1,fern[4]);
        }
        B(x-4,b-6,3,2,fern[5]);B(x+3,b+3,2,2,red);
      }break;
    }
    case 'leafNet':case 'leafPar':
      P(fern[1],4,40,6,19,17,8,41,3,41,22,30,35,13,39);
      P(fern[3],6,37,8,19,17,10,40,4);
      for(let i=0;i<5;i++){
        if(name==='leafNet'){L(10+i*5,34-i*5,12+i*5,19-i*3,fern[5]);L(10+i*5,34-i*5,22+i*4,32-i*4,fern[4]);}
        else L(8+i*5,36,38,6+i*5,fern[4]);
      }
      L(3,43,39,6,fern[0],2);break;
    case 'grain':
      for(const [x,y] of [[22,13],[12,24],[31,25],[18,34],[36,36]]){
        O(x,y,8,6,'#994439');O(x,y-1,7,5,'#ED8C39');O(x-1,y-2,5,3,'#FFC95E');
        L(x-5,y+1,x+4,y-3,'#B86335');B(x-4,y-4,4,1,cream);
      }break;
    case 'millet':
      for(const x of [13,24,35]){
        L(x,10,x,43,fern[2],2);
        for(let i=0;i<9;i++){
          const y=5+i*3+(x===24?0:6);
          O(x,y,i<2?3:5,3,'#914333');
          B(x-3,y-2,3,2,'#D8853B');B(x+1,y,3,2,'#FFBD63');B(x-1,y-1,2,1,cream);
        }
      }break;
    case 'stalk':
      for(let j=-1;j<2;j++){
        const x=23+j*11,y=4+Math.abs(j)*7;
        L(23+j*5,44,x,y,'#8E592E',2);
        for(let i=0;i<6;i++){O(x+(i%2?2:-2),y+i*3,3,4,'#A8542D');O(x+(i%2?2:-2),y+i*3-1,2,3,gold);B(x-1,y+i*3-2,2,2,cream);}
      }break;
    case 'cactus':
      for(const [x,y,h] of [[6,14,16],[34,19,16],[18,4,40]]){
        B(x,y,11,h,fern[1]);O(x+5,y,5,4,fern[2]);B(x+1,y,7,h-1,fern[2]);B(x+2,y,3,h-2,fern[4]);
        for(let i=3;i<h-2;i+=6) B(x+6,y+i,2,2,cream);
      }B(12,24,9,6,fern[2]);B(28,29,10,6,fern[2]);O(23,4,5,3,red);break;
    case 'bird':{
      P('#284068',2,22,19,28,20,36,2,37,7,31);
      L(4,25,16,31,'#48C3CF',3);L(6,35,17,33,'#4486AD',2);
      O(25,27,15,12,'#285070');O(26,26,14,11,'#38A9BB');O(30,30,10,8,'#F39B43');O(31,32,8,5,cream);
      O(33,18,10,10,'#276390');O(33,16,9,7,'#34B7C9');
      P('#276390',22,17,18,7,30,10,33,12);L(27,12,37,11,'#7BE8DA',2);
      P(gold,41,17,47,21,40,23);eye(36,17);B(37,23,4,2,cream);
      if(f){P('#214571',11,28,30,22,26,34,11,43,14,36,6,39);L(12,34,24,26,'#329DC2',4);L(16,37,23,31,'#62E2D9',2);}
      else {P('#253967',4,3,23,12,30,26,16,30,6,22,12,22,3,12,10,15);P('#3089B7',7,7,20,13,27,23,18,27,8,16,15,19);L(14,13,22,20,'#61DBDF',3);}
      break;
    }
    case 'frog':
      for(const x of [9,38]){O(x,33,7,7,fern[1]);O(x,31,6,5,fern[3]);B(x-5,39,11,3,fern[2]);}
      O(24,30,15,12,fern[1]);O(24,33,11,8,cream);
      O(24,22,19,10,fern[2]);O(24,20,18,9,fern[3]);
      for(const x of [13,34]){O(x,15,8,9,fern[2]);O(x,14,7,8,fern[4]);eye(x,14,f);B(x-3,23,5,2,'#F99866');L(x,31,x,40,fern[3],4);B(x-2,40,8,3,fern[4]);}
      B(16,26,15,1,ink);B(14,25,3,1,ink);B(30,25,3,1,ink);B(19,19,2,2,fern[1]);B(26,19,2,2,fern[1]);break;
    case 'fish':
      P(red,26,24,45,10+f*5,41,24,45,39-f*5);
      P(rust,13,18,24,6,33,10,30,19);O(20,24,17,12,red);O(19,22,16,10,'#FF873F');O(19,30,13,5,'#FFCF70');
      for(const x of [15,26]){L(x,13,x+2,21,cream,3);L(x+2,21,x,32,cream,3);}
      P('#A13845',20,23,31,22+f*5,28,30);eye(10,21);B(4,28,6,1,rust);break;
    case 'camel':
      for(const x of [9,14,25,29]){const dx=(x%2?1:-1)*(f?3:-3);L(x,27,x+dx,42,'#9E5937',3);B(x+dx,42,5,2,'#533348');}
      L(7,22,2,32,'#764035',2);O(19,24,15,7,'#9F5438');O(18,22,13,6,'#DB8946');
      O(17,18,8,7,'#D8893F');O(16,16,6,4,'#FFBC62');
      P('#DC8B4D',25,26,30,9,37,8,34,27,29,30);O(37,8,6,5,'#E8A254');O(41,11,5,3,cream);B(35,6,3,3,ink);B(35,6,1,1,cream);B(31,1,3,5,'#9F5438');break;
    case 'ant':case 'mosquito':
      for(let i=0;i<3;i++){const x=16+i*6;L(x,26,x-6+i*6,32,ink,2);L(x-6+i*6,32,x-9+i*8+f*3,40,ink,2);}
      if(name==='mosquito'){P('#8DDADB',21,24,6,3+f*12,15,5+f*10,27,24);P('#B3EDF3',22,24,26,2+f*9,33,5+f*9,29,24);L(11,24,1,33,ink,2);}
      else {L(12,19,7,9,ink,2);L(13,19,19,9,ink,2);}
      for(const [x,r] of [[35,9],[23,5],[12,8]]){O(x,24,r,r,'#482645');O(x-1,22,r-1,r-2,name==='ant'?rust:'#64668A');B(x-4,19,4,2,'#F5A975');}
      eye(10,23);break;
    case 'tadpole':
      P('#30446A',13,20,27,19,42,11+f*18,46,13+f*18,29,28,13,31);
      O(15,25,12,10,'#263251');O(14,22,11,7,'#426784');eye(10,22);break;
    case 'worm':case 'larva':
      for(let i=0;i<7;i++){const x=6+i*6,y=26+Math.round(Math.sin(i+f*2)*5);O(x,y,5,6,rust);O(x,y-1,4,5,name==='worm'?'#F88878':'#FFC875');B(x-2,y-4,3,2,cream);}
      B(41,Math.round(24+Math.sin(6+f*2)*5),2,3,ink);break;
    case 'egg':
      O(24,26,15,17,'#9C6453');O(24,22,13,18,'#DFA476');O(22,22,12,16,'#FFDFAB');O(19,17,6,9,'#FFF4D5');
      B(14,16,4,4,'#FFFFFF');B(30,33,4,2,'#DF9869');break;
    case 'raft':
      for(let i=0;i<8;i++){O(7+i*5,24+i%2*3,3,10,'#68465A');O(7+i*5,22+i%2*3,2,8,'#AF7B5B');B(6+i*5,16+i%2*3,2,3,cream);}
      break;
    case 'spawn':
      for(const [x,y] of [[14,16],[29,12],[35,27],[16,32],[23,23]]){
        O(x,y,9,8,'#548A9A');O(x,y,8,7,'#93D5D5');O(x,y,5,5,'#3E385D');
        O(x+1,y+1,3,3,'#241F3B');B(x-5,y-5,4,2,'#F7FFFF');
      }break;
    case 'pupa':
      for(let i=0;i<5;i++)O(24,14+i*4,11-i,8,i%2?'#A96441':'#D7954B');
      B(18,11,4,7,'#FFF9E7');break;
    case 'star':
      P('#C06337',23,1,30,16,46,21,33,30,35,45,23,37,9,45,14,29,1,17,17,16);
      P(gold,23,5,28,18,42,21,30,28,32,40,23,34,13,40,17,28,6,19,19,18);
      P('#FFF5A6',23,5,23,24,6,19,19,18);P('#FFE380',23,24,32,40,23,34,13,40);
      L(21,21,25,25,cream,2);break;
    case 'magnifier':
      L(27,27,42,42,ink,6);L(30,30,43,43,'#C05234',4);L(31,30,43,42,gold,2);
      O(18,18,16,16,'#24344E');O(18,18,14,14,gold);O(18,18,12,12,'#23618C');O(18,18,10,10,'#75DDE4');
      P('#C3F7EF',9,19,13,11,19,8,25,12,14,24);L(12,16,16,12,'#FFFFFF',2);break;
    default:return null;
  }
  // Ink around the silhouette without rounding off the intentional stair steps.
  const q=new Pix(48,48);
  p.cells.forEach((row,y)=>row.forEach((c,x)=>{if(c){q.rect(x-1,y,3,1,ink);q.rect(x,y-1,1,3,ink);}}));
  p.cells.forEach((row,y)=>row.forEach((c,x)=>{if(c)q.set(x,y,c);}));
  return q;
}
