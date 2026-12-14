// Illustrative sizes on a 160 x 100 board. Tools and cycle diagrams have their own scale.
const limits = {
  sky: {seed:.72, ant:.78, bird:1.52, frog:1.22, orange:.91, flower:1.8, leafNet:1, star:1.4},
  forest: {seed:.75, bird:1.45, sprout:1.15, shrub:2.4},
  farm: {seed:.85, drop:.8, sprout:1.65, herb:2.35, flower:2.85, worm:1.3, grain:1.25},
  pond: {fish:1.65, frog:1.4, tadpole:1.15, egg:1, larva:1.2, mosquito:1.24, pupa:1.1}
};
export function scaleStory(source) {
  if(!limits[source.bg]) return source;
  const cast={}, first=source.cast.seed?.[0]==='seed' && source.cast.mag?.[0]==='magnifier';
  const cycle=source.bg==='pond' && Object.values(source.cast).some(v=>v[0]==='egg');
  for(const [id,[art,x,y,size=3,flip=0]] of Object.entries(source.cast)){
    let s=Math.min(size,limits[source.bg][art] ?? size);
    let cy=y;
    if(cycle) s=Math.min(size,s*1.32);
    if(['seed','sprout','herb','flower'].includes(art) && source.bg==='farm') cy=84-s*(art==='seed'?3:5);
    if(art==='seed' && source.bg==='sky')cy=80;
    if(art==='camel' && source.bg==='pond'){s=2.8;cy=52-5*s;}
    if(art==='bird' && source.bg==='forest')cy=23;
    cast[id]=[art,x,cy,s,flip];
  }
  if(first) Object.assign(cast,{kid:[source.cast.kid[0],36,58,1.65],seed:['seed',95,80,.72],mag:['magnifier',56,46,1.95]});
  const beats=source.beats.map(b=>{
    if(b[1]!=='move')return b;
    if(first && b[2]==='mag')return [b[0],'move','mag',86,66,950];
    if(source.bg==='farm' && cast[b[2]]?.[0]==='drop')return [b[0],'move',b[2],80,79,900];
    return b;
  });
  return {...source,cast,beats};
}

export function growthPose(bg,art,original,base) {
  const scale=Math.min(original,limits[bg]?.[art] ?? original);
  return {scale,y:base-scale*(art==='seed'?3:5)};
}

export function travel(art,dx,dy,u) {
  const path=[];
  const bend=Math.min(9, Math.abs(dx/u)*.23);
  for(let i=0;i<=12;i++){
    const t=i/12, wave=i===12?0:Math.sin(Math.PI*t);
    let x=t*dx,y=t*dy;
    if(art==='frog')y-=wave*9*u;
    if(art==='bird')y-=wave*bend*u;
    if(art==='leafNet')x+=Math.sin(t*4*Math.PI)*wave*6*u;
    if(art==='fish'||art==='tadpole')y+=Math.sin(t*2*Math.PI)*wave*3*u;
    if(art==='drop')y=t*t*dy;
    path.push({transform:'translate('+x+'px,'+y+'px)'});
  }
  return path;
}
