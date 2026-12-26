export const teachers=[
 {id:'hexa',name:'Hexa',prefix:'',file:'',offset:0,speaker:'ritu_en_edtech',pitch:.1,pace:.92,
  style:'Friendly and curious',greeting:'Hi! I’m Prof. Hexa. What are you curious about today?'},
 {id:'flora',name:'Flora',prefix:'Flora',file:'flora-',offset:6,speaker:'aparna_en_edtech',pitch:.45,pace:.99,
  style:'Bright and encouraging',greeting:'Hi, I’m Professor Flora. Let’s find out how nature works!'},
 {id:'orbit',name:'Orbit',prefix:'Orbit',file:'orbit-',offset:12,speaker:'sunny_en_social',pitch:-.5,pace:.93,
  style:'Calm and thoughtful',greeting:'Hello, I’m Professor Orbit. Shall we solve a science puzzle together?'},
 {id:'mira',name:'Mira',prefix:'Mira',file:'mira-',offset:18,speaker:'sanchita_en_companion',pitch:-.3,pace:.97,
  style:'Warm experiment guide',greeting:'Hi! I’m Professor Mira. What do you think will happen in our experiment?'},
 {id:'jay',name:'Jay',prefix:'Jay',file:'jay-',offset:24,speaker:'shubh_enhi_ads',pitch:.15,pace:.92,
  style:'Playful problem solver',greeting:'Hey, I’m Professor Jay. Let’s spot the science in everyday things!'}
];
export const chooseTeacher=id=>teachers.find(t=>t.id===id)||teachers[0];
export let teacher=teachers[0];
export function selectTeacher(id){
  teacher=chooseTeacher(id);
  document.documentElement.dataset.teacher=teacher.id;
}
