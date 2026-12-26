// Each beaker has a 340 × 390 drawing surface. Times are seconds from the tap.
// Deterministic particle paths keep the experiment stable when replayed or resized.
const {PI,sin,cos,abs,min,max,pow,sqrt}=Math;
const clamp=x=>max(0,min(1,x));
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const mix=(a,b,t)=>a+(b-a)*t;
const fract=n=>n-Math.floor(n);
const hash=n=>fract(sin(n*84.332+4.7)*1743.77);
export const phaseOf=(id,t)=>t<1.52?'pour':t<3.34?'stir':t<4.55?'rest':id==='sand'?'settled':'dissolved';
export function grainAt(i,id,t){
 const sand=id==='sand', a=hash(i),b=hash(i+306),c=hash(417+i);
 const age=min(t,5.4)-.43-.63*a;
 const fall=clamp(age/.53);
 const x=151+(b-.5)*(11+27*fall)-7*fall;
 const y=64+125*fall*fall;
 const water=max(0,age-.53);
 const spin=(i%2?1:-1)*.18+water*4.4+b*PI*2;
 const rate=smooth((t-1.52)/.65)*(1-smooth((t-3.03)/.81));
 const stir=smooth(water/.68);
 const radius=25+67*b;
 const settle=smooth((water-1.82-.49*b)/(1.36-.32*c));
 const bedX=73+194*c;
 const bedY=339-3*a-(5+14*(1-pow((bedX-170)/100,2)))*b;
 const depth=179+(98+41*c)*smooth(water/.91)-rate*(36+35*sin(spin+.5));
 const drift=170+radius*(rate*sin(spin)+(1-rate)*(.9-c*1.8));
 return {x:mix(x,mix(drift,bedX,settle),stir),y:mix(y,mix(depth,bedY,settle),stir),
   opacity:age<0?0:sand?1:1-smooth((water-.41-.57*c)/1.97),
   size:(sand?1.8+c*1.9:3.1+c*2.6)*(sand?1:1-.8*smooth((water-.45-.5*c)/2.1))};
}
export function glass(canvas,id){
 const g=canvas.getContext('2d'),sand=id==='sand';
 const oval=(x,y,w,h,c)=>{
   g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);g.fillStyle=c;g.fill();
 };
 const box=(x,y,w,h,r,c)=>{
   g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill();
 };
 const line=(x,y,u,v,w,c)=>{
   g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.lineCap='round';g.strokeStyle=c;g.stroke();
 };
 const gradient=(a,b,y0,y1)=>{
   const d=g.createLinearGradient(0,y0,0,y1);d.addColorStop(0,a);d.addColorStop(1,b);return d;
 };
 function spoon(t){
   const enter=smooth((t+.08)/.48),leave=smooth((t-1.09)/.48);
   const tilt=smooth((t-.27)/.58)*(1-smooth((t-1.04)/.44));
   g.save();g.globalAlpha=enter*(1-leave);
   g.translate(177+34*(1-enter+leave),61-8*(1-enter+leave));g.rotate(-.08-tilt*.41);
   line(20,0,84,-6,16,'#456582');line(20,-2,83,-8,9,'#88aec4');
   oval(0,3,46,15,'#456582');oval(0,-2,46,15,'#bdd8e3');oval(0,-3,40,10,'#7897b1');
   const left=1-smooth((t-.37)/.67);
   if(left>.01){
     g.save();g.translate(-10*tilt,-4);g.scale(.32+.68*left,left);
     oval(0,-5,38,15,sand?'#db8b35':'#d7f4ff');
     for(let i=0;i<72;i++){
       const x=hash(i)*68-34,y=-4-(17*hash(i+106))*sqrt(1-(x/34)**2);
       oval(x,y,3.6,3.4,sand?['#f7b55d','#c66b30','#ffcc67'][i%3]:['#fff','#e1f6ff','#fffce5'][i%3]);
     }
     g.restore();
   }
   g.beginPath();g.moveTo(-44,0);g.quadraticCurveTo(1,14,44,0);g.strokeStyle='#d8edf7';g.lineWidth=5;g.stroke();g.restore();
 }
 function stir(t){
   const down=smooth((t-1.27)/.63),up=smooth((t-3)/.72);
   const a=down-up, theta=(t-1.61)*7.1;
   if(a<.001)return;
   const x=170+sin(theta)*a*51,y=100+a*(188+19*cos(theta));
   g.save();g.globalAlpha=a;g.lineCap='round';
   line(x,y,x+48,44+9*cos(theta),14,'#8e5934');
   line(x,y,x+48,43+9*cos(theta),9,'#ffbe60');
   line(x+29,140,x+46,51+9*cos(theta),3,'#ffde95');
   g.restore();
 }
 function glint(x,y,r){
   g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x,y,x+r,y);g.quadraticCurveTo(x,y,x,y+r);g.quadraticCurveTo(x,y,x-r,y);g.quadraticCurveTo(x,y,x,y-r);g.fillStyle='#fff';g.fill();
 }
 return function render(t,clock){
   g.setTransform(canvas.width/340,0,0,canvas.height/390,0,0);
   g.clearRect(0,0,340,390);
   const active=t>=0&&t<5.35, water=184, motion=active?smooth((t-.7)/.65)*(1-smooth((t-3.15)/1.45)):0;
   const wobble=motion*5*sin(8*t);
   oval(170,355,139,17,'#9a581b33');
   box(49,111,242,249,[6,6,36,36],'#4a7992');
   box(54,112,232,240,[6,6,31,31],'#f4fcff');
   box(60,125,220,221,[7,7,24,24],gradient('#daf4fa','#a6dcec',116,355));
   oval(170,111,127,13,'#4a7992');oval(170,111,121,9,'#e9faff');oval(170,112,111,6,'#a8deed');
   g.save();
   g.beginPath();g.roundRect(61,123,218,222,25);g.clip();
   g.beginPath();g.moveTo(55,water-wobble);g.bezierCurveTo(137,water-5+2*wobble,193,water+3-2*wobble,287,water+wobble);
   g.lineTo(287,353);g.lineTo(55,353);g.closePath();g.fillStyle=gradient('#51cefd','#198fd7',180,349);g.fill();
   g.save();g.translate(170,water);g.rotate(wobble/110);oval(0,0,112,10,'#8fe8ff');g.restore();
   for(let i=0;i<11;i++){
     const f=fract(hash(i+201)+clock*(.047+.027*hash(i)));
     const x=86+hash(i+36)*167+sin(clock*2+i)*3;
     g.globalAlpha=sin(f*PI)*.57;
     oval(x,321-126*f,1.2+i%3,1.2+i%3,'#e2fbff');
   }
   g.restore();
   if(active&&t<1.58)spoon(t);
   if(active)stir(t);
   // The submerged part of the stirring rod picks up the colour of the water.
   if(motion){g.save();g.globalAlpha=motion;box(62,water+6,216,143,[0,0,19,19],'#33bafa42');g.restore();}
   if(t>=0){
     g.save();
     g.beginPath();g.roundRect(63,34,214,309,[3,3,24,24]);g.clip();
     if(sand&&t>3.2){
       g.save();g.globalAlpha=smooth((t-3.2)/1.44);
       g.beginPath();g.moveTo(63,337);g.quadraticCurveTo(165,321,277,336);g.lineTo(277,348);g.lineTo(63,348);
       g.fillStyle='#e88936';g.fill();g.restore();
     }
     for(let i=0;i<145;i++){
       const p=grainAt(i,id,t);if(p.opacity<=0)continue;
       g.globalAlpha=p.opacity;
       if(sand)oval(p.x,p.y,p.size,p.size*.93,['#a25428','#feae45','#d17923','#ffca68'][i%4]);
       else{
         g.save();g.translate(p.x,p.y);g.rotate(i*4+t);box(-p.size,-p.size,2*p.size,2*p.size,p.size*.32,i%3?'#fff':'#fff3ba');g.restore();
       }
     }
     g.restore();
   }
   if(active&&motion>0){
     for(let i=0;i<5;i++){
       const f=fract(t*1.34+i/5);
       const y=water-30*4*f*(1-f),x=142+hash(i)*71;
       oval(x,y,3*motion,4.6*motion,'#68c7ed');
     }
     g.save();g.globalAlpha=motion*.73;
     for(let i=0;i<3;i++){
       g.beginPath();g.ellipse(170,199+34*i,89-7*i,12,0,t*6+i,t*6+i+2.08);
       g.lineWidth=3;g.strokeStyle='#d4f6ff';g.stroke();
     }
     g.restore();
   }
   line(78,145,78,278,10,'#ffffff85');line(78,296,78,308,9,'#ffffff7d');
   for(let j=0;j<6;j++)line(264,150+27*j,264-(j%2?13:25),150+27*j,4,'#ffffffc9');
   g.beginPath();g.ellipse(170,112,124,11,0,0,PI);g.strokeStyle='#5b8ca7';g.lineWidth=7;g.stroke();
   g.beginPath();g.ellipse(170,110,123,10,0,0,PI);g.strokeStyle='#fff';g.lineWidth=6;g.stroke();
   glint(94,165,6+2*sin(clock*2));glint(218,219,4+sin(clock*3));
 };
}
