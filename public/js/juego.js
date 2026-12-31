// Pantalla y arrastre. Las reglas están en logica.js.
import { AMBITOS, EPOCAS, ENLACE, PENA, COSTO_PISTA, ambito, fecha, mmss, romano, sortear, correcto, aciertos, puntuar, valorDe, textoCompartir } from './logica.js';

// La versión en un solo archivo trae los hechos incrustados; la web los pide una vez y quedan en memoria
const TODOS=window.HECHOS_INCRUSTADOS??await(await fetch('datos/hechos.json')).json();
const HECHOS=TODOS.filter(h=>h.estado!=='dudoso');
const ICONOS={
 politica:'<path d="M4 9l5 5 6-9 6 9 5-5-3 14H7zM7 26h16"/>',
 guerra:'<path d="M5 4l17 18M25 4L8 22M4 19l7 7M26 19l-7 7M6 24l-3 3M24 24l3 3"/>',
 economia:'<path d="M15 4v22M9 26h12M5 9h20M5 9l-3 9h7zM25 9l-3 9h7z"/>',
 sociedad:'<circle cx="10" cy="9" r="4"/><circle cx="21" cy="11" r="3"/><path d="M3 25q0-10 7-10t7 10zM18 17q8-3 9 8h-7"/>',
 cultura:'<path d="M15 8q-5-4-12-3v18q7-1 12 3 5-4 12-3V5q-7-1-12 3zM15 8v18M6 10q3 0 6 1M6 15q3 0 6 1M24 10q-3 0-6 1M24 15q-3 0-6 1"/>',
 ciencia:'<circle cx="15" cy="5" r="2"/><path d="M14 7L6 27M16 7l8 20M8 19q7 5 14 0"/>'};
const $=i=>document.getElementById(i),POR=new Map(HECHOS.map(h=>[h.id,h]));
const deIds=ids=>ids.map(i=>POR.get(i)),esc=t=>t.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';');
const guardado=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const guardar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};

// ---- Uso ----
// Manda solo el nombre del evento; el servidor suma uno al total del día. En localhost, en Claude y en el archivo suelto no manda nada
const contar=ev=>{if(window.claude||location.protocol!=='https:')return;try{navigator.sendBeacon('/api/uso',ev)}catch{}};
// "nueva" se cuenta una vez por navegador y "visita", una vez por día. La marca queda en el navegador y no sale de ahí
{
  const hoy=new Date().toLocaleDateString('en-CA'),ultima=guardado('crono-visita',null);
  // Al pasar al dominio propio, la dirección vieja manda para la nueva y avisa si ya era un jugador conocido
  const oficial=new URL(document.querySelector('meta[property="og:url"]').content).host;
  const mudado=location.host==='cronologia-quiz.ivan-knopoff.workers.dev'&&oficial!==location.host;
  if(mudado)location.replace('https://'+oficial+'/'+(ultima?'#conocido':''));
  else{
    const conocido=ultima||location.hash==='#conocido';
    if(location.hash==='#conocido')history.replaceState(null,'',location.pathname);
    if(ultima!==hoy){guardar('crono-visita',hoy);if(guardado('crono-visita',null)===hoy){contar('visita');if(!conocido)contar('nueva')}}
  }
}
const N=10; // hechos por partida
let S={fase:'portada',epoca:'toda',n:N},drag=null;
const records=guardado('crono-records-3',{}),vistos=new Set(guardado('crono-vistos',[]));

// ---- Música ----
// Suena solo durante la partida. Empieza con el toque en Comenzar, porque el navegador no deja antes
let musica=guardado('crono-musica',true);
$('musica').volume=.4;
function sonar(){
  $('sonido').setAttribute('aria-pressed',musica);
  if(musica&&S.fase!=='portada'&&!document.hidden)$('musica').play().catch(()=>{});else $('musica').pause();
}
document.addEventListener('visibilitychange',sonar);

// ---- Vista ----
const tiempo=()=>S.fase==='juego'?S.previo+(Date.now()-S.t0)/1000+S.pistas*PENA:S.tiempo||0;
const clave=()=>S.epoca+'-'+S.n;
function mostrarRecord(){const r=records[clave()];$('record').textContent=r?'Tu mejor marca en esta época: '+r.toLocaleString('es-AR')+' puntos':''}
// Lo ya revelado: cada hecho recuerda en qué lugares se lo marcó bien o mal
const FUERA='✗ Fuera de lugar',sabido=(id,i)=>S.sabe?.[id]?.[i]??null;
function revelar(){aciertos(deIds(S.ids)).forEach((ok,i)=>{(S.sabe[S.ids[i]]??={})[i]=ok})}
// Anota cuánto vale cada hecho recién acertado. Se llama antes de sumar el intento o la pista
function valorar(){aciertos(deIds(S.ids)).forEach((ok,i)=>{if(ok)S.valores[S.ids[i]]??=valorDe(S.intento,S.pistas)})}
const agotada=()=>!S.intento||S.ids.every((id,i)=>sabido(id,i)!==null);
function lista(ids){
  const fin=S.fase==='fin',c=correcto(deIds(S.ids)).map(h=>h.id),bien=aciertos(deIds(S.ids));
  $('linea').className=fin?'fin':'';
  $('linea').innerHTML=ids.map((id,i)=>{const h=POR.get(id),k=S.ids.indexOf(id),m=fin?bien[k]:sabido(id,i);
    const fijo=!fin&&m,nota=m===null?'':m?'✓ En su lugar'+(fin?', +'+S.valores[id]:''):fin?(S.vista==='mio'?'✗ Va en el lugar '+romano(c.indexOf(id)+1):'✗ Lo pusiste en el lugar '+romano(k+1)):FUERA;
    const am=ambito(h.region),nombre=esc(h.texto)+'. '+AMBITOS[am];
    const papel=fin?`role="group" aria-label="${nombre}"`:fijo?`role="group" aria-label="${nombre}. En su lugar"`:`tabindex="0" role="button" aria-label="${nombre}. Flechas arriba y abajo para moverlo"`;
    const cola=fin?`<span class="fecha">${fecha(h)}<button class="mas" type="button" aria-expanded="false">Ver más</button></span><div class="detalle" hidden><b>${esc(h.lugar)}</b><p>${esc(h.resumen)}</p>${h.fuente?`<a href="${esc(h.fuente)}" target="_blank" rel="noopener">Fuente</a>`:''}</div>`:fijo?'':'<i class="asa"></i>';
    return`<li data-id="${id}" class="${m===null?'':m?'ok':'no'}"><div class="ficha ${am}" ${papel}><span class="icono"><svg viewBox="0 0 30 30" aria-hidden="true">${ICONOS[h.categoria]}</svg></span><div class="etiqueta">${esc(h.texto)}<span class="marca">${nota}</span></div>${cola}</div></li>`}).join('');
}
function pintar(){
  const p=S.fase==='portada',fin=S.fase==='fin';
  $('portada').hidden=!p;$('mesa').hidden=p;sonar();
  if(p){document.querySelector(`[name=epoca][value=${S.epoca}]`).checked=true;mostrarRecord();return}
  $('titulo').textContent=EPOCAS[S.epoca][2]??EPOCAS[S.epoca][0];
  $('dictamen').hidden=$('ver').hidden=$('leer').hidden=!fin;
  $('pista').innerHTML=fin?'Cambiar época':`Pista <small>−${COSTO_PISTA} puntos, +${PENA} s</small>`;$('pista').disabled=!fin&&agotada();
  $('aviso').hidden=fin||!S.intento;
  $('analizar').textContent=fin?'Otra ronda':S.intento?'Análisis final':'Analizar';
  if(fin){const r=S.res,tot=r.total,vs=Object.values(S.valores);
    const cuenta=[[100,'a la primera'],[75,'a la segunda'],[50,'con pista']].map(([v,t])=>[vs.filter(x=>x===v).length,v,t]).filter(([n])=>n).map(([n,v,t])=>`${n} ${t} × ${v}`);
    if(r.extra)cuenta.push('todo al primer intento, +'+r.extra);
    if(r.descuento)cuenta.push(`${S.pistas} ${S.pistas===1?'pista':'pistas'}, -${r.descuento}`);
    $('dictamen').innerHTML=`<h2>${r.pares===1?'Orden perfecto':r.pares>=.9?'Casi impecable':r.pares>=.75?'Buen dominio de la materia':r.pares>=.6?'Conocimiento desparejo':'Conviene repasar'}</h2><div id="puntos">${tot.toLocaleString('es-AR')}</div>${r.orden.toLocaleString('es-AR')} por los aciertos y ${r.rapidez} por el tiempo${cuenta.length?'<br><small>'+cuenta.join(' · ')+'</small>':''}<dl><div><dt>En su lugar</dt><dd>${r.exactos} de ${S.n}</dd></div><div><dt>Pares en orden</dt><dd>${Math.round(r.pares*100)}%</dd></div><div><dt>Tiempo</dt><dd>${mmss(S.tiempo)}</dd></div></dl><p>${S.pistas?'El tiempo incluye '+S.pistas*PENA+' segundos por pistas. ':''}${S.nuevo?'Nueva mejor marca.':'Mejor marca: '+(records[clave()]||0).toLocaleString('es-AR')+'.'}</p><button id="compartir" class="boton claro" type="button">Compartir resultado</button>`;
    $('ver').textContent=S.vista==='mio'?'Ver el orden correcto':'Ver mi orden'}
  lista(fin&&S.vista!=='mio'?correcto(deIds(S.ids)).map(h=>h.id):S.ids);reloj();
}
const reloj=()=>{if(S.fase!=='portada')$('reloj').textContent=mmss(tiempo())};
setInterval(reloj,250);
function nuevaRonda(){const r=sortear(HECHOS,vistos,S.epoca,N);guardar('crono-vistos',[...vistos]);return r.map(h=>h.id)}
function empezar(){soltar();S={fase:'juego',epoca:S.epoca,n:N,ids:nuevaRonda(),pistas:0,intento:0,sabe:{},valores:{},previo:0,t0:Date.now()};contar('inicio');pintar();scrollTo(0,0)}
function analizar(){soltar();const t=tiempo(),bien=aciertos(deIds(S.ids)).filter(Boolean).length;
  valorar();
  if(!S.intento)S.primeros=bien;
  if(!S.intento&&bien<S.n){S.intento=1;revelar();$('aviso').textContent=bien?`${bien} de ${S.n} en su lugar: ya quedan fijos. Corregí el resto y hacé el análisis final.`:'Ninguno en su lugar todavía. Corregí el orden y hacé el análisis final.';pintar();scrollTo(0,0);return}
  contar('final');S.tiempo=t;S.fase='fin';S.vista='mio';S.res=puntuar(deIds(S.ids),t,S.valores,S.pistas);
  const tot=S.res.total;S.nuevo=tot>(records[clave()]||0);if(S.nuevo){records[clave()]=tot;guardar('crono-records-3',records)}
  pintar();scrollTo(0,0)}
function sincronizar(){ // lee el orden del DOM y repinta solo las marcas que siguen valiendo
  const ids=[...$('linea').children].map(l=>+l.dataset.id);
  if(ids.join()===S.ids.join())return;
  S.ids=ids;
  if(!S.intento)return;
  [...$('linea').children].forEach((l,i)=>{const m=sabido(ids[i],i);l.className=m===null?'':m?'ok':'no';l.querySelector('.marca').textContent=m===null?'':m?'✓ En su lugar':FUERA});
  $('pista').disabled=agotada();
}

// ---- Compartir ----
// En el celular abre el menú del sistema; si no se puede, copia; y si tampoco, deja el texto a mano para copiarlo
async function compartir(b){
  const enClaude=!!window.claude,local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const enlace=local?'':ENLACE||(!enClaude&&/^https?:$/.test(location.protocol)?location.origin+location.pathname:'');
  const texto=textoCompartir({puntos:S.res.total,segundos:S.tiempo,enlace});
  if(!enClaude&&navigator.share&&matchMedia('(pointer:coarse)').matches){
    try{await navigator.share({text:texto});return}catch(e){if(e.name==='AbortError')return}
  }
  try{await navigator.clipboard.writeText(texto);b.textContent='Copiado: pegalo donde quieras'}
  catch{if(!$('copia')){const t=document.createElement('textarea');t.id='copia';t.rows=3;t.readOnly=true;t.value=texto;t.setAttribute('aria-label','Texto para copiar');b.after(t)}$('copia').focus();$('copia').select();b.textContent='Copiá este texto'}
}
$('dictamen').addEventListener('click',e=>{const b=e.target.closest('#compartir');if(b)compartir(b)});

// ---- Lugar y resumen, al terminar ----
$('linea').addEventListener('click',e=>{
  const f=e.target.closest('.ficha');if(!f||S.fase!=='fin'||e.target.closest('a')||getSelection().toString())return;
  const det=f.querySelector('.detalle'),b=f.querySelector('.mas');det.hidden=!det.hidden;
  b.setAttribute('aria-expanded',!det.hidden);b.textContent=det.hidden?'Ver más':'Cerrar'});

// ---- Arrastre ----
const linea=$('linea');
// Los acertados quedan fijos: la ficha que se mueve los saltea y cambia lugar con la siguiente libre
const fijo=li=>S.fase==='juego'&&li.classList.contains('ok');
function libre(li,d){do li=d<0?li.previousElementSibling:li.nextElementSibling;while(li&&fijo(li));return li}
// Cambia li por la ficha libre o. Mueve a las demás y nunca a li, que perdería el arrastre
function cambiar(li,o,d){const medio=[];for(let x=d<0?o.nextElementSibling:li.nextElementSibling;x!==(d<0?li:o);x=x.nextElementSibling)medio.push(x);
  if(d<0)li.after(...medio,o);else li.before(o,...medio)}
function deslizar(el,hacer){const a=el.getBoundingClientRect().top;hacer();const d=a-el.getBoundingClientRect().top;
  if(d&&!matchMedia('(prefers-reduced-motion:reduce)').matches)el.firstElementChild.animate([{transform:`translateY(${d}px)`},{transform:'none'}],{duration:140,easing:'ease-out'})}
function mover(){
  const{li,f}=drag;let guard=40;
  while(guard--){
    const c=drag.y-drag.dy+li.offsetHeight/2,s=libre(li,1),a=libre(li,-1);
    const med=e=>{const r=e.getBoundingClientRect();return r.top+r.height/2};
    if(s&&c>med(s))deslizar(s,()=>cambiar(li,s,1));
    else if(a&&c<med(a))deslizar(a,()=>cambiar(li,a,-1));
    else break;
  }
  f.style.transform=`translateY(${drag.y-drag.dy-li.getBoundingClientRect().top}px)`;
}
function cuadro(){
  if(!drag?.on)return;
  const sup=$('barra').offsetHeight+50,inf=innerHeight-$('pie').offsetHeight-50;
  const v=drag.y<sup?drag.y-sup:drag.y>inf?drag.y-inf:0;
  if(v){scrollBy(0,Math.max(-14,Math.min(14,v/4)));mover()}
  requestAnimationFrame(cuadro);
}
function levantar(){if(!drag||drag.on)return;drag.on=true;drag.li.classList.add('lev');try{drag.f.setPointerCapture(drag.id)}catch{}cuadro()}
function soltar(){if(!drag)return;clearTimeout(drag.timer);const{li,f,on}=drag;drag=null;li.classList.remove('lev');f.style.transform='';if(on)sincronizar()}
linea.addEventListener('pointerdown',e=>{
  const f=e.target.closest('.ficha');if(!f||S.fase!=='juego'||drag||e.button||fijo(f.parentElement))return;
  const li=f.parentElement;drag={li,f,id:e.pointerId,x0:e.clientX,y0:e.clientY,y:e.clientY,dy:e.clientY-li.getBoundingClientRect().top};
  // con el dedo: desde el asa arrastra ya; desde el texto, tras una breve presión, para no impedir el desplazamiento
  if(e.pointerType==='mouse'||e.target.closest('.asa'))levantar();else drag.timer=setTimeout(levantar,170);
});
addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;drag.y=e.clientY;
  if(drag.on)mover();else if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>9)soltar()});
addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)soltar()});
addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)soltar()});
linea.addEventListener('touchmove',e=>{if(drag?.on)e.preventDefault()},{passive:false});
linea.addEventListener('contextmenu',e=>{if(S.fase==='juego')e.preventDefault()});
linea.addEventListener('keydown',e=>{
  const d=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0,li=e.target.closest('li');if(!d||!li||S.fase!=='juego'||fijo(li))return;
  e.preventDefault();const o=libre(li,d);if(!o)return;
  deslizar(o,()=>cambiar(li,o,d));sincronizar();li.scrollIntoView({block:'nearest'})});

// ---- Controles ----
$('epocas').innerHTML=Object.entries(EPOCAS).map(([k,[a,b]])=>`<label><input type="radio" name="epoca" id="ep-${k}" value="${k}"><span>${a}<small>${b}</small></span></label>`).join('');
$('ajustes').addEventListener('change',e=>{S.epoca=e.target.value;mostrarRecord()});
$('ajustes').addEventListener('submit',e=>{e.preventDefault();empezar()});
const portada=()=>{soltar();S={fase:'portada',epoca:S.epoca,n:N};pintar();scrollTo(0,0)};
// A mitad de partida se pide confirmación. Lo abandonado no se recupera
$('salir').onclick=()=>{if(S.fase!=='juego')return portada();soltar();$('salida').showModal()};
$('seguir').onclick=()=>$('salida').close();
$('abandonar').onclick=()=>{$('salida').close();portada()};
addEventListener('beforeunload',e=>{if(S.fase==='juego'&&!window.claude)e.preventDefault()});
$('sonido').onclick=()=>{musica=!musica;guardar('crono-musica',musica);sonar()};
$('pista').onclick=()=>{if(S.fase==='fin')return portada();soltar();valorar();S.pistas++;revelar();pintar()};
$('analizar').onclick=()=>S.fase==='fin'?empezar():analizar();
$('ver').onclick=()=>{S.vista=S.vista==='mio'?'bien':'mio';pintar()};
$('leyenda').innerHTML=Object.entries(AMBITOS).map(([k,v])=>`<span class="${k}">${v}</span>`).join('');
// Grabado: rayos del sol y columnas
$('rayos').innerHTML=Array.from({length:48},(_,i)=>{const a=i*Math.PI/24,l=i%2?92:128;return`<path d="M${400+54*Math.cos(a)} ${150+54*Math.sin(a)}L${400+l*Math.cos(a)} ${150+l*Math.sin(a)}"/>`}).slice(23,50).join('');
$('cols').innerHTML=Array.from({length:6},(_,i)=>{const x=194+i*26;return`<path d="M${x} 178h12v66h-12z"/><path d="M${x+7} 180h5v64h-5z" fill="url(#d)" stroke="none"/>`}).join('');
// Conserva la partida si la página se actualiza
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({...S,previo:S.fase==='juego'?S.previo+(Date.now()-S.t0)/1000:0}));
const abrir=d=>{if(d?.fase&&(d.fase==='portada'||d.ids?.every(i=>POR.has(i))))S={intento:0,sabe:{},valores:{},...d,t0:Date.now()};pintar()};
hot?.ready?hot.ready(abrir):abrir(hot?.data);
