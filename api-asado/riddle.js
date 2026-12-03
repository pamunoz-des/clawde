// Original puzzles; answers never sent to the browser.
export const levels=[
 ['El despertar de Uptime','No estoy apagado, pero tampoco estoy en producción. A veces la solución es pulsar el símbolo universal de encendido.','power','encender|power','Pulsa el botón de encendido.'],
 ['La micro perdida','En Santiago, una micro del recorrido 210 lleva tres pasajeros. Suben cuatro, bajan dos. ¿Qué número identifica el recorrido?','text','210','No necesitas contar pasajeros.'],
 ['El fantasma del servidor','El servidor insiste: lo esencial no siempre se renderiza. Busca mi palabra en el código fuente del archivo de pistas.','source','copihue','Abre el archivo de pistas y usa Ver código fuente.'],
 ['La clave del completo','Tomate, palta y mayonesa. Tres colores de una bandera, pero un clásico chileno. ¿Cómo se llama?','text','italiano|completo italiano','Piensa en Europa.'],
 ['El mensaje del Trauco','FKLORH — cada letra avanzó tres posiciones en el alfabeto latino de 26 letras.','text','chiloe','Cifrado César: retrocede tres.'],
 ['La terminal del Chupacabras','01000001 01010100 01000001 01000011 01000001 01001101 01000001','text','atacama','Cada bloque representa un carácter ASCII.'],
 ['El misterio del Caleuche','La niebla cubre el mensaje. Ilumina la imagen hasta recuperar el nombre de una embarcación legendaria.','image','caleuche','Aumenta el brillo del archivo.'],
 ['El último mensaje de Condorito','Un personaje acaba de escuchar una respuesta absurda y cae de espaldas. ¿Qué palabra de cuatro letras aparece junto a él?','text','plop','Es una onomatopeya clásica.'],
 ['La señal de Rapa Nui','Una baliza ficticia emite 2, 3, 5, 7, 11, 13, 17, ?. Completa la secuencia.','text','19','Solo tienen dos divisores positivos.'],
 ['El incidente de producción','CPU OK | RAM OK | DB OK | TCP 443 OK | NXDOMAIN | NAME RESOLUTION FAILED | HTTP 503. ¿Qué servicio investigar primero?','text','dns','El nombre no se puede resolver.'],
 ['El secreto del Tue-Tué','- ..- . - ..- . — Una señal nocturna se escucha en el sur. Decodifica los seis caracteres.','text','tuetue|tue-tue','Código Morse internacional.'],
 ['El último protocolo','Combina la respuesta del nivel 4 (una palabra), la del 6 y la del 10, en ese orden, separadas por guiones. Cambia la dirección de esta página agregando ?clave=TU-RESPUESTA y presiona Enter.','url','italiano-atacama-dns','Gastronomía, desierto, infraestructura.'],
 ['La señal imposible','Has descubierto la frecuencia secreta. En 31 Minutos, ¿cómo se llama el conductor del noticiero?','text','tulio triviño|tulio trivino','No es Juan Carlos Bodoque.']
];
export const expertLevels=[
 [
  "El despertar de Uptime",
  "Registro hexadecimal: 55 48 47. Convierte los bytes a ASCII. Cada letra del resultado fue desplazada tres posiciones hacia adelante en el alfabeto A-Z. Recupera la palabra original.",
  "text",
  "red",
  "Hexadecimal a ASCII; después César -3."
 ],
 [
  "La transmisión interceptada",
  "Interceptado: QkVOUw==. El emisor invirtió la palabra, aplicó ROT13 y luego Base64. Revierte las operaciones en orden inverso.",
  "text",
  "faro",
  "Base64 → ROT13 → invertir caracteres."
 ],
 [
  "Paquetes perdidos",
  "Ordena por SEQ ascendente. Conserva solo paquetes ACK=1 y CRC=OK. Une DATA sin espacios.\nSEQ=04 ACK=1 CRC=OK DATA=TE\nSEQ=02 ACK=1 CRC=FAIL DATA=XX\nSEQ=03 ACK=1 CRC=OK DATA=EN\nSEQ=01 ACK=1 CRC=OK DATA=PU\nSEQ=02 ACK=0 CRC=OK DATA=ZZ",
  "text",
  "puente",
  "Los paquetes válidos son 01, 03 y 04."
 ],
 [
  "La clave invisible",
  "Abre el registro de pistas de esta versión. Recupera los fragmentos con status=ok, ordenados por índice. Los valores están en hexadecimal ASCII.",
  "source",
  "copihue",
  "Lee los comentarios del archivo de pistas; descarta status=fail."
 ],
 [
  "El nodo desaparecido",
  "Cuatro nodos A, B, C y D ocupan posiciones 1 a 4, sin repetir. A está inmediatamente después de C. D está antes de C. B no está en posición 1. D no está en posición 2. B está después de A. Escribe los nodos en orden de izquierda a derecha, sin espacios.",
  "text",
  "dcab",
  "D solo puede ocupar la posición 1; verifica las posiciones posibles de C y A."
 ],
 [
  "Memoria corrupta",
  "Bytes cifrados: 01001011 01000110 01010011 01001100. Aplica XOR a cada byte con 00000101 y convierte los resultados a ASCII.",
  "text",
  "ncvi",
  "XOR con 5 decimal, luego ASCII."
 ],
 [
  "El mensaje del operador",
  "Cifrado Vigenère: ZRXTABR. La clave es la palabra de cinco letras que identifica al equipo organizador en INFRA INTELLIGENCE SYSTEM. Usa A=0, B=1, ... Z=25 y resta la clave repetida.",
  "text",
  "rescate",
  "La clave es INFRA. Resta sus valores módulo 26."
 ],
 [
  "Protocolo desconocido",
  "Un servicio entrega 3 bloques. Cada bloque comienza con un byte de longitud decimal; lee solo esa cantidad de bytes ASCII hexadecimales y descarta el relleno. Une los bloques.\n02 4E 4F 00 FF\n02 44 4F AA BB\n01 53 00 00",
  "text",
  "nodos",
  "Lee 2 bytes, 2 bytes y 1 byte respectivamente."
 ],
 [
  "La imagen fantasma",
  "Ilumina la imagen interceptada. El nombre visible fue usado como clave, pero el protocolo exige enviar únicamente sus letras en posiciones impares (1,3,5,...).",
  "image",
  "cluh",
  "El nombre visible tiene ocho letras. Conserva 1, 3, 5 y 7."
 ],
 [
  "Incidente P1",
  "Tres nodos reciben el mismo certificado. Identifica la causa raíz, no el síntoma.",
  "incident",
  "truststore",
  "Compara la versión del almacén de confianza en los nodos sanos y fallidos."
 ],
 [
  "Disaster Recovery",
  "Todos los servicios deben arrancar una vez. D depende de A y B; C depende de D; B depende de A; E depende de C. Escribe el único orden válido con las cinco letras juntas.",
  "text",
  "abdce",
  "Primero A; sigue la cadena de dependencias."
 ],
 [
  "El último protocolo",
  "Recupera las respuestas de los niveles 2, 4, 7 y 11, en ese orden. Únelas con guiones y agrega ?clave=TU-RESPUESTA a la URL.",
  "url",
  "faro-copihue-rescate-abdce",
  "Cuatro fragmentos, separados por tres guiones."
 ],
 [
  "Frecuencia clasificada",
  "La frecuencia secreta abrió el canal. Convierte 0x2A a decimal, multiplícalo por 3 y resta la frecuencia con la que ingresaste. Envía el número resultante.",
  "text",
  "95",
  "0x2A = 42. La frecuencia se obtiene al finalizar la misión."
 ]
];
const edition=p=>2;
const norm=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
export const correct=(level,answer,version=1)=>typeof answer==='string'&&answer.length<=200&&(version===2?expertLevels:levels)[level-1]?.[3].split('|').some(x=>norm(x)===norm(answer));
export function registerRiddle({router,s,auth,guard,save,person}){
 const game=s.riddle??={active:false,players:{}};
 const get=id=>Object.hasOwn(game.players,id)?game.players[id]:null;
 const rank=(version=2)=>Object.entries(game.players).filter(([,p])=>p.started&&edition(p)===version).map(([id,p])=>({name:person(id)?.name||id,completed:Math.min(12,p.done),finished:p.finished||null,hints:p.hints.length,score:p.finished?Date.parse(p.finished)-Date.parse(p.started)+p.hints.filter(n=>n<=12).length*(edition(p)===2?120000:60000)+(edition(p)===2?(p.errors||0)*15000:0):null})).sort((a,b)=>b.completed-a.completed||(a.score??Infinity)-(b.score??Infinity)||String(a.finished).localeCompare(String(b.finished)));
 const view=id=>{const p=get(id),done=p?.done||0,n=done<12?done+1:done===12&&p?.secretOpen?13:null,version=p?edition(p):2,l=n?(version===2?expertLevels:levels)[n-1]:null;return {version,hintSeconds:version===2?120:60,active:game.active,started:!!p,completed:Math.min(12,done),secretCompleted:done===13,level:game.active&&p&&l?{n,title:l[0],clue:l[1],kind:l[2],hint:p.hints.includes(n)?l[4]:null}:null,ranking:rank(version)}};
 router.get('/api/riddle-public',(q,r)=>r.json({active:game.active}));
 router.get('/api/riddle',auth,(q,r)=>r.json(view(q.id)));
 router.post('/api/riddle',auth,async(q,r)=>{
 if(!game.active)return r.status(409).json({error:'Misión cerrada'});
 const {action,answer,level}=q.body;let p=get(q.id);
 if(action==='start'){if(!p){game.players[q.id]={started:new Date().toISOString(),done:0,hints:[],lastAttempt:0,version:2,errors:0,streak:0};await save()}return r.json(view(q.id))}
 if(!p)return r.status(409).json({error:'Inicia la misión primero'});
 if(action==='secret'){if(p.done!==12||answer!=='31')return r.status(400).json({error:'Frecuencia no disponible'});p.secretOpen=true;await save();return r.json(view(q.id))}
 const n=p.done+1;if(n>13||n===13&&!p.secretOpen||level!==n)return r.status(409).json({error:'Nivel no disponible. Actualiza la página.'});
 if(action==='hint'){if(!p.hints.includes(n)){p.hints.push(n);await save()}return r.json(view(q.id))}
 if(action!=='answer')return r.status(400).json({error:'Acción inválida'});
 if(edition(p)===2&&Date.now()<(p.cooldownUntil||0))return r.status(429).json({error:'Espera diez segundos tras tres errores'});
 if(Date.now()-p.lastAttempt<2000)return r.status(429).json({error:'Espera dos segundos entre intentos'});
 p.lastAttempt=Date.now();if(!correct(n,answer,edition(p))){if(edition(p)===2&&n<=12){p.errors=(p.errors||0)+1;p.streak=(p.streak||0)+1;if(p.streak>=3){p.cooldownUntil=Date.now()+10000;p.streak=0}}await save();return r.status(400).json({error:'ACCESS DENIED — Inténtalo nuevamente'})}
 p.streak=0;p.done=n;if(n===12)p.finished=new Date().toISOString();await save();return r.json(view(q.id));
 });
 router.post('/api/riddle-reset',guard,async(q,r)=>{
    if(q.body.confirm!=='RESET-RIDDLE')
        return r.status(400).json({
            error:'Confirmacion requerida'
        });

    const removed=Object.keys(game.players).length;

    game.active=false;
    game.players={};

    await save();

    return r.json({
        ok:true,
        active:false,
        removed,
        ranking:rank()
    });
});
router.get('/api/riddle-admin',guard,(q,r)=>r.json({active:game.active,ranking:rank(),legacyRanking:rank(1)}));
 router.post('/api/riddle-admin',guard,async(q,r)=>{if(typeof q.body.active!=='boolean')return r.status(400).json({error:'Estado inválido'});game.active=q.body.active;await save();r.json({active:game.active,ranking:rank(),legacyRanking:rank(1)})});
}
