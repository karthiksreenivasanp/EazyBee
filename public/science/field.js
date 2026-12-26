// Small hand-inked landmarks around the route, sized independently from the labels.
const leaves=`<path fill="#76ba5a" d="M37 72C18 60 8 66 6 46c12-1 18 5 23 13-5-20 4-28 8-29 7 7 8 15 4 28 9-13 16-10 22-10-1 13-12 24-26 24Z"/><path d="M37 72V48m0 20L20 57m17 11 15-10" fill="none" stroke="#459573" stroke-width="2.4" stroke-linecap="round"/>`;
const pines=`<ellipse cx="47" cy="85" rx="44" ry="7" fill="#bde7bd"/><g stroke-linejoin="round" stroke="#307e5b" stroke-width="1.8">
<path d="M29 77V24M65 84V45" stroke="#946244" stroke-width="6"/>
<path d="m30 6-17 29h7L6 56h9L4 69h50L42 54h8L38 35h8Z" fill="#5eb184"/><path d="M30 7v57H9l11-14h-7l12-18h-8Z" fill="#95d678" stroke="none"/>
<path d="m65 25-14 25h5L44 66h7l-8 10h44l-9-12h6L72 49h6Z" fill="#99cc59"/><path d="m65 30-9 17h5L50 62h7l-7 10h15Z" fill="#c7e876" stroke="none"/></g>
<g stroke="#4c9d68" stroke-width="3" stroke-linecap="round"><path d="m16 83-5-8m5 8 4-6M52 87l-6-9m6 9 3-5"/></g><g fill="#fff"><circle cx="9" cy="78" r="4"/><circle cx="25" cy="86" r="4"/><circle cx="83" cy="81" r="4"/></g>`;
const camp=`<ellipse cx="48" cy="80" rx="46" ry="8" fill="#c8eab2"/><g stroke="#73563c" stroke-width="2.5" stroke-linejoin="round"><path fill="#f99939" d="m9 74 25-49 35 6 22 46-46 2z"/><path fill="#ffdd73" d="m9 75 25-50 23 52z"/><path fill="#805439" d="m22 75 11-29 10 30z"/><path fill="#fff6ce" d="m34 26 4-16m-3 8 19-2-14-9z"/><path d="m4 80 15-28m55-6 20 37"/></g><g transform="translate(45 37)scale(.65)">${leaves}</g>`;
const rock=`<ellipse cx="46" cy="81" rx="41" ry="7" fill="#b9e1bd"/><g transform="translate(35 2) scale(.8 1.1)">${leaves}</g><path fill="#a4b9ae" stroke="#627d75" stroke-width="2.5" d="m9 76 9-20 18-7 21 5 14 23-11 5H14z"/><path fill="#d6dfcf" d="m17 68 5-10 14-6 15 4-14 3-4 7z"/><g transform="translate(33 46)scale(.55)">${leaves}</g>`;
export function landmark(i){
 return `<svg class="landmark" aria-hidden="true" viewBox="0 0 100 98">${[pines,rock,camp][i%3]}</svg>`;
}
export const valley=()=>'<div class="valley" aria-hidden="true" data-board="Valley"></div>';
export const opening=()=>`<div id="opening" data-act="skip-open" aria-label="EazyBee Class 6 Science">
 <svg class="wisps" viewBox="0 0 390 170" aria-hidden="true"><g fill="#fff" fill-opacity=".78">
<path d="M-40 70V26Q-7 14 8 36C7 -9 78 -11 79 41Q111 35 114 58Q145 58 148 70Z"/>
<path d="M309 90Q316 74 335 79C344 30 395 40 396 63L436 90Z"/>
<rect x="55" y="78" width="35" height="5" rx="3"/><rect x="269" y="104" width="48" height="6" rx="3"/></g>
<path d="M173 68q9-4 14 3 5-8 16-7m5-12q7-4 11 2 3-7 11-6" stroke="#32899b" stroke-linecap="round" fill="none" stroke-width="3"/></svg><div class="title-flight">
 <svg class="flight" viewBox="0 0 210 70" aria-hidden="true">
 <path d="M12 62C69 53 39 19 23 40s75 49 144-22" stroke="#fff" fill="none" stroke-width="4" stroke-dasharray="3 8" stroke-linecap="round"/>
 <g stroke="#163e4d" stroke-width="3" stroke-linejoin="round"><path d="M130 15 204 5l-21 52-17-22-12 10-1-18Z" fill="#fff6d0"/><path d="m154 45 7-18 43-22-38 30Z" fill="#ed7951"/></g></svg>
 <div class="wordmark"><span>Eazy</span><b>Bee</b></div>
 <div class="strap">Class 6&nbsp; • &nbsp;Science</div></div>
 ${valley()}<div class="arrival" data-board="Welcome" aria-hidden="true"></div>
 <button type="button" data-act="skip-open">Skip</button></div>`;
