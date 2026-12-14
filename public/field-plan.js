// A journal has no power to change graded progress. Promotion requires an
// unaided check on a scheduled visit, not repeated page flips or fast taps.
export const stages = ['Guided','Recall','Apply','Mixed review'];
export function stageFor(row, mastery=0) {
  if(Number.isInteger(row?.level))return Math.max(0,Math.min(3,row.level));
  return mastery>=.85 ? 2 : mastery>=.6 ? 1 : 0;
}
export function review(previous, understood, now = Date.now()) {
  const step = understood ? Math.min(4, (previous?.step || 0) + 1) : 0;
  return { step, due: now + [10,1440,4320,10080,30240][step] * 60000 };
}
export function record(row, mastery, result, now=Date.now()) {
  const level=stageFor(row,mastery);
  const passed=result.correct && result.explained && !result.hint;
  const ready=!row || row.due<=now;
  const next=passed && !ready ? {step:row.step,due:row.due} : review(row,passed,now);
  return {...next,level:Math.max(0,Math.min(3,level+(passed?Number(ready):-1))),
    checks:(row?.checks||0)+1, last:now, missed:!result.correct, supported:!!result.hint};
}
export function plan(ideas, mastery, history, now = Date.now()) {
  const byId=new Map(ideas.map(k=>[k.id,k]));
  const rank = k => {
    const row=history[k.id], m=mastery[k.id];
    if(row?.due<=now)return [0,row.due];
    if(row)return [3,row.due];
    if(m!=null && m<.6)return [1,m];
    return [2,m??0];
  };
  const ordered=[...ideas].sort((a,b)=>{
    const x=rank(a),y=rank(b);
    return x[0]-y[0] || x[1]-y[1];
  });
  const first=ordered[0];
  if(!first)return {};
  // Stay inside the caller's unlocked set. Do not interrupt an early review.
  const need=(first.pre||[]).map(id=>byId.get(id)).find(k=>k &&
    (history[k.id] ? history[k.id].missed && history[k.id].due<=now : (mastery[k.id]??0)<.5));
  if(need && rank(first)[0]<3)return {top:need,reason:'Before '+first.name};
  return {top:first,reason:['Ready to revisit','Try another example','New investigation','Free practice'][rank(first)[0]]};
}

// Rotate mapped quiz variants after the first check. Never infer an answer
// from its screen position. Each answer is graded against its own item.
export function probe(k,lesson,row,level) {
  const pool=[k.quick,...k.items.filter(i=>/^q\d+$/.test(i)).map(i=>lesson.quiz?.[+i.slice(1)])
    .filter(q=>q?.t==='mcq' && q.o.every(x=>typeof x==='string') && q.why)];
  return pool[(row?.checks??(level>0?1:0))%pool.length];
}
