// Cópia do progresso na nuvem do artefato (capacidade db), privada de cada pessoa: data/users/<id>/save.
// O jogo sempre funciona com o localStorage; a nuvem é um acréscimo que pode faltar, falhar ou demorar.
// Regras: nunca escrever antes de uma leitura de verdade; nunca trocar o progresso no meio de uma jornada;
// se dois aparelhos avançaram separados, fica o que tem mais jornadas e o outro é guardado em 'kurogane.v1.outro'.
import {KEY,VER} from './meta.js';
const SYNC='kurogane.sync';
export function createCloud(G,o={}){
  const cl=()=>o.claude!==undefined?o.claude:globalThis.claude,st=()=>o.storage||globalThis.localStorage;
  const T={use:9e4,call:12e3,debounce:2e3,retry:25e3,fresh:3e4,settle:700,...o.times},M=()=>G.meta,D=()=>G.meta.data;
  const get=k=>{try{return JSON.parse(st().getItem(k)||'null');}catch(e){return null;}},put=(k,v)=>{try{st().setItem(k,typeof v==='string'?v:JSON.stringify(v));}catch(e){}};
  let rec=get(SYNC)||{};if(typeof rec!=='object')rec={};const dev=rec.dev||(rec.dev=Math.random().toString(36).slice(2,10));
  let doc=null,uid=null,conn=null,remote,readAt=-1e15,timer=0,busy=false,again=false,wait=0,tries=0,stop=false;
  const C={status:'local',sync,push,adopted:false};
  const limit=(p,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('nuvem lenta')),ms);Promise.resolve(p).then(v=>{clearTimeout(t);ok(v);},e=>{clearTimeout(t);no(e);});});
  const note=(tag,rev)=>{rec={dev,uid,tag,rev};put(SYNC,rec);};
  const blank=d=>!(d.stats?.runs>0||d.stats?.earned>0);
  const tagOf=r=>r?`${r.rev}:${r.savedAt}:${r.dev}`:'';

  function connect(){return conn||(conn=(async()=>{const c=cl();if(!c||typeof c.use!=='function')return false;C.status='ligando';
    const [db,user]=await Promise.all([limit(c.use('db'),T.use),limit(c.use('user'),T.use)]);if(!db||!user){C.status='local';return false;}
    const id=await limit(user.id(),T.call);if(!id||typeof id!=='string'){C.status='local';return false;}
    doc=db.doc(`data/users/${id}/save`);uid=id;return true;})().catch(e=>{conn=null;throw e;}));}
  async function read(){
    const s=await limit(doc.get(),T.call);if(!s||s.metadata?.fromCache)throw new Error('resposta de cache');
    let r=null;if(s.exists){const v=s.data()||{};r={v:+v.v||0,rev:+v.rev||0,savedAt:+v.savedAt||0,dev:String(v.dev||''),json:null};try{const d=JSON.parse(v.json);if(d&&typeof d==='object')r.json=d;}catch(e){}}
    remote=r;readAt=Date.now();if(r&&r.v>VER){stop=true;C.status='local';return;}// gravado por uma versão mais nova do jogo: não mexer
    C.status='nuvem';tries=0;}
  // quem vale: 'ok' (nada a fazer), 'sobe' (local vai para a nuvem) ou 'desce' (adotar a nuvem)
  function decide(){
    const d=D();if(!remote||!remote.json)return blank(d)?'ok':'sobe';
    if(tagOf(remote)===rec.tag&&rec.uid===uid)return d.rev!==rec.rev?'sobe':'ok';
    if(blank(d)||(rec.uid===uid&&rec.rev===d.rev))return'desce';if(blank(remote.json))return'sobe';
    const a=d.stats.runs,b=+remote.json.stats?.runs||0;if(a!==b)return a>b?'sobe':'desce';return d.savedAt>=remote.savedAt?'sobe':'desce';}
  const free=()=>['boot','title','sanctuary'].includes(G.state)||(G.atHome&&G.state==='play'&&!G.leaveHome);
  // aplica a decisão agora ou espera a pessoa estar no título ou em casa
  function settle(){
    clearTimeout(wait);wait=0;if(stop||remote===undefined)return false;
    if(rec.uid&&rec.uid!==uid){// outra pessoa neste navegador: guarda o progresso dela e abre o de quem chegou
      if(!free()){later();return false;}put(KEY+'.'+rec.uid,M().dump());const mine=get(KEY+'.'+uid);M().adoptRaw(mine||{home:{}});rec={dev,uid};put(SYNC,rec);if(G.atHome)G.quit=true;}
    const w=decide();
    if(w==='desce'){if(!free()){later();return false;}
      if(!blank(D()))put(KEY+'.outro',M().dump());M().adoptRaw({...remote.json,rev:remote.rev,savedAt:remote.savedAt});note(tagOf(remote),D().rev);C.adopted=true;
      if(G.atHome){G.lastReport=null;G.quit=true;G.ui?.toast?.('Progresso recuperado da nuvem');}return true;}
    if(w==='sobe'){if(remote?.json&&tagOf(remote)!==rec.tag)put(KEY+'.outro',JSON.stringify(remote.json));rec.over=tagOf(remote);push();}
    else if(remote)note(tagOf(remote),D().rev);return false;}
  const later=()=>{wait=setTimeout(()=>{try{settle();}catch(e){}},T.settle);};
  const fail=()=>{if(stop)return;C.status='erro';tries++;clearTimeout(timer);timer=setTimeout(flush,Math.min(T.retry*tries,T.retry*8));};

  async function sync(){try{if(!await connect())return false;await read();return settle();}catch(e){fail();return false;}}
  async function flush(){
    clearTimeout(timer);timer=0;if(stop||wait)return;if(busy){again=true;return;}busy=true;
    try{if(!doc&&!await connect())return;
      if(remote===undefined||Date.now()-readAt>T.fresh||C.status==='erro'){await read();if(stop)return;}
      const over=tagOf(remote)===rec.over;if((!over||rec.uid!==uid)&&(settle()||wait))return;clearTimeout(timer);timer=0;if(decide()!=='sobe')return;
      const d=D(),p={v:VER,rev:d.rev,savedAt:d.savedAt,dev,runs:d.stats.runs,day:d.home?.day||1,json:M().dump()};readAt=-1e15;// se a gravação falhar, a próxima começa relendo
      await limit(doc.set(p),T.call);remote={v:p.v,rev:p.rev,savedAt:p.savedAt,dev,json:JSON.parse(p.json)};readAt=Date.now();note(tagOf(remote),p.rev);C.status='nuvem';if(D().rev!==p.rev)again=true;
    }catch(e){fail();}finally{busy=false;if(again){again=false;push();}}}
  function push(now){if(stop||(!doc&&typeof cl()?.use!=='function'))return;if(now){flush();return;}if(!timer)timer=setTimeout(flush,T.debounce);}
  if(typeof document!=='undefined'&&!o.claude)document.addEventListener('visibilitychange',()=>{if(document.hidden&&doc&&D().rev!==rec.rev)push(true);});
  return C;
}
