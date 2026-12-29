// Vistas da parte 2B dentro das estações: oficina, cozinha, horta, pedidos, decoração, combos e expedições.
import {el,btn,reduced} from './ui_dom.js';
import {icon} from './icons.js';
import {glyphHTML} from './pad.js';
import {art,vista,plot,comboArt} from './ui_art.js';
import {MATS,MAT} from './home_data.js';
import {GEAR,CROPS,CROP,MEALS,TRIPS,TRIP,DECOR,DECORS,DECOR_SLOTS,PLOTS,CHARM_SLOTS} from './home_data2.js';
export const plural=(n,a,b)=>`${n} ${n===1?a:b}`;
export const SLOT={entrada:'Entrada',patio_e:'Pátio oeste',patio_d:'Pátio leste',lago:'Lago',varanda:'Varanda',jardim:'Jardim',fundo_e:'Fundo oeste',fundo_d:'Fundo leste'};
const FROM={corrida:'correndo',recuando:'recuando',parede:'na parede'};
const HINT={gato:'Dizem que ele só visita quem ajuda os outros.',mascara_goro:'Fica com quem derruba Gorō.',sino_rachado:'Fica com quem vence na quinta Badalada.'};
// sequência de entradas: traço claro = leve, bloco vermelho = pesado
export const seqEl=c=>{const s=el('span','sq');if(c.from)s.append(el('em','',FROM[c.from]||c.from));for(const k of c.seq)s.append(el('i',k==='H'?'h':'l',k==='H'?'P':'L'));s.setAttribute('aria-label',`${c.from?FROM[c.from]+', ':''}${[...c.seq].map(k=>k==='H'?'pesado':'leve').join(', ')}`);return s;};
const gk=a=>{const s=el('span','padonly gk');s.dataset.f=a;const f=document.documentElement.dataset.fam||'xbox';s.innerHTML=glyphHTML(a,f);return s;};
export const comboLegend=()=>el('p','leg',el('span','sq',el('i','l','L')),'leve',gk('light'),el('span','sq',el('i','h','P')),'pesado',gk('heavy'));
export const comboCards=L=>el('div','grid cbs',...[...L].sort((a,b)=>b.known-a.known).map(c=>{const a=el('article','it cbo'+(c.known?'':' lkd'),el('div','ia ivs',comboArt(c.id)),el('div','ib',el('strong','cn',c.name),seqEl(c),el('p','wd',c.desc),c.known?null:el('p','lock',icon('cadeado'),`Dojo no nível ${c.dojo} ensina`)));a.tabIndex=0;a.dataset.foc='1';a.dataset.k='k'+c.id;return a;}));

export function createViews(x){// x: {G,A,sfx,draw,stamp,buy,cost,missing,face,portraitTae,matIcon,body,rise}
  const {G,A,sfx,draw,stamp,buy,cost,missing,face,matIcon,rise}=x;
  const locked=(b,n,t)=>el('p','lock',icon('cadeado'),t||`Precisa da ${b} no nível ${n}`);
  const nobuild=(ic,t)=>{const b=btn('buy',()=>{sfx('ui_ok');draw('obra');},el('span','','Ver a obra'));b.dataset.k='go';return el('div','empty2',icon(ic),el('p','',t),b);};
  const tog=(k,on,label,fn)=>{const b=btn('tg'+(on?' on':''),fn,on?icon('check'):null,el('span','',label));b.dataset.k=k;b.setAttribute('aria-pressed',on);return b;};
  const card=(id,cls,...k)=>el('article','it '+cls,el('div','ia',art(id)),el('div','ib',...k));
  // o que já é seu em cima, o que falta fazer embaixo
  const two=(f,L)=>el('div','duo2',...[true,false].map(o=>L.filter(q=>!!q[2]===o)).filter(q=>q.length).map(q=>el('div','grid',...q.map(f))));
  // ---- oficina
  function gearView(slot){const a=A();if(!a.level('oficina'))return nobuild('oficina','O torno está soterrado de mato. Reerga a oficina e Ren deixa de lutar só de pano.');
    const L=GEAR.filter(g=>g.slot===slot).map(g=>[g,a.gearInfo(g.id),a.hasGear(g.id)]).sort((p,q)=>q[2]-p[2]||q[1].ok-p[1].ok||p[1].locked-q[1].locked),n=a.charmSlots();
    return el('div','',slot==='amuleto'?el('p','note',icon('amuleto'),n>1?`Você usa ${n} amuletos ao mesmo tempo.`:`Você usa 1 amuleto por vez.${a.level('oficina')<3?' A oficina no nível 3 abre espaço para mais um.':''}`):null,
      two(([g,i,own])=>{const on=a.worn(g.id);return card(g.id,'t'+g.tier+(on?' use':''),el('strong','cn',g.name),el('p','wd',g.desc),own?tog('w'+g.id,on,on?'Em uso':'Vestir',()=>{a.wear(g.id);G.player?.rig?.setArmor?.(a.armorItem());sfx(on?'ui_back':'cloth');draw();}):i.locked?locked('oficina',g.tier):cost(i.cost,i.echo),own||i.locked?null:buy('g'+g.id,'Criar',i,()=>{if(!a.craftGear(g.id))return false;G.player?.rig?.setArmor?.(a.armorItem());sfx('craft');stamp(slot==='armadura'?'Armadura pronta':'Amuleto pronto',null,g.id);draw();return true;}),own||i.locked||i.ok?null:el('p','ms',missing(i)));},L));}
  // ---- horta
  const pantry=(mark={})=>el('div','pantry',el('h4','','Despensa'),...CROPS.map(c=>{const n=A().crop(c.id),e=el('span','pt'+(n?'':' zero')+(mark[c.id]?' chg':''),art(c.id),el('b','',n),el('span','sr',c.name));e.title=c.name;return e;}));
  let seed=null,fresh={};
  const toast=(t,k)=>{for(const o of x.body.querySelectorAll('.whisper'))o.remove();const w=el('p','whisper',t);x.body.append(w);setTimeout(()=>w.remove(),1800);};
  function hortaView(){const a=A(),lv=a.level('horta');if(!lv)return nobuild('horta','A terra é boa e está esquecida. Reerga a horta para plantar o que as jornadas trazem.');
    const s=a.mat('semente'),P=a.plots,ripe=P.map((p,i)=>p&&p.left<=0?i:-1).filter(i=>i>=0),empty=P.map((p,i)=>p?-1:i).filter(i=>i>=0);if(!seed||(s>=1&&s<CROP[seed].seeds))seed=(CROPS.find(c=>c.id!=='nabo'&&!a.crop(c.id)&&c.seeds<=s)||CROPS.find(c=>c.seeds<=s)||CROPS[0]).id;const C=CROP[seed];
    const reap=L=>{let n=0;const g={};for(const i of L){const c=P[i].crop,q=a.harvest(i);n+=q;g[c]=(g[c]||0)+q;fresh[i]='pop';}if(!n)return;sfx('harvest');draw();for(const i of L)fresh[i]=null;rise(Object.entries(g).map(([c,q])=>[art(c),q,CROP[c].name]));};
    const sow=L=>{let n=0;for(const i of L){if(!a.plant(i,seed))break;fresh[i]='grow';n++;}if(!n){sfx('ui_back');x.st.flash(['semente']);toast('Faltam sementes. Elas vêm das jornadas.');return;}sfx('plant');draw();fresh={};};
    const seeds=el('div','seeds',...CROPS.map(c=>{const can=s>=c.seeds,b=btn('sd'+(c.id===seed?' sel':'')+(can?'':' no'),()=>{seed=c.id;sfx('ui_move');draw();},art(c.id),el('b','',c.name),el('span','',icon('semente','m-semente'),el('b','',c.seeds),plural(c.days,'jornada','jornadas')),el('span','','rende '+(c.yield+(lv>2?1:0))));b.dataset.k='s'+c.id;b.setAttribute('aria-pressed',c.id===seed);return b;}));
    const plots=el('div','plots',...Array.from({length:PLOTS[3]},(_,i)=>{if(i>=P.length){const q=PLOTS.findIndex(n=>n>i);return el('div','plt lkd',plot(null,0),el('span','',icon('cadeado'),`nível ${q}`));}const p=P[i],c=p&&CROP[p.crop],st=!p?0:p.left<=0?3:p.left>=c.days&&c.days>0?1:2;
      const b=btn('plt '+(!p?'vz':st===3?'rp':'gw')+(fresh[i]?' '+fresh[i]:''),()=>{if(!A().plots[i])sow([i]);else if(st===3)reap([i]);else{sfx('ui_move');toast(`${c.name}: falta ${plural(p.left,'jornada','jornadas')}.`);}},plot(p?.crop,st),el('b','',!p?`Plantar ${C.name.toLowerCase()}`:st===3?`Colher ${c.name.toLowerCase()}`:c.name),!p||st===3?null:el('span','',`falta ${plural(p.left,'jornada','jornadas')}`));b.dataset.k='p'+i;return b;}));
    const all=ripe.length>1?(()=>{const b=btn('buy sml',()=>reap(ripe),el('span','','Colher tudo'));b.dataset.k='all';return b;})():empty.length>1&&s>=C.seeds*2?(()=>{const b=btn('tg',()=>sow(empty),el('span','',`Encher de ${C.name.toLowerCase()}`));b.dataset.k='fill';return b;})():null;
    return el('div','ht',el('section','',el('h4','','Escolha a semente'),seeds),el('section','',el('header','hh',el('h4','',ripe.length?plural(ripe.length,'canteiro maduro','canteiros maduros'):empty.length?'Toque num canteiro para plantar':'A terra trabalha enquanto você viaja'),all),plots),pantry());}
  // ---- cozinha
  function cookView(){const a=A(),lv=a.level('cozinha');if(!lv)return nobuild('cozinha','O fogão ainda está de pé. O teto dele, não. Reerga a cozinha para partir de barriga cheia.');
    const eat=a.data.eat,no=!a.level('horta')&&!CROPS.some(c=>a.crop(c.id));const L=MEALS.map(m=>[m,a.mealInfo(m.id),a.meal(m.id)]).sort((p,q)=>(q[2]>0)-(p[2]>0)||q[1].ok-p[1].ok||p[1].locked-q[1].locked);
    return el('div','',pantry(),no?el('p','note',icon('horta'),'Os ingredientes nascem na horta. Reerga a horta primeiro.'):null,el('div','grid',...L.map(([m,i,n])=>{const on=eat===m.id&&n>0;
      const need=el('span','cost',...Object.entries(m.need).map(([c,q])=>{const h=a.crop(c),e=el('span','ck'+(h>=q?' ok':''),art(c),el('b','',h),el('span','of','/'+q),el('span','sr',CROP[c].name));e.title=CROP[c].name;return e;}));
      const lack=Object.entries(m.need).filter(([c,q])=>a.crop(c)<q).map(([c,q])=>`${q-a.crop(c)} de ${CROP[c].name.toLowerCase()}`);
      return card(m.id,'t'+m.tier+(on?' use':'')+(i.locked?' lkd':''),el('strong','cn',m.name,n?el('em','',plural(n,'porção','porções')):null),el('p','wd',m.desc),i.locked?locked('cozinha',m.tier):need,
        i.locked&&!n?null:el('div','two',i.locked?null:buy('c'+m.id,'Cozinhar',{ok:i.ok,cost:{}},()=>{if(!a.cook(m.id))return false;sfx('cook');stamp(plural(i.portions,'porção','porções'),null,m.id);draw();return true;},i.portions>1?`rende ${i.portions}`:null),n?tog('m'+m.id,on,on?'Vai junto':'Levar',()=>{a.chooseMeal(on?null:m.id);sfx(on?'ui_back':'ui_ok');draw();}):null),i.locked||i.ok?null:el('p','ms','Falta '+lack.join(' e ')));})));}
  // ---- pedidos
  function reqView(){const a=A(),R=a.reqs;const cards=R.map((q,i)=>{const d=a.reqDef(q),r=a.reqReward(q),ok=q.prog>=q.need,s=a.students.find(z=>z.name===q.who),f=el('i');f.style.width=Math.min(100,q.prog/q.need*100)+'%';
      const rw=el('span','rw',...MATS.filter(m=>r.mats[m.id]).map(m=>el('span','mt',matIcon(m.id),el('b','','+'+r.mats[m.id]),el('span','sr',m.name))),el('span','mt',icon('eco','m-eco'),el('b','','+'+r.echo),el('span','sr','ecos')));
      return el('article','it rq'+(ok?' use':''),el('div','ia',s?face(G,s):x.tae()),el('div','ib',el('span','wh',`${q.who} pede`),el('strong','cn',d.title),el('p','wd',a.reqText(q)),el('div','pg',el('span','pbar',f),el('b','',`${q.prog} de ${q.need}`)),rw,ok?buy('r'+i,'Receber',{ok:true},()=>{const g=a.claim(i);if(!g)return false;sfx('request');stamp('Cumprido',null,g.decor||null,'pedidos');draw();rise([...MATS.filter(m=>g.mats[m.id]).map(m=>[matIcon(m.id),g.mats[m.id],m.name]),[icon('eco','m-eco'),g.echo,'Ecos']]);if(g.decor)setTimeout(()=>G.ui.toast(`${DECORS[g.decor].name} decidiu ficar. Dê um lugar a ele em Decoração.`),900);return true;}):null));});
    return el('div','',R.length?el('div','grid',...cards):el('div','empty2',icon('pedidos'),el('p','','O quadro está limpo. Quem precisa de ajuda escreve enquanto você viaja.')),el('p','note',icon('check'),`${plural(a.data.reqDone,'pedido cumprido','pedidos cumpridos')}. Pedidos novos chegam a cada volta.`));}
  // ---- decoração
  let slot=null;
  function decorView(){const a=A(),h=a.harmony(),bar=el('i');bar.style.width=h/25*100+'%';if(!slot)slot=DECOR_SLOTS.find(s=>!a.placedAt(s))||DECOR_SLOTS[0];
    const slots=el('div','slots',...DECOR_SLOTS.map(s=>{const id=a.placedAt(s),b=btn('sl'+(s===slot?' sel':''),()=>{slot=s;sfx('ui_move');draw();},id?art(id):icon('mais'),el('b','',SLOT[s]),el('span','sr',id?DECORS[id].name:'vazio'));b.dataset.k='l'+s;b.setAttribute('aria-pressed',s===slot);return b;}));
    const L=DECOR.map(d=>[d,a.decorInfo(d.id),a.hasDecor(d.id)]).sort((p,q)=>q[2]-p[2]||p[1].special-q[1].special||q[1].ok-p[1].ok);const where=id=>DECOR_SLOTS.find(s=>a.placedAt(s)===id);
    const swap=()=>sfx('decor');
    return el('div','',el('div','harm',icon('harmonia'),el('b','',h),el('div','',el('span','pbar',bar),el('span','sm',h?`Harmonia. Alunos aprendem ${h}% mais rápido.`:'Harmonia. Cada enfeite no pátio ajuda os alunos a aprender.'))),el('h4','','Lugares da casa'),slots,
      two(([d,i,own])=>{const w=own&&where(d.id),here=w===slot;return card(d.id,(w?'use':'')+(own||!i.special?'':' myst'),el('strong','cn',own||!i.special?d.name:'Algo que falta',el('em','',`+${d.harm}`)),
        own?el('p','wd',w?`Está em: ${SLOT[w]}.`:'Guardado.'):i.special?el('p','wd',HINT[d.id]||'Aparece sozinho.'):cost(i.cost,i.echo),
        own?tog('d'+d.id,here,here?'Retirar daqui':`Pôr em ${SLOT[slot].toLowerCase()}`,()=>{a.place(slot,here?null:d.id);swap();draw();}):i.special?null:buy('d'+d.id,'Fazer',i,()=>{if(!a.buyDecor(d.id))return false;swap();stamp(`+${d.harm} de harmonia`,null,d.id);const f=where(d.id);if(f)slot=f;draw();return true;}),own||i.special||i.ok?null:el('p','ms',missing(i)));},L));}
  // ---- combos
  let arm=null;
  function comboView(){const a=A(),cur=a.weapon('main').slot;arm=arm||cur;const s=el('div','swi',...[['lamina','Lâmina'],['lanca','Lança']].map(([k,n])=>{const b=btn('tg'+(k===arm?' on':''),()=>{arm=k;sfx('ui_move');draw();},el('span','',n+(k===cur?' (em uso)':'')));b.dataset.k='a'+k;b.setAttribute('aria-pressed',k===arm);return b;}));const L=a.combos(arm);
    return el('div','',el('div','hh',s,comboLegend()),comboCards(L));}
  // ---- expedições
  function tripView(){const a=A();if(!a.level('dojo'))return nobuild('dojo','Sem dojo não há alunos. Sem alunos, ninguém busca lenha por você.');const S=a.students,T=a.trips,max=Math.max(1,a.level('dojo')),full=T.length>=max;
    const go=TRIPS.map(t=>{const on=T.filter(q=>q.trip===t.id),fit=S.filter(s=>a.canSend(s.id,t.id)),risk=t.risk<.1?'Risco baixo':t.risk<.2?'Risco médio':'Risco alto';
      const send=fit.map(s=>{const b=btn('snd',()=>{if(!a.send(s.id,t.id)){sfx('ui_back');return;}sfx('trip_go');stamp(`${s.name} partiu`,'expedicao');draw();},face(G,s),el('b','','Enviar '+s.name),s.role==='acompanhar'?el('span','','hoje acompanha você'):null);b.dataset.k=t.id+s.id;return b;});
      const why=!S.length?'Nenhum aluno no dojo ainda.':full?null:`Pede um aluno descansado de nível ${t.level}.`;
      return el('article','it trip'+(on.length?' use':'')+(S.some(s=>s.level>=t.level)?'':' lkd'),el('div','ia ivs',vista(t.id),el('span','days',plural(t.days,'jornada','jornadas'))),el('div','ib',el('strong','cn',t.name),el('p','wd',t.desc),el('span','rw',...MATS.filter(m=>t.loot[m.id]).map(m=>el('span','mt',matIcon(m.id),el('b','',t.loot[m.id]),el('span','sr',m.name)))),el('p','wd rk'+(t.risk<.1?'':t.risk<.2?' r1':' r2'),`${risk}. Aluno de nível ${t.level} ou mais.`),
        ...on.map(q=>{const s=a.student(q.sid);return s?el('p','away',face(G,s),el('span','',el('b','',s.name),` volta em ${plural(q.left,'jornada','jornadas')}`)):null;}),fit.length?el('div','sends',...send):why&&!on.length?el('p','lock',icon('cadeado'),why):null));});
    return el('div','',el('p','note',icon('expedicao'),full?`${plural(T.length,'grupo','grupos')} na estrada: é o máximo deste dojo.`:`Até ${plural(max,'expedição','expedições')} por vez. Quem viaja não treina nem acompanha você.`),el('div','grid',...go));}
  const badge=k=>{const a=A();switch(k){case'armaduras':return GEAR.some(g=>g.slot==='armadura'&&a.gearInfo(g.id).ok);case'amuletos':return GEAR.some(g=>g.slot==='amuleto'&&a.gearInfo(g.id).ok);case'preparar':return a.level('cozinha')>0&&MEALS.some(m=>a.mealInfo(m.id).ok);case'canteiros':return a.plots.some(p=>p&&p.left<=0)||(a.mat('semente')>0&&a.plots.some(p=>!p));case'pedidos':return a.reqs.some(q=>q.prog>=q.need);case'decor':return DECOR.some(d=>a.decorInfo(d.id).ok);case'expedicoes':return TRIPS.some(t=>a.students.some(s=>s.role!=='acompanhar'&&a.canSend(s.id,t.id)));}return false;};
  return{gearView,hortaView,cookView,reqView,decorView,comboView,tripView,badge};
}
