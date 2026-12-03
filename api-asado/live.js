import {missionState} from './riddle.js';
const modes=['dashboard','agenda','spin','partner','quiz','treasure','awards','uptime','announcement','photos','meter'];
const initial=()=>({revision:0,mode:'dashboard',current:'Bienvenida',next:'Por anunciar',message:'',updated:null});
export function registerLive({router,s,guard,save,people,now=Date.now}){
 const control=()=>s.live??initial();
 const view=()=>({control:control(),serverTime:now(),metrics:{uptimeVersion:missionState(s).version,roster:people.length,enrolled:s.joined.length,pairs:s.results.length,pairTotal:people.length/2,draws:s.draws.length,uptime:Object.values(missionState(s).missions[missionState(s).version].players).filter(p=>p.done>=12).length,quizPlayers:Object.keys(s.quiz?.players??{}).length,treasures:Object.values(s.hunt?.players??{}).filter(p=>p.done===5).length,awardsVoters:Object.keys(s.awards?.ballots??{}).length},activity:{spin:!!s.spin,partner:!!s.pair,uptime:!!s.riddle?.active,quiz:s.quiz?.phase==='question'&&now()>=s.quiz.end?'review':s.quiz?.phase??'idle',treasure:!!s.hunt?.active,awards:s.awards?.phase??'draft'}});
 router.get('/api/live-state',(q,r)=>r.json(view()));
 router.get('/api/live-admin',guard,(q,r)=>r.json(view()));
 router.post('/api/live-admin',guard,async(q,r)=>{
  const {revision,mode,current,next,message}=q.body;
  if(revision!==control().revision)return r.status(409).json({error:'La pantalla cambió. Actualiza antes de publicar.'});
  if(!modes.includes(mode)||![current,next,message].every(x=>typeof x==='string')||!current.trim()||current.length>100||next.length>100||message.length>300||(mode==='announcement'&&!message.trim()))return r.status(400).json({error:'Configuración inválida'});
  s.live={revision:revision+1,mode,current:current.trim(),next:next.trim(),message:message.trim(),updated:new Date(now()).toISOString()};await save();r.json(view());
 });
}
