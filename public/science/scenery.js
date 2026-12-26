// SVG is used for static scenery, navigation glyphs and reduced-motion decoration.
const sparkle=(x,y,s=1,c='white')=>`<path fill="${c}" transform="translate(${x} ${y})scale(${s})" d="M0-12 Q1-1 11 0 Q1 1 0 12 Q-1 1-11 0Q-1-1 0-12"/>`;
const stars=s=>s.map(p=>sparkle(...p)).join('');
const sprig=(x,y,s=1)=>`<g transform="translate(${x} ${y})scale(${s})">
<path fill="#26ae84" d="M0 0Q-27-6-28-29Q-6-30 0 0"/>
<path fill="#40c487" d="M-2 0Q-14-31 2-47Q18-33-2 0"/>
<path fill="#9ade56" d="M-3 0Q5-29 28-26Q25-1-3 0"/>
<path d="M-2-2L-18-19M-2 0 1-30 M-2-1 16-17" stroke="#178767" fill="none" stroke-width="3" stroke-linecap="round"/></g>`;
const cloud=(x,y,s=1)=>`<path transform="translate(${x} ${y})scale(${s})" fill="#fff" d="M4 15a6 6 0 0 1 2-12Q7-5 18-4C24-17 46-16 51 1q12-2 15 7 3 8-6 7Z"/>`;
const laboratory=`<g fill="#fff" opacity=".52">
 <path d="M233 0h34l-91 158h-34zM275 0h10l-91 158h-10zM356 0h23l-91 158h-23z"/>
 <rect x="158" y="108" width="250" height="7" rx="3"/>
 <rect x="168" y="72" width="23" height="36" rx="6"/><rect x="172" y="62" width="15" height="15" rx="3"/>
 <rect x="340" y="82" width="24" height="26" rx="5"/><rect x="345" y="74" width="14" height="15" rx="3"/>
 </g>`;
export function world(n){
 const night=n===12;
 const plants=[1,2,10,11].includes(n);
 const backdrop=night?`<ellipse cx="279" cy="78" rx="116" ry="26" fill="none" stroke="#6b6cc8" stroke-width="8" transform="rotate(-32 279 78)"/>
 <circle cx="170" cy="32" r="9" fill="#b391ff"/><circle cx="347" cy="110" r="13" fill="#ffca57"/>${stars([[300,31],[174,122,.62],[220,12,.5],[350,47,.7],[166,63,.49],[314,135,.5]])}`:plants?`<g opacity=".72">${cloud(138,94,.83)}${cloud(311,45,.86)}</g><path d="M0 166Q82 102 194 130T380 98V172H0" fill="#ffc646"/>
 <path d="M-4 170Q132 153 201 120T384 122V173Z" fill="#ffb935"/><path d="M78 170Q172 143 240 147T387 116V175Z" fill="#ffa92c"/>
 ${sprig(345,162,.94)}${sprig(319,169,.62)}${sprig(193,164,.58)}
 <g fill="#fff096"><circle cx="310" cy="138" r="3"/><circle cx="327" cy="108" r="4"/><circle cx="199" cy="121" r="3"/></g>`:laboratory;
 return `<svg class="terrain" viewBox="0 0 360 162" preserveAspectRatio="none" aria-hidden="true">${backdrop}</svg>`;
}
const science={
 lab:`<path fill="#6650be" d="M30 11h24v20l21 31q7 12-8 12H15Q2 73 10 61l20-30Z"/>
 <path fill="#f9fbff" d="M36 12h12v21l18 28q5 7-2 7H19q-6 0-2-6l19-29z"/>
 <path fill="#16bea6" d="M25 49q10-6 19-2t11-1l11 17q2 4-3 4H20q-6 0-2-6Z"/>
 <rect x="25" y="7" width="34" height="9" rx="4" fill="#9a82ff"/>
 <g fill="#b2fff1"><circle cx="33" cy="56" r="4"/><circle cx="50" cy="60" r="3"/></g><circle cx="42" cy="39" r="3" fill="#17c5a8"/>`,
 practice:`<path d="M14 25h56v32H14Z" fill="#3867af"/><rect x="9" y="32" width="66" height="17" rx="7" fill="#59b1fc"/>
 <rect y="32" width="84" height="16" rx="6" fill="#254e97"/><rect x="30" y="32" width="25" height="14" fill="#acdfff"/>
 ${[8,54].map(x=>`<rect x="${x}" y="14" width="23" height="53" rx="8" fill="#2657be"/><rect x="${x}" y="11" width="23" height="48" rx="8" fill="#589fff"/><rect x="${x+4}" y="15" width="14" height="8" rx="4" fill="#a2e0ff"/>`).join('')}`,
 learn:`<rect x="14" y="34" width="56" height="43" rx="8" fill="#e19118"/><rect x="14" y="27" width="56" height="42" rx="7" fill="#ffce36"/>
 <path d="M9 37 42 8 75 37" stroke="#f58e1c" stroke-width="14" fill="#ffce36" stroke-linecap="round" stroke-linejoin="round"/><rect x="32" y="44" width="20" height="26" rx="7" fill="#ae5a29"/><circle cx="47" cy="60" r="2.5" fill="#ffdf60"/>`,
 progress:`<path d="M22 62h40L53 18H32Z" fill="#008766"/>${[18,38,58].map((x,i)=>`<rect x="${x-10}" y="${42-i*16}" width="20" height="${33+i*16}" rx="5" fill="${['#59d59b','#1bbd91','#099b81'][i]}"/><rect x="${x-7}" y="${45-i*16}" width="14" height="6" rx="3" fill="#92f4bb"/>`).join('')}`,
 trophy:`<path d="M30 16H8Q7 47 34 47M54 16H76Q77 47 50 47" fill="none" stroke="#eb9224" stroke-width="7" stroke-linejoin="round"/>
 <rect x="35" y="45" width="14" height="22" rx="5" fill="#f6a01b"/><path d="M19 10H65V33A23 23 0 0 1 19 33Z" fill="#ffc62b"/>
 <rect x="14" y="7" width="56" height="9" rx="4" fill="#ffdc54"/><rect x="20" y="62" width="44" height="13" rx="6" fill="#853e38"/>${sparkle(42,31,1.15)}`,
 book:`<rect x="9" y="12" width="66" height="58" rx="8" fill="#3576c7"/><path d="M14 10Q33 7 42 15 51 7 70 10V58Q53 55 42 63 27 55 14 58Z" fill="#f7fdff" stroke="#5aa6ef" stroke-width="5" stroke-linejoin="round"/><path d="M42 14V63M21 23H33M21 34H33M51 23H63M51 34H63M51 45H61" stroke="#8ac6ee" stroke-width="4" stroke-linecap="round"/>`,
 plant:sprig(42,54,1.12)+`<path d="M18 50H66L61 77H24Z" fill="#df6445"/><rect x="14" y="46" width="56" height="11" rx="4" fill="#ff9662"/>`,
 compass:`<circle cx="42" cy="42" r="38" fill="#2e5ba6"/><circle cx="42" cy="39" r="33" fill="#8ddef6"/><circle cx="42" cy="39" r="26" fill="white"/><path d="M54 16 49 44 35 36Z" fill="#ff6379"/><path d="M30 63 49 44 35 36Z" fill="#274f89"/><circle cx="42" cy="40" r="5" fill="#ffbc2b"/>`
};
export const emblem=(key,size=32)=>`<svg class="emblem" aria-hidden="true" viewBox="0 0 84 84" width="${size}" height="${size}">${science[key]}</svg>`;
export const garnish=(key)=>`<div class="heading-art">${emblem(key,77)}<svg aria-hidden="true" viewBox="0 0 108 84">${stars([[14,17,.72,'#ffb01b'],[93,51,.67,'#ff9859'],[98,12,.39,'#7657bd']])}</svg></div>`;
export function marker(i,chapter){
 const shape=chapter===12?'compass':[1,2,10,11].includes(chapter)?'plant':'lab';
 return i===1?`<span class="trail-prop">${emblem(shape,45)}</span>`:i===3?`<span class="trail-prop far">${emblem('trophy',43)}</span>`:'';
}
export const burst=()=>`<svg viewBox="0 0 340 171" preserveAspectRatio="none" aria-hidden="true" class="burst">${Array.from({length:19},(_,i)=>`<path fill="#fff" opacity=".36" transform="rotate(${i*19} 170 90)" d="M170 90 147-111H190Z"/>`).join('')}${stars([[38,27],[260,26,.6],[25,123,.61],[290,105,.83]])}</svg>`;
