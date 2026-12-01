'use strict';
const $=id=>document.getElementById(id), wheel=$('wheel'), demoMode=new URLSearchParams(location.search).get('demo')==='1';
let ctx=null,music=null,sound=false,step=0,angle=0,busy=false,last=null,initialized=false,active=false,queue=[],polling=false;
const melody=[72,76,79,84,79,76,74,77,81,86,81,77,76,79,83,88,83,79,74,77,81,84,81,77];
function tone(note,duration=.1,type='square',volume=.035,delay=0){if(!sound||!ctx||ctx.state!=='running')return;const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=440*Math.pow(2,(note-69)/12);g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+duration)}
$('audio').onclick=async()=>{try{if(sound){sound=false;clearInterval(music);music=null;await ctx.suspend()}else{const A=window.AudioContext||window.webkitAudioContext;if(!A)throw Error('Audio no compatible');ctx=ctx||new A();await ctx.resume();sound=true;music=setInterval(()=>{if(!busy){tone(melody[step%melody.length],.12);if(step%4===0)tone([48,50,52,50][Math.floor(step/6)%4],.2,'triangle',.045);step++}},145)}$('audio').textContent=sound?'♫ Silenciar':'♫ Activar sonido';$('audio').setAttribute('aria-pressed',String(sound))}catch(e){$('audio').textContent='Sonido no disponible'}};
function celebrate(){[72,76,79,84,79,84,88].forEach((n,i)=>tone(n,.22,'square',.055,i*.11));if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const c=$('confetti'),g=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;const colors=['#ff4b91','#ffe16d','#75f9df','#a37cff','#fff'];const p=Array.from({length:180},()=>({x:Math.random()*c.width,y:-Math.random()*c.height,v:2+Math.random()*5,dx:Math.random()*4-2,r:3+Math.random()*6,c:colors[Math.floor(Math.random()*colors.length)]}));let start=performance.now();function frame(t){g.clearRect(0,0,c.width,c.height);if(t-start>4200)return;for(const a of p){a.x+=a.dx;a.y+=a.v;g.fillStyle=a.c;g.fillRect(a.x,a.y,a.r,a.r*.65)}requestAnimationFrame(frame)}requestAnimationFrame(frame)}
function show(title,message){const strong=document.createElement('strong'),p=document.createElement('p');strong.textContent=title;p.textContent=message;$('result').replaceChildren(strong,p)}
const colors=['#c5337d','#5739bf','#008d83','#a65b12','#9637a6','#2476bf'];
const demoNames=['Pepe','Andrea','Jorge','Camila','Felipe','Diego','Katherine','Zaira','José','Henry','Daniel','Carolina'];
let eligible=[],displayed=[],lastWinner=null;
function render(names){
 displayed=names.slice();wheel.replaceChildren();
 const n=names.length;$('count').textContent=n+' PARTICIPANTES';
 if(!n){wheel.style.background='#35254d';$('candidate').textContent='SIN PARTICIPANTES ELEGIBLES';return}
 const arc=360/n;wheel.style.background=`conic-gradient(${names.map((_,i)=>`${colors[i%colors.length]} ${i*arc}deg ${(i+1)*arc}deg`).join(',')})`;
 names.forEach((name,i)=>{const label=document.createElement('div');label.className='player-label';label.style.setProperty('--a',`${(i+.5)*arc}deg`);label.style.setProperty('--fs',`${Math.max(7,Math.min(16,290/n))}px`);const parts=name.trim().split(/\s+/);label.textContent=n<=15?name:parts[0]+(parts[1]?' '+parts[1][0]+'.':'');label.title=name;wheel.append(label)});
}
function norm(a){return ((a%360)+360)%360}
function under(a,n){return Math.min(n-1,Math.floor(norm(-a)/(360/n)))}
function resetAngle(){angle=0;wheel.style.transition='none';wheel.style.transform='rotate(0deg)'}
function idle(){resetAngle();render(eligible);if(eligible.length)$('candidate').textContent='¿QUIÉN SERÁ EL AFORTUNADO?'}
function spin(draw,demo=false){
 if(busy){if(!demo)queue.push(draw);return}
 const names=draw.pool,idx=draw.winnerIndex;if(!Array.isArray(names)||!names.length||!Number.isInteger(idx)||idx<0||idx>=names.length)return;
 busy=true;$('demo').disabled=true;resetAngle();render(names);show(demo?'Modo demostración':'¡Sorteo oficial!','Girando la ruleta…');
 const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?250:12000;
 const target=360*8+norm(-(idx+.5)*360/names.length),start=performance.now();let previous=-1,lastTick=0;
 function frame(t){const progress=Math.min(1,Math.max(0,(t-start)/duration));angle=target*(1-Math.pow(1-progress,3));wheel.style.transform=`rotate(${angle}deg)`;const current=under(angle,names.length);if(current!==previous){$('candidate').textContent=names[current];if(t-lastTick>45){tone(67,.055,'square',.045);lastTick=t}previous=current}
 if(progress<1){requestAnimationFrame(frame);return}
 $('candidate').textContent=names[idx];show('¡Felicidades, '+names[idx]+'!',demo?'Demostración completada. No se ha asignado ningún premio.':'¡Eres el ganador de Spin & Win!');celebrate();
 setTimeout(()=>{busy=false;$('demo').disabled=!demoMode&&active;if(queue.length)spin(queue.shift());else idle()},4400);
 }requestAnimationFrame(frame);
}
$('demo').onclick=()=>{if(!demoMode&&active)return;const pool=eligible.length?eligible.slice():demoNames.slice();spin({pool,winnerIndex:Math.floor(Math.random()*pool.length)},true)};
async function refresh(){if(polling)return;polling=true;try{const r=await fetch('/api/asado/spin-state',{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();active=!!d.active;eligible=Array.isArray(d.eligible)?d.eligible:[]; $('state').textContent=active?'● RULETA ACTIVA · Sorteo en vivo':'○ A LA ESPERA DE COORDINACIÓN';$('demo').disabled=busy||(!demoMode&&active);if(demoMode){$('state').textContent='● MODO DEMO · SIN PREMIOS OFICIALES';if(!busy&&JSON.stringify(eligible)!==JSON.stringify(displayed))idle();if(!initialized){initialized=true;show('Modo demostración','No modifica los sorteos oficiales.');if(!busy)idle()}return}const draws=Array.isArray(d.draws)?d.draws:[],key=draws.at(-1)?.time||null;if(initialized&&!key&&last){last=null;queue=[];if(!busy){idle();show('Ruleta reiniciada','A la espera del próximo sorteo.')}}
 if(!initialized){initialized=true;last=key;if(d.lastWinner&&!busy)show('Último ganador: '+d.lastWinner,'A la espera del próximo sorteo.');if(!busy)idle()}
 else if(key&&key!==last){const pos=draws.findIndex(x=>x.time===last);const fresh=pos>=0?draws.slice(pos+1):last===null?draws:[draws.at(-1)];last=key;for(const draw of fresh)spin(draw)}else if(!busy&&JSON.stringify(eligible)!==JSON.stringify(displayed))idle();
 }catch(e){$('state').textContent='Sin conexión · Reintentando…'}finally{polling=false}}
refresh();setInterval(refresh,2500);
