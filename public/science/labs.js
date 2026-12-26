// Each state is a complete, labelled model. The controls also work with motion disabled.
const text=(x,y,t,fill='#3b281c',size=14)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${fill}" font-size="${size}" font-weight="900">${t}</text>`;
const line=(x,y,a,b,col='#463528',w=2)=>`<path d="M${x} ${y}L${a} ${b}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
const rect=(x,y,w,h,c,r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const seed=(x,y,t)=>`<g transform="translate(${x} ${y})">
 <ellipse rx="18" ry="11" fill="#ab592e" stroke="#743e20" stroke-width="2" transform="rotate(-25)"/>
 <path d="M-12 0q5 -8 13 -8" fill="none" stroke="#f2b361" stroke-width="4" stroke-linecap="round"/>
 ${t>0?'<path d="M7 3 Q22 8 11 21 T18 42 M12 22 l-11 9 M11 32 l-6 9" fill="none" stroke="#fff6d9" stroke-width="3" stroke-linecap="round"/>':''}
 ${t>1?'<path d="M-4 -8 Q-14 -41 2 -57" fill="none" stroke="#5ca632" stroke-width="5"/><path fill="#459943" d="M-4 -43Q-42 -37 -44 -70Q-8 -70 -4 -43"/><path fill="#82c332" d="M-1 -51Q7 -85 43 -78Q34 -50 -1 -51"/><path d="M-6 -44L-32 -61 M0 -51L32 -71" stroke="#d5eb79" stroke-width="2"/>':''}</g>`;
const drops=(x,y)=>repeat(3,i=>`<path transform="translate(${x+i*21} ${y+(i%2)*10})" fill="#319edb" d="M0 -9Q-12 8 0 8Q12 8 0 -9"/>`);
const arrow=(x,y,d)=>`<path transform="translate(${x} ${y}) scale(${d} 1)" d="M-12 0H12m-8 -7 8 7 -8 7" fill="none" stroke="#794ab6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const magnet=(x,flip)=>`<g transform="translate(${x} 74)">${[0,1].map(i=>{
  const red=i===flip; return rect(i*47,0,48,39,red?'#ec5148':'#317eda',3)+rect(i*47+2,3,44,4,'#ffffff55',2)+text(i*47+24,27,red?'N':'S','#fff',21);
}).join('')}</g>`;

export const labs=[
  ['How can you test if a seed needs water?', ['No water','Add water','Change light too'],
   ['Both pots have the same seeds, soil and light. Neither has water yet.','Only the water changes. After several days, a seed sprouts in the damp pot.','Now two things have changed. We cannot tell which change mattered. Keep the light the same.'],
   i=>[80,230].map((x,j)=>dot(x,30,16,i===2&&j?'#99a4b8':'#ffbd24')+rect(x-47,104,94,53,'#c77546',10)+rect(x-51,99,102,15,'#ec9268')+rect(x-44,103,88,6,'#64391f')+(j&&i?drops(x-40,80):'')+seed(x,108,j&&i===1?2:0)+text(x,180,j&&i?'Damp soil':'Dry soil')).join('')+(i===2?rect(179,46,102,9,'#606b83'):'')],
  ['Do the veins form a net or run side by side?', ['Mango leaf','Grass blade'],
   ['A central vein divides into smaller branches. The fine veins form a net.','Many veins run alongside one another along the length of the blade.'],
   i=>i?`<path fill="#5da03a" d="M32 118Q155 39 299 63Q182 72 36 156Z"/>`+repeat(5,j=>`<path d="M36 ${122+j*7} Q158 ${52+j*6} 276 63" fill="none" stroke="#ceec7f" stroke-width="2"/>`):
   `<g transform="rotate(-22 155 96)"><path d="M31 96Q133 -16 284 96Q142 208 31 96" fill="#468e3d"/>${line(12,96,280,96,'#deee96',4)}
    ${repeat(8,j=>[1,-1].map(d=>{const x=48+j*26,h=Math.round(19+32*Math.sin((j+1)*.39));return line(x,96,x+32,96+d*h,'#bcde71')+line(x+17,96+d*h*.54,x+36,96+d*h*.38,'#b6d974',1.5)+line(x+22,96+d*h*.69,x+23,96+d*h*.94,'#b6d974',1.5)}).join(''))}</g>`],
  ['What does iodine tell us about food?', ['Before','Add iodine'],
   ['Compare a rice sample with a sample of oil. Predict which one contains starch.','The rice turns blue-black. The oil stays amber. This test detects starch, so it tells us nothing about how much fat there is.'],
   i=>[80,230].map((x,j)=>dot(x,96,56,'#c8dbe1')+dot(x,92,55,'#fff')+dot(x,92,43,'#e1eef2')+
     (j?dot(x,92,33,i?'#ca782a':'#f3c441'):repeat(30,k=>`<ellipse cx="${x+Math.cos(k*2.39)*Math.sqrt(k)*5.7}" cy="${92+Math.sin(k*2.39)*Math.sqrt(k)*5.7}" rx="10" ry="5" transform="rotate(${k*14} ${x+Math.cos(k*2.39)*Math.sqrt(k)*5.7} ${92+Math.sin(k*2.39)*Math.sqrt(k)*5.7})" fill="${i?'#222552':'#fffcf1'}" stroke="${i?'#393875':'#e1d4ae'}"/>`))+text(x,175,j?'Oil':'Cooked rice')).join('')],
  ['What happens if you flip one magnet?', ['Opposite poles','Like poles'],
   ['The south and north poles face each other. The magnets pull together.','Two south poles face each other. The magnets push apart.'],
   i=>magnet(i?10:55,0)+magnet(i?207:162,i)+arrow(98,47,i?-1:1)+arrow(214,47,i?1:-1)+text(156,156,i?'Repel':'Attract')],
  ['Can a pencil stay the same length when the readings change?', ['Start at 0','Start at 2','Start at 4'],
   ['Read both ends. The pencil is 6 cm long.','The reading at the tip is 8 cm. Subtract 2 cm to get 6 cm.','The same pencil spans 4 cm to 10 cm. Its length is still 6 cm.'],
   i=>rect(13,97,286,52,'#ffcd63')+repeat(51,j=>line(26+j*5.2,97,26+j*5.2,j%5?105:118,'#614127',1.5)+(j%5?'':text(26+j*5.2,138,j/5)))+
    `<g transform="translate(${26+52*i} 61)">${rect(0,0,133,20,'#f6ad25',2)}${rect(0,0,14,20,'#f47774',2)}${rect(14,0,8,20,'#a7b6bf',0)}<path d="M133 0L156 10L133 20Z" fill="#dca063"/><path d="M147 6L156 10L147 14Z" fill="#453322"/></g>`+text(156,177,(6+i*2)+' − '+(i*2)+' = 6 cm')],
  ['Which material lets you see a shape clearly?', ['Clear glass','Frosted','Wood'],
   ['Light passes through and you can see details. The panel is transparent.','Light passes through in many directions. The panel is translucent and the shape looks blurred.','The wood blocks light from the shape behind it. The panel is opaque.'],
   i=>`<defs><filter id="haze"><feGaussianBlur stdDeviation="9"/></filter></defs>
   <path ${i===1?'filter="url(#haze)"':''} d="M156 36L172 74L214 77L182 105L191 146L156 125L121 146L130 105L98 77L140 74Z" fill="#f05b42"/>
   ${rect(55,17,202,154,['#9eded733','#eeeeee66','#c9894f'][i],13)}${i===2?repeat(6,j=>line(58,38+j*23,254,38+j*23,'#a86534',2)):line(73,65,106,32,'white',8)+line(73,87,98,62,'white',5)}`],
  ['What changes in a liquid thermometer?', ['10 °C','25 °C','40 °C'],
   ['The column is short in cooler water. Each small division here stands for 5 °C.','As the liquid warms it expands. The top is halfway between 20 and 30.','The top of the column reaches 40. Read at eye level, with the bulb still in the water.'],
   i=>rect(72,103,166,78,'#8bdaf599',10)+rect(140,8,24,149,'#acccda',12)+rect(145,13,14,145,'#fff',7)+dot(152,151,16,'#a8becb')+dot(152,151,12,'#dc3f35')+rect(148,114-i*36,8,38+i*36,'#df443a')+repeat(11,j=>line(166,138-j*12,j%2?174:182,138-j*12)+(j%2?'':text(198,143-j*12,j*5)))+text(238,24,'°C')],
  ['Where do drops on the outside come from?', ['Room temperature','Chill the glass'],
   ['The glass is sealed. In this example the surface is warm enough to stay dry.','Air next to the cold glass cools. Some invisible water vapour in the air condenses into liquid drops.'],
   i=>rect(95,20,122,146,'#97c5dc',15)+rect(100,26,112,134,'#edfcff',12)+rect(100,61,112,99,'#77caef',10)+rect(90,15,132,18,'#405292')+(i?rect(113,47,38,35,'#c8f4ff')+rect(163,54,30,33,'#e1f8ff')+repeat(4,j=>drops(j%2?185:83,51+j*29)):'')+text(156,185,i?'Condensation':'Dry surface')],
  ['What can filter paper separate from water?', ['Sand','Dissolved salt'],
   ['Sand grains are too large to pass through the paper. Water passes through.','Dissolved salt passes through with the water. The clear liquid still contains salt.'],
   i=>`<path d="M83 26L150 108V123H162V108L229 26" fill="#b4d8e6" stroke="#68aabf" stroke-width="3"/>
   <path d="M90 26L156 104L222 26Z" fill="white"/><path d="M107 41L156 98L205 41Z" fill="#80cee6"/>
   ${rect(107,137,98,45,'#c2e0e8')}${rect(112,151,88,26,'#76cfe9')}${dot(156,131,4,'#269bcf')}${repeat(15,j=>dot(156+Math.sin(j*9)*(37-j*2),48+j*3,i?2:5,i?'white':'#a56926'))}
   ${i?repeat(12,j=>dot(119+j*6,165+7*Math.sin(j*7),'2','#fff')):''}${text(55,110,i?'Salt solution':'Sand stays')}`],
  ['What appears first when a seed germinates?', ['Seed','Root','Shoot'],
   ['A viable seed needs water, air and a suitable temperature. This model follows one bean.','The young root breaks through the seed coat and grows down.','The shoot grows up. When the leaves open, they can use sunlight to make food.'],
   i=>rect(0,103,312,91,'#965831',0)+repeat(42,j=>dot((j*71)%312,109+(j*29)%79,2+j%4,'#794323'))+seed(156,122,i)],
  ['How do roots help when it rains?', ['Bare soil','With roots'],
   ['Flowing rainwater can carry loose soil away from a bare slope.','Roots help hold soil particles together. Less soil washes away in this model.'],
   i=>`<path d="M0 69Q127 65 247 164H312V194H0Z" fill="#a86638"/>${rect(235,161,77,34,'#5db8dc',0)}
   ${i?seed(85,87,2)+seed(149,113,2):repeat(15,j=>dot(192+j*8,121+j*4+Math.sin(j)*8,4,'#b47641'))}
   ${repeat(7,j=>line(22+j*44,j%2*17+5,12+j*44,25+j%2*17,'#378bc1',3))}`],
  ['Where do the stars go during the day?', ['Night','Day'],
   ['Stars are visible against a dark sky. Look at the pattern they form.','The stars are still there. Sunlight scattered by the atmosphere makes the sky too bright to see most stars.'],
   i=>rect(0,0,312,194,i?'#87daff':'#192553',0)+repeat(45,j=>dot(7+(j*47)%298,6+(j*j*11)%151,j%3+0.55,i?'#92dcfa':'#fff'))+(i?dot(237,50,25,'#ffdc51'):'')+'<path d="M0 160L68 109L118 146L170 128L312 173V194H0Z" fill="#375267"/><path d="M0 175Q140 135 312 172V194H0Z" fill="#1f453e"/>']
];
export function model(ch,index) {
  return `<svg role="img" aria-label="${labs[ch-1][1][index]}" viewBox="0 0 312 194" class="model" xmlns="http://www.w3.org/2000/svg">${labs[ch-1][3](index)}</svg>`;
}

// Animate the parts that change. Wrap transformed SVG nodes so their local
// coordinates (pencil, seed, poles) are preserved during the tween.
export function animateModel(svg,no,index,previous){
 const all=s=>[...svg.querySelectorAll(s)];
 const children=[...svg.children];
 function move(elements,from,to,duration=1500,step=0,origin='center',delay=0){
   elements.filter(Boolean).forEach((node,i)=>{
     const g=document.createElementNS(svg.namespaceURI,'g');
     node.replaceWith(g);g.append(node);
     g.style.transformBox='fill-box';g.style.transformOrigin=origin;
     g.animate([from,to],{duration,delay:delay+step*i,easing:'cubic-bezier(.25,.7,.23,1)',fill:'backwards'});
   });
 }
 const appear={opacity:0},solid={opacity:1},natural={transform:'none'};
 const grow=(nodes,origin,delay=0)=>move(nodes,{transform:'scaleY(.02)',opacity:0},{transform:'scaleY(1)',opacity:1},2000,0,origin,delay);
 const rain=nodes=>move(nodes,{opacity:0,transform:'translateY(-25px)'},{opacity:1,transform:'translateY(0)'},1300,75);
 switch(no){
   case 1:case 10:case 11:{
     const seeds=all('g');
     if(no===1&&index)rain(children.filter(c=>c.matches('path')));
     if(no===11){
       rain(children.filter(c=>c.matches('path[stroke="#378bc1"]')));
       move(all('circle'),{transform:'translate(-40px,-24px)'},natural,2300,68);
     }
     for(const seed of seeds){
       const parts=[...seed.children];
       if(parts.length>2)grow([parts[2]],'center top',no===1?900:0);
       if(parts.length>3)grow(parts.slice(3),'center bottom',no===10?1200:1800);
     }
     break;
   }
   case 2:move(all('path[stroke]'),appear,solid,950,index?230:43);break;
   case 3:move(all('ellipse'),appear,solid,1100,44);break;
   case 4:
     children.slice(0,2).forEach((g,i)=>move([g],{transform:'translateX('+((index?44:-44)*(i?-1:1))+'px)'},natural,1900));
     break;
   case 5:move(all('g'),{transform:'translateX('+((previous-index)*52)+'px)'},natural,1500);break;
   case 6:move(children.slice(2),{transform:'translateX(250px)'},natural);break;
   case 7:move([children[5]],{transform:'scaleY('+((38+previous*36)/(38+index*36))+')'},natural,2200,0,'center bottom');break;
   case 8:move(all('path'),{transform:'translateY(-9px) scale(.03)',opacity:0},{transform:'translateY(0) scale(1)',opacity:1},1900,140);break;
   case 9:{
     const grains=all('circle');
     for(let i=0;i<5;i++){
       const drop=grains[0].cloneNode();svg.append(drop);
       drop.animate([{opacity:0,transform:'translateY(-10px)'},{opacity:1,offset:.4},{opacity:0,transform:'translateY(21px)'}],{duration:1150,delay:i*850,fill:'both'});
     }
     move(grains.slice(1,16),{transform:'translateY(-17px)'},natural,1700,55);
     move(grains.slice(16),appear,solid,1050,120,'center',750);break;
   }
   case 12:move(all('circle'),index?{opacity:1,transform:'scale(1.8)'}:appear,{opacity:1,transform:'scale(1)'},1500,35);
 }
}
