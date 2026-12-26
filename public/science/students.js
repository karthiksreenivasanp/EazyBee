// The original guest key remains the first student's key across upgrades.
export const avatars=['Pip','Zuri','Rafi','Noor','Kavi','Tara'];
export const rosterKey='eb.science.students.v1';
export const studentKey=id=>id==='guest'?'eb.science.guest.v1':'eb.science.student.v1.'+id;
const fallback=()=>({active:'guest',people:[{id:'guest',name:'Explorer',avatar:avatars[0]}],revision:0});
const clean=name=>typeof name==='string'?Array.from(name.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,18).join(''):'';
export function roster(raw){
  try {
    const value=JSON.parse(raw);
    if(!Array.isArray(value?.people))return fallback();
    const seen=new Set();
    const people=[];
    for(const {id,avatar,name} of value.people){
      if(typeof id!=='string'||!(/^(guest|kid-[a-z0-9-]+)$/.test(id))||seen.has(id)||!clean(name))continue;
      people.push({id,name:clean(name),avatar:avatars.includes(avatar)?avatar:avatars[0]});
      seen.add(id);
    }
    if(!seen.has('guest'))return fallback();
    return {people,active:seen.has(value.active)?value.active:'guest',revision:Number.isSafeInteger(value.revision)?value.revision:0};
  }catch{return fallback();}
}
export function changeStudent(previous,id,name,avatar){
  const people=previous.people.slice();
  const index=people.findIndex(row=>row.id===id);
  if(index<0)id='kid-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
  const row={id,avatar:avatars.includes(avatar)?avatar:avatars[0],name:clean(name)||'Explorer'};
  people[index<0?people.length:index]=row;
  return {...previous,people,active:id};
}
