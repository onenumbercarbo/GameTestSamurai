// Regras da Casa do Sino: estoque, obras, forja, técnicas e alunos. Tudo persiste em G.meta.data.home.
import {MATS,MAT,BUILDINGS,WEAPONS,WEAPON,UPG,TECHS,TRAITS,TRAINS,ROLES,NAMES,DOJO_SLOTS,DOJO_CAP,FORGE_CAP,KEEP,HOUSE_HP,xpFor,addTo} from './home_data.js';
import {newHome2,sanitize2,extendHome} from './home2.js';
export const newHome=()=>({day:1,mats:{},b:{casa:0,forja:0,dojo:0,oficina:0,cozinha:0,horta:0},works:{},weapons:{fio_antigo:0,arco_simples:0},equip:{main:'fio_antigo',arco:'arco_simples'},techs:[],students:[],cands:[],sid:1,seen:{},...newHome2()});
// ---- saneamento: aceita qualquer coisa vinda do armazenamento ou da nuvem e devolve uma casa jogável
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},own=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
const int=(v,d,a,b)=>typeof v==='number'&&Number.isFinite(v)?Math.min(b,Math.max(a,Math.floor(v))):d;
export function sanitizeHome(raw){
  const r=obj(raw),h=newHome();h.day=int(r.day,1,1,1e6);
  for(const m of MATS){const n=int(obj(r.mats)[m.id],0,0,99999);if(n)h.mats[m.id]=n;}
  for(const id in BUILDINGS){const top=BUILDINGS[id].levels.length;h.b[id]=int(obj(r.b)[id],0,0,top);const w=int(obj(r.works)[id],0,0,9);if(w&&h.b[id]<top)h.works[id]=w;}
  for(const w of WEAPONS){const v=obj(r.weapons)[w.id];if(typeof v==='number')h.weapons[w.id]=int(v,0,0,6);}
  const e=obj(r.equip);for(const s of ['main','arco'])if(own(h.weapons,e[s])&&(WEAPON[e[s]].slot==='arco')===(s==='arco'))h.equip[s]=e[s];
  h.techs=TECHS.map(t=>t.id).filter(id=>Array.isArray(r.techs)&&r.techs.includes(id));
  const ids=new Set();let top=0,comp=false;const list=(a,max,cand)=>{const out=[];for(const x of Array.isArray(a)?a:[]){if(out.length>=max)break;const s=person(x,cand);if(!s||ids.has(s.id))continue;
    if(s.role==='acompanhar'){if(comp||s.rest>0)s.role='treinar';else comp=true;}ids.add(s.id);top=Math.max(top,s.id);out.push(s);}return out;};
  h.students=list(r.students,DOJO_SLOTS[DOJO_SLOTS.length-1]);h.cands=list(r.cands,3,true);h.sid=Math.max(int(r.sid,1,1,1e9),top+1);
  for(const k of Object.keys(obj(r.seen)).slice(0,300))if(k!=='__proto__'&&['number','boolean','string'].includes(typeof r.seen[k]))h.seen[k]=r.seen[k];
  sanitize2(r,h);for(const k of Object.keys(r).slice(0,60))if(!own(h,k)&&k!=='__proto__'){try{const j=JSON.stringify(r[k]);if(j&&j.length<6e3)h[k]=JSON.parse(j);}catch(e){}}return h;// campo desconhecido segue adiante
}
function person(x,cand){
  x=obj(x);const id=int(x.id,0,0,1e9);if(!id)return null;const talent=own(TRAINS,x.talent)?x.talent:'espada',level=cand?1:int(x.level,1,1,DOJO_CAP[DOJO_CAP.length-1]);
  return{id,name:typeof x.name==='string'&&x.name.trim()?x.name.trim().slice(0,16):NAMES[id%NAMES.length],variant:int(x.variant,0,0,3),trait:own(TRAITS,x.trait)?x.trait:'gentil',talent,level,xp:int(x.xp,0,0,xpFor(level)-1),
    train:own(TRAINS,x.train)?x.train:talent,role:!cand&&own(ROLES,x.role)?x.role:'treinar',rest:int(x.rest,0,0,5),runs:int(x.runs,0,0,1e6),kills:int(x.kills,0,0,1e7),bond:int(x.bond,0,0,1e6),arc:int(x.arc,0,0,9),arcDay:int(x.arcDay,0,0,1e6),trip:typeof x.trip==='string'?x.trip.slice(0,20):'',tripDay:int(x.tripDay,0,0,1e6)};
}
// Quem já jogava antes da casa existir começa com o que teria juntado: dias contados e um primeiro monte de material.
export function veteranHome(stats){
  const h=newHome(),n=int(stats?.runs,0,0,8),w=int(stats?.wins,0,0,2);h.day=int(stats?.runs,0,0,1e6)+1;
  if(n)Object.assign(h.mats,{madeira:6+n*3,pedra:4+n*2,ferro:3+n*2,seda:2+n,erva:n});if(w)h.mats.portao=w;return h;
}
export function createHome(G){
  const H=()=>G.meta.data.home||(G.meta.data.home=newHome()),save=()=>G.meta.save();
  const emit=(what,d={})=>{save();G.bus.emit('home:change',{what,...d});};
  const discount=()=>1-.05*H().students.filter(s=>s.role==='casa'&&s.rest<=0&&!H().trips.some(t=>t.sid===s.id)).length;
  const price=c=>{const k=discount(),o={};for(const i in c)o[i]=Math.max(1,Math.ceil(c[i]*k-1e-6));return o;};
  const has=(c,e=0)=>G.meta.echoes>=e&&Object.keys(c).every(i=>(H().mats[i]||0)>=c[i]);
  const pay=(c,e=0)=>{for(const i in c)H().mats[i]-=c[i];if(e)G.meta.add(-e);};
  const A={
    get data(){return H();},discount,price,has,
    mat:id=>H().mats[id]||0,
    // ---- obras
    level:id=>H().b[id]||0,working:id=>H().works[id]||0,
    nextBuild(id){const L=BUILDINGS[id];if(!L)return null;const l=A.level(id),n=L.levels[l];if(!n)return null;const cost=price(n.cost);return{...n,cost,level:l+1,ok:has(cost,n.echo)&&!A.working(id),working:A.working(id)};},
    build(id){const n=A.nextBuild(id);if(!n||!n.ok)return false;pay(n.cost,n.echo);if(n.days)H().works[id]=n.days;else H().b[id]=n.level;if(id==='horta'&&n.level===1)addTo(H().mats,{semente:2});emit('build',{building:id,done:!n.days});return true;},
    // ---- forja
    owned:id=>own(H().weapons,id),upg:id=>H().weapons[id]||0,forgeCap:()=>FORGE_CAP[A.level('forja')],
    craftInfo(id){const w=WEAPON[id];if(!w)return{cost:{},echo:0,locked:true,ok:false};const cost=price(w.cost);return{cost,echo:w.echo,locked:A.level('forja')<w.tier,ok:!A.owned(id)&&A.level('forja')>=w.tier&&has(cost,w.echo)};},
    craft(id){const c=A.craftInfo(id);if(!c.ok)return false;pay(c.cost,c.echo);H().weapons[id]=0;emit('craft',{weapon:id});return true;},
    upgInfo(id){const w=WEAPON[id];if(!w)return{level:0,cost:{},echo:0,max:false,locked:true,ok:false};const l=A.upg(id),cost=price(UPG.cost(w,l)),echo=UPG.echo(w,l),max=l>=6,locked=l>=A.forgeCap();return{level:l,cost,echo,max,locked,ok:A.owned(id)&&!max&&!locked&&has(cost,echo)};},
    upgrade(id){const c=A.upgInfo(id);if(!c.ok)return false;pay(c.cost,c.echo);H().weapons[id]++;emit('upgrade',{weapon:id});return true;},
    equip(id){if(!A.owned(id))return false;H().equip[WEAPON[id].slot==='arco'?'arco':'main']=id;emit('equip',{weapon:id});return true;},
    weapon(slot='main'){const id=H().equip[slot]||(slot==='arco'?'arco_simples':'fio_antigo'),w=WEAPON[id],l=A.upg(id);return{...w,level:l,stats:{speed:1,posture:1,range:1,crit:0,arrows:0,...w.stats,dmg:(w.stats.dmg||1)*(1+UPG.dmg*l)},special:w.special||{}};},
    // ---- técnicas
    knows:id=>H().techs.includes(id),
    techInfo(id){const t=TECHS.find(x=>x.id===id);if(!t)return{cost:{},echo:0,locked:true,ok:false};const cost=price(t.cost);return{cost,echo:t.echo,locked:A.level('dojo')<t.dojo,ok:!A.knows(id)&&A.level('dojo')>=t.dojo&&has(cost,t.echo)};},
    learn(id){const c=A.techInfo(id);if(!c.ok)return false;pay(c.cost,c.echo);H().techs.push(id);emit('tech',{tech:id});return true;},
    // ---- alunos
    get students(){return H().students;},get cands(){return H().cands;},slots:()=>DOJO_SLOTS[A.level('dojo')],cap:()=>DOJO_CAP[A.level('dojo')],
    student:id=>H().students.find(s=>s.id===id),
    makeCandidate(rng,variant){const h=H(),used=new Set([...h.students,...h.cands].map(s=>s.name)),pool=NAMES.filter(n=>!used.has(n));
      return{id:h.sid++,name:rng.pick(pool.length?pool:NAMES),variant:variant??rng.int(0,3),trait:rng.pick(Object.keys(TRAITS)),talent:rng.pick(Object.keys(TRAINS)),level:1,xp:0,train:'espada',role:'treinar',rest:0,runs:0,kills:0,bond:0,arc:0};},
    addCandidate(c){if(!c)return;const h=H();h.cands.push(c);while(h.cands.length>3)h.cands.shift();save();},
    accept(id){const h=H(),i=h.cands.findIndex(c=>c.id===id);if(i<0||h.students.length>=A.slots())return false;const c=h.cands.splice(i,1)[0];c.train=c.talent;h.students.push(c);emit('student',{student:c});return true;},
    decline(id){const h=H();h.cands=h.cands.filter(c=>c.id!==id);emit('cand');},
    dismiss(id){const h=H();h.trips=h.trips.filter(t=>t.sid!==id);h.students=h.students.filter(s=>s.id!==id);emit('dismiss');},
    setTrain(id,t){const s=A.student(id);if(!s||!own(TRAINS,t))return false;s.train=t;emit('train',{student:s});return true;},
    guards:id=>G.meta?.data?.final==='descansar'&&G.meta.data.heir?.id===id,
    setRole(id,r){const s=A.student(id);if(!s||A.guards(id)||!own(ROLES,r)||(r==='acompanhar'&&(s.rest>0||A.onTrip(id))))return false;if(r==='acompanhar')for(const o of H().students)if(o.role==='acompanhar')o.role='treinar';s.role=r;emit('role',{student:s});return true;},
    companion:()=>H().students.find(s=>!A.guards(s.id)&&s.role==='acompanhar'&&s.rest<=0&&!A.onTrip(s.id))||null,
    studentStats(s){const g=s.train===s.talent?1.15:1,l=s.level-1,b={espada:[90,11],lanca:[95,10],arco:[65,10]}[s.train];return{hp:Math.round((b[0]+l*14)*(s.trait==='cauteloso'?1.18:1)),dmg:+((b[1]+l*2.1)*g*(s.trait==='corajoso'?1.12:1)).toFixed(1)};},
    gainXp(s,n){const a=s.level;if(s.level>=A.cap()){s.xp=0;return 0;}s.xp+=Math.round(n*(s.train===s.talent?1.25:1));while(s.level<A.cap()&&s.xp>=xpFor(s.level)){s.xp-=xpFor(s.level);s.level++;}if(s.level>=A.cap())s.xp=0;return s.level-a;},
    // ---- bônus somados a meta.stats()
    bonus:()=>({hp:HOUSE_HP[A.level('casa')],arrows:A.weapon('arco').stats.arrows||0}),keep:()=>KEEP[A.level('casa')],
    // ---- fim da jornada: guarda materiais, passa o dia, treina e devolve o relatório para a tela de retorno
    endRun({win,mats,stage,kills,companion}={}){
      mats=mats||{};stage=int(stage,1,0,4);const h=H(),k=win?1:A.keep(),got={},lost={};for(const m of MATS){const n=int(mats[m.id],0,0,99999);if(!n)continue;const g=m.boss?n:Math.ceil(n*k);got[m.id]=g;if(n-g)lost[m.id]=n-g;}
      addTo(h.mats,got);
      // primeiro retorno: Tae completa o que falta para reerguer a forja (uma única vez)
      let gift=null;if(!h.seen.ajuda){h.seen.ajuda=1;const ids=Object.keys(BUILDINGS);if(ids.every(id=>!A.level(id)&&!A.working(id)&&!A.nextBuild(id).ok)){gift={};const c=A.nextBuild('forja').cost;for(const i in c){const f=c[i]-(h.mats[i]||0);if(f>0)gift[i]=f;}addTo(h.mats,gift);}}
      h.day++;const built=[],ups=[],healed=[];
      for(const id in h.works){if(--h.works[id]<=0){delete h.works[id];h.b[id]=Math.min(BUILDINGS[id].levels.length,(h.b[id]||0)+1);built.push(id);}}
      for(const s of h.students){const resting=s.rest>0;if(resting&&--s.rest<=0)healed.push(s.id);
        let xp=0;if(companion&&companion.id===s.id){xp=14*stage+4*(companion.kills||0)+(win?25:0);s.runs++;s.bond+=stage;s.kills+=companion.kills||0;if(companion.fell){s.rest=1;s.role='treinar';}}
        else if(A.onTrip(s.id));else if(s.role==='treinar'&&(!resting||s.trait==='teimoso'))xp=(12+8*A.level('dojo'))*Math.min(1,.4+stage*.2);else if(s.role==='casa')xp=6;
        xp*=1+A.harmony()/100;if(companion&&companion.id===s.id)xp*=A.effects().xp;const from=s.level,n=A.gainXp(s,xp);if(xp)ups.push({id:s.id,name:s.name,xp:Math.round(xp),from,to:s.level,up:n,fell:!!(companion&&companion.id===s.id&&companion.fell)});}
      const two=A.endRun2({win});save();return{...two,day:h.day,win:!!win,got,lost,gift,built,students:ups,healed,cands:h.cands.length};},
    // próximo passo sugerido ao jogador
    goal(){const h=H();if(!A.level('forja')&&!A.level('dojo')&&!A.level('casa')){for(const id of ['forja','dojo','casa'])if(A.nextBuild(id).ok)return{text:`Reerga: ${BUILDINGS[id].name}`,station:id};return{text:'Traga materiais das jornadas para reerguer a casa',station:'portao'};}
      if(h.cands.length&&h.students.length<A.slots())return{text:`${h.cands[0].name} quer treinar: receba no dojo`,station:'dojo'};if(h.cands.length&&!A.level('dojo'))return{text:'Reerga o dojo para receber alunos',station:'dojo'};
      const rq=A.reqs.findIndex(q=>q.prog>=q.need);if(rq>=0)return{text:'Pedido concluído: receba a recompensa',station:'pedidos'};if(A.plots.some(p=>p&&p.left<=0))return{text:'Há colheita madura na horta',station:'horta'};
      for(const id of ['forja','dojo','casa','horta','cozinha','oficina']){const n=A.nextBuild(id);if(n&&n.ok)return{text:`Obra possível: ${BUILDINGS[id].name}, nível ${n.level}`,station:id};}
      for(const w of WEAPONS)if(A.craftInfo(w.id).ok)return{text:`A forja pode criar: ${w.name}`,station:'forja'};for(const t of TECHS)if(A.techInfo(t.id).ok)return{text:`Técnica disponível: ${t.name}`,station:'dojo'};
      for(const u of G.meta.UPGRADES)if(G.meta.canBuy(u.id))return{text:`Os ecos podem fortalecer Ren: ${u.name}`,station:'altar'};
      return{text:'Parta em uma nova jornada',station:'portao'};},
    MAT
  };
  extendHome(G,A,{H,save,emit,price,has,pay});if(!H().reqs.length)A.fillReqs();return A;
}
