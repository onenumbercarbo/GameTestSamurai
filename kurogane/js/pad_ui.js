// Telas do controle: ajustes, tabela de botões, tela cheia e "Testar controle" (diagnóstico e remapeamento).
import {el,btn} from './ui_dom.js';
import {ACTIONS} from './pad.js';

const canFull=()=>!!(document.fullscreenEnabled&&document.documentElement.requestFullscreen);
// pelo controle o navegador pode recusar (não conta como gesto): falha em silêncio
export function toggleFull(){try{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();p?.catch?.(()=>{});}catch{}}

export function padOptions(G,{slider,choice,BO}){
  const S=()=>G.settings,L=[choice('Ícones do controle',[['auto','Automático'],['ps','PlayStation'],['xbox','Xbox']],()=>S().glyphs||'auto',v=>{S().glyphs=v;G.input.pad.refresh();}),
    slider('Sensibilidade do controle',()=>S().padSens??1,v=>{S().padSens=v;},{min:.4,max:2.4,step:.1,fmt:v=>v.toFixed(1).replace('.',',')+'×'}),
    choice('Inverter eixo Y no controle',BO,()=>!!S().padInvert,v=>{S().padInvert=v;}),
    choice('Vibração do controle',BO,()=>S().vibra!==false,v=>{S().vibra=v;if(v)G.input.pad.rumble(.6,.6,160);})];
  if(!G.isTouch&&canFull()){const b=btn('mini padfull',()=>toggleFull(),'Entrar ou sair');L.push(el('div','opt',el('span','on','Tela cheia'),b));}
  return L;
}

export function padControls(G,open){
  const I=G.input,k=(...a)=>el('span','pad-keys',...a.map(x=>typeof x==='string'&&x[0]==='#'?I.pad.icon(x.slice(1)):x));
  const t=btn('tg',()=>{G.audio?.sfx?.('ui_ok');open();},el('span','','Testar controle'));
  return[['Diagnóstico',t],['Mover','Analógico esquerdo'],['Câmera','Analógico direito'],['Ataque leve',k('#light')],['Ataque pesado',k('#heavy',' ou ','#r2','; segure para carregar')],
    ['Aparar e bloquear',k('#guard','; segure para bloquear')],['Esquivar',k('#dodge')],['Correr',k('#sprint',' (vale até soltar o analógico)')],['Arco',k('#bow',' segure para mirar, solte para atirar')],['Curar',k('#heal')],
    ['Interagir',k('#interact')],['Travar a mira',k('#lock',' ou ','#r3','; analógico direito troca de alvo')],['Nos menus',k('#ok',' confirma, ','#back',' volta, ','#l1','#r1',' trocam de aba')],['Pausar',k('#pause')]];
}

export function titleExtras(G,e){
  if(G.isTouch||!canFull())return;const b=btn('pad-full',null,'Tela cheia');b.title='O jogo fica melhor em tela cheia';b.tabIndex=-1;
  b.addEventListener('click',x=>{x.stopPropagation();toggleFull();});e.append(b);
}

const LAMPS=[[0,'dodge'],[1,'interact'],[2,'light'],[3,'heavy'],[4,'guard'],[5,'lock'],[6,'bow'],[7,'r2'],[8,'Select'],[9,'pause'],[10,'sprint'],[11,'r3'],[12,'↑'],[13,'↓'],[14,'←'],[15,'→'],[16,'Centro']];
const AXN={lx:'Analógico esquerdo: empurre para a DIREITA',ly:'Analógico esquerdo: empurre para BAIXO',rx:'Analógico direito: empurre para a DIREITA',ry:'Analógico direito: empurre para BAIXO'};
export function createPadTest(G,root,menus){
  let isOpen=false;
  return function open(wizard){
    if(isOpen)return;isOpen=true;const I=G.input,P=I.pad,held=G.state==='play';if(held){G.state='choice';I.reset();}// em casa o jogo espera a tela fechar
    
    const e=el('section','scr padt');e.setAttribute('role','dialog');e.setAttribute('aria-label','Testar controle');
    const name=el('b','','Nenhum controle. Aperte um botão nele.'),kind=el('span'),raw=el('p','pt-raw'),msg=el('p','pt-msg');msg.setAttribute('aria-live','polite');
    const lamps=LAMPS.map(([i,a])=>{const d=el('span','pt-l');if('↑↓←→'.includes(a)||a==='Select'||a==='Centro')d.textContent=a;else d.append(P.icon(a));return d;});
    const sticks=['Esquerdo','Direito'].map(n=>{const dot=el('i'),num=el('small'),w=el('div','pt-s',el('div','pt-c',dot),el('span','',n),num);return{w,dot,num};});
    const rows={},list=el('div','pt-acts',...ACTIONS.map(([a,,n])=>{const v=el('span','pt-v'),b=btn('pt-a',()=>start([a]),el('span','',n),v);b.dataset.a=a;rows[a]=v;return b;}));
    let cap=null,queue=[],hold={ok:0,back:0},cur=null,padId='';
    const hook=G.padHook={nav:false,capturing:false,frame};
    const paint=()=>{const m=padId?P.mapOf(padId):{};for(const [a] of ACTIONS){const v=rows[a],s=m[a];v.replaceChildren();
      if(s){v.textContent=s[0]==='b'?`botão ${+s.slice(1)+1}`:`eixo ${parseInt(s.slice(1))+1}`;v.classList.add('alt');}else{v.classList.remove('alt');v.append(P.icon(a));if(a==='heavy')v.append(P.icon('r2'));if(a==='lock')v.append(P.icon('r3'));}}};
    const help=()=>{if(cap)return;msg.replaceChildren(...(hook.nav?['Escolha uma ação para trocar o botão. ',P.icon('back'),' fecha.']:['Modo teste: aperte o que quiser. Segure ',P.icon('ok'),' para trocar botões ou ',P.icon('back'),' para sair.']));};
    function start(q){if(!padId){msg.textContent='Aperte um botão do controle primeiro.';return;}queue=q.slice();next();}
    function next(){const a=queue.shift();if(!a){cap=null;hook.nav=true;paint();help();const f=list.querySelector('.foc')||list.firstChild;menus.focus(f,true);return;}
      cap={a,base:null,t:0,done:false};hook.capturing=true;const n=AXN[a]||`Aperte o botão para: ${ACTIONS.find(x=>x[0]===a)[2]}`;msg.textContent=`${n} (espere 8 s para pular)`;}
    const rawOn=gp=>gp.buttons.some(b=>b.pressed||b.value>.4);
    function capture(s,dt){const gp=s.gp,c=cap;
      if(c.done){if(!rawOn(gp)&&gp.axes.every((v,i)=>Math.abs(v-c.base[i])<.4)){hook.capturing=false;cap=null;next();}return;}
      if(!c.base){if(!rawOn(gp))c.base=[...gp.axes];return;}
      let src=null;const axis=!!AXN[c.a],sticksAx=s.L.axes;
      if(!axis){const i=gp.buttons.findIndex(b=>b.pressed||b.value>.4);if(i>=0)src='b'+i;}
      if(!src)for(let i=0;i<gp.axes.length;i++){const v=gp.axes[i],d=v-c.base[i];if(Math.abs(d)<.6||!axis&&sticksAx.includes(i))continue;src=!axis&&s.L.hat1===i?`a${i}=${v.toFixed(2)}`:`a${i}${d>0?'+':'-'}`;break;}
      if(src){const m={...P.mapOf(padId)},old=m[c.a];for(const k in m)if(k!==c.a&&m[k]===src){if(old)m[k]=old;else delete m[k];}m[c.a]=src;P.setMap(padId,m);c.done=true;G.audio?.sfx?.('ui_ok');paint();msg.textContent='Certo. Solte o controle.';}
      else if((c.t+=dt)>8){hook.capturing=false;cap=null;next();}}
    function frame(s,now,dt){
      if(s.id!==padId){padId=s.id;name.textContent=s.info.name;kind.textContent=(s.L.std?'mapeamento padrão do navegador':s.L.known?'tabela própria do jogo':'controle não reconhecido')+(s.gp.vibrationActuator||s.gp.hapticActuators?.length?', com vibração':', sem vibração');e.title=s.id;paint();}
      const {b,a}=s.r;lamps.forEach((d,i)=>d.classList.toggle('on',!!b[LAMPS[i][0]]));
      sticks.forEach((q,i)=>{const x=a[i*2],y=a[i*2+1];q.dot.style.transform=`translate(${(x*34).toFixed(1)}px,${(y*34).toFixed(1)}px)`;q.num.textContent=`${x.toFixed(2)}  ${y.toFixed(2)}`;});
      raw.textContent=`Bruto: botões ${s.gp.buttons.map((q,i)=>q.pressed||q.value>.4?i+1:0).filter(Boolean).join(', ')||'nenhum'} · eixos ${s.gp.axes.map(v=>v.toFixed(2)).join(' ')}`;
      if(cap){capture(s,dt);return;}
      if(hook.nav){return;}
      hold.ok=now.dodge?hold.ok+dt:0;hold.back=now.interact||now.pause?hold.back+dt:0;
      e.style.setProperty('--ok',Math.min(1,hold.ok/.9));e.style.setProperty('--back',Math.min(1,hold.back/.9));
      if(hold.back>=.9)close();else if(hold.ok>=.9){hold.ok=0;hook.nav=true;help();menus.focus(list.firstChild,true);}}
    function close(){if(!isOpen)return;isOpen=false;G.padHook=null;if(held&&G.state==='choice'){I.reset();G.state='play';}M.close();e.classList.add('out');e.inert=true;setTimeout(()=>e.remove(),300);G.audio?.sfx?.('ui_back');}
    const wiz=btn('tg',()=>start([...ACTIONS.map(x=>x[0]),...(P.layout?.known?[]:Object.keys(AXN))]),el('span','','Configurar passo a passo'));
    const rst=btn('tg',()=>{if(padId){P.setMap(padId,null);paint();G.audio?.sfx?.('ui_ok');msg.textContent='Botões de volta ao padrão.';}},el('span','','Restaurar padrão'));
    const x=btn('x',()=>{if(cap){cap=null;queue=[];hook.capturing=false;help();return;}close();},'Voltar');
    e.append(el('div','panel sp ptest',el('header','ph',el('h2','','Testar controle'),x),el('div','pbody',el('p','pt-n',name,' ',kind),msg,el('div','pt-grid',el('div','pt-live',el('div','pt-lamps',...lamps),el('div','pt-sticks',sticks[0].w,sticks[1].w),raw),el('div','',list,el('div','pt-btns',wiz,rst))))));
    root.append(e);const M=menus.open(e,{back:close,first:()=>x});paint();help();
    if(wizard)setTimeout(()=>{if(isOpen&&padId)start([...ACTIONS.map(a=>a[0]),...Object.keys(AXN)]);},600);
  };
}
