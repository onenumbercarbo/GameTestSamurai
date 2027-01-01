// Abertura em estilo filme curto ilustrado: quadros pictóricos com movimento de câmera (Ken Burns),
// partículas atmosféricas em canvas 2D, transições de cinema, áudio e legendas narradas por Tae.
import {CUT} from './story_lore.js';
import {LIBERTOS,RESGATADOS} from './story_regioes.js';
import {AFOGADOS} from './story_alagada.js';
import {GELADOS} from './story_montanha.js';
import {CINZENTOS} from './story_castelo.js';

const ABORT=Symbol('pular');
const LINE=Object.fromEntries(CUT.map(c=>[c.id,c.lines]));
const WHO=Object.fromEntries(CUT.map(c=>[c.id,c.who||'Tae']));
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const ss=k=>k*k*(3-2*k),clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;

const BASE='assets/intro/';
const FRAMES={
  paz:BASE+'01_paz.webp',
  sinos:BASE+'02_sinos.webp',
  origem:BASE+'02b_origem.webp',
  nevoa:BASE+'03_nevoa.webp',
  familias:BASE+'04_familias.webp',
  voz:BASE+'05_voz.webp',
  portao:BASE+'06_portao.webp',
  escada:BASE+'07_escada.webp',
  queda:BASE+'08_queda.webp',
  jaulas:BASE+'09_jaulas.webp',
  olhos:BASE+'10_olhos.webp',
  tae:BASE+'11_tae.webp',
};

// pré-carrega os quadros para o filme tocar sem piscar
const imgCache=new Map();
function preload(key){
  if(!key||!FRAMES[key])return Promise.resolve(null);
  if(imgCache.has(key))return imgCache.get(key);
  const p=new Promise(res=>{
    const im=new Image();im.decoding='async';
    im.onload=()=>res(im);im.onerror=()=>res(null);
    im.src=FRAMES[key];
  });
  imgCache.set(key,p);return p;
}
function preloadAll(){for(const k of Object.keys(FRAMES))preload(k);}

export function createCutscene(G){
  // falas de libertação e resgate, de vez em quando; o primeiro de cada tipo fica para o sussurro que ensina
  const ear=(ev,lines,gap)=>{let last=null,n=0;G.bus?.on(ev,()=>{if(last===null){last=G.time;return;}if(G.time-last<gap)return;last=G.time;G.ui?.whisper?.(lines[n++%lines.length]);});};
  ear('foe:freed',LIBERTOS,40);
  {let last=null,n=0;G.bus?.on('villager:saved',()=>{const L=G.run?.region==='alagada'?AFOGADOS.map(a=>a.text):G.run?.region==='montanha'?GELADOS.map(a=>a.text):G.run?.region==='castelo'?CINZENTOS.map(a=>a.text):RESGATADOS;if(last===null){last=G.time;return;}if(G.time-last<45)return;last=G.time;G.ui?.whisper?.(L[n++%L.length]);});}

  let on=false,dead=false,ui=null,shotId=null,lineT=0,advance=false,fadeV=1,shake=0,flashV=0,slot=0;
  let mood='folhas',moodAmt=0,ct=0,canvas=null,ctx=null,parts=[],mists=[],cvW=0,cvH=0;
  const waits=new Set(),events=[],layers=[null,null];
  const sfx=(n,o)=>{try{G.audio.sfx(n,o);}catch(e){console.error(e);}};
  const music=n=>{try{G.audio.music(n);}catch(e){console.error(e);}};
  const amb=o=>{try{G.audio.ambience(o);}catch(e){console.error(e);}};
  const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

  const until=test=>new Promise((res,rej)=>{if(dead)return rej(ABORT);waits.add({test,res,rej});});
  const wait=s=>{let left=s;return until(dt=>(left-=dt)<=0);};
  const at=(sec,f)=>{let left=sec;events.push(dt=>{if((left-=dt)>0)return false;f();return true;});};
  const fade=(to,dur=.55)=>{const from=fadeV;let k=0;return until(dt=>{k=Math.min(1,k+dt/dur);fadeV=from+(to-from)*ss(k);ui.black.style.opacity=fadeV;return k>=1;});};

  async function say(text,big=false,who='Tae'){
    const c=big?ui.big:ui.cap;
    c.querySelector('small').textContent=who;
    (big?ui.cap:ui.big).hidden=true;c.hidden=false;
    c.querySelector('p').textContent=text;
    c.classList.remove('in');void c.offsetWidth;c.classList.add('in');
    let left=1.6+.046*text.length;lineT=0;advance=false;
    await until(dt=>{lineT+=dt;left-=dt;return left<=0||advance;});
    advance=false;
  }
  const hush=()=>{ui.cap.hidden=true;ui.big.hidden=true;};

  // ---- camadas de imagem com movimento Ken Burns e crossfade suave
  function showFrame(key,kb,{cross=0,filter='',tint=''}={}){
    slot^=1;
    const el=ui.imgs[slot],old=ui.imgs[slot^1];
    el.style.backgroundImage=`url("${FRAMES[key]}")`;
    el.style.filter=filter||'none';
    el.style.transition=cross>0?`opacity ${cross}s ease-in-out`:'none';
    el.style.opacity=cross>0?'0':'1';
    el.style.zIndex='2';old.style.zIndex='1';
    if(cross>0){old.style.transition='none';old.style.opacity='1';void el.offsetWidth;el.style.opacity='1';}
    else old.style.opacity='0';
    ui.tint.style.background=tint||'transparent';
    const A=kb.from,B=kb.to,dur=kb.dur||8,ease=kb.ease||ss;
    const state={t:0,dur,A,B,ease,el};
    layers[slot]=state;
    applyKB(state);
    if(cross>0){const prev=layers[slot^1];if(prev)prev.keep=cross;}
  }
  function applyKB(st){
    if(!st||!st.el)return;
    const cm=calm(),u=cm?.5:clamp(st.t/st.dur),k=st.ease(u);
    const sx=st.A[0]+(st.B[0]-st.A[0])*k;
    const px=st.A[1]+(st.B[1]-st.A[1])*k;
    const py=st.A[2]+(st.B[2]-st.A[2])*k;
    const sk=cm?0:shake*shake*1.4;
    const jx=sk?Math.sin(ct*58)*sk:0,jy=sk?Math.cos(ct*43)*sk*.7:0;
    const br=cm?0:Math.sin(ct*.42)*.22;
    st.el.style.transform=`translate3d(${(px+jx).toFixed(3)}%,${(py+jy+br).toFixed(3)}%,0) scale(${sx.toFixed(4)})`;
  }
  function setFilter(str,dur=2.5){
    const el=ui.imgs[slot];
    el.style.transition=`filter ${dur}s ease, opacity .5s ease-in-out`;
    el.style.filter=str;
  }

  // ---- partículas atmosféricas leves em canvas 2D
  function resizeCanvas(){
    if(!canvas)return;
    const dpr=Math.min(devicePixelRatio||1,1.5);
    cvW=Math.max(1,Math.round(innerWidth*dpr));
    cvH=Math.max(1,Math.round(innerHeight*dpr));
    canvas.width=cvW;canvas.height=cvH;
  }
  function setMood(kind,amt=1){
    if(mood===kind&&parts.length){moodAmt=amt;return;}
    mood=kind;moodAmt=amt;parts=[];mists=[];
    const count={folhas:18,nevoa:26,luta:34,chuva:60,aurora:28,none:0}[kind]||0;
    for(let i=0;i<count;i++)parts.push(spawnPart(kind,true));
    if(kind==='nevoa'||kind==='chuva'){
      for(let i=0;i<6;i++)mists.push({x:Math.random()*1.4-.2,y:.52+Math.random()*.42,r:.22+Math.random()*.18,v:.014+Math.random()*.018,p:Math.random()*6.28,a:.07+Math.random()*.08});
    }
  }
  function spawnPart(kind,randY){
    const y=randY?Math.random():kind==='aurora'?1.05:kind==='luta'?Math.random()*.9+.1:-.06;
    const x=Math.random()*1.1-.05;
    if(kind==='folhas')return{x,y,vx:.018+Math.random()*.028,vy:.032+Math.random()*.03,s:5+Math.random()*7,r:Math.random()*6.28,vr:(Math.random()-.5)*2.2,p:Math.random()*6.28,c:Math.random()<.55?'#d94b2b':'#eb9c38',a:.55+Math.random()*.35};
    if(kind==='nevoa')return{x,y,vx:(Math.random()-.5)*.012,vy:-.014-Math.random()*.02,s:1.6+Math.random()*2.8,p:Math.random()*6.28,c:'#9fd8ff',a:.18+Math.random()*.35};
    if(kind==='luta')return{x,y,vx:.08+Math.random()*.14,vy:-.06-Math.random()*.1,s:2+Math.random()*3.2,p:Math.random()*6.28,c:Math.random()<.45?'#ffbf66':'#c8eeff',a:.45+Math.random()*.45};
    if(kind==='chuva')return{x,y,vx:-.09-.04*Math.random(),vy:.68+.34*Math.random(),len:.028+.028*Math.random(),c:Math.random()<.16?'#ffb870':'#a8c4dc',a:.18+Math.random()*.24,ash:Math.random()<.16};
    return{x,y,vx:(Math.random()-.5)*.01,vy:-.022-Math.random()*.026,s:1.6+Math.random()*3,p:Math.random()*6.28,c:Math.random()<.65?'#ffe2a4':'#ffd2c2',a:.22+Math.random()*.45};
  }
  function drawFX(dt){
    if(!ctx||calm())return;
    ctx.clearRect(0,0,cvW,cvH);
    const k=Math.min(cvW,cvH)/720;
    // véus lentos de névoa
    for(const m of mists){
      m.x+=m.v*dt;if(m.x>1.35)m.x=-.35;
      const cx=m.x*cvW,cy=(m.y+Math.sin(ct*.35+m.p)*.018)*cvH,rx=m.r*cvW,ry=m.r*cvH*.6;
      const g=ctx.createRadialGradient(cx,cy,0,cx,cy,rx);
      const col=mood==='chuva'?'110,145,180':'140,195,235';
      g.addColorStop(0,`rgba(${col},${m.a*moodAmt})`);g.addColorStop(1,`rgba(${col},0)`);
      ctx.save();ctx.translate(cx,cy);ctx.scale(1,ry/rx);ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx,0,6.283);ctx.fill();ctx.restore();
    }
    for(let i=0;i<parts.length;i++){
      const p=parts[i];
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      if(mood==='folhas'){
        p.x+=Math.sin(ct*1.3+p.p)*.012*dt;p.r+=p.vr*dt;
        if(p.y>1.08||p.x>1.12){parts[i]=spawnPart(mood,false);continue;}
        ctx.save();ctx.translate(p.x*cvW,p.y*cvH);ctx.rotate(p.r);
        ctx.globalAlpha=p.a*moodAmt;ctx.fillStyle=p.c;
        ctx.beginPath();ctx.ellipse(0,0,p.s*k,p.s*.42*k,0,0,6.283);ctx.fill();ctx.restore();
      }else if(mood==='chuva'){
        if(p.ash){
          p.vy=.045;p.vx=-.02+Math.sin(ct+p.p)*.012;
          if(p.y>1.06||p.x<-.06){parts[i]=spawnPart(mood,false);continue;}
          ctx.globalAlpha=p.a*1.4*moodAmt;ctx.fillStyle=p.c;
          ctx.beginPath();ctx.arc(p.x*cvW,p.y*cvH,2.2*k,0,6.283);ctx.fill();
        }else{
          if(p.y>1.1||p.x<-.08){parts[i]=spawnPart(mood,false);continue;}
          ctx.globalAlpha=p.a*moodAmt;ctx.strokeStyle=p.c;ctx.lineWidth=Math.max(1,1.1*k);
          ctx.beginPath();ctx.moveTo(p.x*cvW,p.y*cvH);ctx.lineTo((p.x+p.vx*p.len*1.6)*cvW,(p.y+p.vy*p.len*.9)*cvH);ctx.stroke();
        }
      }else{
        p.x+=Math.sin(ct*.8+p.p)*.008*dt;
        if(p.y<-.08||p.x>1.12||p.x<-.12){parts[i]=spawnPart(mood,false);continue;}
        const pulse=.55+.45*Math.sin(ct*2.6+p.p);
        ctx.globalAlpha=p.a*pulse*moodAmt;ctx.fillStyle=p.c;
        ctx.beginPath();ctx.arc(p.x*cvW,p.y*cvH,p.s*k,0,6.283);ctx.fill();
      }
    }
    ctx.globalAlpha=1;
  }

  // ---- os 12 momentos da abertura (mesmas falas exatas de story_lore.js)
  async function paz(){
    shotId='paz';await preload('paz');preloadAll();
    setMood('folhas',.85);music('casa');amb({time:'entardecer',weather:'limpo',kind:'home'});
    showFrame('paz',{from:[1.06,-1.6,0.4],to:[1.12,1.4,-0.8],dur:14});
    await fade(0,.85);
    await say(LINE.paz[0]);
    await say(LINE.paz[1]);
    await fade(1,.6);hush();
  }
  async function sinos(){
    shotId='sinos';await preload('sinos');
    setMood('folhas',.55);music(null);
    showFrame('sinos',{from:[1.04,0.8,0.6],to:[1.13,-1.2,-0.8],dur:8.5},
      {tint:'linear-gradient(to bottom, rgba(20,38,68,.12), rgba(10,18,32,.22))'});
    sfx('bell',{pitch:1.25});
    at(1.15,()=>sfx('bell',{pitch:1.1,vol:.6}));
    at(2.25,()=>sfx('bell',{pitch:.95,vol:.32}));
    at(2.4,()=>{amb(null);setMood('folhas',.2);setFilter('saturate(.72) brightness(.88) hue-rotate(-8deg)',3.8);});
    await fade(0,.55);
    const l=say(LINE.sinos[0]);l.catch(()=>{});
    await wait(4.4);await l;
    await fade(1,.6);hush();
  }
  async function origem(){
    shotId='origem';await preload('origem');
    setMood('nevoa',.72);amb({time:'entardecer',weather:'nevoa',kind:'arena'});
    showFrame('origem',{from:[1.06,0.4,1.6],to:[1.15,-0.8,-1.1],dur:13.5},
      {tint:'linear-gradient(to top, rgba(64,28,16,.28), rgba(14,26,48,.16) 55%, rgba(8,14,26,.22))'});
    sfx('bell',{pitch:.62,vol:.38});
    at(2.8,()=>{shake=.1;});
    await fade(0,.7);
    await say(LINE.origem[0]);
    await say(LINE.origem[1]);
    await fade(1,.55);hush();
  }
  async function nevoa(){
    shotId='nevoa';await preload('nevoa');
    setMood('nevoa',1);music('boss');
    showFrame('nevoa',{from:[1.05,-1.0,-1.4],to:[1.15,0.6,1.2],dur:14},
      {tint:'linear-gradient(to top, rgba(16,32,60,.36), transparent 48%)'});
    at(4.5,()=>{shake=.16;});
    await fade(0,.65);
    await say(LINE.nevoa[0]);
    await say(LINE.nevoa[1]);
    await fade(1,.5);hush();
  }
  async function familias(){
    shotId='familias';await preload('familias');
    setMood('nevoa',.9);sfx('alert');
    showFrame('familias',{from:[1.08,1.8,0.4],to:[1.16,-1.4,-0.8],dur:9});
    for(const t_ of[1.2,2.0,3.1,4.0])at(t_,()=>sfx('hit',{vol:.42,pitch:.62}));
    await fade(0,.45);
    const l=say(LINE.familias[0]);l.catch(()=>{});
    await wait(3.0);await l;
    await fade(1,.5);hush();
  }
  async function voz(){
    shotId='voz';await preload('voz');
    setMood('nevoa',.45);music(null);amb(null);
    showFrame('voz',{from:[1.03,0,0.4],to:[1.12,0,-0.4],dur:7},
      {tint:'radial-gradient(circle at 50% 62%, transparent 25%, rgba(4,8,16,.52) 100%)'});
    await fade(0,.55);
    await wait(.75);
    await say(LINE.voz[0],false,WHO.voz);
    await wait(.4);
  }
  async function portao(){
    shotId='portao';await preload('portao');
    setMood('nevoa',1.0);music('boss');sfx('cage');
    at(.08,()=>{sfx('alert');shake=.32;flashV=.42;});
    showFrame('portao',{from:[1.16,0,-0.6],to:[1.05,0,0.4],dur:7.5},{cross:.38});
    const l=say(LINE.portao[0]);l.catch(()=>{});
    await wait(3.6);await l;
    await fade(1,.4);hush();
  }
  async function escada(){
    shotId='escada';await preload('escada');preload('queda');
    setMood('luta',1.0);
    showFrame('escada',{from:[1.06,-1.4,0.8],to:[1.18,1.2,-0.8],dur:7.5},
      {tint:'radial-gradient(circle at 58% 42%, transparent 45%, rgba(6,10,20,.42) 100%)'});
    at(.6,()=>sfx('swing'));
    at(1.15,()=>{sfx('hit');shake=.24;flashV=.28;});
    at(2.15,()=>sfx('swing_heavy'));
    at(2.75,()=>{sfx('hit_heavy');shake=.34;flashV=.35;});
    at(4.0,()=>sfx('bow_shoot'));
    at(4.55,()=>{sfx('arrow_hit');shake=.28;flashV=.22;});
    await fade(0,.35);
    await say(LINE.escada[0]);
    // virada dramática: Ren cai de joelhos apoiado na espada fincada na pedra
    music(null);setMood('chuva',1.0);sfx('hit_heavy',{vol:.55});sfx('cloth');
    showFrame('queda',{from:[1.05,1.2,0.5],to:[1.14,-0.8,-0.6],dur:7.5},{cross:.85,
      tint:'linear-gradient(to top, rgba(8,14,28,.45), transparent 55%)'});
    await wait(.5);
    await say(LINE.escada[1]);
    await wait(.6);
    await fade(1,.65);hush();
  }
  async function jaulas(){
    shotId='jaulas';await preload('jaulas');
    setMood('nevoa',.85);sfx('cage',{vol:.75});
    showFrame('jaulas',{from:[1.04,1.2,0],to:[1.12,-1.0,-0.5],dur:8.5},
      {tint:'radial-gradient(circle at 38% 44%, transparent 32%, rgba(8,16,28,.42) 100%)'});
    await fade(0,.6);
    await say(LINE.jaulas[0]);
    await fade(1,.7);hush();
  }
  async function sino(){
    shotId='sino';setMood('none',0);music(null);amb(null);
    await wait(1.25);
    sfx('bell');
    await wait(.7);
    await say(LINE.sino[0],true);
    hush();await wait(.25);
  }
  async function olhos(){
    shotId='olhos';await preload('olhos');preload('tae');
    setMood('aurora',.95);sfx('bell',{pitch:.84});music('titulo');
    showFrame('olhos',{from:[1.06,1.0,0.4],to:[1.14,-0.6,-0.4],dur:7.5},
      {tint:'radial-gradient(circle at 65% 32%, rgba(255,214,150,.18), transparent 55%)'});
    await fade(0,.9);
    await wait(.65);
    await say(LINE.olhos[0]);
    await wait(.45);
    await fade(1,.6);hush();
  }
  async function tae(){
    shotId='tae';await preload('tae');
    setMood('aurora',1.0);amb({time:'aurora',weather:'limpo',kind:'home'});
    showFrame('tae',{from:[1.14,0,1.2],to:[1.03,0,-0.6],dur:14},
      {tint:'linear-gradient(to bottom, rgba(18,16,28,.22), transparent 36%, rgba(8,10,14,.28) 100%)'});
    await fade(0,.9);
    await say(LINE.tae[0]);
    const title=make('div','cut-title');
    title.append(make('span',null,'Névoa de'),make('b',null,'Kurogane'),make('i'));
    ui.el.append(title);
    sfx('bell');
    await say(LINE.tae[1]);
    hush();await wait(2.2);
    await fade(1,.9);
    title.remove();
  }

  const SHOTS=[paz,sinos,origem,nevoa,familias,voz,portao,escada,jaulas,sino,olhos,tae];

  // ---- tela
  function mount(){
    const el=make('div','cut cut-film');
    const stage=make('div','cut-stage');
    const imgA=make('div','cut-img'),imgB=make('div','cut-img'),tint=make('div','cut-tint');
    canvas=make('canvas','cut-fx');ctx=canvas.getContext('2d');
    const flash=make('div','cut-flash'),black=make('div','cut-black');
    const cap=make('div','cut-cap'),big=make('div','cut-big'),skip=make('button','cut-skip','Pular');
    for(const c of[cap,big]){c.append(make('small',null,'Tae'),make('p'));c.hidden=true;c.setAttribute('aria-live','polite');}
    skip.type='button';skip.addEventListener('pointerdown',e=>e.stopPropagation());skip.addEventListener('click',e=>{e.stopPropagation();abort();});
    stage.append(imgA,imgB,tint,canvas);
    el.append(stage,flash,black,make('i','cut-bar top'),make('i','cut-bar bot'),cap,big,skip);
    const next=()=>{if(lineT>.25)advance=true;};
    el.addEventListener('pointerdown',e=>{e.preventDefault();next();});
    const key=e=>{if(e.code==='Tab'||(e.target===skip&&(e.code==='Enter'||e.code==='Space')))return;e.preventDefault();e.stopPropagation();if(!e.repeat)next();};
    addEventListener('keydown',key,true);
    addEventListener('resize',resizeCanvas);
    document.body.append(el);
    resizeCanvas();
    black.style.opacity=fadeV=1;
    ui={el,stage,imgs:[imgA,imgB],tint,flash,black,cap,big,next,
      remove(){removeEventListener('keydown',key,true);removeEventListener('resize',resizeCanvas);el.remove();canvas=null;ctx=null;}};
  }
  function abort(){if(!on||dead)return;dead=true;for(const w of waits)w.rej(ABORT);waits.clear();}

  return{
    get active(){return on;},
    get shot(){return on?shotId:null;},
    skip:abort,
    async play({first=false}={}){
      if(on)return;
      on=true;dead=false;shake=0;flashV=0;ct=0;slot=0;parts=[];mists=[];layers[0]=layers[1]=null;events.length=0;
      G.state='cut';G.ui.hud(false);G.ui.setPrompt(null);G.input.reset();G.input.unlockPointer();
      mount();
      try{
        for(const f of SHOTS){events.length=0;await f();}
      }catch(e){
        if(e!==ABORT)console.error('abertura',e);
      }finally{
        waits.clear();events.length=0;G.focus=0;
        try{await G.ui.fade(true,0);}catch(e){console.error(e);}
        ui?.remove();ui=null;shotId=null;on=false;G.input.reset();G.state='choice';
      }
    },
    update(dt){
      if(!on||dead)return;
      const I=G.input;if(I.device==='pad'){if(['dodge','light','heavy','interact'].some(n=>I.pressed(n)))ui.next();}
      ct+=dt;shake=Math.max(0,shake-dt*.9);
      if(flashV>0){flashV=Math.max(0,flashV-dt*1.9);if(ui?.flash)ui.flash.style.opacity=flashV.toFixed(3);}
      try{
        for(let i=0;i<events.length;i++){const e=events[i];if(e(dt)){const j=events.indexOf(e);if(j>=0){events.splice(j,1);i--;}}}
        for(const st of layers){if(!st)continue;st.t+=dt;applyKB(st);}
        drawFX(dt);
      }catch(e){console.error('cena',e);}
      for(const w of [...waits]){if(!waits.has(w))continue;if(w.test(dt)){waits.delete(w);w.res();}}
    },
    camera(){return false;}
  };
}
