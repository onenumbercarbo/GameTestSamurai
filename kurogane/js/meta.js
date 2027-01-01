// Progresso permanente: ecos, melhorias do Santuário, crônicas, estatísticas e configurações.
import {CHRONICLES} from './story.js';
import {newHome,sanitizeHome,veteranHome} from './home.js';
import {REGION,hearths,regionId} from './regions.js';
import {sanitizePos} from './posjogo.js';
export const KEY='kurogane.v1',VER=3;// versões antigas ainda abertas em outra aba não sobrescrevem a nuvem quando veem um número maior; a chave não muda: saves da primeira versão (v:1, sem casa) são migrados ao carregar
const U=(id,name,icon,desc,costs)=>({id,name,icon,desc,max:costs.length,costs,cost:l=>costs[Math.max(0,l|0)]??Infinity});
// Uma partida rende de ~20 a ~150 ecos: a primeira compra sai cedo, a árvore inteira pede umas 35 partidas.
export const UPGRADES=[
  U('corpo','Corpo de Cedro','vida','+12 de vida máxima por nível.',[25,45,75,110,160]),
  U('folego','Fôlego da Encosta','folego','+10 de fôlego máximo por nível.',[20,40,65,95,140]),
  U('lamina','Fio Paciente','espada','+6% de dano com todas as armas por nível.',[35,65,105,155,220]),
  U('cabaca','Cabaça de Tae','frasco','+1 frasco de cura por nível. O gosto não melhora.',[80,220]),
  U('aljava','Aljava Funda','flecha','+4 flechas por nível.',[25,50,90]),
  U('pulso','Pulso Firme','aparar','A janela de aparar cresce 0,02 s por nível.',[60,120,200]),
  U('incenso','Incenso dos Ausentes','eco','+10% de ecos recolhidos por nível.',[40,80,130,190]),
  U('sino','Segunda Badalada','sino','Uma vez por partida, você se levanta no lugar onde caiu.',[350])
];
const defSettings=()=>({master:.9,music:.7,sfx:.9,sens:1,invertY:false,quality:'auto',cameraMode:'tp',shake:true,padSens:1,padInvert:false,vibra:true,glyphs:'auto',padMap:''});
const defStats=()=>({runs:0,deaths:0,wins:0,quits:0,kills:0,time:0,earned:0,bossDeaths:0,bossSeen:0,bestStage:0,bestTime:0,bestKills:0,lastStage:0,lastWin:false,lastDeath:false,lastBoss:false,lastQuit:false,bless:[],freed:0,saved:0,alagadaRuns:0,shizukuSeen:0,shizukuWins:0,alagadaSaved:0,montanhaRuns:0,gemeosSeen:0,gemeosWins:0,montanhaSaved:0,casteloRuns:0,generalSeen:0,generalWins:0,casteloSaved:0,finalDescansar:0,finalFicar:0});
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const num=(v,d,a,b)=>typeof v==='number'&&Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
const strs=(v,n)=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&x.length<60))].slice(0,n):[];
const flagsOf=(v,n=800)=>{const o={};for(const k of Object.keys(obj(v)).slice(0,n))if(k!=='__proto__'&&['number','boolean','string'].includes(typeof v[k]))o[k]=v[k];return o;};
// campos que esta versão não conhece passam adiante intactos (até 6 KB cada): nada do progresso some numa troca de versão
export const keepExtra=(dst,src)=>{for(const k of Object.keys(obj(src)).slice(0,60))if(!Object.prototype.hasOwnProperty.call(dst,k)&&k!=='__proto__'){try{const j=JSON.stringify(src[k]);if(j&&j.length<6e3)dst[k]=JSON.parse(j);}catch(e){}}return dst;};
const perfOf=v=>{const p=obj(v);if(!Object.keys(p).length)return null;return keepExtra({fps:num(p.fps,0,0,500),lentos:num(p.lentos,0,0,100),pior:num(p.pior,0,0,1e6),w:num(p.w,0,0,16384),h:num(p.h,0,0,16384),dpr:num(p.dpr,1,0,10),escala:num(p.escala,1,0,10),q:['baixa','media','alta'].includes(p.q)?p.q:'media'},p);};
const fill=(dst,src)=>{for(const k of Object.keys(dst))delete dst[k];return Object.assign(dst,src);};// mantém a referência que main.js e a interface já guardaram

export function createMeta(G){
  const data={v:VER,rev:0,savedAt:0,echoes:0,levels:{},flags:{},settings:defSettings(),stats:defStats(),chron:[],said:{},perf:null,home:newHome(),lit:0,region:'pinheiros',regions:{},final:'',heir:null,fundo:{cur:0,max:0},obras:0};const KNOWN=Object.keys(data);
  // aceita qualquer coisa que venha do armazenamento e devolve só o que faz sentido
  function sanitize(raw){
    const r=obj(raw),s=obj(r.settings),t=obj(r.stats),D=defSettings(),out={v:VER,rev:Math.floor(num(r.rev,0,0,1e12)),savedAt:num(r.savedAt,0,0,1e15),echoes:Math.floor(num(r.echoes,0,0,1e7)),levels:{},flags:flagsOf(r.flags),said:flagsOf(r.said)};
    for(const u of UPGRADES)out.levels[u.id]=Math.floor(num(obj(r.levels)[u.id],0,0,u.max));
    out.settings={master:num(s.master,D.master,0,1),music:num(s.music,D.music,0,1),sfx:num(s.sfx,D.sfx,0,1),sens:num(s.sens,D.sens,.2,4),invertY:s.invertY===true,quality:['auto','baixa','media','alta'].includes(s.quality)?s.quality:'auto',cameraMode:['tp','iso30'].includes(s.cameraMode)?s.cameraMode:'tp',shake:s.shake!==false,padSens:num(s.padSens,D.padSens,.4,2.4),padInvert:s.padInvert===true,vibra:s.vibra!==false,glyphs:['auto','ps','xbox'].includes(s.glyphs)?s.glyphs:'auto',padMap:typeof s.padMap==='string'&&s.padMap.length<6000?s.padMap:''};
    for(const k of Object.keys(s))if(!(k in out.settings)&&k!=='__proto__'&&['number','boolean','string'].includes(typeof s[k]))out.settings[k]=s[k];// opções novas da interface sobrevivem
    const st=out.stats=defStats();for(const k in st)if(typeof st[k]==='number')st[k]=num(t[k],0,0,1e9);else if(typeof st[k]==='boolean')st[k]=t[k]===true;st.bless=strs(t.bless,200);keepExtra(st,t);
    // etapa 3: quem já jogava libertou, sem saber, cada inimigo que derrubou
    if(typeof t.freed!=='number')st.freed=st.kills;
    out.lit=Math.floor(num(r.lit,0,0,3000));out.region=REGION[regionId(r.region)]?.aberta?regionId(r.region):'pinheiros';out.regions={};
    for(const id in REGION){const g=obj(r.regions)[id]||(id==='alagada'?obj(r.regions).vila:null);if(g)out.regions[id]=keepExtra({best:num(g.best,0,0,9),wins:num(g.wins,0,0,1e6),runs:num(g.runs,0,0,1e6)},g);}
    Object.assign(out,sanitizePos(r));
    if(!out.regions.pinheiros&&st.runs>0)out.regions.pinheiros={best:st.bestStage,wins:st.wins,runs:st.runs};out.perf=perfOf(r.perf);
    const ids=new Set(CHRONICLES.map(c=>c.id));out.chron=strs(r.chron,99).filter(id=>ids.has(id));
    if(r.home&&typeof r.home==='object')out.home=sanitizeHome(r.home);else{out.home=veteranHome(st);if(st.runs>0)out.flags.veterano=1;}return keepExtra(out,r);
  }
  function adopt(o){data.v=VER;data.rev=o.rev;data.savedAt=o.savedAt;data.echoes=o.echoes;data.chron=o.chron;data.home=o.home;data.perf=o.perf||null;data.lit=o.lit;data.region=o.region;data.regions=o.regions;data.final=o.final;data.heir=o.heir;data.fundo=o.fundo;data.obras=o.obras;for(const k of Object.keys(data))if(!KNOWN.includes(k))delete data[k];for(const k of Object.keys(o))if(!KNOWN.includes(k))data[k]=o[k];for(const k of ['levels','flags','settings','stats','said'])fill(data[k],o[k]);}
  function load(){let raw=null;try{const s=globalThis.localStorage?.getItem(KEY);if(s)try{raw=JSON.parse(s);}catch(e){globalThis.localStorage.setItem(KEY+'.quebrado',s);}}catch(e){}adopt(sanitize(raw));check();return data;}
  // rev conta gravações; a nuvem usa rev e savedAt para saber quem mudou
  function save(){data.rev++;data.savedAt=Date.now();const ok=persist();try{G?.cloud?.push?.();}catch(e){}return ok;}
  function persist(){try{globalThis.localStorage?.setItem(KEY,JSON.stringify(data));return true;}catch(e){return false;}}
  // crônicas novas entram na ordem da história e nunca se perdem
  const facts=()=>{const h=data.home,S=h.students;return{...data.stats,casa:h.b.casa,forja:h.b.forja,dojo:h.b.dojo,alunos:S.length,nivel:S.reduce((a,s)=>Math.max(a,s.level),0),laco:S.reduce((a,s)=>Math.max(a,s.bond||0),0),armas:Object.keys(h.weapons).length-2,tecnicas:h.techs.length,oficina:h.b.oficina||0,cozinha:h.b.cozinha||0,horta:h.b.horta||0,badalada:h.bell?.max||0,pedidos:h.reqDone||0,gato:h.decor?.includes('gato')?1:0,enfeites:Object.keys(h.placed||{}).length};};
  function check(){const n=[];for(const c of CHRONICLES)if(!data.chron.includes(c.id)&&c.cond(facts())){data.chron.push(c.id);n.push(c);}return n;}
  const up=id=>UPGRADES.find(u=>u.id===id),level=id=>data.levels[id]||0;
  const canBuy=id=>{const u=up(id);return!!u&&level(id)<u.max&&data.echoes>=u.cost(level(id));};
  const M={
    data,UPGRADES,flags:data.flags,settings:data.settings,save,load,level,canBuy,
    get echoes(){return data.echoes;},
    add(n){n=Math.round(+n);if(!Number.isFinite(n))return data.echoes;data.echoes=Math.max(0,data.echoes+n);if(n>0)data.stats.earned+=n;save();return data.echoes;},
    buy(id){if(!canBuy(id))return false;data.echoes-=up(id).cost(level(id));data.levels[id]=level(id)+1;save();return true;},
    stats(){const b=G?.home?.bonus?.()||{hp:0,arrows:0};return{hp:b.hp+12*level('corpo'),stamina:10*level('folego'),dmg:1+.06*level('lamina'),flasks:level('cabaca'),arrows:b.arrows+4*level('aljava'),echo:1+.1*level('incenso'),parry:.02*level('pulso'),revive:level('sino')?1:0};},
    recordRun(r){r=r||{};const s=data.stats,win=!!r.boss,quit=!win&&!!G?.quit,boss=(r.stage|0)>=4;
      s.runs++;s.wins+=win?1:0;s.quits+=quit?1:0;s.deaths+=!win&&!quit?1:0;s.kills+=Math.floor(num(r.kills,0,0,1e5));s.time+=num(r.time,0,0,1e6);
      if(boss)s.bossSeen++;if(boss&&!win&&!quit)s.bossDeaths++;s.bestStage=Math.max(s.bestStage,win?5:r.stage|0);s.bestKills=Math.max(s.bestKills,r.kills|0);if(win&&r.time>0)s.bestTime=s.bestTime?Math.min(s.bestTime,r.time):r.time;
      s.lastStage=r.stage|0;s.lastWin=win;s.lastQuit=quit;s.lastDeath=!win&&!quit;s.lastBoss=boss&&!win&&!quit;s.bless=strs([...s.bless,...(r.blessings||[])],200);
      if(r.region==='alagada'){s.alagadaRuns++;s.alagadaSaved+=Math.floor(num(r.saved,0,0,1e4));if((r.stage|0)>=4){s.shizukuSeen++;if(win)s.shizukuWins++;}}
      if(r.region==='castelo'){s.casteloRuns++;s.casteloSaved+=Math.floor(num(r.saved,0,0,1e4));if((r.stage|0)>=4){s.generalSeen++;if(win)s.generalWins++;}}
      if(r.region==='montanha'){s.montanhaRuns++;s.montanhaSaved+=Math.floor(num(r.saved,0,0,1e4));if((r.stage|0)>=4){s.gemeosSeen++;if(win)s.gemeosWins++;}}
      const h0=hearths(data);s.freed+=Math.floor(num(r.freed,0,0,1e5));s.saved+=Math.floor(num(r.saved,0,0,1e4));
      const rg=data.regions[r.region||'pinheiros']||(data.regions[r.region||'pinheiros']={best:0,wins:0,runs:0});rg.runs++;rg.wins+=win?1:0;rg.best=Math.max(rg.best,win?4:r.stage|0);
      const h1=hearths(data);r.hearths=h1;r.newHearths=h1-h0;if(h1>h0)G?.bus?.emit?.('hearth',{n:h1});
      const n=check();r.newChronicles=n;save();return n;},
    // lareira acesa com o que sobra: pode ser repetido sempre, o preço sobe e estaciona
    hearthCost(){const k=Math.min(12,data.lit);return{mats:{madeira:8+k,pedra:5+Math.floor(k/2)},echo:25+k*5};},
    canLight(){const c=M.hearthCost(),h=data.home;return data.echoes>=c.echo&&Object.keys(c.mats).every(i=>(h.mats[i]||0)>=c.mats[i])&&hearths(data)<3000;},
    lightHearth(){if(!M.canLight())return false;const c=M.hearthCost();for(const i in c.mats)data.home.mats[i]-=c.mats[i];data.echoes-=c.echo;data.lit++;save();G?.bus?.emit?.('hearth',{n:hearths(data)});return true;},
    chronicles(){return data.chron.map(id=>CHRONICLES.find(c=>c.id===id)).filter(Boolean);},
    // extras para a interface: todas as crônicas com dica do que falta, e recomeço
    allChronicles(){return CHRONICLES.map(c=>({id:c.id,title:c.title,text:c.text,hint:c.hint,unlocked:data.chron.includes(c.id)}));},
    reset(){const keep={...data.settings},rev=data.rev;adopt(sanitize({settings:keep,rev,home:{}}));save();},
    // para a nuvem: cópia do progresso e troca completa (os ajustes de som e imagem são de cada aparelho)
    dump:()=>JSON.stringify(data),adoptRaw(raw){const o=sanitize(raw);o.settings={...data.settings};adopt(o);check();G?.bus?.emit?.('meta:adopt',{});return persist();}
  };
  load();
  G?.bus?.on?.('home:change',()=>{const n=check();if(n.length){save();G.ui?.toast?.('Nova crônica: '+n[0].title);}});
  return M;
}
