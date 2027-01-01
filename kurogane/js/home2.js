// Regras da parte 2B sobre G.home: oficina, cozinha, horta, expedições, pedidos, decoração e Badaladas.
import {BUILDINGS,MATS,addTo} from './home_data.js';
import {PLOTS,CHARM_SLOTS,PORTIONS,CROPS,CROP,MEALS,MEAL,GEAR,GEARS,TRIP,DECOR,DECORS,DECOR_SLOTS,REQUESTS,BELL_MAX,bellMods,COMBOS} from './home_data2.js';
import {isOpen} from './regions.js';
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},own=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const int=(v,d,a,b)=>typeof v==='number'&&Number.isFinite(v)?Math.min(b,Math.max(a,Math.floor(v))):d;
export const newHome2=()=>({gear:[],worn:{armadura:null,amuleto:[]},crops:{},plots:[],meals:{},eat:null,trips:[],reqs:[],reqN:0,reqDone:0,decor:[],placed:{},bell:{max:0,cur:0}});
export function sanitize2(raw,h){// h já saneado; acrescenta os campos novos
  const r=obj(raw),n=newHome2();
  n.gear=GEAR.map(g=>g.id).filter(id=>Array.isArray(r.gear)&&r.gear.includes(id));const w=obj(r.worn);
  if(n.gear.includes(w.armadura)&&GEARS[w.armadura].slot==='armadura')n.worn.armadura=w.armadura;
  n.worn.amuleto=[...new Set(Array.isArray(w.amuleto)?w.amuleto:[])].filter(id=>n.gear.includes(id)&&GEARS[id].slot==='amuleto').slice(0,CHARM_SLOTS[h.b.oficina||0]);
  for(const c of CROPS){const v=int(obj(r.crops)[c.id],0,0,9999);if(v)n.crops[c.id]=v;}for(const m of MEALS){const v=int(obj(r.meals)[m.id],0,0,99);if(v)n.meals[m.id]=v;}
  n.eat=own(n.meals,r.eat)?r.eat:null;n.plots=Array.from({length:PLOTS[h.b.horta||0]},(_,i)=>{const p=obj((Array.isArray(r.plots)?r.plots:[])[i]);return own(CROP,p.crop)?{crop:p.crop,left:int(p.left,0,0,9)}:null;});
  const busy=new Set();for(const t of Array.isArray(r.trips)?r.trips:[]){const x=obj(t);if(own(TRIP,x.trip)&&h.students.some(s=>s.id===x.sid)&&!busy.has(x.sid)){busy.add(x.sid);n.trips.push({sid:x.sid,trip:x.trip,left:int(x.left,1,1,9)});}}
  for(const q of (Array.isArray(r.reqs)?r.reqs:[]).slice(0,3)){const x=obj(q),d=REQUESTS.find(z=>z.id===x.id);if(d)n.reqs.push({id:d.id,tier:int(x.tier,0,0,2),who:typeof x.who==='string'&&x.who?x.who.slice(0,16):'Tae',need:d.need[int(x.tier,0,0,2)],prog:int(x.prog,0,0,9999)});}
  n.reqN=int(r.reqN,0,0,1e6);n.reqDone=int(r.reqDone,0,0,1e6);n.decor=DECOR.map(d=>d.id).filter(id=>Array.isArray(r.decor)&&r.decor.includes(id));
  const used=new Set();for(const s of DECOR_SLOTS){const id=obj(r.placed)[s];if(n.decor.includes(id)&&!used.has(id)){n.placed[s]=id;used.add(id);}}
  n.bell.max=int(obj(r.bell).max,0,0,BELL_MAX);n.bell.cur=int(obj(r.bell).cur,0,0,n.bell.max);return Object.assign(h,n);
}
export function extendHome(G,A,{H,save,emit,price,has,pay}){
  const lv=A.level;
  // presentes e troféus já entram em cena se houver lugar livre
  const gain2=id=>{const h=H();h.decor.push(id);const f=DECOR_SLOTS.find(s=>!h.placed[s]);if(f)h.placed[f]=id;};
  Object.defineProperties(A,Object.getOwnPropertyDescriptors({
    // ---- oficina
    hasGear:id=>H().gear.includes(id),worn:id=>H().worn.armadura===id||H().worn.amuleto.includes(id),charmSlots:()=>CHARM_SLOTS[lv('oficina')],
    gearInfo(id){const g=GEARS[id];if(!g)return{cost:{},echo:0,locked:true,ok:false};const cost=price(g.cost);return{cost,echo:g.echo,locked:lv('oficina')<g.tier,ok:!A.hasGear(id)&&lv('oficina')>=g.tier&&has(cost,g.echo)};},
    craftGear(id){const c=A.gearInfo(id);if(!c.ok)return false;pay(c.cost,c.echo);H().gear.push(id);const g=GEARS[id],w=H().worn;if(g.slot==='armadura'?!w.armadura:w.amuleto.length<A.charmSlots())A.wear(id);emit('gear',{gear:id});return true;},
    wear(id){const g=GEARS[id],w=H().worn;if(!g||!A.hasGear(id))return false;if(g.slot==='armadura')w.armadura=w.armadura===id?null:id;else if(w.amuleto.includes(id))w.amuleto=w.amuleto.filter(x=>x!==id);else{w.amuleto.push(id);while(w.amuleto.length>A.charmSlots())w.amuleto.shift();}emit('wear',{gear:id});return true;},
    armorItem:()=>GEARS[H().worn.armadura]||null,
    // soma de armadura, amuletos e refeição. Multiplicadores se multiplicam; o resto soma.
    effects(){const o={hp:0,stamina:0,flasks:0,crit:0,killHeal:0,parry:0,poise:0,armor:1,dodgeCost:1,blockCost:1,stealth:1,echo:1,loot:1,dmg:1,staminaRegen:1,flaskPower:1,xp:1};
      const L=[H().worn.armadura,...H().worn.amuleto].map(i=>GEARS[i]?.eff).filter(Boolean);const m=!G.atHome&&G.run?.meal;if(m&&MEAL[m])L.push(MEAL[m].eff);
      for(const e of L)for(const k in e)if(['hp','stamina','flasks','crit','killHeal','parry','poise'].includes(k))o[k]+=e[k];else o[k]*=e[k];return o;},
    // ---- horta
    get plots(){const h=H(),n=PLOTS[lv('horta')];while(h.plots.length<n)h.plots.push(null);return h.plots;},
    canPlant:(i,c)=>!!CROP[c]&&A.plots[i]===null&&A.mat('semente')>=CROP[c].seeds,
    plant(i,c){if(!A.canPlant(i,c))return false;H().mats.semente-=CROP[c].seeds;H().plots[i]={crop:c,left:CROP[c].days};emit('plant',{plot:i,crop:c});return true;},
    harvest(i){const p=A.plots[i];if(!p||p.left>0)return 0;const n=CROP[p.crop].yield+(lv('horta')>=3?1:0);H().crops[p.crop]=(H().crops[p.crop]||0)+n;H().plots[i]=null;A.progress('colher',n);emit('harvest',{plot:i,crop:p.crop,n});return n;},
    crop:id=>H().crops[id]||0,
    // ---- cozinha
    mealInfo(id){const m=MEAL[id];if(!m)return{locked:true,portions:0,ok:false};return{locked:lv('cozinha')<m.tier,portions:PORTIONS[lv('cozinha')],ok:lv('cozinha')>=m.tier&&Object.keys(m.need).every(k=>A.crop(k)>=m.need[k])};},
    cook(id){const c=A.mealInfo(id);if(!c.ok)return false;for(const k in MEAL[id].need)H().crops[k]-=MEAL[id].need[k];H().meals[id]=(H().meals[id]||0)+c.portions;if(!H().eat)H().eat=id;A.progress('cozinhar',1);emit('cook',{meal:id,n:c.portions});return true;},
    meal:id=>H().meals[id]||0,chooseMeal(id){H().eat=id&&A.meal(id)?id:null;emit('meal');return true;},
    // ---- expedições
    get trips(){return H().trips;},onTrip:id=>H().trips.find(t=>t.sid===id)||null,
    canSend(id,t){const s=A.student(id),T=TRIP[t];return!!s&&!!T&&!A.guards?.(id)&&!A.onTrip(id)&&s.rest<=0&&s.level>=T.level&&H().trips.length<Math.max(1,lv('dojo'));},
    send(id,t){if(!A.canSend(id,t))return false;const s=A.student(id);if(s.role==='acompanhar')s.role='treinar';H().trips.push({sid:id,trip:t,left:TRIP[t].days});emit('trip',{student:s,trip:t});return true;},
    // ---- pedidos
    get reqs(){return H().reqs;},reqDef:q=>REQUESTS.find(d=>d.id===q.id),
    reqText(q){const d=A.reqDef(q);return d.text.replace('{n}',q.need).replace('(s)',q.need>1?'s':'').replace('refeição(ões)',q.need>1?'refeições':'refeição').replace('expedição(ões)',q.need>1?'expedições':'expedição');},
    reqReward(q){const k=1+q.tier*.8;return{echo:Math.round(20*k),mats:{[['madeira','pedra','ferro','seda'][(q.id.length+q.tier)%4]]:Math.round(6*k),semente:1+q.tier}};},
    progress(kind,n=1,d={}){let ch=false;for(const q of H().reqs){const r=A.reqDef(q);if(r.kind!==kind||q.prog>=q.need||(r.type&&r.type!==d.type)||(r.region&&r.kind==='missao'&&G.run?.region!==r.region)||(r.mat&&r.mat!==d.mat))continue;q.prog=Math.min(q.need,q.prog+n);ch=true;if(q.prog>=q.need)G.bus.emit('request:done',{req:q});}return ch;},
    claim(i){const q=H().reqs[i];if(!q||q.prog<q.need)return null;const r=A.reqReward(q);addTo(H().mats,r.mats);G.meta.add(r.echo);H().reqs.splice(i,1);H().reqDone++;if(H().reqDone===4&&!H().decor.includes('gato')){gain2('gato');r.decor='gato';}emit('claim',{req:q,reward:r});return r;},
    fillReqs(){const h=H();let s=((h.day+1)*7919+h.reqN*104729)>>>0;const rnd=()=>(s=(s*48271+11)%2147483647)/2147483647;const max=1+(lv('casa')>0)+(h.day>4);
      while(h.reqs.length<max){const L=REQUESTS.filter(d=>!h.reqs.some(q=>q.id===d.id)&&(!d.b||lv(d.b)>0)&&(d.kind!=='vencer'||(G.meta.data.stats?.bestStage||0)>=4)&&(d.kind!=='expedicao'||h.students.length)&&(!d.region||isOpen(d.region,G.meta.data)));const d=L[Math.floor(rnd()*L.length)];if(!d)break;
        const tier=Math.min(2,Math.floor((h.reqDone||0)/4)),w=['Tae',...h.students.map(x=>x.name)];h.reqs.push({id:d.id,tier,who:w[Math.floor(rnd()*w.length)],need:d.need[tier],prog:0});h.reqN++;}},
    // ---- decoração
    hasDecor:id=>H().decor.includes(id),placedAt:s=>H().placed[s]||null,
    decorInfo(id){const d=DECORS[id];if(!d)return{cost:{},echo:0,special:false,ok:false};const cost=price(d.cost||{});return{cost,echo:d.echo||0,special:!!(d.gift||d.trophy),ok:!A.hasDecor(id)&&!d.gift&&!d.trophy&&has(cost,d.echo||0)};},
    buyDecor(id){const c=A.decorInfo(id);if(!c.ok)return false;pay(c.cost,c.echo);H().decor.push(id);const f=DECOR_SLOTS.find(s=>!H().placed[s]);if(f)H().placed[f]=id;emit('decor',{decor:id});return true;},
    place(slot,id){if(!DECOR_SLOTS.includes(slot))return false;const p=H().placed;for(const s in p)if(p[s]===id)delete p[s];if(id&&A.hasDecor(id))p[slot]=id;else delete p[slot];emit('decor',{slot});return true;},
    harmony:()=>Math.min(25,Object.values(H().placed).reduce((a,id)=>a+(DECORS[id]?.harm||0),0)),
    // ---- Badaladas
    bell:()=>({...H().bell}),setBell(n){H().bell.cur=Math.max(0,Math.min(H().bell.max,n|0));emit('bell');},
    combos(slot){return COMBOS.filter(c=>c.slot==='*'||c.slot===slot).map(c=>({...c,known:lv('dojo')>=c.dojo}));},knowsCombo:id=>{const c=COMBOS.find(x=>x.id===id);return!!c&&lv('dojo')>=c.dojo;},
    // começo da jornada: consome a refeição e fixa a Badalada
    startRun(){const h=H(),R=G.run;R.meal=null;if(h.eat&&A.meal(h.eat)){R.meal=h.eat;if(--h.meals[h.eat]<=0)delete h.meals[h.eat];h.eat=A.meal(h.eat)?h.eat:null;}R.bell=bellMods(h.bell.cur);save();},
    // fim da jornada (chamado por endRun): devolve o que mudou para o relatório
    endRun2({win}){const h=H(),R=G.run||{},out={grown:[],trips:[],bell:null,trophy:null};
      A.plots.forEach((p,i)=>{if(p&&p.left>0&&--p.left<=0)out.grown.push({plot:i,crop:p.crop});});
      for(const t of h.trips.slice()){if(--t.left>0)continue;h.trips.splice(h.trips.indexOf(t),1);const s=A.student(t.sid),T=TRIP[t.trip];if(!s)continue;const bonus=1+.06*(s.level-T.level),r=((h.day*9301+s.id*49297+s.runs*233)%1000)/1000,hurt=r<Math.max(.02,T.risk-.02*(s.level-T.level)),k=bonus*(hurt?.5:1),got={};
        for(const m in T.loot)got[m]=Math.max(1,Math.round(T.loot[m]*k));addTo(h.mats,got);if(hurt)s.rest=1;const from=s.level;A.gainXp(s,18*T.days+T.level*4);s.bond+=T.days;s.trip=T.id;s.tripDay=h.day;out.trips.push({id:s.id,name:s.name,trip:t.trip,got,hurt,from,to:s.level});A.progress('expedicao',1);}
      const b=R.bell?.n||0;if(win){if(!h.decor.includes('mascara_goro')){gain2('mascara_goro');out.trophy='mascara_goro';}if(b>=5&&!h.decor.includes('sino_rachado')){gain2('sino_rachado');out.trophy='sino_rachado';}if(b>=h.bell.max&&h.bell.max<BELL_MAX){h.bell.max++;out.bell=h.bell.max;}}
      A.fillReqs();out.reqs=h.reqs.filter(q=>q.prog>=q.need).length;return out;}
  }));
  G.bus.on('meta:adopt',()=>{if(!H().reqs.length)A.fillReqs();});// progresso vindo da nuvem de antes dos pedidos
  const on=G.bus.on.bind(G.bus),live=()=>!G.atHome&&G.run&&G.run.stage>0;
  on('enemy:death',d=>{if(live())A.progress('abater',1,{type:d.enemy?.type});});on('player:parry',()=>{if(live())A.progress('aparar');});on('finisher',()=>{if(live())A.progress('finalizar');});on('combo',d=>{if(live()&&d.id!=='corrente'&&d.id!=='chuva')A.progress('combo');});
  on('mission:done',d=>{if(live())A.progress('missao',1,{type:d.mission?.type});});on('loot',d=>{if(live())A.progress('trazer',d.n,{mat:d.id});});on('boss:death',()=>{if(live())A.progress('vencer');});
}
