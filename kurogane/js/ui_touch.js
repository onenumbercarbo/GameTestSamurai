// Controles de toque: direcional dinâmico à esquerda, olhar à direita e botões em leque. Cada dedo é um ponteiro capturado.
import {el} from './ui_dom.js';
import {icon} from './icons.js';
export function createTouch(G,root){
  const I=G.input,t=el('div','touch');t.hidden=true;const zL=el('div','tz l'),zR=el('div','tz r'),base=el('div','joy',el('i','jk')),knob=base.firstChild;t.append(zL,zR,base);
  const cap=(e,id)=>{try{e.setPointerCapture(id);}catch{}};
  // direcional: nasce sob o dedo e acompanha se ele passar do limite
  let jid=null,ox=0,oy=0,spr=false;const RAD=54;const home=()=>{base.style.left=base.style.top='';base.classList.remove('on','spr');knob.style.transform='';};
  const jend=()=>{jid=null;I.setMove(0,0);if(spr){spr=false;I.release('sprint','joy');}home();};
  zL.addEventListener('pointerdown',e=>{if(jid!==null)return;e.preventDefault();jid=e.pointerId;cap(zL,jid);const p=root.getBoundingClientRect();ox=Math.max(RAD+10,e.clientX-p.left);oy=Math.min(p.height-RAD-10,e.clientY-p.top);base.style.left=ox+'px';base.style.top=oy+'px';base.classList.add('on');mv(e);});
  const mv=e=>{let dx=e.clientX-ox,dy=e.clientY-oy,d=Math.hypot(dx,dy);if(d>RAD*1.7){const k=(d-RAD*1.7)/d;ox+=dx*k;oy+=dy*k;base.style.left=ox+'px';base.style.top=oy+'px';dx=e.clientX-ox;dy=e.clientY-oy;d=Math.hypot(dx,dy);}const m=Math.min(1,d/RAD),k=d?m/d:0;knob.style.transform=`translate(${dx*k*RAD}px,${dy*k*RAD}px)`;const q=m<.14?0:(m-.14)/.86;I.setMove(d?dx/d*q:0,d?-dy/d*q:0);const s=d>RAD*1.28;if(s!==spr){spr=s;s?I.press('sprint','joy'):I.release('sprint','joy');base.classList.toggle('spr',s);}};
  zL.addEventListener('pointermove',e=>{if(e.pointerId===jid)mv(e);});for(const k of['pointerup','pointercancel','lostpointercapture'])zL.addEventListener(k,e=>{if(e.pointerId===jid)jend();});
  // olhar: área livre e também arrastar a partir de um botão
  const SENS=1.75,looks=new Map();const ld=e=>looks.set(e.pointerId,[e.clientX,e.clientY]),lm=e=>{const q=looks.get(e.pointerId);if(!q)return;I.addLook((e.clientX-q[0])*SENS,(e.clientY-q[1])*SENS*.8);q[0]=e.clientX;q[1]=e.clientY;},lu=e=>looks.delete(e.pointerId);
  zR.addEventListener('pointerdown',e=>{e.preventDefault();cap(zR,e.pointerId);ld(e);});zR.addEventListener('pointermove',lm);for(const k of['pointerup','pointercancel','lostpointercapture'])zR.addEventListener(k,lu);
  const B={};const mk=(n,ic,c,label)=>{const cnt=el('b','cnt'),b=el('button','tb '+c,el('i','dm'),icon(ic),cnt);b.type='button';b.tabIndex=-1;b.setAttribute('aria-label',label);let id=null;
    b.addEventListener('pointerdown',e=>{e.preventDefault();if(id!==null)return;id=e.pointerId;cap(b,id);ld(e);b.classList.add('act');I.device='touch';I.press(n,'t'+n);});b.addEventListener('pointermove',e=>{if(e.pointerId===id)lm(e);});
    const up=e=>{if(e.pointerId!==id)return;id=null;lu(e);b.classList.remove('act');I.release(n,'t'+n);};for(const k of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,up);b.addEventListener('contextmenu',e=>e.preventDefault());
    B[n]={b,cnt,reset(){id=null;b.classList.remove('act');}};t.append(b);};
  mk('light','espada','t-light','Atacar');mk('heavy','pesado','t-heavy','Golpe pesado');mk('guard','aparar','t-guard','Aparar');mk('dodge','esquiva','t-dodge','Esquivar');mk('bow','arco','t-bow','Arco');mk('heal','frasco','t-heal','Curar');mk('lock','trava','t-lock','Travar mira');mk('pause','pausa','t-pause','Pausar');
  root.append(t);
  let hm=null;return{el:t,home(b){if(b!==hm){hm=b;t.classList.toggle('home',b);if(b)for(const k in B)if(k!=='pause'){B[k].reset();I.release(k,'t'+k);}}},show(b){if(t.hidden===!b)return;t.hidden=!b;if(!b){jend();looks.clear();for(const k in B){B[k].reset();I.release(k,'t'+k);}}},
    sync(p,set,cls){set(B.heal.cnt,String(p.flasks??0));set(B.bow.cnt,String(p.arrows??0));cls(B.heal.b,'off',!p.flasks);cls(B.bow.b,'off',!p.arrows);cls(B.lock.b,'sel',!!G.cam.target);}};
}
