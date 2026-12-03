export function registerMeter({router,s,auth,guard,save,person}){
 const state=()=>s.meter??{active:false,revision:0,words:{}};
 const view=()=>{const m=state(), counts=new Map();for(const w of Object.values(m.words))counts.set(w,(counts.get(w)||0)+1);return {active:m.active,revision:m.revision,total:Object.keys(m.words).length,words:[...counts].map(([word,count])=>({word,count})).sort((a,b)=>b.count-a.count||a.word.localeCompare(b.word,'es'))}};
 router.get('/api/meter-state',(q,r)=>r.json(view()));
 router.get('/api/meter-me',auth,(q,r)=>r.json({...view(),mine:state().words[q.id]??null}));
 router.post('/api/meter-vote',auth,async(q,r)=>{const m=state();if(!person(q.id)||!s.joined.includes(q.id))return r.status(403).json({error:'Debes enrolarte'});if(!m.active||q.body.revision!==m.revision)return r.status(409).json({error:'Actividad cerrada o modificada. Actualiza.'});if(Object.hasOwn(m.words,q.id))return r.status(409).json({error:'Ya participaste'});const w=typeof q.body.word==='string'?q.body.word.trim().normalize('NFC').toLocaleLowerCase('es'):'';if(!/^[\p{L}\p{M}]{1,28}$/u.test(w))return r.status(400).json({error:'Escribe una palabra de hasta 28 letras'});m.words[q.id]=w;s.meter=m;await save();return r.json({...view(),mine:w})});
 router.get('/api/meter-admin',guard,(q,r)=>r.json(view()));
 router.post('/api/meter-admin',guard,async(q,r)=>{const m=state(),{action,revision,confirm}=q.body;if(revision!==m.revision)return r.status(409).json({error:'Actualiza el estado'});if(action==='open')m.active=true;else if(action==='close')m.active=false;else if(action==='reset'&&!m.active&&confirm==='RESET-METER')m.words={};else return r.status(400).json({error:'Acción inválida o actividad abierta'});m.revision++;s.meter=m;await save();return r.json(view())});
}
