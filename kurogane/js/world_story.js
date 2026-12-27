// Objetos com história (só visuais, sem colisão): encostados em tendas, casas e lotes, fora dos caminhos.
import * as THREE from 'three';
import {Geo} from './world_geo.js';
import {PROP,K} from './props.js';
import {LOTS} from './world_layout.js';
import {solidMaterial} from './world_mat.js';
import {makeRng} from './util.js';

const D={
  varal(g,f,p,r){const{w,beam,cloth,DARK,WHITE,CLOTHI,CLOTHR}=K;w(g,DARK);for(const s of[-1,1])g.tube([[s*1.25,-.15,0],[s*1.22,1.75,0]],.04,5);g.tube([[-1.25,1.68,0],[0,1.58,0],[1.25,1.68,0]],.012,3);
    [[-.78,.62,.85,WHITE],[0,.55,.62,CLOTHI],[.72,.42,.95,r.chance(.5)?CLOTHR:0x8a7a5a]].forEach(([x,W,H,c])=>{g.push(x,1.6+Math.abs(x)*.07,0);cloth(g,W,H,c,{sway:.8});g.pop();});},
  sacos(g,f,p,r){const one=(x,y,z,s,a,t=0)=>{g.color(0xbfae84,.1).mat(6,.08);g.push(x,y,z,a,0,t).lathe([[0,0],[.2*s,.02],[.26*s,.16*s],[.23*s,.38*s],[.09*s,.48*s],[.13*s,.56*s]],8,1.4).pop();g.color(0x5a3d22).mat(6);g.push(x,y+.47*s,z,a,0,t).lathe([[.1*s,0],[.105*s,.035],[.095*s,.05]],6).pop();};
    one(-.28,0,0,1,0);one(.22,0,.08,1.1,1.7);one(-.02,.36,.02,.9,3,.25);one(.62,0,-.1,.85,.6,-.12);},
  cestos(g,f,p,r){for(const[x,z,s,fill]of[[0,0,1,0x7a8a3a],[.52,.12,.75,0xb4572a],[.2,-.42,.62,0]]){g.color(0x9a7a45,.18).mat(6,.05);g.push(x,0,z).lathe([[0,0],[.17*s,0],[.25*s,.2*s],[.28*s,.34*s],[.25*s,.34*s],[.22*s,.24*s]],9,3).pop();
      if(fill)for(let i=0;i<6;i++){g.color(fill,.25).mat(6);g.push(x+r.range(-.14,.14)*s,.26*s,z+r.range(-.14,.14)*s).lathe([[0,0],[.075*s,.03],[.06*s,.1*s],[0,.12*s]],5).pop();}}},
  ferramentas(g,f,p,r){const{w,beam,WOOD,DARK,OLD,IRON}=K;w(g,DARK);for(const s of[-1,1])beam(g,s*.6,.55,0,.08,1.2,.08);beam(g,0,1.05,0,1.4,.07,.07);
    for(let i=0;i<4;i++){const x=-.45+i*.3;w(g,OLD,.15);g.tube([[x,.02,.3],[x,1.45,-.02]],.022,5);g.color(IRON,.1).mat(5,.1,.75);if(i%3===0)beam(g,x,.06,.3,.24,.05,.14);else if(i===1){beam(g,x,.07,.3,.2,.03,.04);for(let k=0;k<4;k++)beam(g,x-.09+k*.06,.02,.33,.018,.1,.018);}else beam(g,x,.14,.29,.12,.24,.025,0,-.22);}},
  mapa(g,f,p,r){const{w,beam,WOOD,DARK}=K;w(g,WOOD,.05);beam(g,0,.72,0,1.5,.08,.95);w(g,DARK);for(const sx of[-1,1])for(const sz of[-1,1])beam(g,sx*.66,.35,sz*.39,.09,.7,.09);
    g.color(0xd9c9a0,.05).mat(6);g.push(-.08,.767,0,.12).box(.95,.008,.62,{cy:true}).pop();g.color(0x6a3a26).mat(6);for(let i=0;i<7;i++)g.push(-.42+i*.11,.774,Math.sin(i*1.7)*.16,i).box(.11,.004,.012,{cy:true}).pop();
    for(let i=0;i<4;i++){g.color(i<2?0x8e2018:0x1d1f26).mat(6);g.push(r.range(-.4,.3),.77,r.range(-.2,.2)).lathe([[.028,0],[.012,.06],[.026,.09],[0,.11]],5).pop();}
    g.color(0x8a4a30,.1).mat(5,0,.2).push(.56,.76,-.22).lathe([[0,0],[.07,0],[.1,.12],[.05,.2],[.065,.24]],8).pop();g.push(.55,.76,.2,0,0,Math.PI/2).cyl(.035,.035,.34,6).pop();
    for(const[x,z]of[[-1.05,.1],[.2,.82],[1.02,-.3]]){w(g,DARK);g.push(x,0,z).cyl(.2,.17,.38,7).pop();}},
  poco(g,f,p,r,n){PROP.well(g,f,p,r,n);},
  lenha(g,f,p,r,n){PROP.lenha(g,f,p,r,n);},barril(g,f,p,r){PROP.barrel(g);g.push(.7,0,.2,.6,0,0,.82);PROP.barrel(g);g.pop();},
};
// [objeto, x, z, giro] no referencial da construção
const BY={tent:[[['mapa',2.75,.2,1.57],['sacos',-2.1,.9,1.3]],[['sacos',2.1,-.4,-1.4],['barril',-2.15,.3,1.2]],[['lenha',-2.35,-.3,1.57],['cestos',2.05,.9,0]]],
  house:[[['lenha',-3.3,-.4,1.57],['varal',4.2,.2,1.57]],[['sacos',3.2,1.2,0],['cestos',-3.15,1.4,0],['ferramentas',-3.2,-.8,-1.57]]],
  hut:[[['ferramentas',-2.4,.2,-1.57],['cestos',2.4,1,0]],[['barril',2.45,-.5,0],['lenha',-2.6,-.2,1.57]]]};
const HOME={casa:[['varal',-6.1,.6,1.2],['lenha',5.1,-1.2,1.57],['cestos',4.7,2.4,0],['barril',-4.9,-2,0]],cozinha:[['lenha',-2.9,-.6,1.57],['sacos',2.7,.6,0]],forja:[['barril',3.6,1.2,0],['ferramentas',-3.7,.4,-1.57]],
  horta:[['cestos',-2.3,2.7,0],['ferramentas',3.8,.6,1.57],['poco',-4.3,-1.2,0]],oficina:[['ferramentas',-3,.3,-1.57],['cestos',2.9,.8,0]]};

export function buildStory(L,group,q){
  const home=L.kind==='home';if(L.kind!=='mission'&&!home||home&&q==='baixa')return;// a casa na 'baixa' fica no orçamento sem eles
  const cells=new Map(),cs=home?400:38,hq=Geo.hq,n=L.noise,list=[];let k=0;
  const at=(o,[type,lx,lz,a],tall)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw),x=o.x+lx*c+lz*s,z=o.z-lx*s+lz*c;if(L.pathD(x,z)<1.3)return;
    if(L.colliders.some(q=>(q.m&1)&&Math.hypot(x-q.x,z-q.z)<(q.t?Math.min(q.hw,q.hd):q.r)*.8))return;if(list.some(e=>Math.hypot(e.x-x,e.z-z)<1.1))return;list.push({type,x,z,y:L.ground(x,z),yaw:o.yaw+a});};
  if(home)for(const l of LOTS)for(const it of HOME[l.id]||[])at(l,it);
  else for(const p of L.props){const set=BY[p.type];if(set)for(const it of set[k++%set.length])at(p,it);}
  Geo.hq=false;
  for(const p of list){const key=Math.floor((p.x+75)/cs)+','+Math.floor((p.z+75)/cs);let c=cells.get(key);const r=makeRng((p.x*977+p.z*131+11)|0);if(!c){cells.set(key,c={g:new Geo(),f:new Geo()});}
    c.g.rnd=c.f.rnd=r.next;for(const o of[c.g,c.f]){o.baseY=p.y;o.m.identity();o.stack.length=0;o.push(p.x,p.y,p.z,p.yaw);}c.g.aoH=.45;D[p.type](c.g,c.f,{v:.5,s:1,...p},r,n);}
  Geo.hq=hq;
  for(const c of cells.values()){if(!c.g.i.length)continue;const m=new THREE.Mesh(c.g.build(),solidMaterial(false,q));m.receiveShadow=true;m.userData.prop=1;m.userData.caster=1;group.add(m);}
}
