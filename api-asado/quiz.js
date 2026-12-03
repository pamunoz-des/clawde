import crypto from 'node:crypto';
export const questions=[
 ['MetLife','¿A qué grupo pertenece ProVida AFP?',['Zurich','MetLife','Microsoft','Los Vengadores'],1],
 ['ProVida','¿Qué significa AFP?',['Administradora de Fondos de Pensiones','Asociación Federal de Pagos','Archivo de Fondos Públicos','Ahora Falta Parrilla'],0],
 ['Seguros','¿Cómo se llama el documento que establece las condiciones de un seguro?',['Factura','Pasaporte','Póliza','Ticket de soporte'],2],
 ['AFP','¿Cuál es el propósito principal del ahorro previsional?',['Comprar un servidor','Pagar el asado','Financiar vacaciones','Financiar la pensión'],3],
 ['Infraestructura','¿Qué significa RTO?',['Real Time Operation','Recovery Time Objective','Restart The Oracle','Return To Office'],1],
 ['Chile','¿Cuál es el baile nacional de Chile?',['Cueca','Tango','Samba','Macarena'],0],
 ['Informática','¿Qué número indica normalmente el error HTTP de servicio no disponible?',['200','404','503','007'],2],
 ['Infraestructura','¿Qué disponibilidad representa el famoso "cinco nueves"?',['95%','99%','99,9%','99,999%'],3],
 ['Chile','En Chile, ¿qué significa estar al tiro?',['Estar en la fila','Hacer algo de inmediato','Estar de vacaciones','Estar sin Wi-Fi'],1],
 ['Humor Infra','¿Cuál de estos NO es un componente de un computador?',['Memoria RAM','Procesador','Una empanada de pino','Disco SSD'],2]
];
const duration=20000;
function validateBank(bank){
 if(!Array.isArray(bank)||bank.length!==10)throw Error('Se requieren exactamente diez preguntas');
 const clean=(v,max)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw Error('Texto vacío o demasiado largo');return v.trim()};
 return bank.map(row=>{if(!Array.isArray(row)||row.length!==4||!Array.isArray(row[2])||row[2].length!==4||!Number.isInteger(row[3])||row[3]<0||row[3]>3)throw Error('Cada pregunta requiere cuatro alternativas y una respuesta correcta');const opts=row[2].map(v=>clean(v,160));if(new Set(opts.map(v=>v.normalize('NFC').toLocaleLowerCase('es'))).size!==4)throw Error('Alternativas duplicadas');return [clean(row[0],60),clean(row[1],300),opts,row[3]]});
}
const fresh=()=>({id:crypto.randomUUID(),phase:'idle',index:-1,start:0,end:0,players:{}});
export function registerQuiz({router,s,auth,guard,save,person,backup,now=Date.now}){
 const g=s.quiz??{...fresh(),id:"idle"};
 const config=s.quizBank??{revision:0,questions};
 const bank=g.bank??(g.phase==='idle'?config.questions:questions);
 const persist=async()=>{s.quiz=g;await save()};
 const phase=()=>g.phase==='question'&&now()>=g.end?'review':g.phase;
 const rank=()=>Object.entries(g.players).map(([id,p])=>{const a=Object.values(p.answers).filter(a=>a.correct);return {id,name:person(id)?.name||id,correct:a.length,ms:a.reduce((n,x)=>n+x.ms,0),points:a.reduce((n,x)=>n+x.points,0)}}).sort((a,b)=>b.correct-a.correct||a.ms-b.ms||a.id.localeCompare(b.id)).map((p,i)=>({...p,rank:i+1}));
 function view(id,admin=false){const ph=phase(),q=bank[g.index],p=g.players[id];return {id:g.id,phase:ph,index:g.index,total:bank.length,serverTime:now(),start:g.start,end:g.end,players:Object.keys(g.players).length,answered:Object.values(g.players).filter(p=>Object.hasOwn(p.answers,g.index)).length,joined:!!p,question:q&&now()>=g.start&&['question','review'].includes(ph)?{category:q[0],text:q[1],options:q[2],...(ph==='review'?{correct:q[3]}:{})}:null,answer:p?.answers[g.index]?{choice:p.answers[g.index].choice,...(ph!=='question'?p.answers[g.index]:{})}:null,ranking:['review','finished'].includes(ph)?rank():[],...(admin?{canStart:Object.keys(g.players).length>0}:{} )}}
 router.get('/api/quiz-state',(q,r)=>r.json(view()));
 router.get('/api/quiz-me',auth,(q,r)=>r.json(view(q.id)));
 router.post('/api/quiz-join',auth,async(q,r)=>{if(q.body.id!==g.id||g.phase!=='lobby'||!person(q.id)||!s.joined.includes(q.id))return r.status(409).json({error:'Sala cerrada o sesión inválida'});g.players[q.id]??={answers:{}};await persist();r.json(view(q.id))});
 router.post('/api/quiz-answer',auth,async(q,r)=>{const p=g.players[q.id],{id,index,choice}=q.body,t=now();if(id!==g.id||index!==g.index||!p||g.phase!=='question'||t<g.start||t>=g.end)return r.status(409).json({error:'Pregunta cerrada o sesión inválida'});if(!Number.isInteger(choice)||choice<0||choice>3)return r.status(400).json({error:'Alternativa inválida'});if(Object.hasOwn(p.answers,index))return r.status(409).json({error:'Ya respondiste'});const ms=t-g.start,correct=choice===bank[index][3];p.answers[index]={choice,correct,ms,points:correct?500+Math.floor(500*(duration-ms)/duration):0};await persist();r.json(view(q.id))});
 const editorView=()=>({revision:config.revision,questions:config.questions,editable:g.phase==='idle',phase:phase()});
 router.get('/api/quiz-bank',guard,(q,r)=>r.json(editorView()));
 router.post('/api/quiz-bank',guard,async(q,r)=>{
  if(g.phase!=='idle')return r.status(409).json({error:'Reinicia el quiz antes de editar las preguntas'});
  if(q.body.revision!==config.revision)return r.status(409).json({error:'Banco modificado. Recarga el editor'});
  let next;try{next=validateBank(q.body.questions)}catch(e){return r.status(400).json({error:e.message})}
  await backup({type:'quiz-bank',...config});s.quizBank={revision:config.revision+1,questions:next};await save();return r.json({...s.quizBank,editable:true,phase:'idle'});
 });
 router.get('/api/quiz-admin',guard,(q,r)=>r.json(view(null,true)));
 router.post('/api/quiz-admin',guard,async(q,r)=>{const {action,id,index,confirm}=q.body;if(id!==g.id&&!(g.phase==='idle'&&action==='lobby'))return r.status(409).json({error:'Estado cambiado. Actualiza.'});if(action==='lobby'&&g.phase==='idle'){g.id=crypto.randomUUID();g.bank=structuredClone(config.questions);g.phase='lobby'}else if(action==='next'&&index===g.index&&(g.phase==='lobby'&&Object.keys(g.players).length||phase()==='review')){if(g.index===bank.length-1){g.phase='finished'}else{g.index++;g.phase='question';g.start=now()+3000;g.end=g.start+duration}}else if(action==='reset'&&confirm==='RESET-QUIZ'&&phase()!=='question'){const name=await backup(g);delete g.bank;Object.assign(g,fresh());await persist();return r.json({...view(null,true),backup:name})}else return r.status(409).json({error:'Acción no permitida en este estado'});await persist();r.json(view(null,true))});
}
