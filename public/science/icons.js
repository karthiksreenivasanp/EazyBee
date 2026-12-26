// Rounded, two-tone symbols with meaningful labels on the surrounding buttons.
const art={
 mic:'<rect x="8" y="2" width="8" height="13" rx="4" fill="var(--fill,#fff)"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4m-3 0h6"/>',
 learn:'<path d="M3 10 12 3l9 7v10H3Z" fill="var(--fill,#ffca35)"/><path d="M10 20v-6h4v6"/>',
 book:'<path fill="var(--fill,#fff)" d="M12 6Q7 3 2 5v14q6-2 10 1 4-3 10-1V5Q17 3 12 6Z"/><path d="M12 6v14"/>',
 practice:'<rect x="2" y="7" width="4" height="10" rx="1.5"/><rect x="18" y="7" width="4" height="10" rx="1.5"/><path d="M6 12h12M6.5 5v14m11-14v14"/>',
 lab:'<path d="M9 3v6L3 19q-1 2 2 2h14q3 0 2-2L15 9V3" fill="var(--fill,#fff)"/><path d="M8 3h8M7 14c3-3 7 2 10 0"/>',
 progress:'<rect x="3" y="11" width="4" height="10" rx="1"/><rect x="10" y="4" width="4" height="17" rx="1"/><rect x="17" y="8" width="4" height="13" rx="1"/>',
 flame:'<path d="M13 1C10 9 6 8 6 13L4 10C-1 26 25 26 20 11L18 7l-2 3q1-6-3-9Z" fill="#ff7426" stroke="#f6621a" stroke-width="1.4"/><path d="M13 11C12 15 8 15 9 19Q12 24 15 19Q16 15 13 11" fill="#ffda56" stroke="none"/>',
 star:'<path d="m12 2 3 6.3 7 1-5 5 .9 6.9-5.9-3-6 3 1-7-5-5 7-1Z" fill="#ffcf35" stroke="#e99a0b" stroke-width="1.6"/>',
 bolt:'<path d="M13 2 4 14h7l-1 8 10-13h-8z" fill="#ffca22" stroke="#e89306" stroke-width="1.6"/>',
 bulb:'<path fill="#ffe567" d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9z"/><path d="M9 19h6m-5 2h4M10 9l2 2 2-2m-2 2v5"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
 next:'<path d="m9 5 7 7-7 7"/>',
 down:'<path d="m5 9 7 7 7-7"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 close:'<path d="m6 6 12 12m0-12L6 18"/>',
 check:'<path d="m4 12 5 5L20 6" stroke-width="3"/>',
 lock:'<rect width="14" height="11" x="5" y="10" rx="3" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3" stroke="white"/>',
 sound:'<path d="M3 9h5l5-5v16l-5-5H3zm14-1q3 4 0 8m3-12q5 8 0 16"/>',
 mute:'<path d="M3 9h5l5-5v16l-5-5H3zm14 1 5 5m0-5-5 5"/>',
 settings:'<path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
 repeat:'<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 cards:'<rect x="7" y="6" width="13" height="15" rx="2" fill="var(--fill,#fff)"/><path d="M4 17V5q0-2 2-2h10m-5 8h5m-5 4h3"/>',
 cup:'<path d="M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-5 1h10" fill="var(--fill,#ffcd45)"/>',
 search:'<circle cx="10" cy="10" r="7" fill="var(--fill,#fff)"/><path d="m15 15 6 6" stroke-width="3"/>',
 play:'<path d="M6 4Q6 2 8 3l13 8q1 1 0 2L8 21q-2 1-2-1Z" fill="currentColor" stroke="none"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 map:'<path d="m2 5 7-2 6 2 7-2v16l-7 2-6-2-7 2zm7-2v16m6-14v16"/>'
};
export function icon(key,size=22) {
 return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${art[key]||''}</svg>`;
}
