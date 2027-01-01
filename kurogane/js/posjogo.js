// PARTE 4, depois do jogo: quem se joga, a névoa funda, a vila que renasce e as falas da casa.
// Save: data.final ('' | 'descansar' | 'ficar' = último final visto), data.heir {id,name,variant}, data.fundo {cur,max}, data.obras.
import * as THREE from 'three';
import {makeRng} from './util.js';
import {ESCOLHA,DEPOIS,REVELACAO} from './story_castelo.js';

export const FINS=['descansar','ficar'];
export const FUNDO_MAX=99;
const int=(v,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,Math.floor(v))):a;

export function sanitizePos(r={}){
  const h=r.heir&&typeof r.heir==='object'?r.heir:null,f=r.fundo&&typeof r.fundo==='object'?r.fundo:{},max=int(f.max,0,FUNDO_MAX);
  return{final:FINS.includes(r.final)?r.final:'',heir:h?{id:int(h.id,0,1e9),name:typeof h.name==='string'&&h.name.trim()?h.name.trim().slice(0,16):'Aluno',variant:int(h.variant,0,3)}:null,
    fundo:{cur:int(f.cur,0,Math.min(FUNDO_MAX,max+1)),max},obras:int(r.obras,0,999)};
}

// ---- quem se joga: depois de 'Descansar', o aluno mais treinado; depois de 'Ficar', Ren
export const heirOf=data=>data?.final==='descansar'&&data.heir?data.heir:null;
export function pickHeir(students){
  const s=[...(students||[])].sort((a,b)=>b.level-a.level||b.xp-a.xp||(b.bond||0)-(a.bond||0))[0];
  return s?{id:s.id,name:s.name,variant:s.variant}:{id:0,name:'Aluno',variant:0};
}
// guarda o final visto. O herdeiro é escolhido uma vez e permanece.
export function setFinal(G,final){
  const d=G.meta.data;if(!FINS.includes(final))return;d.final=final;
  if(final==='descansar'&&!d.heir){d.heir=pickHeir(G.home.students);const s=G.home.student(d.heir.id);if(s){if(s.role==='acompanhar')s.role='treinar';d.home.trips=d.home.trips.filter(t=>t.sid!==s.id);}}
  d.stats[final==='descansar'?'finalDescansar':'finalFicar']++;G.meta.flags['final_'+final]=1;
}

// ---- névoa funda: a mesma província, mais pesada a cada nível, e mais generosa
export const fundoMods=n=>({enemyHp:1+.12*n,enemyDmg:1+.07*n,echo:1+.15*n,loot:1+.10*n});
export const fundoPremio=n=>({echo:n?60+20*n:0,boss:Math.floor((n+2)/3)});
export function applyFundo(G){
  const d=G.meta.data,n=d.final?d.fundo.cur:0;G.run.fundo=n;if(!n)return;
  const b=G.run.bell,m=fundoMods(n);G.run.bell={...b,enemyHp:b.enemyHp*m.enemyHp,enemyDmg:b.enemyDmg*m.enemyDmg,echo:b.echo*m.echo,loot:b.loot*m.loot};
}

// ---- vila: ferro, seda e ecos que sobram viram obras que se veem
export const OBRAS=['a ponte do rio','a feira','a escola','a torre do vigia','o moinho','o santuário','a casa de chá','o cais'];
export const obraNome=n=>n<OBRAS.length?OBRAS[n]:'uma rua nova';
export function obraCost(n){const k=Math.min(10,n);return{mats:{ferro:8+2*k,seda:6+2*k},echo:200+60*k};}
const costText=c=>`${c.mats.ferro} ferro, ${c.mats.seda} seda, ${c.echo} ecos`;
export function buildObra(G){
  const d=G.meta.data,c=obraCost(d.obras),h=d.home.mats;
  if(d.echoes<c.echo||Object.keys(c.mats).some(i=>(h[i]||0)<c.mats[i]))return false;
  for(const i in c.mats)h[i]-=c.mats[i];d.echoes-=c.echo;d.obras++;d.lit=Math.min(3000,d.lit+3);G.meta.save();return true;
}

// ---- perguntas a mais de Tae
export function posTopics(G){
  const d=G.meta.data,out=[];
  if(d.final){out.push({id:'pos_obra',q:`Reerguer ${obraNome(d.obras)} (${costText(obraCost(d.obras))})`,done:false});out.push({id:'pos_rever',q:ESCOLHA.rever,done:false});}
  else if(d.regions?.castelo?.wins>0)out.push({id:'pos_escolha',q:ESCOLHA.titulo,done:false});
  return out;
}

// ---- falas da casa
let conta=0;
export function homeLine(G,job){
  const d=G.meta.data;if(!d.final||!['tae','student'].includes(job.talk))return null;
  const n=conta++;if(d.final==='ficar'&&n%2)return null;// em 'Ficar' as falas de sempre continuam valendo
  const D=DEPOIS[d.final],k=Math.floor(d.final==='ficar'?n/2:n);
  return job.talk==='tae'?[D.tae[k%D.tae.length]]:[{who:job.name,text:D.alunos[k%D.alunos.length]}];
}

// ---- com o aluno no lugar de Ren: as falas que eram dele
const T=text=>({who:'Tae',text}),H=text=>({who:'Ren',text});
const HEIR_REV=[T('Ele vai tentar a voz de Ren. Não é Ren.'),H('Eu sei. Ren descansa. Eu estou de guarda.'),T('Então termine.')];
export function heirLines(G,lines){
  const h=heirOf(G.meta.data);if(!h||!lines)return lines;
  if(lines===REVELACAO)lines=HEIR_REV;
  return lines.map(l=>l&&l.who==='Ren'?{...l,who:h.name}:l);
}
export const HEIR_BOSS={
  goro:[{who:'Gorō',text:'Este portão não abre.'},H('Abre, sim. Eu aprendi com quem sabia.')],
  shizuku:[T('Ela já descansou uma vez. A névoa teima.'),H('Eu teimo também.')],
  gemeos:[T('Os meninos voltaram a brigar pela névoa.'),H('Eu separo.')],
  general:[{who:'General Sem Rosto',text:'Você não é quem eu espero.'},H('Não. Sou quem veio.')]};
export const HEIR_DEATH=[[T('Caiu. Levanta, come e volta. Ren fazia nessa ordem, quando obedecia.')],[T('A névoa devolveu você. Devagar.')]];
export const HEIR_VICTORY=[[T('O sino tocou por você. Errou o tempo, mas tocou.')],[T('Bolsão vazio. Tem gente dormindo em casa hoje.')]];

// ---- a vila renascida vista do pátio: estandartes e lanternas junto ao portão, casas no vale
export function createVila(G,W){
  const d=G.meta.data,n=(d.final?3:0)+Math.min(12,d.obras);if(!n)return{dispose(){}};
  const root=new THREE.Group(),lixo=[],r=makeRng(77),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),s=new THREE.Vector3(),c=new THREE.Color();
  const lote=(geo,mat,itens)=>{const o=new THREE.InstancedMesh(geo,mat,itens.length);itens.forEach(([x,y,z,sx,sy,sz,a,cor],i)=>{o.setMatrixAt(i,m4.compose(v.set(x,y,z),q.setFromAxisAngle(Y,a),s.set(sx,sy,sz)));o.setColorAt(i,c.set(cor));});o.frustumCulled=false;lixo.push(geo,mat,o);root.add(o);return o;};
  const caixas=[],tetos=[],luzes=[];
  // casas no vale: onde já brilham as janelas das lareiras
  const casas=Math.min(34,8+n*3);
  for(let i=0;i<casas;i++){const k=makeRng(97+i),a=k.range(-1.75,1.75),dist=k.range(31,39),x=Math.sin(a)*dist,z=Math.cos(a)*dist,y=W.heightAt(x,z),w=r.range(2,2.9),h=r.range(1.5,2.1),yaw=r.range(-.3,.3);
    caixas.push([x,y+h/2,z+.9,w,h,1.7,yaw,r.pick([0xe4d8bc,0xc9b290,0xd9d0c0])]);tetos.push([x,y+h+.48,z+.9,w*1.3,1,2.3,yaw,r.pick([0x8a3a2a,0x3e5568,0x6a4a2a])]);}
  // um par de estandartes e lanternas por obra, subindo até o portão
  const pares=Math.min(10,n);
  for(let i=0;i<pares;i++)for(const lado of[-1,1]){const x=lado*(3.1+(i%5)*1.5),z=23.4-Math.floor(i/5)*2.2,y=W.heightAt(x,z),cor=[0xb5301f,0x2f5f86,0xd0a03c,0x50803e,0x8a4a82][i%5];
    caixas.push([x,y+1.6,z,.08,3.2,.08,0,0x4a3020]);caixas.push([x+lado*.3,y+2.45,z,.52,1.3,.04,0,cor]);luzes.push([x,y+.82,z-.12,.26,.34,.26,0,0xffcf7a]);caixas.push([x,y+.36,z-.12,.07,.72,.07,0,0x4a3020]);}
  lote(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({emissive:0x17130e}),caixas);
  lote(new THREE.ConeGeometry(.78,.95,4).rotateY(Math.PI/4),new THREE.MeshLambertMaterial({emissive:0x120c08,flatShading:true}),tetos);
  lote(new THREE.SphereGeometry(.5,10,8),new THREE.MeshBasicMaterial(),luzes);
  G.scene.add(root);
  return{dispose(){root.removeFromParent();for(const x of lixo)x.dispose?.();}};
}
