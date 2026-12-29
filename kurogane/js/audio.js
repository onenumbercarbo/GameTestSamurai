// Áudio do jogo: barramentos, música adaptativa, ambiência e efeitos. Tudo é sintetizado aqui, sem arquivos.
import {SR,impulse} from './audio_synth.js';
import {SFX,NATURE,LOOPS} from './audio_sfx.js';
import {Bank,Deck,TRACKS,warmList} from './audio_music.js';
import {clamp} from './util.js';

const curve=v=>Math.pow(clamp(Number.isFinite(+v)?+v:.8),1.6);
const WATER=/agua|rio|lago|riacho|fonte|cascata|poco/,FIRE=/fogueira|fogo|tocha|acampamento|braseiro/;

/** opts.context aceita um OfflineAudioContext para testes. */
export function createAudio(G,opts={}){
  const off=!!opts.context,S=()=>G.settings||G.meta?.settings||{};
  let ctx=null,E=null,ready=false,unlockT=-1e9;
  let base=null,want=null,wantAt=0,decks=[],cur=null,ext=0,heat=0,alertOn=false,alertT=-99,calmT=-99,phase=1,paused=false,frame=0,clock=0,lastT=0,gap=.02;
  let amb={},ambCfg=null,natT=3,windT=0,flashT=9,warm=[],lastVol='';
  const live=[],lastAt={};const wall=()=>(typeof performance!=='undefined'?performance.now():0);

  function build(c){
    ctx=c;const g=(v,to)=>{const n=ctx.createGain();n.gain.value=v;if(to)n.connect(to);return n;};
    bank.ctx=ctx;E={ctx,bank,level:0};
    // mestre: soma -> compressor (limitador) -> curva de segurança -> saída
    const clip=ctx.createWaveShaper(),n=2049,cv=new Float32Array(n);for(let i=0;i<n;i++){const x=(i/(n-1)*2-1),a=Math.abs(x);cv[i]=Math.sign(x)*(a<.7?a:.7+.25*Math.tanh((a-.7)/.25));}clip.curve=cv;clip.connect(ctx.destination);
    const cp=ctx.createDynamicsCompressor();cp.threshold.value=-9;cp.knee.value=6;cp.ratio.value=14;cp.attack.value=.002;cp.release.value=.14;const post=g(.62,clip);cp.connect(post);
    E.master=g(1,cp);E.world=g(1,E.master);E.sfx=g(1,E.world);E.ui=g(1,E.master);E.amb=g(1,E.sfx);
    E.music=g(1,E.master);E.duck=g(1,E.music);const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=19000;lp.Q.value=.4;const hs=ctx.createBiquadFilter();hs.type='highshelf';hs.frequency.value=1700;hs.gain.value=4.5;lp.connect(hs);hs.connect(E.duck);E.lp=lp;E.musicIn=lp;
    // reverb único; o retorno da música e o dos efeitos passam pelo volume de cada um antes de entrar
    const rv=ctx.createConvolver(),len=G.quality==='baixa'?1.2:2.3,ir=impulse(len,ctx.sampleRate),b=ctx.createBuffer(2,ir[0].length,ctx.sampleRate);b.getChannelData(0).set(ir[0]);b.getChannelData(1).set(ir[1]);rv.buffer=b;
    const ret=g(1.5,E.master);rv.connect(ret);E.revIn=g(1,rv);E.sfxRev=g(1,rv);
    E.revIn=g(1);const md=g(1,rv);E.revIn.connect(md);E.musRev=md;
    applyVol(true);ready=true;
  }
  const bank=new Bank(null);
  function warmAll(){const pr=['swing','hit','hit_heavy','step','parry','block','dodge','ui_move','ui_ok','swing_heavy','enemy_death','alert','telegraph','hurt','launch','trip','finisher','posture_break','combo_step'];
    warm=[...['swing','hit','hit_heavy','step','parry','block','dodge','ui_move','ui_ok'].flatMap(k=>vars(k)),...warmList(bank),...Object.keys(SFX).flatMap(k=>vars(k))];
    // primeiro uma variação de cada som de luta, depois as demais
    warm=[...pr.map(k=>vars(k)[0]),...warm];
    warm.splice(pr.length,0,...['vento','agulhas','fogo','agua','grilos'].map(k=>()=>loopBuf(k)));
  }
  // só gasta tempo fora da ação: título, diálogos, menus e carregamentos
  function heatUp(ms){const t=wall();while(warm.length&&wall()-t<ms){try{warm.shift()();}catch(e){}}}
  const vars=k=>Array.from({length:SFX[k].n},(_,i)=>()=>sfxBuf(k,i));
  const sfxBuf=(k,i)=>{const d=SFX[k];return bank.get('s_'+k+i,()=>d.f(i),d.sr||SR);};
  function ramp(p,v,tc=.03,t=ctx.currentTime){if(off&&t===0)p.value=v;else p.setTargetAtTime(v,t,tc);}
  function applyVol(force){const s=S(),k=`${s.master}|${s.music}|${s.sfx}|${paused}`;if(!E||(k===lastVol&&!force))return;lastVol=k;
    const m=curve(s.master??.9),mu=curve(s.music??.7)*1.25,fx=curve(s.sfx??.9);
    ramp(E.master.gain,m*1.12);ramp(E.music.gain,mu*(paused?.4:1),.08);ramp(E.musRev.gain,mu*(paused?.4:1),.08);ramp(E.sfx.gain,fx);ramp(E.sfxRev.gain,fx);ramp(E.ui.gain,fx);
    ramp(E.world.gain,paused?0:1,.06);ramp(E.lp.frequency,paused?650:19000,.09);}
  const running=()=>ready&&(off||ctx.state==='running'||wall()-unlockT<700);

  // ---- música ----
  function play(name,o={}){
    if(!ready)return;const now=ctx.currentTime;if(cur&&cur.name===name&&!o.restart)return;
    const urgent=name==='combate'||!!name?.startsWith('boss');let t=now+.06;
    if(cur){const c=cur.cut(now,urgent?.75:2.2);t=name?c:now+.05;cur.stop(t,name===null?1.8:cur.name==='combate'?2.4:urgent?.5:2.2);cur=null;}
    if(name==='casa')homeLv();if(name&&TRACKS[name]){cur=new Deck(E,name,t,o);decks.push(cur);while(decks.length>3){decks.shift().dispose();}}
  }
  const LOOT={madeira:'loot_wood',pedra:'loot_stone',ferro:'loot_metal',portao:'loot_metal',seda:'loot_cloth',erva:'loot_herb'};
  const homeLv=()=>{const h=G.home;E.casa=h?.level?{casa:h.level('casa'),forja:h.level('forja'),dojo:h.level('dojo')}:null;};
  const isBoss=()=>!!base&&base.startsWith('boss');
  function music(name){if(name==='boss2'&&base==='boss3')return;if(E&&(name||'').startsWith('boss'))E.bell=G.run?.bell?.n|0;if(name==='santuario'&&G.atHome)name='casa';base=name&&TRACKS[name]?name:null;if(name!=='exploracao'&&name!=='combate'){alertOn=false;}if(name==='boss')phase=1;if(name==='exploracao'){alertOn=false;alertT=-99;heat=0;}want=base;play(base);}
  const near=r=>{const p=G.player?.pos;if(!p||!G.enemies)return false;for(const e of G.enemies)if(e.alive&&e.pos&&Math.hypot(e.pos.x-p.x,e.pos.z-p.z)<r)return true;return false;};
  function adapt(){ // histerese entre exploração e combate
    if(base!=='exploracao')return;
    if(alertOn&&clock-calmT>14&&!near(32)&&clock-alertT>10)alertOn=false; // alerta que ninguém encerrou
    if(alertOn&&want!=='combate'){want='combate';alertT=clock;play('combate');}
    else if(!alertOn&&want==='combate'&&clock-alertT>7&&clock-calmT>3.2){want='exploracao';play('exploracao');}
  }
  function duck(a,t=.18){if(!ready)return;const g=E.duck.gain,n=ctx.currentTime;g.cancelScheduledValues(n);g.setTargetAtTime(1-a,n,.012);g.setTargetAtTime(1,n+t+a*.25,.22);}

  // ---- efeitos ----
  function voices(now){for(let i=live.length-1;i>=0;i--)if(live[i].end<=now)live.splice(i,1);}
  function kill(v,now){v.end=0;try{v.g.gain.cancelScheduledValues(now);v.g.gain.setTargetAtTime(0,now,.012);v.s.stop(now+.07);}catch(e){}}
  function place(pos){ // atenuação e lado em relação à câmera
    const m=G.camera?.matrixWorld?.elements;if(!m||!pos)return null;const dx=pos.x-m[12],dy=(pos.y??m[13])-m[13],dz=pos.z-m[14],d=Math.hypot(dx,dy,dz)||.01;
    const x=(dx*m[0]+dy*m[1]+dz*m[2])/d,k=Math.max(0,d-6)/11;return{d,pan:clamp(x*.62*Math.min(1,d/4),-1,1),g:d>85?0:1/(1+k*k*.9+k*.35)};}
  function emit(buf,{vol=1,rate=1,pan=0,send=0,t,lp=0,bus,rev,name='',p=0}){
    const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buf;s.playbackRate.value=rate;g.gain.value=vol;s.connect(g);let o=g;
    if(lp){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;f.Q.value=.3;o.connect(f);o=f;}
    if(pan&&ctx.createStereoPanner){const q=ctx.createStereoPanner();q.pan.value=pan;o.connect(q);o=q;}
    o.connect(bus);let w=null;if(send>.01){w=ctx.createGain();w.gain.value=send;o.connect(w);w.connect(rev);}
    s.onended=()=>{g.disconnect();if(o!==g)o.disconnect();w?.disconnect();};s.start(t);const v={s,g,name,p,end:t+buf.duration/rate,t};live.push(v);return v;}
  function sfx(name,o){
    try{if(name==='wave'&&o?.pos)name='shockwave';
      const d=SFX[name];if(!d||!running())return;o=o||{};const now=o.at??ctx.currentTime,ui=name.startsWith('ui_');if(paused&&!ui)return;
      if(now-(lastAt[name]??-9)<(d.gap??.028)&&now>=(lastAt[name]??-9))return;
      const at=o.pos?place(o.pos):null;if(at&&at.g<.02)return;lastAt[name]=now;
      voices(now);const lim=G.isTouch?14:22;const same=live.filter(v=>v.name===name);if(same.length>=d.max)kill(same[0],now);
      if(live.length>=lim){let w=null;for(const v of live)if(!w||v.p<w.p||(v.p===w.p&&v.t<w.t))w=v;if(w.p>d.p)return;kill(w,now);live.splice(live.indexOf(w),1);}
      let i=(Math.random()*d.n)|0;if(d.n>1&&i===d.last)i=(i+1)%d.n;i=bank.alt('s_'+name,i,d.n);d.last=i;
      const j=ui||name==='bell'||name==='gong'||name==='echo'?.004:name==='parry'?.012:.055;
      emit(sfxBuf(name,i),{t:now,vol:clamp(o.vol??1,0,1.6)*(at?at.g:1)*(1-Math.random()*.1),rate:clamp(o.pitch??1,.25,4)*(1+(Math.random()*2-1)*j),pan:at?at.pan:0,send:d.v*(at?Math.min(1.6,.8+at.d/40):1),lp:at&&at.d>16?Math.max(900,15000-at.d*190):0,bus:ui?E.ui:E.sfx,rev:E.sfxRev,name,p:d.p});
      if(d.duck)duck(d.duck*(at?at.g:1)*Math.min(1,o.vol??1));
    }catch(e){if(!sfx.e){sfx.e=1;console.error('sfx',name,e);}}
  }

  // ---- ambiência ----
  function layer(k,v,tc=1.2){let a=amb[k];if(!a){if(v<.004)return;const s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();s.buffer=loopBuf(k);s.loop=true;f.type='lowpass';f.frequency.value=k==='vento'?700:15000;f.Q.value=.4;g.gain.value=0;s.connect(f);f.connect(g);g.connect(E.amb);s.start(ctx.currentTime,Math.random()*3);a=amb[k]={s,g,f,v:0,z:0};}
    if(Math.abs(a.v-v)>.004){a.v=v;a.g.gain.cancelScheduledValues(ctx.currentTime);a.g.gain.setTargetAtTime(v,ctx.currentTime,tc);}a.z=v<.004?a.z+1:0;
    if(a.z>14){try{a.s.stop();}catch(e){}a.g.disconnect();delete amb[k];}}
  function ambience(c){ambCfg=c?{time:c.time||'dia',weather:c.weather||'limpo',kind:c.kind||'mission'}:null;natT=2.5;windT=0;flashT=8+Math.random()*10;if(!off){prep();heatUp(ready?260:120);}}// chamada durante o carregamento da fase
  // prepara os laços junto do carregamento da fase, não no meio do jogo
  function prep(){const c=ambCfg;if(!ready||!c)return;const L=['vento','agulhas'];if(c.weather==='chuva')L.push('chuva');else if(c.time==='noite'||c.time==='entardecer')L.push('grilos');if(c.kind!=='arena')L.push('agua');L.push('fogo');for(const k of L)loopBuf(k);}
  const loopBuf=k=>bank.get('l_'+k,LOOPS[k].f,LOOPS[k].sr);
  function nearest(re){const p=G.player?.pos;let b=1e9;if(p&&G.world?.pois)for(const q of G.world.pois)if(re.test(String(q.type)))b=Math.min(b,Math.max(0,Math.hypot(q.x-p.x,q.z-p.z)-(q.r||0)*.4));return b;}
  function nature(k,vol,dist){const d=NATURE[k];if(!d)return;const i=(Math.random()*d.n)|0;voices(ctx.currentTime);if(live.length>12)return;emit(E.bank.get('n_'+k+i,()=>d.f(i)),{t:ctx.currentTime+.02,vol,rate:1+(Math.random()-.5)*.08,pan:(Math.random()*2-1)*.85,send:d.v*vol*1.3,lp:dist?3800:0,bus:E.amb,rev:E.sfxRev,name:'n',p:0});}
  function tickAmb(dt){
    windT-=dt;natT-=dt;flashT-=dt;
    if(windT<=0){windT=.9+Math.random()*1.6;const c=ambCfg,w=c?.weather,k=c?.kind;
      if(!c)for(const n in amb)layer(n,0,.8);else{
        const gust=.55+Math.random()*.75,sa=k==='sanctuary'||k==='home',s=sa?.55:k==='arena'?1.1:.85,wv=(w==='vento'?1.55:w==='nevoa'?.7:w==='chuva'?.8:.75)*s*gust;
        layer('vento',wv*.8,1.4);if(amb.vento)amb.vento.f.frequency.setTargetAtTime(350+gust*(w==='vento'?900:450),ctx.currentTime,1.2);
        layer('agulhas',(w==='vento'?.85:w==='chuva'?.12:.3)*s*gust*gust,1.3);layer('chuva',w==='chuva'?.95:0,1.5);
        const nt=c.time==='noite';layer('grilos',nt&&w!=='chuva'?.8:c.time==='entardecer'&&w!=='chuva'&&k!=='arena'?.28:0,2);
        const fall=d=>1/(1+(d/7)**2);layer('agua',sa?(k==='home'?.34:.5):Math.min(.9,fall(nearest(WATER))*1.1),.8);layer('fogo',sa?.45:k==='arena'?.35:Math.min(1,fall(nearest(FIRE))*1.2),.6);}}
    const c=ambCfg;if(!c)return;
    if(natT<=0){const t=c.time,w=c.weather,q=want==='combate'?.35:1,sa=c.kind==='sanctuary'||c.kind==='home';natT=(w==='chuva'?7:3)+Math.random()*(c.kind==='arena'?14:6.5);const r=Math.random();
      if(c.kind==='arena'){nature(r<.45?'corvo':'galho',.75*q,1);}
      else if(w==='chuva'){if(r<.5)nature('galho',.7);else if(sa)nature('bambu',.8);}
      else if(sa&&r<.32)nature('bambu',.9);
      else if(t==='noite')nature(r<.6?'coruja':'galho',.8*q,1);
      else if(t==='entardecer')nature(r<.5?'cigarra':r<.7?'corvo':'passaro',.8*q,r>.5);
      else nature(r<(t==='aurora'?.42:.25)?'rouxinol':r<.85?'passaro':'galho',(w==='nevoa'?.6:.9)*q,Math.random()<.5);}
    if(c.weather==='chuva'&&flashT<=0){flashT=16+Math.random()*24;sfx('thunder',{vol:.45+Math.random()*.45,pitch:.85+Math.random()*.25});}
  }

  // ---- laço ----
  function pump(until){if(!ready)return;const now=ctx.currentTime;for(let i=decks.length-1;i>=0;i--){const d=decks[i];if(d.killAt&&d.killAt<now&&!off){d.dispose();decks.splice(i,1);}else d.pump(until,now);}}
  function update(dt){
    try{
      clock+=dt||0;frame++;const w=wall();if(lastT)gap+=(Math.min(1.2,(w-lastT)/1000)-gap)*((w-lastT)/1000>gap?.6:.02);lastT=w;
      heat=Math.max(0,heat-(dt||0)*.055);const p=G.player,lowHp=p&&p.maxHp&&p.hp/p.maxHp<.35?.2:0;
      if(warm.length&&G.state!=='play'&&G.state!=='boot')heatUp(G.state==='title'?9:6);
      if(!ready||!running())return;
      const bossy=isBoss();E.level=clamp(Math.max(ext,heat)+(want==='combate'?.22:bossy?.3:0)+lowHp);
      applyVol();adapt();if(!paused)tickAmb(dt||0);
      pump(ctx.currentTime+clamp(gap*2.6,.22,1.4));
    }catch(e){if(!update.e){update.e=1;console.error('áudio',e);}}
  }
  function unlock(){
    if(off)return;try{
      if(!ctx){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return;let c;try{c=new C({latencyHint:'interactive'});}catch(e){c=new C();}unlockT=wall();build(c);
        const s=c.createBufferSource();s.buffer=c.createBuffer(1,1,22050);s.connect(c.destination);s.start(0);// o iOS só libera o som se algo tocar dentro do gesto
        c.resume?.()?.catch?.(()=>{});play(want);setTimeout(()=>{try{prep();}catch(e){}},400);}
      else if(ctx.state!=='running'&&!hidden()){unlockT=wall();ctx.resume()?.catch?.(()=>{});}
    }catch(e){console.warn('sem áudio',e);}
  }
  const hidden=()=>typeof document!=='undefined'&&document.hidden;
  function suspend(b){paused=!!b;if(ready)applyVol(true);} // pausa suave: a música continua abafada e os sons de menu funcionam
  function setVolume(k,v){if(!['master','music','sfx'].includes(k))return;const s=S();s[k]=clamp(+v||0);if(ready)applyVol();}

  warmAll();if(off)build(opts.context);
  else if(typeof addEventListener!=='undefined'){
    for(const e of ['pointerup','touchend','mousedown','keydown'])addEventListener(e,()=>{if(!ctx||ctx.state!=='running')unlock();},{capture:true,passive:true});
    document.addEventListener('visibilitychange',()=>{if(!ctx)return;try{if(document.hidden)ctx.suspend()?.catch?.(()=>{});else ctx.resume()?.catch?.(()=>{});}catch(e){}lastT=0;});
  }
  const on=(e,f)=>G.bus?.on(e,d=>{try{f(d||{});}catch(x){console.error('áudio/'+e,x);}});
  const warmUp=n=>{heat=Math.min(1,heat+n);calmT=clock;};
  on('alert',d=>{if(d.on){if(!alertOn)calmT=clock;alertOn=true;heat=Math.max(heat,.2);}else{alertOn=false;calmT=clock;}});
  on('enemy:hit',d=>{if(d.kind!=='burn')warmUp(d.crit?.09:.055);});on('player:hit',()=>warmUp(.13));on('player:parry',()=>warmUp(.12));on('posture:break',()=>warmUp(.15));on('enemy:death',()=>warmUp(.04));
  on('boss:start',()=>{phase=1;heat=.3;if(!isBoss())music('boss');});
  on('boss:phase',d=>{if((d.phase??2)>=2&&(isBoss())){phase=d.phase??2;heat=Math.max(heat,phase>2?.9:.55);base=want=phase>2?'boss3':'boss2';play(base);if(phase>2)sfx('gong',{pitch:.84});}});
  on('boss:death',()=>{alertOn=false;if(isBoss()){base=want=null;play(null);}});
  // sequência de golpes de Ren: do terceiro acerto em diante, um acento que sobe na escala
  let chain=0,chainT=-9;const UP=[0,1,5,7,8,12,13];
  on('enemy:hit',d=>{if(d.ally||d.from?.kind==='ally'||['burn','arrow','fire','blade'].includes(d.kind))return;chain=clock-chainT<1.35?chain+1:1;chainT=clock;if(chain>=3)sfx('combo_step',{pos:d.enemy?.pos,vol:Math.min(.85,.3+chain*.07),pitch:Math.pow(2,UP[Math.min(6,chain-3)]/12)});});
  on('player:hit',()=>{chain=0;});on('combo',d=>{if(d.id!=='arranque'&&d.id!=='passo_atras')sfx('combo',{vol:.9});});on('request:done',()=>sfx('request'));
  on('loot',d=>{const k=LOOT[d.id];if(k)sfx(k,{pos:d.pos,vol:.9});});on('ally:down',d=>sfx('student_down',{pos:d.ally?.pos}));on('home:change',()=>{if(ready)homeLv();});// a música da casa cresce no compasso seguinte
  on('mission:done',()=>{alertOn=false;calmT=clock;});on('player:death',()=>{alertOn=false;if(base){base=want=null;play(null);}});

  return{get blocked(){return !ctx||ctx.state!=='running';},unlock,update,music,intensity:v=>{ext=clamp(+v||0);if(E&&off)E.level=ext;},ambience,sfx,setVolume,suspend,
    _pump:pump,_play:play,_tickAmb:tickAmb,get _dbg(){return{base,want,cur:cur?.name,decks:decks.length,live:live.length,level:E?.level,ready,state:ctx?.state,warm:warm.length,amb:Object.keys(amb),gap,time:ctx?.currentTime};}};
}
