// A pair of transparent weather frames painted into the same board coordinates as the actors.
import { Pix, toDataURL } from './gba.js';

export function weather(bg, frame) {
  const p = new Pix(160,100);
  const leaf = '#377444', light = '#BBE766', cream = '#FFF8E8', gold = '#FFC83D';
  if (['sky','forest','farm','night'].includes(bg)) {
    const dark = bg === 'night';
    for (let i = 0; i < 32; i++) {
      const x = (i * 47) % 160, y = 81 + i * 7 % 18;
      if (x > 47 && x < 113) continue;
      const dx = (frame + Math.floor(x/22)) % 2 ? 1 : -1;
      p.rect(x-1,y,4,1,dark ? '#172C42' : leaf);
      p.rect(x,y-2,1,2,dark ? '#347073' : leaf).set(x+dx,y-3,dark ? '#529799' : light);
      p.set(x+2,y-1,dark ? '#529799' : light);
      if (i % 5 === 0) p.rect(x+dx-1,y-4,3,1,cream).set(x+dx,y-5,gold);
    }
  } else if (bg === 'pond') {
    for (const [x,y] of [[5,80],[12,84],[148,89],[153,87],[157,79]]) {
      const bend = frame ? 1 : 0;
      p.rect(x,y-10,1,10,leaf).rect(x+bend,y-15,1,6,leaf);
      p.rect(x+bend-1,y-18,3,6,'#75422D').rect(x+bend-1,y-17,1,4,'#E89B0C');
      p.rect(x-3,y,7,1,'#B0EBFF').rect(x-1+frame,y+2,5,1,cream);
    }
  } else if (bg === 'desert') {
    for (let i=0; i<18; i++) p.rect((i*37+frame*4)%160,76+i*11%22,2+i%4,1,i%2 ? '#F6B95F' : '#FFE6AA');
  } else if (bg === 'space') {
    for (let i=0; i<5; i++) {
      const x = 12+33*i, y=9+i*19%78;
      p.set(x,y,cream);
      if ((i+frame)%2) p.rect(x-1,y,3,1,cream).rect(x,y-1,1,3,cream);
    }
  } else {
    // Trailing pothos on the side of the room, outside the work area.
    const x = bg === 'class' ? 5 : 154;
    for (let i=0; i<3; i++) {
      const a = x + (i-1)*4, n=2+i%2*2;
      p.rect(a,0,1,n*5,leaf);
      for (let j=0;j<n;j++) {
        const d = (i+j)%2 ? 1 : -1, b = a+d*(2+(j===n-1?frame:0)), y = j*5+1;
        p.rect(b-2,y,5,3,leaf).rect(b-1,y+3,3,1,leaf).set(b+d,y+4,leaf);
        p.rect(b-1,y,3,1,'#74B955').set(b,y+1,light);
      }
    }
  }
  return p;
}
const frames = new Map();
export function weatherLayer(bg) {
  if (!frames.has(bg)) frames.set(bg,[0,1].map(i => toDataURL(weather(bg,i))));
  return { kind: 'weather', frames: frames.get(bg) };
}
