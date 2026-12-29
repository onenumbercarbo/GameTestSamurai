// Missões: caçada, resgate e defesa; caminhos sorteados, modificadores, achados e portal de saída.
import {stepPlan,setPlan} from './npc_life.js';
import * as THREE from 'three';
import {makeRng,clamp} from './util.js';
import {spawnEnemy} from './enemies.js';
import {createCharacter} from './characters.js';
import {propMesh} from './props.js';
import {U} from './world_mat.js';
import {NODE} from './world_layout.js';
import {newMission} from './missions_novas.js';
import {MISSOES} from './story_regioes.js';
import {openRegion} from './regions.js';

export const MISSION_TYPES={
  caca:{id:'caca',name:'Caçada',desc:'Encontre o acampamento e liberte o capitão que ainda dá ordens.',icon:'caca'},
  resgate:{id:'resgate',name:'Resgate',desc:'Três prisioneiros em jaulas vigiadas. Liberte todos.',icon:'resgate'},
  defesa:{id:'defesa',name:'Defesa',desc:'Mantenha acesa a chama do altar durante três ondas de ataque.',icon:'defesa'}};
for(const id in MISSOES)MISSION_TYPES[id]={id,get name(){return MISSOES[id].nome;},get desc(){return MISSOES[id].desc;},icon:id};
export const MODIFIERS=[
  {id:'lua',name:'Lua de Sangue',desc:'Os yokais ferem mais, e deixam mais ecos.',enemyHp:1,enemyDmg:1.25,echo:1.5},
  {id:'ferro',name:'Couro e Ferro',desc:'Armaduras reforçadas: yokais com mais vida.',enemyHp:1.3,enemyDmg:1,echo:1.4},
  {id:'fome',name:'Almas Famintas',desc:'Mortos com pressa: menos vida, golpes piores.',enemyHp:.8,enemyDmg:1.35,echo:1.35},
  {id:'emboscada',name:'Emboscada',desc:'Há mais lâminas escondidas nas trilhas.',enemyHp:1,enemyDmg:1,echo:1.25,extra:3},
  {id:'veteranos',name:'Veteranos',desc:'Guerreiros de elite reforçam a guarda.',enemyHp:1.05,enemyDmg:1.05,echo:1.45,elites:1},
  {id:'fartura',name:'Terra Farta',desc:'Baús mais cheios e ervas mais fortes.',enemyHp:1.1,enemyDmg:1.05,echo:1.15,loot:1.8}];
const A={
  caca:['Trilha','Encosta','Garganta','Vereda','Curva','Ladeira'],resgate:['Vale','Ravina','Estrada','Bosque','Passo','Baixada'],defesa:['Altar','Degraus','Clareira','Chama','Colina','Pátio']};
// nomes de trilha da Vila Alagada
const AGUA={caca:['Cais','Mercado','Ponte','Canal'],resgate:['Telhado','Sótão','Beiral','Varanda'],defesa:['Santuário','Altar','Degraus','Praça'],purificar:['Poço','Tanque','Canal','Remanso'],escoltar:['Travessia','Passarela','Ponte','Cais'],selo:['Comporta','Dique','Pilar','Eclusa']};
// nomes de trilha da neve
const NEVE={caca:['Trilha','Encosta','Crista'],resgate:['Cabana','Abrigo','Gruta'],defesa:['Templo','Degraus','Torre']};
const OF=['do Corvo Adormecido','da Agulha Partida','dos Sinos Mudos','da Lanterna Fria','do Pinheiro que Escuta','das Sete Pegadas','da Raposa Cega','do Último Chá','da Chuva Antiga','do Portão sem Dono','da Folha Vermelha','dos Nomes Apagados','da Lua Rasgada','do Rio que Volta','da Espada Enterrada','do Vento Emprestado','das Garças de Cinza','do Poço Perdido'];
export function rollPaths(rng,stage,n,region='pinheiros'){
  const R=openRegion(region),types=rng.shuffle(R.missoes),of=rng.shuffle(OF),times=rng.shuffle(R.horas[stage===1?1:2]),
    ws=rng.shuffle(R.climas[stage===1?1:2]),mods=rng.shuffle(MODIFIERS),out=[];
  const Y={caca:['ferro','seda','pedra'],resgate:['madeira','erva','pedra'],defesa:['madeira','ferro','pedra'],purificar:['erva','seda','pedra'],escoltar:['madeira','seda','erva'],selo:['ferro','pedra','madeira']};
  for(let i=0;i<n;i++){const type=types[i%types.length],yields=rng.shuffle(Y[type]).slice(0,2),m=stage>1&&rng.chance(stage===2?.6:.9)?mods[i%mods.length]:null;
    out.push({type,time:times[i%4],weather:ws[i%4],modifier:m?{...m}:null,name:rng.pick((R.id==='alagada'&&AGUA[type])||(R.id==='montanha'&&NEVE[type])||A[type]||MISSOES[type].trilhas)+' '+of[i%of.length],seed:rng.int(1,1e9),yields});}
  return out;}

const spark={g:null,m:null};
function portalMat(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uT:U.uT,k:{value:0}},vertexShader:'varying vec2 u_;void main(){u_=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 u_;uniform float uT,k;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec2 p=(u_-vec2(.5,.45))*vec2(1.05,1.);float d=length(p)*2.;float w=d*3.5-uT*.7;mat2 R=mat2(cos(w),-sin(w),sin(w),cos(w));vec2 q=R*p;float s=n(q*7.+9.)*.6+n(R*q*13.-vec2(uT*.6,0.)+4.)*.4;float body=smoothstep(1.02,.25,d+(s-.5)*.45);float rim=smoothstep(.3,.0,abs(d-.82+(s-.5)*.3));vec3 c=mix(vec3(.12,.5,.62),vec3(1.,.8,.42),smoothstep(.45,.8,s))*(body*.5*s+rim*.75);gl_FragColor=vec4(c*k*1.5*smoothstep(0.,.08,u_.y)*smoothstep(0.,.06,u_.x)*smoothstep(1.,.94,u_.x),1.);}`});}

export function createMission(G,o){
  const W=G.world,L=W.layout,rng=makeRng(((o.seed>>>0)^0x31337)>>>0),stage=clamp(o.stage||1,1,3),mod=o.modifier||null,type=MISSION_TYPES[o.type]?o.type:'caca';
  const group=new THREE.Group();group.name='missao';G.scene.add(group);
  const M={type,title:MISSION_TYPES[type].name,objective:'',progress:null,markers:[],timer:null,status:'active',phase:'busca',start,update,dispose},foes=[],npcs=[],loots=[],q=G.quality;
  const sfx=(n,x)=>{try{G.audio.sfx(n,x);}catch(e){console.error(e);}},say=t=>G.ui.toast(t),V=new THREE.Vector3(),at=(x,z,h=0)=>new THREE.Vector3(x,W.heightAt(x,z)+h,z),lootK=mod?.loot||1;
  const near=(x,z,r)=>{const p=G.player.pos,dx=p.x-x,dz=p.z-z;return dx*dx+dz*dz<r*r;};
  const mark=(x,z,kind,label,h=2.2)=>{const m={x,y:W.heightAt(x,z)+h,z,kind,label};M.markers.push(m);return m;},unmark=m=>{const i=M.markers.indexOf(m);if(i>=0)M.markers.splice(i,1);};
  const changed=()=>G.bus.emit('mission:progress',{mission:M});
  const bell=G.run?.bell||{};
  const foe=(t,x,z,ex={})=>{if(bell.elite&&!ex.elite&&t!=='capitao'&&rng.chance(.12+.015*bell.n))ex={...ex,elite:true};const tr=openRegion(G.run?.region).troca?.[t];if(tr&&rng.chance(tr[1])&&foes.filter(e=>e.alive&&e.type===tr[0]).length<tr[2])t=tr[0];
    const s=W.freeSpot(x,z,5),e=spawnEnemy(G,{type:t,x:s.x,z:s.z,yaw:rng.range(-3.1,3.1),level:stage,...ex});foes.push(e);return e;};
  const aliveN=l=>{let n=0;for(const e of l)if(e.alive)n++;return n;};
  const mainPois=W.pois.filter(p=>p.main);
  const roster=openRegion(G.run?.region).elenco[stage];
  const squad=(p,n,ex={})=>{const l=[],g=(p.guards||[]).slice();if(bell.packs)n++;for(let i=0;i<n;i++){const a=rng.range(0,6.28),s=g[i]||{x:p.x+Math.sin(a)*3,z:p.z+Math.cos(a)*3},h=g[g.length-1-i];l.push(foe(roster[i%roster.length],s.x,s.z,{patrol:i%2===0&&h&&h!==s?[s,h]:undefined,...ex}));}return l;};
  const trail=n=>{if(bell.packs)n++;for(let i=0;i<n;i++){const p=rng.pick(L.paths),q=p[clamp(rng.int(3,Math.max(3,p.length-4)),0,p.length-1)],r=p[Math.min(p.length-1,p.indexOf(q)+4)];if(Math.hypot(q.x-W.spawn.x,q.z-W.spawn.z)<22)continue;foe(rng.pick(['bandido','bandido','lanceiro']),q.x,q.z,{patrol:[q,r]});}};

  // ---- achados pelo caminho
  const YL=G.run?.path?.yields||[],give=(id,n,pos)=>G.loot?G.loot(id,n,pos):0;
  const GET={lenha:['Juntar lenha',2,'loot_wood',0xb98a55],cantaria:['Retirar cantaria',2,'loot_stone',0xb4bcc0],veio:['Quebrar o veio',2,'loot_metal',0xa9c4d8],fardo:['Abrir o fardo',1,'loot_cloth',0xf0e2c4]};
  function placeLoot(){
    for(const s of L.loot){const y=W.heightAt(s.x,s.z),g=new THREE.Group();g.position.set(s.x,y,s.z);g.rotation.y=s.yaw;const it={...s,y,g,taken:false};
      if(GET[s.type]){it.mesh=propMesh(s.type,q);g.add(it.mesh);it.label=GET[s.type][0];}
      else if(s.type==='bau'){g.add(propMesh('chestbase',q));const lid=propMesh('chestlid',q);lid.position.set(0,.43,-.3);g.add(lid);it.lid=lid;it.label='Abrir baú';}
      else if(s.type==='sino'){it.label='Tocar o sino do fundo';}// a peça já vem no cenário
      else if(s.type==='erva'){g.add(propMesh('herb',q));it.label='Colher erva';}else if(s.type==='flechas'){g.add(propMesh('arrows',q));it.label='Pegar flechas';}
      else{g.add(propMesh('altar',q));it.label='Orar no altar';}
      group.add(g);loots.push(it);}
    // brilho discreto sobre cada achado (uma só chamada de desenho)
    const n=loots.length;if(!n)return;const P=new Float32Array(n*3),K=new Float32Array(n);loots.forEach((l,i)=>{P.set([l.x,l.y+(l.type==='altar'?1.45:l.type==='erva'?.6:l.type==='veio'?1.5:1.05),l.z],i*3);K[i]=1;});
    spark.g=new THREE.BufferGeometry();spark.g.setAttribute('position',new THREE.BufferAttribute(P,3));spark.g.setAttribute('k',new THREE.BufferAttribute(K,1));
    spark.m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:U.uT},vertexShader:'attribute float k;varying float vK;uniform float uT;void main(){vec4 p=viewMatrix*vec4(position+vec3(0.,sin(uT*1.6+position.x)*.06,0.),1.);vK=k*(.55+.45*sin(uT*2.4+position.x*3.+position.z))*smoothstep(26.,16.,-p.z);gl_Position=projectionMatrix*p;gl_PointSize=min(90.,projectionMatrix[1][1]*170./-p.z);}',fragmentShader:'varying float vK;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float s=max(0.,1.-p.x*7.-p.y)+max(0.,1.-p.y*7.-p.x);float c=pow(max(0.,1.-length(p)),4.);gl_FragColor=vec4(vec3(1.,.82,.45)*(s*.8+c)*vK,1.);}'});
    const pts=new THREE.Points(spark.g,spark.m);pts.frustumCulled=false;group.add(pts);M._sg=spark.g;M._sm=spark.m;
  }
  function take(it){
    const p=G.player;it.taken=true;const i=loots.indexOf(it);M._sg.attributes.k.setX(i,0);M._sg.attributes.k.needsUpdate=true;V.set(it.x,it.y+.8,it.z);const eco=n=>{const k=(G.run.mods?.echo||1)*(mod?.echo||1)*(G.meta.stats?.().echo||1),v=Math.round(n*k*lootK);G.run.echoes+=v;return v;};
    if(GET[it.type]){const[,n,snd,c]=GET[it.type];give(NODE[it.type],n,V.clone());sfx(snd,{pos:it.g.position});G.fx.dust?.(it.g.position,8);G.fx.burst(V,c,12);it.gone=0;}
    else if(it.type==='bau'){it.open=0;const ids=YL.length?YL:['madeira','ferro'];give(rng.pick(ids),1,V.clone());if(rng.chance(.5))give('semente',1,V.clone());give(rng.pick(['madeira','pedra','ferro']),1,V.clone());sfx('chest',{pos:it.g.position});const e=eco(rng.int(9,14)+stage*4);let t=`+${e} ecos`;const r=rng.next();if(r<.45&&p.flasks<p.maxFlasks){p.flasks++;t+=' · +1 frasco';}else if(r<.8&&p.arrows<p.maxArrows){const n=Math.min(4,p.maxArrows-p.arrows);p.arrows+=n;t+=` · +${n} flechas`;}say(t);G.fx.pickup(V,0xffd27a);G.fx.burst(V,0xffcf70,14);}
    else if(it.type==='sino'){sfx('bell');sfx('al_agua',{vol:.5});const e=eco(rng.int(16,22)+stage*4);p.heal(Math.round(p.maxHp*.3));say(`O sino do fundo ainda toca: +${e} ecos`);G.fx.ring(V,{r:5,color:0x9fe0d0});G.fx.burst(V,0xc8f0e0,20);}
    else if(it.type==='erva'){give('erva',1,V.clone());if(rng.chance(.25))give('semente',1,V.clone());sfx('loot_herb');p.heal(Math.round(p.maxHp*.25*Math.min(lootK,1.5)));sfx('heal');say('Erva do luar: ferimentos aliviados');G.fx.pickup(V,0x8fe3c0);it.g.visible=false;}
    else if(it.type==='flechas'){const n=Math.min(5,p.maxArrows-p.arrows);p.arrows+=n;sfx('pickup');say(n?`+${n} flechas`:'Aljava cheia');if(!n){it.taken=false;M._sg.attributes.k.setX(i,1);it.wait=2;return;}G.fx.pickup(V,0xe9d8a6);it.g.visible=false;}
    else{p.heal(p.maxHp);const full=p.flasks>=p.maxFlasks;if(!full)p.flasks++;const e=eco(8);sfx('bell');sfx('heal',{vol:.6});say(`O pinheiro sagrado ouviu: vida restaurada${full?'':', +1 frasco'}, +${e} ecos`);G.fx.ring(V,{r:4,color:0xffe1a0});G.fx.burst(V,0xffe6b0,24);}
  }

  // achados da maré baixa: marcador discreto e toque só com a água baixa (nunca obrigatórios)
  function mareLoot(){const baixa=!W.water||W.water.level<.02;let i=0;for(const l of loots){const k=i++;if(!l.mare)continue;const ha=baixa&&!l.taken;if(ha===(!!l.m&&M.markers.includes(l.m)))continue;
      if(ha){l.m=mark(l.x,l.z,'mare','',1);l.m.icon=l.type==='sino'?'sino':'eco';l.m.quiet=true;}else{unmark(l.m);l.m=null;}M._sg.attributes.k.setX(k,ha?1:0);M._sg.attributes.k.needsUpdate=true;}}

  M.onBreak=(p,v)=>{if(p.type==='vaso'&&rng.chance(.14))give('semente',1,v.clone());else if(p.type==='crate'&&rng.chance(.14))give('madeira',1,v.clone());};
  // ---- saída
  let portal=null,exitM=null;
  function openExit(txt){
    if(M.phase==='saida')return;M.phase='saida';M.timer=null;M.progress=null;M.objective=txt||'Atravesse o portal para seguir viagem';
    M.markers.length=0;for(const l of loots)l.m=null;exitM=mark(L.exit.x,L.exit.z,'saida','Portal',3.2);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(4.9,4.6),portalMat());m.position.set(L.exit.x,W.heightAt(L.exit.x,L.exit.z)+2.25,L.exit.z);m.rotation.y=L.exit.yaw;group.add(m);portal=m;m.renderOrder=8;
    sfx('gong');G.ui.banner('Caminho aberto','O portal vermelho desperta',2.6);changed();}
  function finish(){const p=G.player.pos.clone();for(const id of YL)give(id,id==='seda'||id==='erva'?1:2,p);for(const id of['madeira','pedra','ferro'])if(!YL.includes(id))give(id,1,p);M.status='done';M.markers.length=0;G.ui.setPrompt(null);sfx('portal');G.bus.emit('mission:done',{mission:M});}
  function fail(r){if(M.status!=='active')return;M.status='failed';G.ui.setPrompt(null);G.bus.emit('mission:fail',{mission:M,reason:r});}

  // ---- tipos
  const T={
    caca:{
      start(){const c=mainPois.find(p=>p.type==='camp')||mainPois[0],out=mainPois.find(p=>p!==c),k=c.captain||c;this.c=c;
        this.cap=foe('capitao',k.x,k.z,{yaw:c.yaw,elite:stage>=3||!!mod?.elites});this.g=squad(c,2+stage);if(bell.lieutenant){const t=foe('capitao',k.x+2.6,k.z+1.4,{yaw:c.yaw});t.maxHp=Math.round(t.maxHp*.55);t.hp=t.maxHp;t.name=t.name.replace('Capitão','Tenente');this.g.push(t);}if(mod?.elites&&this.g[0])this.g.push(foe('lanceiro',c.x+2,c.z+2,{elite:true}));
        if(out)squad(out,1+stage);trail(1+(mod?.extra||0));
        M.objective='Ache o acampamento do capitão';this.m=mark(c.x,c.z,'objetivo','Acampamento');M.progress={cur:0,max:1};},
      update(){const e=this.cap;if(M.phase==='busca'&&(near(this.c.x,this.c.z,this.c.r+4)||e.alert)){M.phase='luta';M.objective=`Liberte ${e.name}`;this.m.label=e.name;G.ui.banner(e.name,'Senhor deste acampamento',2.2);changed();}
        if(M.phase==='luta'&&e.alive){this.m.x=e.pos.x;this.m.z=e.pos.z;this.m.y=e.pos.y+2.4;}
        if(!e.alive&&M.phase!=='saida'){M.progress.cur=1;openExit('O capitão se soltou. Siga até o portal');}}},
    resgate:{
      start(){const cand=rng.int(0,2);M.candidate={variant:rng.int(0,3)};this.c=L.cages.slice(0,3).map((s,i)=>{const y=W.heightAt(s.x,s.z),g=new THREE.Group();g.position.set(s.x,y,s.z);g.rotation.y=s.yaw;g.add(propMesh('cagebase',q));const d=propMesh('cagedoor',q);d.position.set(-.76,0,.86);g.add(d);group.add(g);
          let rig=null,vr=0;try{rig=i===cand?createCharacter(G,'aluno',{variant:M.candidate.variant,weapon:'none'}):createCharacter(G,'aldeao',{variant:vr=rng.int(0,3)});G.scene.add(rig.root);rig.root.position.set(s.x,y+.17,s.z);rig.root.rotation.y=s.yaw;if(rig.activity)rig.activity('preso');else rig.play('sit',{dur:1.5,loop:true});}catch(e){console.error(e);}
          const n={rig,pos:new THREE.Vector3(s.x,y+.17,s.z),yaw:s.yaw,free:false,t:0,glance:Math.random()*2,cand:i===cand,variant:vr};npcs.push(n);
          const guards=squad(s.poi,(i===0?2:1)+stage);if(mod?.elites&&i===0)guards.push(foe('lanceiro',s.x+2,s.z+2,{elite:true}));
          return{s,g,d,n,open:-1,m:mark(s.x,s.z,'refem','Prisioneiro'),guards};});
        trail(1+(mod?.extra||0));M.progress={cur:0,max:this.c.length};M.objective='Liberte os prisioneiros';},
      interact(){let b=null;for(const c of this.c)if(c.open<0&&near(c.s.x,c.s.z,2.7))b=c;if(!b)return null;for(const e of foes)if(e.alive&&e.alert&&Math.hypot(e.pos.x-b.s.x,e.pos.z-b.s.z)<9)return{label:'Afaste os guardas para abrir a jaula',off:true};if(W.water?.deepAt(b.s.x,b.s.z))return{label:'Espere a maré baixar',off:true};return{label:'Libertar',act:()=>this.open(b)};},
      open(c){c.open=0;unmark(c.m);sfx('cage');c.n.free=true;release(c.n);M.progress.cur++;G.bus.emit('villager:saved',{});const e=Math.round((6+stage*2)*(mod?.echo||1));G.run.echoes+=e;V.set(c.s.x,c.g.position.y+1.2,c.s.z);G.fx.pickup(V,0x9fe8ff);
        const left=M.progress.max-M.progress.cur;say(c.n.cand?['Quero aprender a segurar uma espada. Posso ir com você?','Não tenho casa para onde voltar. Vocês aceitam alunos?','Vi como você luta. Eu espero no seu portão.'][M.candidate.variant%3]:['Obrigado… vou contar a todos que alguém veio.','A névoa dizia que ninguém viria.','Que o sino sempre o traga de volta, samurai.'][M.progress.cur-1]||'Obrigado!');M.objective=left?`Liberte os prisioneiros (${left===1?'falta 1':'faltam '+left})`:'';changed();if(!left)openExit('Todos livres. Siga até o portal');},
      update(dt){for(const c of this.c)if(c.open>=0&&c.open<1){c.open=Math.min(1,c.open+dt*1.6);c.d.rotation.y=-2*(1-Math.pow(1-c.open,3));}}},
    defesa:{
      start(){const p=W.pois.find(q=>q.type==='shrine')||W.pois[0],c=p.core||p,y=W.heightAt(c.x,c.z);this.p=p;const S=this;
        const max=Math.round((420+stage*80)*(1+.14*(bell.n||0)));this.core={kind:'npc',type:'altar',name:'Altar da Chama',pos:new THREE.Vector3(c.x,y,c.z),vel:new THREE.Vector3(),yaw:0,radius:1.45,height:2.4,hp:max,maxHp:max,posture:0,maxPosture:1e9,alive:true,state:'idle',
          takeHit(h){if(!this.alive||M.phase==='saida')return'none';this.hp-=(h.dmg||8);S.warn=1;V.set(this.pos.x,this.pos.y+1.4,this.pos.z);G.fx.sparks(V,6);sfx('hit',{vol:.5,pos:this.pos});if(this.hp<=0){this.hp=0;this.alive=false;G.fx.burst(V,0xff8a3c,40);sfx('gong');fail('A chama do altar se apagou');}changed();return'hit';}};M.core=this.core;
        this.m=mark(c.x,c.z,'santuario','Altar da Chama',3.4);this.wave=0;this.left=24;this.list=[];M.objective='Vá até o altar aceso';M.progress={cur:0,max:3};trail(mod?.extra||0);},
      spawn(){const n=2+stage+this.wave+(bell.packs?1:0),l=this.list=[],E=L.entries.length?L.entries:[{x:W.spawn.x,z:W.spawn.z}],k0=rng.int(0,9),two=this.wave>1||stage>1;
        const pool=this.wave===1?['bandido','bandido','lanceiro']:this.wave===2?['bandido','lanceiro','arqueiro']:stage>1?['bruto','lanceiro','arqueiro','bandido']:['lanceiro','bandido','arqueiro'];
        for(let i=0;i<n;i++){const s=E[(k0+(two?i%Math.min(E.length,this.wave+1):0))%E.length],a=i*2.4;l.push(foe(pool[i%pool.length],s.x+Math.sin(a)*(1+i*.35),s.z+Math.cos(a)*(1+i*.35),{yaw:s.yaw||0,aggro:true,target:this.core,elite:!!mod?.elites&&this.wave===3&&i===0}));G.fx.dust(l[i].pos,6);}
        this.t0=G.time;sfx('wave');G.ui.banner(`Onda ${this.wave} de 3`,['Batedores na trilha','Eles voltaram com arcos','Tudo o que a névoa ainda tinha'][this.wave-1],2.4);},
      update(dt){if(M.phase==='saida')return;const c=this.core;this.warn=Math.max(0,(this.warn||0)-dt*.4);
        if(M.phase==='busca'){this.left-=dt;if(near(c.pos.x,c.pos.z,10)||this.left<=0){M.phase='espera';this.left=4;}return;}
        const pct=Math.ceil(c.hp/c.maxHp*100);
        if(M.phase==='espera'){this.left-=dt;M.timer=Math.max(0,this.left);M.objective=`Onda ${this.wave+1} chegando · chama ${pct}%`;if(this.left<=0){this.wave++;M.timer=null;M.phase='onda';this.spawn();changed();}return;}
        const n=aliveN(this.list);M.objective=`Proteja a chama (${pct}%) · ${n===1?'resta 1 yokai':`restam ${n} yokais`}`;
        for(let i=M.markers.length-1;i>0;i--)if(!M.markers[i].quiet)M.markers.splice(i,1);if(n<=2)for(const e of this.list)if(e.alive)M.markers.push({x:e.pos.x,y:e.pos.y+2.3,z:e.pos.z,kind:'objetivo'});
        // retardatário preso longe demais: a névoa o devolve à trilha
        if(n&&G.time-this.t0>45){this.t0=G.time-30;for(const e of this.list)if(e.alive&&Math.hypot(e.pos.x-c.pos.x,e.pos.z-c.pos.z)>16&&!near(e.pos.x,e.pos.z,14)){const a=rng.range(0,6.28),s=W.freeSpot(c.pos.x+Math.sin(a)*12,c.pos.z+Math.cos(a)*12);G.fx.dust(e.pos,8);e.pos.set(s.x,W.heightAt(s.x,s.z),s.z);}}
        if(!n){M.progress.cur=this.wave;c.hp=Math.min(c.maxHp,c.hp+c.maxHp*.15);changed();if(this.wave>=3)openExit('A chama resistiu. Siga até o portal');else{M.phase='espera';this.left=7;const p=G.player;if(p.arrows<p.maxArrows)p.arrows=Math.min(p.maxArrows,p.arrows+2);}}}}
  }[type]||newMission(type,{G,W,L,rng,stage,mod,M,group,foe,foes,squad,trail,mark,unmark,near,say,sfx,changed,openExit,fail,V,mainPois});

  M.people=npcs;M.villagers=T.villagers;M.anchors=T.anchors;M.free=i=>{const c=type==='resgate'&&T.c[i];if(c&&c.open<0)T.open(c);return c&&c.s;};
  function start(){placeLoot();T.start();const s=W.spawn;for(const e of foes)if(Math.hypot(e.pos.x-s.x,e.pos.z-s.z)<17){const f=W.freeSpot(mainPois[0].x+rng.range(-5,5),mainPois[0].z+rng.range(-5,5));e.pos.set(f.x,W.heightAt(f.x,f.z),f.z);if(e.home){e.home.x=f.x;e.home.z=f.z;}e.patrol=null;}
    G.bus.emit('mission:start',{mission:M});}
  let prompt=null;const setP=(t,off)=>{if(t!==prompt){prompt=t;G.ui.setPrompt(t,off);}};
  // prisioneiro: assustado na jaula; solto, levanta, olha em volta, agradece, sai da jaula, acena e vai embora
  const LK=new THREE.Vector3(),env={others:n=>npcs.filter(o=>o!==n&&o.rig).map(o=>o.pos).concat(G.player.pos)};
  function release(n){const mulher=!n.cand&&n.variant%2===1,ren=()=>LK.set(G.player.pos.x,G.player.pos.y+1.5,G.player.pos.z),
      olha=a=>()=>LK.set(n.pos.x+Math.sin(n.yaw+a)*4,n.pos.y+1.3,n.pos.z+Math.cos(n.yaw+a)*4),
      paraRen=()=>Math.atan2(G.player.pos.x-n.pos.x,G.player.pos.z-n.pos.z),
      saida=[n.pos.x+Math.sin(n.yaw)*1.5,n.pos.z+Math.cos(n.yaw)*1.5],e=L.exit,vel=mulher?1.6:n.variant===2?1.5:2.7;
    n.who={speed:vel,rate:.9+Math.random()*.2};n.t=0;n.glance=1;const f={get face(){return paraRen();}};
    setPlan(n,[{wait:1,keep:1,dur:.2+Math.random()*.5,look:ren},{once:'levanta',dur:2+Math.random()*.4,look:ren},{wait:1,dur:.6,look:olha(1.2)},{wait:1,dur:.6,look:olha(-1.2)},
      Object.assign(Object.create(f),{once:'bow_greet',dur:1.5}),{go:saida,speed:1,ghost:true,arrive:.25},Object.assign(Object.create(f),{gest:'aceno',dur:1.3}),
      {go:[e.x,e.z],speed:vel,acc:1.8,arrive:1}]);}
  function npcStep(n,dt){const r=n.rig;if(!r)return;
    if(n.free){n.t+=dt;stepPlan(W,n,dt,env);r.root.position.copy(n.pos);r.root.rotation.y=n.yaw;
      if(n.t>13)r.setOpacity(clamp(14-n.t));if(n.t>=14){r.root.visible=false;n.rig=null;G.scene.remove(r.root);r.dispose();return;}}
    else if((n.glance-=dt)<0){// assustado: olha de um lado a outro, depressa, e encara quem chega
      n.glance=.5+Math.random()*2.2;const p=G.player.pos,d=Math.hypot(p.x-n.pos.x,p.z-n.pos.z),a=n.yaw+(Math.random()-.5)*2.4;
      r.setLook?.(d<7&&Math.random()<.6?new THREE.Vector3(p.x,p.y+1.5,p.z):new THREE.Vector3(n.pos.x+Math.sin(a)*3,n.pos.y+.7+Math.random(),n.pos.z+Math.cos(a)*3));}
    const p=G.player.pos;if((p.x-n.pos.x)**2+(p.z-n.pos.z)**2<2500)r.update(dt);}
  function update(dt){
    if(M.status!=='active')return;mareLoot();T.update(dt);for(const n of npcs)npcStep(n,dt);if(M.status!=='active')return;
    for(const l of loots){if(l.open!==undefined&&l.open<1){l.open=Math.min(1,l.open+dt*1.8);l.lid.rotation.x=-1.95*(1-Math.pow(1-l.open,3));}if(l.wait>0)l.wait-=dt;if(l.gone!==undefined&&l.gone<1){l.gone=Math.min(1,l.gone+dt*3);const k=1-l.gone*(l.type==='veio'||l.type==='cantaria'?.62:.9);l.g.scale.set(1+l.gone*.12,k,1+l.gone*.12);if(l.gone>=1&&(l.type==='fardo'||l.type==='lenha'))l.g.visible=false;}}
    let a=T.interact?.()||null;if(!a||a.low)for(const l of loots)if(!l.taken&&!(l.wait>0)&&(!l.mare||l.m)&&near(l.x,l.z,l.type==='erva'||l.type==='flechas'?1.8:2.2)){a={label:l.label,act:()=>take(l)};break;}
    if(a&&G.player.alive){setP(a.label,a.off);if(!a.off&&G.input.pressed('interact')){G.input.consume?.('interact');G.bus.emit('interact');setP(null);a.act();}}else setP(null);
    if(portal){const k=portal.material.uniforms.k;k.value=Math.min(1,k.value+dt*.6);if(G.player.alive&&near(L.exit.x,L.exit.z,2.1))finish();}
  }
  function dispose(){T.dispose?.();G.ui.setPrompt(null);G.scene.remove(group);M._sg?.dispose();M._sm?.dispose();if(portal){portal.geometry.dispose();portal.material.dispose();}for(const n of npcs)if(n.rig){G.scene.remove(n.rig.root);n.rig.dispose();}npcs.length=0;group.clear();}
  return M;
}
