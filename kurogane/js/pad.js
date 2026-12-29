// Controle (gamepad): leitura e tradução para o padrão W3C, ações, menus, câmera, vibração, avisos e ícones.
// A ordem "padrão" é a do W3C: 0 baixo, 1 direita, 2 esquerda, 3 cima, 4/5 ombros, 6/7 gatilhos, 8 select, 9 start, 10/11 analógicos, 12-15 direcional, 16 centro.

// ação, botões padrão, nome na tela
export const ACTIONS=[['dodge',[0],'Esquivar (e confirmar)'],['interact',[1],'Interagir (e voltar)'],['light',[2],'Ataque leve'],['heavy',[3,7],'Ataque pesado'],['guard',[4],'Aparar e bloquear'],
  ['lock',[5,11],'Travar a mira'],['bow',[6],'Arco'],['sprint',[10],'Correr'],['heal',[12],'Curar'],['pause',[9],'Pausar']];
const KEY={light:['Clique','X'],heavy:['Dir.','Y'],guard:['F','LB'],dodge:['Espaço','A'],bow:['R','LT'],heal:['Q','↑'],lock:['T','RB'],interact:['E','B'],sprint:['Shift','L3'],pause:['Esc','≡'],ok:['Enter','A'],back:['Esc','B']};

// ------- identificação
export function padInfo(id=''){
  const s=String(id);let m=/vendor:\s*([0-9a-f]{1,4})\s*product:\s*([0-9a-f]{1,4})/i.exec(s)||/^([0-9a-f]{1,4})-([0-9a-f]{1,4})-/i.exec(s);
  let vid=m?m[1].toLowerCase().padStart(4,'0'):'',pid=m?m[2].toLowerCase().padStart(4,'0'):'';
  if(!vid){if(/dualshock|dualsense|playstation/i.test(s))vid='054c';else if(/8bitdo/i.test(s))vid='2dc8';else if(/xbox|xinput/i.test(s))vid='045e';else if(/pro controller|joy-con/i.test(s))vid='057e';}
  let name,type={'054c':'sony','2dc8':'8bitdo','057e':'switch','045e':'xbox'}[vid]||'';
  if(type==='sony')name=pid==='0ce6'||/dualsense(?! edge)/i.test(s)?'DualSense':pid==='0df2'||/dualsense edge/i.test(s)?'DualSense Edge':/^(05c4|09cc|0ba0)$/.test(pid)||/dualshock ?4/i.test(s)?'DualShock 4':'Controle PlayStation';
  else if(type==='8bitdo')name=/ultimate/i.test(s)?'8BitDo Ultimate':'Controle 8BitDo';
  else if(type==='switch')name='Pro Controller (modo Switch)';
  else if(type==='xbox')name='Controle Xbox';
  else name=(s.replace(/\s*\(.*$/,'').trim()||'Controle').slice(0,40);
  return{vid,pid,type,name,family:type==='sony'?'ps':'xbox'};
}

// ------- tabelas para quando o navegador não traduz (mapping ''). Cada item é o índice bruto do botão padrão 0..16; -1 = não há.
const HID_SONY={b:[1,2,0,3,4,5,6,7,8,9,10,11,-1,-1,-1,-1,12],axes:[0,1,2,5],trig:[3,4],hid:true};          // Windows/macOS: relatório HID (□ ✕ ○ △)
const LNX_SONY={b:[0,1,3,2,4,5,6,7,8,9,11,12,-1,-1,-1,-1,10],axes:[0,1,3,4],trig:[2,5]};                  // Linux (hid-sony / hid-playstation)
const DINPUT={b:[0,1,3,4,6,7,8,9,10,11,13,14,-1,-1,-1,-1,12],axes:[0,1,2,3],trig:[5,4]};                  // 8BitDo D-input e Xbox por Bluetooth (15 botões)
const XPAD={b:[0,1,2,3,4,5,-1,-1,6,7,9,10,-1,-1,-1,-1,8],axes:[0,1,3,4],trig:[2,5]};                      // Linux xpad (11 botões, gatilhos em eixos)
const SWITCH_LNX={b:[0,1,3,2,5,6,7,8,9,10,12,13,-1,-1,-1,-1,11],axes:[0,1,2,3]};                          // Linux hid-nintendo
const PLAIN={b:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16],axes:[0,1,2,3]};                                // Switch HID e desconhecidos
export function padLayout(gp,info){
  const nb=gp.buttons.length,na=gp.axes.length;
  if(gp.mapping==='standard')return{...PLAIN,std:true,known:true};
  let L=null;
  if(info.type==='sony')L=na===8&&nb<=13?LNX_SONY:HID_SONY;
  else if(info.type==='8bitdo')L=nb<=11&&na>=8?XPAD:DINPUT;
  else if(info.type==='xbox')L=nb>=15?DINPUT:XPAD;
  else if(info.type==='switch')L=na===6&&nb===14?SWITCH_LNX:PLAIN;
  const known=!!L;L={...(L||PLAIN),known};
  // HID cru no Chrome (10 eixos): analógico direito em Z/Rz e direcional num único eixo (o 9)
  if(na>=10){L.hat1=9;if(L===DINPUT||info.type==='8bitdo')L.axes=[0,1,2,5];}
  else if(info.type&&info.type!=='switch'&&(na===8||(na>=6&&L.hid&&nb<=14)))L.hat2=[na-2,na-1];
  else if(info.type==='switch'&&na===6)L.hat2=[4,5];
  return L;
}
const bv=(gp,i)=>{const b=gp.buttons[i];return b?(b.pressed?Math.max(b.value||0,1):b.value||0):0;};
// fonte escolhida no remapeamento: "b3" botão, "a2+"/"a2-" metade de eixo, "a9=-1.00" posição de direcional
export function srcDown(gp,src){
  if(src[0]==='b')return bv(gp,+src.slice(1))>.4;
  let m=/^a(\d+)=(-?[\d.]+)$/.exec(src);if(m)return Math.abs((gp.axes[+m[1]]??9)-+m[2])<.1;
  m=/^a(\d+)([+-])$/.exec(src);if(!m)return false;const v=gp.axes[+m[1]]||0;return m[2]==='+'?v>.1:v<-.6;
}
// estado no formato padrão: 17 botões (bool) e 4 eixos
export function readPad(gp,L){
  const b=L.b.map(i=>i>=0&&bv(gp,i)>.4),a=L.axes.map(i=>gp.axes[i]||0);
  if(L.trig)L.trig.forEach((ax,k)=>{if((gp.axes[ax]||0)>.1)b[6+k]=true;});
  if(L.hat1!=null){const v=gp.axes[L.hat1];if(v!=null&&v>=-1.01&&v<=1.01){const h=Math.round((v+1)*3.5);b[12]=h===7||h<=1;b[15]=h>=1&&h<=3;b[13]=h>=3&&h<=5;b[14]=h>=5;}}
  if(L.hat2){const x=gp.axes[L.hat2[0]]||0,y=gp.axes[L.hat2[1]]||0;b[12]=b[12]||y<-.5;b[13]=b[13]||y>.5;b[14]=b[14]||x<-.5;b[15]=b[15]||x>.5;}
  return{b,a};
}
// zona morta radial; devolve [x,y] com módulo 0..1 elevado à curva
export function stick(x,y,curve=1,dz=.14,out=.95){const m=Math.hypot(x,y);if(m<=dz)return[0,0];const k=Math.pow(Math.min(1,(m-dz)/(out-dz)),curve)/m;return[x*k,y*k];}

// ------- ícones (SVG e CSS próprios)
const svg=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const PSF={dodge:['cross','<path d="M7.5 7.5l9 9M16.5 7.5l-9 9"/>'],interact:['circle','<circle cx="12" cy="12" r="5.6"/>'],light:['square','<rect x="7" y="7" width="10" height="10"/>'],heavy:['triangle','<path d="M12 5.8l6 10.6H6z"/>']};
const DPAD=svg('<path class="dp" d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/><path class="arm" d="M9 3h6v7H9z"/>');
const NAMES={ps:{dodge:'Cruz',interact:'Círculo',light:'Quadrado',heavy:'Triângulo',guard:'L1',lock:'R1',bow:'L2',sprint:'L3',heal:'Direcional para cima',pause:'Options',l1:'L1',r1:'R1',r2:'R2',r3:'R3'},
  xbox:{dodge:'A',interact:'B',light:'X',heavy:'Y',guard:'LB',lock:'RB',bow:'LT',sprint:'L3',heal:'Direcional para cima',pause:'Menu',l1:'LB',r1:'RB',r2:'RT',r3:'R3'}};
const BTN_ACT=['dodge','interact','light','heavy','guard','lock','bow','r2',null,'pause','sprint','r3','heal'];
export function glyphHTML(a,fam){
  if(a==='ok')a='dodge';if(a==='back')a='interact';
  const n=NAMES[fam][a]||a;
  if(a==='heal')return`<i class="g dpad" title="${n}">${DPAD}</i>`;
  if(a==='pause')return`<i class="g pill" title="${n}">${svg('<path d="M7 8h10M7 12h10M7 16h10"/>')}</i>`;
  if(PSF[a]){if(fam==='ps')return`<i class="g rnd ps-${PSF[a][0]}" title="${n}">${svg(PSF[a][1])}</i>`;return`<i class="g rnd xb-${n}" title="${n}">${n}</i>`;}
  return`<i class="g ${a==='sprint'||a==='r3'?'stk3':'pill'}" title="${n}">${n}</i>`;
}

export function createPad(G,I){
  const root=document.documentElement,S=()=>G.settings||{};
  if(!document.getElementById('pad-css')){const l=document.createElement('link');l.id='pad-css';l.rel='stylesheet';l.href=new URL('./pad.css',import.meta.url).href;document.head.append(l);}
  const st=new Map();// por índice: estado anterior
  let active=-1,blocked=false,swapT=0,swapDir=0,sprintLatch=false,rep={k:null,t:0},prevAct={},holdT=0,holdBtn=-1,lastSound=null,soundHint=null,titleWait=false,opening=false,info=null,lastFam='';
  const P={get info(){return info;},get index(){return active;},get blocked(){return blocked;},layout:null};

  // ---- aviso próprio (fica por cima de qualquer tela)
  let note=null,noteT=0;
  const notice=P.notice=(t,ms=3200)=>{if(!note){note=document.createElement('div');note.className='pad-note';note.setAttribute('role','status');document.body.append(note);}note.textContent=t;note.classList.add('on');noteT=ms/1000;};

  // ---- ícones que se atualizam sozinhos: qualquer elemento com data-g
  const family=P.family=()=>{const f=S().glyphs;return f==='ps'||f==='xbox'?f:info?.family||'xbox';};
  const fill=e=>{const a=e.dataset.g;if(I.device==='pad'){e.innerHTML=glyphHTML(a,family());e.classList.add('gp');}else{e.textContent=KEY[a]?.[0]??'';e.classList.remove('gp');}};
  P.key=(a,e)=>{e=e||document.createElement('span');e.classList.add('gk');e.dataset.g=a;fill(e);return e;};
  P.icon=(a,e)=>{e=e||document.createElement('span');e.classList.add('gk','gp','fixed');e.dataset.f=a;e.innerHTML=glyphHTML(a,family());return e;};// sempre o do controle
  P.refresh=()=>{const k=I.device+family();if(k===lastFam)return;lastFam=k;root.dataset.dev=I.device;root.dataset.fam=family();
    for(const e of document.querySelectorAll('[data-g]'))fill(e);for(const e of document.querySelectorAll('[data-f]'))e.innerHTML=glyphHTML(e.dataset.f,family());};
  P.label=()=>I.device+family();

  // ---- remapeamento, guardado nos ajustes por modelo de controle
  const maps=()=>{try{return JSON.parse(S().padMap||'{}')||{};}catch{return{};}};
  P.mapOf=id=>maps()[id]||{};
  P.setMap=(id,m)=>{const all=maps();if(m&&Object.keys(m).length)all[id]=m;else delete all[id];G.settings.padMap=JSON.stringify(all);G.meta?.save?.();};

  // ---- vibração
  let vibT=0,vibS=0;
  P.rumble=(strong,weak,ms)=>{
    if(S().vibra===false||I.device!=='pad')return false;const now=performance.now(),q=strong+weak*.6;if(now<vibT&&q<vibS)return false;
    let gp=null;try{gp=navigator.getGamepads()[active];}catch{}if(!gp)return false;
    try{const v=gp.vibrationActuator;if(v?.playEffect){v.playEffect(v.type||'dual-rumble',{startDelay:0,duration:ms,strongMagnitude:strong,weakMagnitude:weak})?.catch?.(()=>{});}
      else if(gp.hapticActuators?.[0]?.pulse){gp.hapticActuators[0].pulse(Math.max(strong,weak),ms)?.catch?.(()=>{});}else return false;}catch{return false;}
    vibT=now+ms;vibS=q;return true;};
  let hooked=false;
  function hook(){
    if(hooked||!G.audio||!G.bus)return;hooked=true;const on=(e,f)=>G.bus.on(e,d=>{try{f(d||{});}catch(x){console.error('pad',x);}});
    on('enemy:hit',d=>{if(d.kind==='burn'||(d.enemy?.allyHit&&d.enemy.allyHit.t===G.time))return;const big=d.crit||d.kind==='heavy'||d.kind==='finisher';P.rumble(big?.55:.2,big?.6:.35,big?120:60);});
    on('player:parry',()=>P.rumble(.35,1,110));
    on('player:hit',d=>{const boss=d.from?.kind==='boss';P.rumble(boss?1:.75,boss?.8:.45,boss?280:170);});
    on('boss:phase',()=>P.rumble(.8,.4,450));on('boss:start',()=>P.rumble(.7,.3,400));on('boss:death',()=>P.rumble(.9,.6,600));
    const sfx=G.audio.sfx;G.audio.sfx=(n,o)=>{if(n==='bell'||n==='gong'||n==='bell_up')P.rumble(.9,.25,520);return sfx(n,o);};// a badalada
  }

  // ---- menus
  const menu=k=>I.fireMenu(k);
  function scroller(){const L=document.querySelectorAll('#ui .scr:not(.out)'),top=L[L.length-1];if(!top)return null;let best=null;
    for(const e of [top,...top.querySelectorAll('*')]){if(e.scrollHeight>e.clientHeight+4&&e.clientHeight>60&&/(auto|scroll)/.test(getComputedStyle(e).overflowY)){if(!best||e.clientHeight>best.clientHeight)best=e;}}return best;}
  // título: o navegador pode não aceitar o botão do controle como gesto para liberar o som
  function titleOk(){
    if(titleWait)return;if(soundHint||navigator.userActivation?.hasBeenActive){try{G.audio.unlock();}catch{}menu('ok');return;}
    titleWait=true;try{G.audio.unlock();}catch{}
    setTimeout(()=>{titleWait=false;if(G.state!=='title')return;if(!G.audio.blocked){menu('ok');return;}
      soundHint=document.createElement('button');soundHint.type='button';soundHint.className='pad-sound';soundHint.textContent='Clique uma vez para ligar o som';const s=document.createElement('small');s.textContent='ou aperte o botão de novo para seguir sem som';soundHint.append(s);
      soundHint.addEventListener('click',()=>{try{G.audio.unlock();}catch{}soundHint.remove();});document.body.append(soundHint);},250);
  }

  // ---- entrada e saída de controles
  function releaseAll(){for(const [a] of ACTIONS)I.release(a,'pad');prevAct={};sprintLatch=false;rep.k=null;}
  function connected(gp,s){const n=s.info.name;notice(`Controle conectado: ${n}`);
    if(!s.L.known&&!Object.keys(P.mapOf(gp.id)).length){notice(`Controle não reconhecido: configure os botões em Opções, Controles, Testar controle`,7000);if((G.state==='title'||G.state==='play'&&G.atHome)&&G.padTest){opening=true;setTimeout(()=>{opening=false;G.padTest?.(true);},50);}}}

  P.poll=(dt=1/60)=>{
    const out={x:0,y:0};hook();
    let list=[];
    try{if(document.featurePolicy&&!document.featurePolicy.allowsFeature('gamepad'))throw 0;list=[...(navigator.getGamepads?.()||[])];blocked=false;}
    catch{if(!blocked){blocked=true;releaseAll();st.clear();active=-1;info=null;if(!G.isTouch)notice('Abra pelo link público para usar controle',8000);}list=[];}
    if(noteT>0&&(noteT-=dt)<=0)note.classList.remove('on');
    if(soundHint&&(!G.audio.blocked||G.state!=='title')){soundHint.remove();if(!G.audio.blocked)soundHint=null;}
    // lê todos; vale o último que mexeu
    const seen=new Set();let mover=-1,edgeB=[];
    for(const gp of list){if(!gp||!gp.connected)continue;seen.add(gp.index);let s=st.get(gp.index);const fresh=!s||s.id!==gp.id;
      if(fresh){const nf=padInfo(gp.id);s={id:gp.id,info:nf,L:padLayout(gp,nf),b:[],raw:[],a:null};st.set(gp.index,s);}
      const r=readPad(gp,s.L),m=P.mapOf(gp.id);
      for(const k of ['lx','ly','rx','ry'])if(m[k]){const x=/^a(\d+)([+-])$/.exec(m[k]);if(x)r.a['lx ly rx ry'.split(' ').indexOf(k)]=(gp.axes[+x[1]]||0)*(x[2]==='+'?1:-1);}
      const raw=gp.buttons.map((_,i)=>bv(gp,i)>.4);
      let act=raw.some((v,i)=>v&&!s.raw[i])||r.b.some((v,i)=>v&&!s.b[i]);
      if(!act&&s.a)act=r.a.some((v,i)=>Math.abs(v)>.3&&Math.abs(v-s.a[i])>.04);
      if(!act&&s.a)act=Math.hypot(r.a[0],r.a[1])>.5||Math.hypot(r.a[2],r.a[3])>.5;
      s.edge=r.b.map((v,i)=>v&&!s.b[i]);s.b=r.b;s.raw=raw;s.a=r.a;s.r=r;s.gp=gp;s.map=m;
      if(fresh)connected(gp,s);
      if(act&&(mover<0||gp.index===active))mover=gp.index;
    }
    for(const [i,s] of st)if(!seen.has(i)){st.delete(i);if(i===active){releaseAll();active=-1;notice(`Controle desconectado: ${s.info.name}`,4000);info=null;
        if(G.state==='play'){I.press('pause','paddc');I.release('pause','paddc');}I.device=G.isTouch?'touch':'kbm';}else notice(`Controle desconectado: ${s.info.name}`);}
    if(mover>=0){if(mover!==active){releaseAll();active=mover;}I.device='pad';}
    if(active<0&&st.size)active=st.keys().next().value;
    const s=st.get(active);info=s?.info||null;P.layout=s?.L||null;P.refresh();
    if(!s)return out;
    const {b,a}=s.r,gp=s.gp,m=s.map;
    // ações: cada uma junta seus botões (ou a fonte escolhida no remapeamento)
    const now={};for(const [name,def] of ACTIONS){const taken=Object.entries(m).filter(([k])=>k!==name).map(([,v])=>v);
      now[name]=m[name]?srcDown(gp,m[name]):def.some(i=>b[i]&&!taken.includes('b'+s.L.b[i]));}
    const edge={};for(const k in now)edge[k]=now[k]&&!prevAct[k];
    const anyEdge=Object.values(edge).some(Boolean)||s.edge.some(Boolean);
    const hookT=G.padHook,state=hookT?'choice':G.state;
    if(hookT){// tela de teste do controle: ela lê tudo
      for(const [k] of ACTIONS)I.release(k,'pad');prevAct=now;hookT.frame(s,now,dt);if(!hookT.nav||hookT.capturing){rep.k=null;return out;}}
    // ---- jogo
    if(state==='play'||state==='cut'){for(const [k] of ACTIONS){if(k==='sprint')continue;if(edge[k])I.press(k,'pad');else if(!now[k])I.release(k,'pad');}}
    else for(const [k] of ACTIONS)if(!now[k])I.release(k,'pad');
    prevAct=now;
    const [lx,ly]=stick(a[0],a[1]),[rx,ry]=stick(a[2],a[3]),lm=Math.hypot(lx,ly);
    if(state==='play'){
      out.x=lx;out.y=-ly;if(b[12]||b[13]||b[14]||b[15]){/* direcional fica para as ações */}
      // correr: apertar L3 vale até o analógico voltar ao centro
      if(edge.sprint)sprintLatch=true;if(lm<.35&&!now.sprint)sprintLatch=false;
      if(sprintLatch||now.sprint)I.press('sprint','pad');else I.release('sprint','pad');
      const locked=!!G.cam?.target;
      if(locked){// analógico direito troca de alvo: um toque, ou repete devagar se segurado
        const d=Math.abs(a[2])>.6?Math.sign(a[2]):0;swapT-=dt;
        if(d&&(d!==swapDir||swapT<=0)&&!G.player?.aiming){I.look.x+=d*240;swapT=.45;}
        if(d)swapDir=d;else if(Math.abs(a[2])<.35)swapDir=0;
      }else{// câmera em radianos por segundo, igual em qualquer taxa de quadros
        const [cx,cy]=stick(a[2],a[3],1.8),sens=S().padSens||1,k=dt*sens*(G.player?.aiming?.6:1)/(.0026*(S().sens||1));
        I.look.x+=cx*3.4*k;I.look.y+=cy*2.2*k*(S().padInvert?-1:1)*(S().invertY?-1:1);
      }
    }else sprintLatch=false;
    // ---- abertura: segurar um botão pula
    if(state==='cut'){
      for(const i of [0,1,9])if(s.edge[i]&&holdBtn<0){holdBtn=i;holdT=0;}
      if(holdBtn>=0){if(!b[holdBtn]){holdBtn=-1;holdT=0;}else if((holdT+=dt)>=.9){holdBtn=-1;holdT=0;G.cutscene?.skip();}}
      document.querySelector('.cut-skip')?.style.setProperty('--hold',Math.min(1,holdT/.9).toFixed(2));
    }else{holdBtn=-1;holdT=0;}
    // ---- menus
    if(state==='play'||state==='cut'){rep.k=null;return out;}
    if(state==='bench'){if(edge.dodge||edge.interact)document.querySelector('[data-pad-close]')?.click();return out;}
    if(state==='title'){if(anyEdge&&!opening)titleOk();return out;}
    if(state==='paused'&&edge.pause&&G.closePause){G.closePause();return out;}
    if(edge.dodge)menu('ok');
    if(edge.interact)menu('back');
    if(s.edge[4])menu('prev');if(s.edge[5])menu('next');
    const dir=b[12]||ly<-.55?'up':b[13]||ly>.55?'down':b[14]||lx<-.55?'left':b[15]||lx>.55?'right':null;
    if(dir!==rep.k){rep.k=dir;rep.t=.38;if(dir)menu(dir);}else if(dir&&(rep.t-=dt)<=0){rep.t=.11;menu(dir);}
    if(ry){const e=scroller();if(e)e.scrollTop+=ry*900*dt;}
    return out;
  };
  // mouse, teclado e dedo voltam a mandar nos ícones na hora
  const back=d=>{if(I.device!==d){I.device=d;P.refresh();}};
  addEventListener('keydown',()=>back('kbm'),true);
  addEventListener('pointerdown',e=>back(e.pointerType==='touch'?'touch':'kbm'),true);
  addEventListener('mousemove',e=>{if(I.device==='pad'&&Math.abs(e.movementX)+Math.abs(e.movementY)>6)back('kbm');});
  P.refresh();
  return P;
}
