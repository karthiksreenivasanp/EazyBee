// Small comparison diagrams for Class 6 picture questions.
const eye='<circle cx="45" cy="26" r="4" fill="#fff"/><circle cx="46" cy="26" r="2.1" fill="#173743"/>';
const pond='<ellipse cx="36" cy="42" rx="34" ry="19" fill="#cbf1ff"/><path d="M10 43h11m31 7h11M6 36h7" stroke="#65cada" stroke-width="2.5" stroke-linecap="round"/>';
const art={
 tadpole:pond+'<path d="M34 32C20 39 11 23 4 16Q3 34 22 40L37 39" fill="#57aa90" stroke="#24645b" stroke-width="2"/><ellipse cx="45" cy="33" rx="16" ry="13" fill="#418361" stroke="#27544b" stroke-width="2"/>'+eye+'<path d="M49 36q4 3 8 0" stroke="#143839" stroke-width="2" fill="none"/>',
 froglet:pond+'<path d="m27 35-17 5 14 3" fill="#7bc563" stroke="#327051" stroke-width="2"/><path d="M36 29l-8-10-8 4M42 35l-14 13-10-4M46 33l12 11 6-3" stroke="#397957" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><ellipse cx="35" cy="33" rx="15" ry="11" fill="#96cf5a" stroke="#346c4d" stroke-width="2"/><ellipse cx="50" cy="28" rx="14" ry="12" fill="#76bd52" stroke="#346c4d" stroke-width="2"/>'+eye+'<circle cx="56" cy="25" r="4" fill="white"/><circle cx="57" cy="25" r="2" fill="#173743"/><path d="M46 33q5 4 12 0" stroke="#1b5036" stroke-width="2" fill="none"/><path d="M36 35l7 12 6-2" stroke="#437b42" stroke-width="5.5" stroke-linecap="round" fill="none"/>',
 taproot:'<path d="M35 23 Q27 34 37 62 L42 33 38 23" fill="#c5874b"/><path d="M36 34L23 39L18 49M38 41L52 47L54 54M35 48L26 55" stroke="#ab6734" stroke-width="2" fill="none"/>',
 fibrous:Array.from({length:11},(_,i)=>'<path d="M36 23 Q'+(i*6+5)+' 38 '+(i*5+11)+' '+(46+i%4*5)+'" fill="none" stroke="#bc7938" stroke-width="2"/>').join(''),
 leafPar:'<path d="M14 60Q18 10 60 6Q60 45 14 60" fill="#51a459"/><path d="M14 60L60 6M14 60Q27 17 60 6M14 60Q50 42 60 6" fill="none" stroke="#c4ea74" stroke-width="2"/>',
 wheel:'<circle cx="36" cy="34" r="25" fill="#dcf6ff" stroke="#36476b" stroke-width="6"/><path d="M36 10V58M12 34H60M19 17L53 51M19 51L53 17" stroke="#6b7b91" stroke-width="3"/><circle cx="36" cy="34" r="7" fill="#ffbc23"/>',
 swing:'<path d="M6 60L15 9H57L66 60" fill="none" stroke="#486579" stroke-width="5"/><path d="M22 10V44M50 10V44" stroke="#9c6834" stroke-width="2"/><rect x="19" y="42" width="34" height="7" rx="2" fill="#f19c23"/>',
 car:'<rect x="5" y="30" width="60" height="20" rx="6" fill="#f46140"/><path d="M16 32L26 17H44L54 32Z" fill="#c3f0fa" stroke="#f46140" stroke-width="4"/><circle cx="18" cy="49" r="7" fill="#36476b"/><circle cx="52" cy="49" r="7" fill="#36476b"/><path d="M4 58H68" stroke="#606c77" stroke-width="2"/>',
 ice:'<path d="M11 21L37 10L61 19L35 30Z" fill="#d6f9ff"/><path d="M11 21L35 30V59L11 50Z" fill="#80ddfe"/><path d="M35 30L61 19V48L35 59Z" fill="#4fb6ec"/><path d="M17 30V43" stroke="white" stroke-width="3"/>',
 waterGlass:'<path d="M15 9L21 58H51L57 9Z" fill="#ddfaff" stroke="#7bb1c6" stroke-width="3"/><path d="M19 28Q32 19 41 26L53 25L48 55H24Z" fill="#47bff3"/>',
 cloud:Array.from({length:14},(_,i)=>'<circle cx="'+(8+i*13%57)+'" cy="'+(8+i*i*17%53)+'" r="2.5" fill="#568bcb"/>').join('')
};
export function diagram(key){
 const plant='<path d="M36 23Q12 25 15 7Q31 6 36 23Q37 6 58 6Q56 24 36 23" fill="#63b453"/><path d="M4 24H68" stroke="#9a6937" stroke-width="2"/>';
 return '<svg aria-hidden="true" width="59" height="55" viewBox="0 0 72 68">'+(['taproot','fibrous'].includes(key)?plant:'')+art[key]+'</svg>';
}
