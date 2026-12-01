import {randomInt} from 'node:crypto';
export const categories=[['espiritu','🏆 Espíritu Infra','Compromiso y energía que inspiran al equipo.'],['bombero','🚒 Bombero del año','Siempre presente cuando hay un incidente.'],['ninja','🥷 Ninja de infraestructura','Resuelve desafíos complejos con habilidad.'],['innovacion','💡 Innovación del año','Ideas que transforman nuestra forma de trabajar.'],['companero','🤝 Mejor compañero','Colaboración y apoyo incondicional.'],['guardian','🛡️ Guardián del Uptime','Protege la continuidad de nuestros servicios.'],['leyenda','👑 Leyenda de Infraestructura','Una trayectoria que deja huella.']];
export function registerAwards({router,s,auth,guard,save,person,people}){
 const a=s.awards??={phase:'draft',nominees:{},ballots:{},results:{}};
 const ceremony=()=>a.ceremony??={step:0,started:false};
 const schedule=()=>categories.flatMap(([id,title])=>(a.results[id]||[]).slice().reverse().map(w=>({category:id,title,...w})));
 const ceremonyView=()=>{const c=ceremony(),list=schedule(),step=Math.min(c.step,list.length);return {started:c.started,step,total:list.length,current:c.started&&step?list[step-1]:null,finished:c.started&&step===list.length};};
 const view=()=>({phase:a.phase,categories:categories.map(([id,title,description])=>({id,title,description,nominees:(a.nominees[id]||[]).map(id=>({id,name:person(id)?.name||id})),results:a.phase==='published'?(a.results[id]||[]):[]}))});
 const fail=(r,error,status=400)=>r.status(status).json({error});
 const voter=(q,r,n)=>auth(q,r,()=>{if(!person(q.id)||!s.joined.includes(q.id))return fail(r,'Debes enrolarte',403);return n()});
 router.get('/api/awards-ceremony',(q,r)=>r.json(ceremonyView()));
 router.get('/api/awards-state',(q,r)=>r.json(view()));
 router.get('/api/awards-me',voter,(q,r)=>r.json({votes:a.ballots[q.id]||{}}));
 router.post('/api/awards-vote',voter,async(q,r)=>{if(a.phase!=='open')return fail(r,'Votación cerrada',409);const {category,candidate}=q.body;if(!categories.some(c=>c[0]===category)||!(a.nominees[category]||[]).includes(candidate))return fail(r,'Nominación inválida');if(a.ballots[q.id]?.[category])return fail(r,'Ya votaste en esta categoría',409);(a.ballots[q.id]??={})[category]=candidate;await save();r.json({ok:true});});
 router.get('/api/awards-admin',guard,(q,r)=>r.json({...view(),ceremony:ceremonyView(),people:people.map(p=>({id:p.id,name:p.name})),participation:Object.fromEntries(categories.map(([id])=>[id,Object.values(a.ballots).filter(b=>b[id]).length])),results:a.phase==='closed'||a.phase==='published'?a.results:{}}));
 router.post('/api/awards-admin',guard,async(q,r)=>{const {action,category,nominees}=q.body;
 if(action==='nominate'){if(a.phase!=='draft')return fail(r,'Nominaciones bloqueadas',409);if(!categories.some(c=>c[0]===category)||!Array.isArray(nominees)||nominees.length!==5||new Set(nominees).size!==5||nominees.some(id=>typeof id!=='string'||!person(id)))return fail(r,'Selecciona cinco personas distintas de la nómina');a.nominees[category]=nominees.slice();}
 else if(action==='open'){if(a.phase!=='draft'||categories.some(([id])=>a.nominees[id]?.length!==5||a.nominees[id].some(x=>!person(x))))return fail(r,'Completa cinco nominados en cada categoría',409);a.phase='open';}
 else if(action==='close'){if(a.phase!=='open')return fail(r,'La votación no está abierta',409);a.phase='closed';for(const [id] of categories){const list=a.nominees[id].map(candidate=>({id:candidate,name:person(candidate)?.name||candidate,votes:Object.values(a.ballots).filter(b=>b[id]===candidate).length}));for(let i=list.length-1;i>0;i--){const j=randomInt(i+1);[list[i],list[j]]=[list[j],list[i]];}list.sort((x,y)=>y.votes-x.votes);a.results[id]=list.filter(x=>x.votes>0).slice(0,3).map((x,i)=>({...x,rank:i+1,tie:list.some(y=>y.id!==x.id&&y.votes===x.votes)}));}}
 else if(action==='ceremony-start'){if(a.phase!=='closed'||ceremony().started)return fail(r,'Ceremonia no disponible o ya iniciada',409);a.ceremony={started:true,step:0};}
 else if(action==='ceremony-next'){const c=ceremony();if(a.phase!=='closed'||!c.started||c.step>=schedule().length||q.body.expectedStep!==c.step)return fail(r,'Estado de ceremonia cambió; actualiza',409);c.step++;}
 else if(action==='publish'){if(a.phase!=='closed'||!ceremonyView().finished)return fail(r,'Completa la ceremonia antes de publicar',409);a.phase='published';}
 else return fail(r,'Acción inválida');await save();r.json({ok:true,phase:a.phase});});
}
