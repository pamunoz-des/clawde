import {registerVisibility} from './visibility.js';
import {registerMeter} from './meter.js';
import {registerPhotos} from './photos.js';
import {registerLive} from './live.js';
import {registerPassport} from './passport.js';
import {registerHunt} from './hunt.js';
import {registerQuiz} from './quiz.js';
import {registerAwards} from './awards.js';
import {registerRiddle,missionState} from './riddle.js';
import {app} from '@azure/functions';
import {BlobServiceClient} from '@azure/storage-blob';
import push from 'web-push';
import QRCode from 'qrcode';
import crypto from 'node:crypto';
const fresh=()=>({sessions:{},joined:[],subscriptions:{},subscriptionOwners:{},pair:false,spin:false,results:[],draws:[],notices:[],pushHistory:[]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function pairGroup(people,id){
 const map=new Map(people.map(p=>[p.id,p]));const ids=[];let next=id;
 while(ids.length<3){const p=map.get(next);if(!p||p.pairDisabled===true||!p.pair||ids.includes(next))return [];ids.push(next);next=p.pair;if(next===id)return ids.length>=2?ids.sort():[];}
 return [];
}
async function loadRoster(){
 const config=process.env.ASADO_PARTICIPANTS_B64||'W10=';
 if(config!=='BLOB:participants.json')return JSON.parse(Buffer.from(config,'base64').toString('utf8'));
 const blob=BlobServiceClient.fromConnectionString(process.env.ASADO_STORAGE_CONNECTION_STRING).getContainerClient('asado-private').getBlockBlobClient('participants.json');
 const people=JSON.parse((await blob.downloadToBuffer()).toString('utf8').replace(/^\uFEFF/,''));
 if(!Array.isArray(people)||!people.length)throw Error('Invalid roster');
 for(const key of ['id','name','code','gameCode'])if(people.some(p=>typeof p?.[key]!=='string'||!p[key].trim())||new Set(people.map(p=>p[key])).size!==people.length)throw Error('Invalid roster field');
 const byId=new Map(people.map(p=>[p.id,p]));
 // roster716: reciprocal pairs or a closed three-member cycle.
 for(const p of people){
  if(p.pairDisabled===true){if(p.pair!==null)throw Error('Invalid disabled pairing');continue;}
  if(p.pair===null)continue;
  const group=pairGroup(people,p.id);
  if(!group.length)throw Error('Invalid roster pairing');
 }
 return people;
}
async function dispatch(req,context){
 const admin=process.env.ADMIN_KEY||'';
 if(admin.length<16)throw Error('Missing ADMIN_KEY');
 const people=await loadRoster();
 const ready=!!(process.env.VAPID_PUBLIC&&process.env.VAPID_PRIVATE&&process.env.VAPID_SUBJECT);
 if(ready)push.setVapidDetails(process.env.VAPID_SUBJECT,process.env.VAPID_PUBLIC,process.env.VAPID_PRIVATE);
 const blob=BlobServiceClient.fromConnectionString(process.env.ASADO_STORAGE_CONNECTION_STRING).getContainerClient('asado-private').getBlockBlobClient('state.json');
 const seed=JSON.stringify(fresh());
 try{await blob.upload(seed,Buffer.byteLength(seed),{conditions:{ifNoneMatch:'*'}})}catch(e){if(![409,412].includes(e.statusCode))throw e;}
 let lease,renew;
 if(req.method==='POST'){
  lease=blob.getBlobLeaseClient();
  for(let attempt=0;;attempt++) {try{await lease.acquireLease(60);break}catch(e){if(e.statusCode!==409||attempt>=19)return {status:503,jsonBody:{error:'Sistema ocupado. Reintenta en unos segundos.'}};await sleep(250);}}
  renew=setInterval(()=>lease.renewLease().catch(()=>{}),20000);
 }
 try{
 const s=JSON.parse((await blob.downloadToBuffer()).toString('utf8'));
 // Exclude departed participants from active sessions, enrolment and push.
 const validIds=new Set(people.map(p=>p.id));
 s.joined=s.joined.filter(id=>validIds.has(id));
 for(const [token,id] of Object.entries(s.sessions))if(!validIds.has(id))delete s.sessions[token];
 for(const [key,id] of Object.entries(s.subscriptionOwners||{}))if(!validIds.has(id)){delete s.subscriptionOwners[key];delete s.subscriptions[key];}
 async function save(){const data=JSON.stringify(s);await blob.upload(data,Buffer.byteLength(data),{conditions:{leaseId:lease.leaseId},blobHTTPHeaders:{blobContentType:'application/json'}});}
 const routes=new Map();const router={get:(p,...h)=>routes.set('GET '+p,h),post:(p,...h)=>routes.set('POST '+p,h)};
const person=id=>people.find(p=>p.id===id);const auth=(q,r,n)=>{const token=q.headers['x-asado-token']||q.headers.authorization?.replace(/^Bearer /,'');q.id=token&&Object.hasOwn(s.sessions,token)?s.sessions[token]:null;if(!q.id)return r.status(401).json({error:'Debes enrolarte'});n()};const guard=(q,r,n)=>{const k=q.headers['x-admin-key']||'';if(Buffer.byteLength(k)!==Buffer.byteLength(admin)||!crypto.timingSafeEqual(Buffer.from(k),Buffer.from(admin)))return r.status(403).json({error:'Acceso denegado'});n()};
s.pushHistory??=[];s.subscriptionOwners??={};
async function broadcast(title,body,target=null){let sent=0,failed=0;const entries=Object.entries(s.subscriptions).filter(([key])=>!target||s.subscriptionOwners[key]===target);if(!ready)return {sent,failed,configured:false,total:entries.length};await Promise.all(entries.map(async ([key,sub])=>{try{await push.sendNotification(sub,JSON.stringify({title,body}),{timeout:8000,TTL:300});sent++}catch(e){failed++;if([404,410].includes(e.statusCode)){delete s.subscriptions[key];delete s.subscriptionOwners[key]}}}));await save();return {sent,failed,configured:true,total:entries.length}}
router.get('/api/spin-state',(q,r)=>{const eligible=s.joined.filter(id=>!s.draws.some(d=>d.id===id&&!d.special)).map(id=>person(id)?.name||'Participante');const draws=s.draws.filter(d=>Array.isArray(d.pool)&&Number.isInteger(d.winnerIndex)).map(d=>({time:d.time,name:d.name,pool:d.pool,winnerIndex:d.winnerIndex}));r.json({active:s.spin,eligible,draws:draws.slice(-30),lastWinner:s.draws.at(-1)?.name||null});});
router.get('/api/state',(q,r)=>r.json({pair:s.pair,spin:s.spin,notices:s.notices.slice(0,100),winner:s.draws.at(-1)?.name||null,vapid:ready?process.env.VAPID_PUBLIC:null}));router.post('/api/join',async(q,r)=>{const p=people.find(p=>p.code===q.body.code);if(!p)return r.status(400).json({error:'QR no reconocido'});const token=crypto.randomBytes(32).toString('hex');s.sessions[token]=p.id;if(!s.joined.includes(p.id))s.joined.push(p.id);await save();r.json({token,name:p.name,id:p.id,gameCode:p.gameCode,gameQr:await QRCode.toDataURL(p.gameCode)})});const pairPublic=x=>({names:x.names,rank:x.rank,time:x.time});
const groupOf=id=>pairGroup(people,id);
const pairTotal=()=>new Set(people.map(p=>groupOf(p.id).join(',')).filter(Boolean)).size;
router.get('/api/pair-state',(q,r)=>r.json({active:!!s.pair,total:pairTotal(),found:s.results.length,winners:s.results.slice(0,3).map(pairPublic)}));
router.get('/api/pair-me',auth,(q,r)=>{const result=s.results.find(x=>x.ids.includes(q.id));r.json({result:result?pairPublic(result):null});});
router.post('/api/match',auth,async(q,r)=>{
 if(!s.pair)return r.status(409).json({error:'Actividad cerrada'});
 const p=person(q.id),other=people.find(p=>p.gameCode===q.body.code),ids=groupOf(q.id);
 if(!ids.length)return r.json({matched:false,message:'No habilitado para esta actividad. Consulta con coordinacion.'});
 if(!other||other.id===q.id||!ids.includes(other.id)||!ids.every(id=>s.joined.includes(id)))return r.json({matched:false,message:'Todavía no es tu compañero secreto (todos deben estar enrolados).'});
 let result=s.results.find(x=>x.ids.slice().sort().join()===ids.join());const created=!result;
 if(!result&&s.results.some(x=>x.ids.some(id=>ids.includes(id))))return r.status(409).json({error:'Grupo con resultado anterior. Consulta con coordinacion.'});
 if(!result&&ids.length===3){s.pairScans??={};const key=ids.join(',');const seen=s.pairScans[key]??=[];for(const id of [q.id,other.id])if(!seen.includes(id))seen.push(id);await save();if(seen.length<3)return r.json({matched:false,message:'¡Integrante encontrado! Falta encontrar al tercer compañero ('+seen.length+'/3).'});}
 if(created){result={ids,names:ids.map(id=>person(id).name),rank:s.results.length+1,time:new Date().toISOString()};s.results.push(result);await save();
 for(const id of ids){try{const entry={title:'¡Grupo secreto encontrado!',body:'Encontraste a '+ids.filter(x=>x!==id).map(x=>person(x).name).join(' y ')+' · Posición '+result.rank+(result.rank<=3?' · Premio':''),target:person(id).name,time:result.time};entry.push=await broadcast(entry.title,entry.body,id);s.pushHistory.unshift(entry);await save();}catch(e){context.error('Pair push failed',e.code||e.name);}}
 }
 r.json({matched:true,created,result:pairPublic(result),message:`¡Encontraste tu grupo secreto! Posición ${result.rank}${result.rank<=3?' · Premio':''}`});
});
router.post('/api/pair-reset',guard,async(q,r)=>{
 if(q.body.confirm==='PREVIEW')return r.json({ok:true,active:!!s.pair,found:s.results.length,total:pairTotal()});
 if(q.body.confirm!=='RESET-PAIR')return r.status(400).json({error:'Confirmación requerida'});
 if(s.pair)return r.status(409).json({error:'Cierra el compañero secreto antes de reiniciar'});
 const backupName='backups/pair-reset-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomBytes(8).toString('hex')+'.json';
 const backup=BlobServiceClient.fromConnectionString(process.env.ASADO_STORAGE_CONNECTION_STRING).getContainerClient('asado-private').getBlockBlobClient(backupName);
 const data=JSON.stringify({pair:s.pair,results:s.results,pairScans:s.pairScans||{}});await backup.upload(data,Buffer.byteLength(data),{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'application/json'}});
 const removed=s.results.length;s.results=[];s.pairScans={};await save();return r.json({ok:true,removed,backup:backupName});
});
router.post('/api/subscribe',auth,async(q,r)=>{if(!ready)return r.status(503).json({error:'Push aún no configurado'});const sub=q.body;if(!sub.endpoint||!sub.keys?.p256dh||!sub.keys?.auth)return r.status(400).json({error:'Suscripción inválida'});let u;try{u=new URL(sub.endpoint)}catch{return r.sendStatus(400)}if(u.protocol!=='https:'||!['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','wns.windows.com','notify.windows.com'].some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))return r.status(400).json({error:'Proveedor push no admitido'});const key=crypto.createHash('sha256').update(sub.endpoint).digest('hex');s.subscriptions[key]=sub;s.subscriptionOwners[key]=q.id;await save();r.json({ok:true})});router.get('/api/push-admin',guard,(q,r)=>r.json({configured:ready,enrolled:s.joined.length,subscriptions:Object.keys(s.subscriptions).length,people:s.joined.map(id=>({id,name:person(id)?.name||id,devices:Object.values(s.subscriptionOwners).filter(x=>x===id).length})),history:s.pushHistory.slice(0,100)}));
router.post('/api/push-admin',guard,async(q,r)=>{const {title,body,target}=q.body;if(typeof title!=='string'||!title.trim()||title.length>70||typeof body!=='string'||!body.trim()||body.length>240||typeof target!=='string'||(target!=='all'&&!s.joined.includes(target)))return r.status(400).json({error:'Completa título, mensaje y destinatario válidos'});if(!ready)return r.status(503).json({error:'Configura las claves VAPID antes de enviar'});const destination=target==='all'?null:target;const total=Object.keys(s.subscriptions).filter(k=>!destination||s.subscriptionOwners[k]===destination).length;if(!total)return r.status(409).json({error:'No hay dispositivos suscritos para este destinatario'});const entry={title:title.trim(),body:body.trim(),target:destination?person(destination).name:'Todos',time:new Date().toISOString(),pending:true};s.pushHistory.unshift(entry);await save();try{entry.push=await broadcast(entry.title,entry.body,destination);entry.pending=false;if(!destination)s.notices.unshift({body:entry.title+' — '+entry.body,time:entry.time});await save();r.json(entry)}catch(e){entry.pending=false;entry.error='Resultado de envío indeterminado';await save();r.status(500).json({error:entry.error})}});
router.post('/api/admin',guard,async(q,r)=>{const {action,message}=q.body;let notice;if(action==='pair-on'||action==='pair-off'){s.pair=action.endsWith('on');notice=s.pair?'¡El desafío Encuentra a tu compañero secreto ya está activo!':'Desafío del compañero secreto cerrado.'}else if(action==='spin-on'||action==='spin-off'){s.spin=action.endsWith('on');notice=s.spin?'¡Spin & Win está activo!':'Ruleta cerrada.'}else if(action==='recognize-katherine'){if(!s.spin)return r.status(409).json({error:'Activa la ruleta primero'});if(s.katherineRecognition||s.draws.some(d=>d.special==='katherine'))return r.status(409).json({error:'Reconocimiento ya entregado'});if(s.draws.length&&Date.now()-Date.parse(s.draws.at(-1).time)<17000)return r.status(409).json({error:'Espera a que termine la celebracion'});const p=person('INFRA035');if(!p||!s.joined.includes(p.id))return r.status(409).json({error:'Katherine no esta enrolada'});const name=p.name+' — Reconocimiento especial';s.draws.push({id:p.id,name,time:new Date().toISOString(),pool:[name],winnerIndex:0,special:'katherine'});s.katherineRecognition=true;notice='¡Reconocimiento especial (no aleatorio) a '+p.name+' por organizar el evento!';}else if(action==='draw'){if(!s.spin)return r.status(409).json({error:'Activa la ruleta primero'});if(s.draws.length&&Date.now()-Date.parse(s.draws.at(-1).time)<17000)return r.status(409).json({error:'Espera a que termine el giro y la celebracion'});const pool=s.joined.filter(id=>person(id)&&!s.draws.some(d=>d.id===id&&!d.special));if(!pool.length)return r.status(409).json({error:'No hay participantes elegibles'});const winnerIndex=crypto.randomInt(pool.length);const p=person(pool[winnerIndex]);s.draws.push({id:p.id,name:p.name,time:new Date().toISOString(),pool:pool.map(id=>person(id)?.name||'Participante'),winnerIndex});notice='¡Ganador de la ruleta: '+p.name+'!'}else if(action==='announce'&&typeof message==='string'&&message.trim()&&message.length<=240)notice=message.trim();else if(action==='stats')return r.json({enrolled:s.joined.length,subscriptions:Object.keys(s.subscriptions).length,pairs:s.results,draws:s.draws});else return r.status(400).json({error:'Acción inválida'});s.notices.unshift({body:notice,time:new Date().toISOString()});await save();r.json({notice,push:await broadcast('Asado Infra',notice)})});
 router.post('/api/event-reset',guard,async(q,r)=>{
  const testIds=new Set(['P01','P02','P03','P04']);
  if(people.length!==4||new Set(people.map(p=>p.id)).size!==4||people.some(p=>!testIds.has(p.id)))return r.status(409).json({error:'Solo permitido con nomina de prueba'});
  const ids=[...s.joined,...Object.values(s.sessions),...Object.values(s.subscriptionOwners),...Object.values(missionState(s).missions).flatMap(m=>Object.keys(m.players)),...s.draws.map(d=>d.id),...s.results.flatMap(x=>x.ids)];
  if(ids.some(id=>!testIds.has(id)))return r.status(409).json({error:'Se detectaron registros ajenos a las pruebas'});
  const counts={enrolled:s.joined.length,sessions:Object.keys(s.sessions).length,subscriptions:Object.keys(s.subscriptions).length,pushHistory:s.pushHistory.length,notices:s.notices.length,draws:s.draws.length,pairs:s.results.length,riddle:Object.values(missionState(s).missions).flatMap(m=>Object.keys(m.players)).length};
  if(q.body.confirm==='PREVIEW')return r.json({ok:true,preview:true,counts});
  if(q.body.confirm!=='RESET-TEST-EVENT')return r.status(400).json({error:'Confirmacion requerida'});
  const backupName='backups/pre-production-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomBytes(8).toString('hex')+'.json';
  const backup=BlobServiceClient.fromConnectionString(process.env.ASADO_STORAGE_CONNECTION_STRING).getContainerClient('asado-private').getBlockBlobClient(backupName);
  const data=JSON.stringify(s);await backup.upload(data,Buffer.byteLength(data),{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'application/json'}});
  Object.assign(s,fresh(),{riddle:{active:false,players:{}}});
  await save();return r.json({ok:true,backup:backupName,removed:counts,active:false});
 });
 router.get('/api/control-admin',guard,(q,r)=>r.json({roster:people.length,enrolled:s.joined.length,subscriptions:Object.keys(s.subscriptions).length,pair:{active:!!s.pair,results:s.results},spin:{active:!!s.spin,eligible:s.joined.filter(id=>person(id)&&!s.draws.some(d=>d.id===id&&!d.special)).length,draws:s.draws.map(d=>({id:d.id,name:d.name,time:d.time})),nextDrawAt:s.draws.length?Date.parse(s.draws.at(-1).time)+17000:0},riddle:{active:!!s.riddle?.active,players:Object.keys(missionState(s).missions[missionState(s).version].players).length,version:missionState(s).version},pushConfigured:ready}));
 router.post('/api/spin-reset',guard,async(q,r)=>{
  if(q.body.confirm==='PREVIEW')return r.json({ok:true,preview:true,draws:s.draws.length,active:!!s.spin,enrolled:s.joined.length});
  if(q.body.confirm!=='RESET-SPIN')return r.status(400).json({error:'Confirmacion requerida'});
  if(s.spin)return r.status(409).json({error:'Cierra la ruleta antes de reiniciar'});
  if(s.draws.length&&Date.now()-Date.parse(s.draws.at(-1).time)<17000)return r.status(409).json({error:'Espera a que termine la celebracion'});
  const backupName='backups/spin-reset-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomBytes(8).toString('hex')+'.json';
  const backup=BlobServiceClient.fromConnectionString(process.env.ASADO_STORAGE_CONNECTION_STRING).getContainerClient('asado-private').getBlockBlobClient(backupName);
  const data=JSON.stringify(s);await backup.upload(data,Buffer.byteLength(data),{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'application/json'}});
  const removed=s.draws.length;s.draws=[];s.spin=false;await save();return r.json({ok:true,removed,eligible:s.joined.filter(id=>person(id)).length,active:false,backup:backupName});
 });
 router.post('/api/push-reset',guard,async(q,r)=>{
  const counts={subscriptions:Object.keys(s.subscriptions||{}).length,owners:Object.keys(s.subscriptionOwners||{}).length,history:(s.pushHistory||[]).length,notices:(s.notices||[]).length};
  if(q.body.confirm==='PREVIEW')return r.json({ok:true,preview:true,counts});
  if(q.body.confirm!=='RESET-PUSH')return r.status(400).json({error:'Confirmacion requerida'});
  const backupName='backups/push-reset-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomBytes(8).toString('hex')+'.json';
  const backup=BlobServiceClient.fromConnectionString(process.env.ASADO_STORAGE_CONNECTION_STRING).getContainerClient('asado-private').getBlockBlobClient(backupName);
  const data=JSON.stringify({subscriptions:s.subscriptions||{},subscriptionOwners:s.subscriptionOwners||{},pushHistory:s.pushHistory||[],notices:s.notices||[]});
  await backup.upload(data,Buffer.byteLength(data),{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'application/json'}});
  s.subscriptions={};s.subscriptionOwners={};s.pushHistory=[];s.notices=[];
  await save();return r.json({ok:true,removed:counts,backup:backupName});
 });
 router.get('/api/roster-admin',guard,(q,r)=>r.json({source:process.env.ASADO_PARTICIPANTS_B64==='BLOB:participants.json'?'blob':'environment',total:people.length,people:people.map(p=>({id:p.id,name:p.name})),enrolled:s.joined.length}));
 registerRiddle({router,s,auth,guard,save,person});
 registerAwards({router,s,auth,guard,save,person,people});
 registerQuiz({router,s,auth,guard,save,person,backup:async quiz=>{
 const name='backups/quiz-reset-'+crypto.randomUUID()+'.json';
 const b=BlobServiceClient.fromConnectionString(process.env.ASADO_STORAGE_CONNECTION_STRING).getContainerClient('asado-private').getBlockBlobClient(name);
 const data=JSON.stringify(quiz);await b.upload(data,Buffer.byteLength(data),{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'application/json'}});return name;
 }});
 registerHunt({router,s,auth,guard,save,person,qr:url=>QRCode.toDataURL(url,{width:320,margin:4}),backup:async hunt=>{
 const name='backups/hunt-reset-'+crypto.randomUUID()+'.json';
 const b=BlobServiceClient.fromConnectionString(process.env.ASADO_STORAGE_CONNECTION_STRING).getContainerClient('asado-private').getBlockBlobClient(name);
 const data=JSON.stringify(hunt);await b.upload(data,Buffer.byteLength(data),{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'application/json'}});return name;
 }});
 registerPassport({router,s,auth,person});
 registerVisibility({router,s,guard,save});
 registerMeter({router,s,auth,guard,save,person});
 registerLive({router,s,guard,save,people});
 const photoBlob=id=>BlobServiceClient.fromConnectionString(process.env.ASADO_STORAGE_CONNECTION_STRING).getContainerClient('asado-private').getBlockBlobClient('photos/'+id+'.jpg');
 registerPhotos({router,s,auth,guard,save,person,putPhoto:async(id,bytes)=>photoBlob(id).upload(bytes,bytes.length,{conditions:{ifNoneMatch:'*'},blobHTTPHeaders:{blobContentType:'image/jpeg'}}),getPhoto:id=>photoBlob(id).downloadToBuffer()});
 const handlers=routes.get(req.method+' /api/'+req.params.action);if(!handlers)return {status:404,jsonBody:{error:'Ruta no encontrada'}};
 const headers=Object.fromEntries(req.headers.entries());let input={};if(req.method==='POST'){const raw=await req.text();if(Buffer.byteLength(raw)>(req.params.action==='photos-upload'?410000:20480))return {status:413,jsonBody:{error:'Solicitud demasiado grande'}};try{input=JSON.parse(raw)}catch{return {status:400,jsonBody:{error:'JSON inválido'}};}if(!input||typeof input!=='object'||Array.isArray(input))return {status:400,jsonBody:{error:'JSON inválido'}};}
 const q={headers,body:input};let result={status:200,headers:{'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8'}};
 const r={status(n){result.status=n;return this},json(v){result.jsonBody=v;return this},sendStatus(n){result.status=n;result.jsonBody={error:'Solicitud inválida'};return this}};
 async function next(i){if(i<handlers.length){let pending;await handlers[i](q,r,()=>{pending=next(i+1);return pending});if(pending)await pending;}}
 await next(0);return result;
 }finally{if(renew)clearInterval(renew);if(lease)await lease.releaseLease().catch(()=>{});}
}
app.http('asado',{methods:['GET','POST'],authLevel:'anonymous',route:'asado/{action}',handler:async(req,ctx)=>{try{return await dispatch(req,ctx)}catch(e){ctx.error('Asado request failed',e.code||e.name);return {status:500,jsonBody:{error:'Error interno del evento'},headers:{'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8'}};}}});
