// A escolha e os dois finais, encenados na Casa do Sino do próprio jogador (createWorld 'home', com as obras dele),
// com a vila de Kurogane no vale além do portão. Textos: story_castelo.js. Ligar: LIGAR_CASTELO.md.
//   const {final}=await playFinais(G);            // escolha, cena, créditos e "o depois"
//   await playFinais(G,{final:'ficar'});          // REVER: direto para a cena
// A fase que estiver aberta é descartada e a casa fica montada no fim: quem chama volta com enterHome().
// Toque/Enter avança; "Pular" encerra (a escolha já feita vale).
import * as THREE from 'three';
import {makeRng,clamp} from './util.js';
import {createWorld} from './world.js';
import {createCharacter} from './characters.js';
import {weaponGeo} from './char_models.js';
import {B} from './char_parts.js';
import {propMesh} from './props.js';
import {Geo} from './world_geo.js';
import {solidMaterial} from './world_mat.js';
import {lookFor} from './style.js';
import {ESCOLHA,FINAIS,DEPOIS} from './story_castelo.js';

const PI=Math.PI,V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),C=h=>new THREE.Color(h),BORDA=27,VALE=-13;

const CSS=`.fn{position:fixed;inset:0;z-index:60;color:#fff6e6;font-family:'Shippori Mincho','Noto Serif CJK JP',serif;touch-action:none;user-select:none}
.fn-veu{position:absolute;inset:0;background:#07080d;opacity:1;pointer-events:none;transition:opacity .6s}
.fn-fala{position:absolute;left:50%;bottom:calc(10px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(620px,calc(100% - 24px));background:#10131ad9;border-left:5px solid #d9a35a;padding:6px 14px 8px;box-sizing:border-box}
.fn-fala small{display:block;color:#e8b870;font-size:13px;font-weight:800}.fn-fala p{margin:1px 0 0;font-size:17px;line-height:1.3;text-wrap:pretty}
.fn button{font:inherit;color:inherit;cursor:pointer;background:#10131ad9;border:1px solid #6a5a48}
.fn-pular{position:absolute;right:calc(12px + env(safe-area-inset-right,0px));top:12px;padding:6px 16px;min-height:44px;font-size:16px}
.fn-escolha{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;padding:12px;box-sizing:border-box;background:linear-gradient(#0000 40%,#07080de6 80%);text-align:center}
.fn-escolha h2{margin:0;font-size:22px;text-shadow:0 2px 6px #000}.fn-escolha>p{margin:0;font-size:14px;text-shadow:0 1px 4px #000}
.fn-op{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;width:min(680px,100%)}
.fn-op button{flex:1 1 260px;padding:8px 14px 10px;text-align:left;border-top:4px solid #d9a35a}.fn-op b{display:block;font-size:20px}.fn-op span{font-size:14px;line-height:1.3}
.fn-op button:focus-visible,.fn-pular:focus-visible{outline:3px solid #ffd58a}
.fn-fim{position:absolute;left:0;right:0;top:9%;text-align:center;font-size:38px;font-weight:800;text-shadow:0 2px 12px #000}
.fn-cred{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;box-sizing:border-box;background:#07080dd4;text-align:center;font-size:14px;line-height:1.45}
.fn-cred h3{margin:0;font-size:30px}.fn-cred p{margin:0;max-width:560px;font-size:12px;line-height:1.4;opacity:.8}.fn-cred p.fn-lema{font-size:19px;opacity:1;color:#e8b870}
.fn [hidden]{display:none}`;

// ---------- o vale: encosta, vila com ruas e telhados, rio, fumaça, janelas que acendem em ondas, névoa ----------
function vale(G,dawn){
  const root=new THREE.Group();root.name='vale';const lixo=[],r=makeRng(4711);
  const mat=(cor,o={})=>{const m=new THREE.MeshLambertMaterial({color:cor,...o});lixo.push(m);return m;};
  const M=(geo,m,x=0,y=0,z=0)=>{lixo.push(geo);const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);root.add(q);return q;};
  // a encosta que desce do portão
  {const g=new THREE.PlaneGeometry(130,13,60,8),p=g.attributes.position,col=new Float32Array(p.count*3),a=C(0x2f3f22),b=C(0x45403a),c=C(0);
    for(let i=0;i<p.count;i++){const x=p.getX(i),k=.5-p.getY(i)/13,z=BORDA-.3+k*8.3+(k>.05&&k<1?Math.sin(x*.7+k*9)*.8:0),topo=G.world.heightAt(x,BORDA)-.03,y=topo+(VALE-topo)*k-(k<.05?0:Math.abs(Math.sin(x*1.3+k*14))*.6);p.setXYZ(i,x,y,z);c.copy(a).lerp(b,clamp(Math.sin(x*.31)*Math.sin(k*11+x*.12)*1.6));col.set([c.r,c.g,c.b],i*3);}
    g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();M(g,mat(0xffffff,{vertexColors:true,side:THREE.DoubleSide,flatShading:true}));}
  M(new THREE.PlaneGeometry(300,150).rotateX(-PI/2),mat(0x4f6436,{emissive:0x0c1408}),0,VALE,105);
  // serra ao fundo (duas cristas contínuas), para o vale não acabar numa linha
  for(const[z,alt,cor,f]of[[132,17,0x4a566a,0],[150,29,0x6b7690,2.4]]){const g=new THREE.PlaneGeometry(330,1,110,1),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i);p.setXYZ(i,x,p.getY(i)>0?VALE+alt*(.72+.2*Math.sin(x*.045+f)+.1*Math.sin(x*.13+f*3)+.04*Math.sin(x*.41)):VALE-1,z);}
    g.computeVertexNormals();M(g,mat(cor,{side:THREE.DoubleSide}));}
  // ruas de terra (levemente tortas) e o rio
  const rio=x=>22+Math.sin(x*.075)*6.5,RUAS=[-15,0,13],TRAV=[43,56,70,86],ruaX=(x0,z)=>x0+Math.sin(z*.09+x0)*1.3,ruaZ=(z0,x)=>z0+Math.sin(x*.11+z0)*1.1;
  const faixa=(n,ponto,larg,y,m,uv)=>{const P=[],U=[],I=[];for(let i=0;i<=n;i++){const[x,z,dx,dz]=ponto(i/n),l=Math.hypot(dx,dz),px=-dz/l*larg,pz=dx/l*larg;P.push(x+px,y,z+pz,x-px,y,z-pz);U.push(0,i,1,i);if(i<n){const a=i*2;I.push(a,a+2,a+1,a+1,a+2,a+3);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return M(g,m);};
  const terra=mat(0xa27c52,{emissive:0x1c1209,side:THREE.DoubleSide});
  for(const x0 of RUAS)faixa(40,k=>{const z=35+k*66;return[ruaX(x0,z),z,ruaX(x0,z+.5)-ruaX(x0,z),.5];},.85,VALE+.07,terra);
  for(const z0 of TRAV)faixa(40,k=>{const x=-34+k*68;return[x,ruaZ(z0,x),.5,ruaZ(z0,x+.5)-ruaZ(z0,x)];},.7,VALE+.08,terra);
  let uRio;
  {const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uT:{value:0},uC:{value:C(dawn?0x7c9ac8:0x5a78a8)},uL:{value:C(0xffd9a0)}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 u;uniform float uT;uniform vec3 uC,uL;void main(){float a=sin(u.y*7.-uT*2.+sin(u.x*9.+u.y*3.)),k=step(.93,a)*step(.15,u.x)*step(u.x,.85);gl_FragColor=vec4(mix(uC,uL,k*.8),1.);\n#include <colorspace_fragment>\n}'});
    faixa(48,k=>{const z=34+k*96;return[rio(z),z,rio(z+.5)-rio(z),.5];},2.8,VALE+.1,m,true);lixo.push(m);uRio=m.uniforms;
    M(new THREE.BoxGeometry(9,.35,2),mat(0x8a2f24),rio(56),VALE+.45,56);}
  // conjuntos repetidos: um desenho por tipo
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),v=V3(),e=V3(),Y=V3(0,1,0),cor=C(0);
  const lote=(geo,m,itens)=>{const o=new THREE.InstancedMesh(geo,m,itens.length);itens.forEach(([x,y,z,sx,sy,sz,a,c],i)=>{q.setFromAxisAngle(Y,a);o.setMatrixAt(i,m4.compose(v.set(x,y,z),q,e.set(sx,sy,sz)));o.setColorAt(i,cor.set(c));});lixo.push(geo,o);root.add(o);return o;};
  const paredes=[],quatro=[],duas=[],J=[],O=[],fumo=[],ocupado=[];
  const naRua=(x,z,f)=>RUAS.some(s=>Math.abs(x-ruaX(s,z))<f)||TRAV.some(s=>Math.abs(z-ruaZ(s,x))<f&&Math.abs(x)<36)||Math.abs(x-rio(z))<f+2.2;
  for(let z=37;z<94;z+=4.4)for(let x=-33;x<35;x+=4.3){const px=x+r.range(-.7,.7),pz=z+r.range(-.7,.7),perto=pz<56;
    if(naRua(px,pz,perto?2.7:2.1)||r.chance(clamp((Math.hypot(px*1.1,pz-50)-24)/26)+.08))continue;
    const g=perto?1.32:1,w=r.range(2,2.9)*g,d=r.range(1.7,2.3)*g,h=r.range(1.05,1.6)*g,a=r.range(-.2,.2)+(r.chance(.3)?PI/2:0),reboco=r.pick([0xe4d8bc,0xc9b290,0x9c7a5c,0xd9d0c0,0x7a5c46]),telha=r.pick([0x39435c,0x2e3446,0x8a3c2e,0xa8874a,0x55705c,0x4a4652]);
    ocupado.push([px,pz]);paredes.push([px,VALE+h/2,pz,w,h,d,a,reboco]);
    const teto=(y,tw,td,th)=>{if(r.chance(.5))quatro.push([px,VALE+y+th*.36,pz,tw*1.24,th,td*1.28,a,telha]);else duas.push([px,VALE+y,pz,tw*1.14,th*.95,td*1.3,a,telha]);};
    if(perto&&r.chance(.45)){teto(h,w,d,.62);paredes.push([px,VALE+h+.62,pz,w*.66,.8,d*.66,a,reboco]);teto(h+1.02,w*.7,d*.72,1);}else teto(h,w,d,r.range(.95,1.35));
    const s=Math.sin(a),c=Math.cos(a),onda=clamp(Math.hypot(px*.9,pz-30)/70);
    for(const[lx,lz]of[[-w*.22,-d*.53],[w*.22,-d*.53],[w*.53,0]]){J.push(px+lx*c+lz*s,VALE+h*.5,pz-lx*s+lz*c);O.push(onda+r.range(-.02,.03));}
    if(r.chance(.22)&&fumo.length<34)fumo.push([px+r.range(-.5,.5),VALE+h+1.1,pz]);}
  // arrozais: talhões verdes e dourados, com as fileiras
  const talhao=[],fileira=[],arvores=[],troncos=[],pinhos=[];
  const arvore=(x,z)=>{const t=r.range(.75,1.35);troncos.push([x,VALE+.5*t,z,.22*t,1*t,.22*t,0,0x5a3c28]);if(r.chance(.3))pinhos.push([x,VALE+1.8*t,z,1.5*t,2.4*t,1.5*t,r.range(0,3),r.pick([0x27483a,0x335a3c])]);else arvores.push([x,VALE+1.55*t,z,1.1*t,.95*t,1.1*t,r.range(0,3),r.pick([0x4f7a34,0x3c6a34,0x6a8a38,0xc8622a,0xd8943a])]);};
  for(let z=37;z<122;z+=5.2)for(let x=-66;x<68;x+=6){const px=x+r.range(-.3,.3),pz=z+r.range(-.3,.3);
    if(naRua(px,pz,3)||ocupado.some(([a,b])=>Math.abs(a-px)<4.2&&Math.abs(b-pz)<3.6))continue;
    if(r.chance(.16)){for(let i=0;i<4;i++)arvore(px+r.range(-2.2,2.2),pz+r.range(-1.8,1.8));continue;}
    const c=r.pick([0x6f9a34,0x86ac3c,0xcaa23a,0xdcb94e,0x55853a]),escuro=C(c).multiplyScalar(.7).getHex();talhao.push([px,VALE+.1,pz,5.4,.16,4.6,0,c]);
    for(let i=-1;i<=1;i++)fileira.push([px,VALE+.22,pz+i*1.35,5,.14,.34,0,escuro]);
    if(r.chance(.2))arvore(px+3,pz+r.range(-2,2));}
  // árvores entre as casas, pelas ruas e na beira do rio
  for(let z=38;z<100;z+=3.4){for(const s of RUAS)if(r.chance(.35))arvore(ruaX(s,z)+(r.chance(.5)?1.4:-1.4),z);if(r.chance(.6))arvore(rio(z)+(r.chance(.5)?3.6:-3.6),z);}
  const branco=()=>mat(0xffffff,{flatShading:true}),vivo=()=>mat(0xffffff,{flatShading:true,emissive:0x10180a});
  lote(new THREE.BoxGeometry(1,1,1),branco(),paredes);
  lote(new THREE.ConeGeometry(.78,.75,4).rotateY(PI/4),branco(),quatro);
  {const g=new THREE.BufferGeometry(),a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,0,.5],d=[-.5,0,.5],t=[-.5,.6,0],u=[.5,.6,0];g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...t,...u,...a,...u,...b,...d,...c,...u,...d,...u,...t,...a,...d,...t,...b,...u,...c],3));g.computeVertexNormals();lote(g,branco(),duas);}
  lote(new THREE.BoxGeometry(1,1,1),vivo(),talhao);lote(new THREE.BoxGeometry(1,1,1),vivo(),fileira);
  lote(new THREE.CylinderGeometry(.5,.7,1,5),branco(),troncos);lote(new THREE.IcosahedronGeometry(1,0),vivo(),arvores);lote(new THREE.ConeGeometry(.6,1,7),vivo(),pinhos);
  const pontos=(pos,at,vs,fs,u)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('o',new THREE.Float32BufferAttribute(at,1));
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:vs,fragmentShader:fs});lixo.push(g,m);const p=new THREE.Points(g,m);p.frustumCulled=false;root.add(p);return u;};
  const acesas=pontos(J,O,'attribute float o;uniform float uA,uH;varying float a,f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;a=smoothstep(o,o+.05,uA);f=1.-smoothstep(0.,.09,uA-o);gl_PointSize=a*min(26.,uH*(1.5+f*1.6)/max(-p.z,1.));}',
    'varying float a,f;void main(){vec2 p=abs(gl_PointCoord-.5);float k=step(max(p.x*1.2,p.y),.2),halo=(1.-smoothstep(.1,.5,length(p)))*(.4+f*.6);float al=max(k,halo)*a;if(al<.02)discard;gl_FragColor=vec4(1.,.74+.16*k,.34+.2*k,al);\n#include <colorspace_fragment>\n}',
    {uA:{value:0},uH:{value:G.renderer.domElement.height}});
  const F=[],Fo=[];for(const[x,y,z]of fumo)for(let k=0;k<5;k++){F.push(x,y,z);Fo.push(k/5+r.next()*.1);}
  const fumaca=pontos(F,Fo,'attribute float o;uniform float uT,uH;varying float a;void main(){float t=fract(uT*.11+o);vec3 q=position+vec3(t*t*3.+sin(t*6.+o*9.)*.25,t*4.5,0.);vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;a=(1.-t)*smoothstep(0.,.15,t);gl_PointSize=min(60.,uH*mix(.35,1.5,t)/max(-p.z,1.));}',
    'varying float a;void main(){float k=(1.-smoothstep(.3,.5,length(gl_PointCoord-.5)))*a;if(k<.02)discard;gl_FragColor=vec4(.78,.74,.76,k*.5);\n#include <colorspace_fragment>\n}',{uT:{value:0},uH:{value:G.renderer.domElement.height}});
  // névoa (bolas de pano macio, como na abertura): cobre o vale e recua para os lados e o fundo
  const cv=document.createElement('canvas');cv.width=cv.height=64;{const g=cv.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.55,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);}
  const tex=new THREE.CanvasTexture(cv),nevoa=[];lixo.push(tex);
  for(let i=0;i<54;i++){const x=r.range(-32,34),z=r.range(36,92),m=new THREE.SpriteMaterial({map:tex,color:dawn?0xd6dcee:0x9db0cc,opacity:.5,transparent:true,depthWrite:false});lixo.push(m);const s=new THREE.Sprite(m);const k=r.range(9,15);s.scale.set(k*1.5,k*.6,1);s.position.set(x,VALE+r.range(1.2,3),z);s.userData={x,z,y:s.position.y,p:r.range(0,6),lado:x<0?-1:1};nevoa.push(s);root.add(s);}
  let recuo=0;
  return{root,recua:false,acende:false,
    update(dt,t){fumaca.uT.value=uRio.uT.value=t;
      if(this.acende)acesas.uA.value=Math.min(1.15,acesas.uA.value+dt*.17);if(this.recua)recuo=Math.min(1,recuo+dt*.12);
      for(const s of nevoa){const u=s.userData,k=clamp(recuo*1.7-(u.z-36)/90);s.position.set(u.x+Math.sin(t*.22+u.p)*1.2+u.lado*k*k*34,u.y-k*1.5,u.z+k*k*38);s.material.opacity=.5*(1-k*.92);}},
    define(acesa,limpa){if(acesa)acesas.uA.value=1.15;if(limpa)recuo=1;},
    dispose(){for(const x of lixo)x.dispose();root.removeFromParent();}};
}

export function playFinais(G,o={}){
  return new Promise(resolve=>{
    if(!document.getElementById('fn-css')){const s=document.createElement('style');s.id='fn-css';s.textContent=CSS;document.head.append(s);}
    const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
    const ui=el('div','fn'),veu=el('div','fn-veu'),fala=el('div','fn-fala'),quem=el('small'),texto=el('p'),pular=el('button','fn-pular','Pular'),fim=el('div','fn-fim');
    fala.append(quem,texto);fala.hidden=fim.hidden=pular.hidden=true;pular.type='button';ui.append(veu,fim,fala,pular);document.body.append(ui);
    const sfx=(n,x)=>{try{G.audio.sfx(n,x);}catch(e){console.error(e);}},musica=n=>{try{G.audio.music(n);}catch(e){console.error(e);}};
    const antes={cut:G.cutscene,estado:G.state,player:G.player,local:G.renderer.localClippingEnabled};
    // descarta a fase aberta: a cena monta a casa do zero
    G.ui.hud(false);G.ui.setPrompt?.(null);G.ui.boss?.(null);G.input.reset();G.input.unlockPointer();
    G.mission?.dispose?.();G.mission=null;for(const e of G.enemies.slice())e.dispose?.();G.enemies.length=0;for(const a of G.allies.slice())a.dispose?.();G.allies.length=0;G.projectiles.clear?.();G.fx.clear?.();
    G.cam.shot=null;G.cam.target=null;if(antes.player?.rig)antes.player.rig.root.visible=false;G.player=null;G.renderer.localClippingEnabled=true;

    let V=null,acabou=false,final=o.final&&FINAIS[o.final]?o.final:null,fase='escolha',relogio=0,offMenu=null;
    const atores=[],extras=[],cortados=new Set(),plano={t:0,i:-1,fila:[],falas:[],falaT:0,falaD:0,cam:null,veu:0,box:null};
    const h=(x,z)=>z>BORDA?VALE:G.world.heightAt(x,z);

    // ---------- cenário ----------
    function limpa(){
      for(const a of atores){a.rig.root.removeFromParent();a.rig.dispose?.();}atores.length=0;
      for(const e of extras){e.obj.removeFromParent();e.dispose?.();}extras.length=0;vapor=[];
      for(const m of cortados)m.clippingPlanes=null;cortados.clear();for(const g of feitas.values())g.dispose();feitas.clear();V?.dispose();V=null;
    }
    const poeExtra=(obj,dispose)=>{G.scene.add(obj);extras.push({obj,dispose});return obj;};
    const malha=(geo,cor,x,y,z,pai)=>{const m=new THREE.MeshLambertMaterial({color:cor}),q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.userData.lixo=[geo,m];q.castShadow=q.receiveShadow=true;if(pai)pai.add(q);return q;};
    const solta=obj=>()=>obj.traverse(q=>q.userData.lixo?.forEach(x=>x.dispose()));
    function monta(hora){
      limpa();G.world?.dispose();G.world=null;G.look=lookFor(hora,'limpo','home');
      G.world=createWorld(G,{kind:'home',seed:7,stage:0,time:hora,weather:'limpo',home:G.home});
      // o que fica além do portão sai de cena: ali o monte desce para o vale
      const corte=[new THREE.Plane(V3(0,0,-1),BORDA)];G.world.group.traverse(q=>{for(const m of[].concat(q.material||[])){m.clippingPlanes=corte;cortados.add(m);}});
      V=vale(G,hora==='aurora');G.scene.add(V.root);
      const f=G.scene.fog;if(f){f.near=55;f.far=230;}
      // os braseiros do pátio ficam em chama baixa (ao lado do banco viravam fogueira)
      const baixos=(G.world.layout.dynFires||[]).filter(x=>Math.abs(Math.abs(x.x)-3.3)<.2&&Math.abs(x.z-20.6)<.2),S=G.world.home?.S;if(baixos.length&&S?.decor){for(const x of baixos)x.s=.26;S.decor.sig='';G.world.refreshHome();}
      portao();bancada();
    }
    // portão de duas folhas, aberto, com o muro dos lados
    function portao(){
      const root=new THREE.Group();root.position.set(0,h(0,24.6),24.6);
      const geo=()=>{const g=new Geo();g.rnd=makeRng(9).next;g.baseY=0;return g;},beam=(g,x,y,z,w,hh,d,c=0x54391f,m=4)=>{g.color(c,.12).mat(m,m===5?.6:0,.03).push(x,y,z).box(w,hh,d,{cy:true}).pop();};
      const fixa=(g,p)=>{const q=new THREE.Mesh(g.build(),solidMaterial(false,G.quality));q.userData.lixo=[q.geometry];q.castShadow=true;p.add(q);return q;};
      const f=geo();for(const s of[-1,1]){beam(f,s*2.3,1.7,0,.34,3.5,.4,0x3d2a1c);beam(f,s*2.3,.15,0,.6,.34,.6,0x8c8a80,5);}beam(f,0,3.32,0,5.5,.34,.34,0x3d2a1c);f.push(0,3.5,0);f.roof(6.1,1.3,.75,{lift:.25,moss:.5,curve:1.3});f.pop();fixa(f,root);
      for(const s of[-1,1]){const g=geo(),p=new THREE.Group();p.position.x=s*2.12;for(let i=0;i<4;i++)beam(g,-s*(.265+i*.53),1.55,0,.52,2.95,.12,i%2?0x5f4024:0x50341c);for(const y of[.4,1.55,2.7])beam(g,-s*1.06,y,-.08,2.12,.17,.06,0x34363a,3);fixa(g,p);p.rotation.y=s*1.9;root.add(p);}
      poeExtra(root,solta(root));
      for(const x of[-7.4,-4.9,4.9,7.4]){const m=propMesh('wall',G.quality,5,{});m.position.set(x,h(x,24.6),24.6);poeExtra(m);}
    }
    // suporte de katana, banco virado para a vila e o chá
    const SUP={x:-.4,z:19.2},BANCO={x:1.9,z:20},CHA={x:2.75,z:20};
    let bule=null,vapor=[],katana=null;
    const supY=()=>h(SUP.x,SUP.z)+.74;
    function bancada(){
      const s=new THREE.Group();s.position.set(SUP.x,h(SUP.x,SUP.z),SUP.z);malha(new THREE.BoxGeometry(1.25,.1,.34),0x2c1d14,0,.05,0,s);
      for(const x of[-.42,.42]){malha(new THREE.BoxGeometry(.08,.62,.1),0x3a2418,x,.38,0,s);malha(new THREE.BoxGeometry(.1,.05,.24),0x6a1e18,x,.68,.03,s);}poeExtra(s,solta(s));
      const b=new THREE.Group();b.position.set(BANCO.x+.35,h(BANCO.x,BANCO.z),BANCO.z);malha(new THREE.BoxGeometry(2.2,.09,.56),0x7a4a2c,0,.45,0,b);for(const x of[-.9,.9])malha(new THREE.BoxGeometry(.12,.42,.46),0x4a2c1a,x,.21,0,b);
      const cx=CHA.x-BANCO.x-.35;malha(new THREE.BoxGeometry(.5,.03,.36),0x2a1a14,cx,.51,0,b);for(const x of[-.12,.12])malha(new THREE.CylinderGeometry(.055,.042,.09,10),0xd8ccb0,cx+x,.57,.06,b);poeExtra(b,solta(b));
      bule=new THREE.Group();malha(new THREE.SphereGeometry(.11,12,9),0x3c5a52,0,0,0,bule).scale.y=.8;malha(new THREE.CylinderGeometry(.018,.03,.14,7),0x3c5a52,.13,.03,0,bule).rotation.z=-.9;malha(new THREE.TorusGeometry(.07,.014,5,12,PI),0x2a2420,0,.08,0,bule);
      bule.position.set(CHA.x,h(BANCO.x,BANCO.z)+.6,CHA.z-.12);poeExtra(bule,solta(bule));
      vapor=[];const cv=document.createElement('canvas');cv.width=cv.height=32;const g=cv.getContext('2d'),gr=g.createRadialGradient(16,16,1,16,16,15);gr.addColorStop(0,'rgba(255,255,255,.85)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);const tex=new THREE.CanvasTexture(cv);
      for(let i=0;i<10;i++){const m=new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:0}),sp=new THREE.Sprite(m);sp.userData={k:i/10,x:CHA.x+(i%2?.12:-.12)};vapor.push(sp);poeExtra(sp,()=>{m.dispose();if(i===0)tex.dispose();});}
    }
    function poeKatana(){
      const g=weaponGeo({id:'katana',look:{}}),m=new THREE.MeshLambertMaterial({vertexColors:!!g.attributes.color,color:g.attributes.color?0xffffff:0xc8d0d8});
      katana=new THREE.Mesh(g,m);katana.position.set(SUP.x-.35,supY(),SUP.z+.03);katana.rotation.set(0,0,-PI/2);poeExtra(katana,()=>m.dispose());
    }
    // ---------- gente ----------
    // tira da malha a lança das costas (e a bainha, quando a katana já ficou no suporte): triângulos presos ao peito ao longo do cabo
    const eixo=(c,d,de,ate,raio)=>({c:V3(...c),d:V3(...d).normalize(),de,ate,raio});
    const LANCA=eixo([-.035,1.2,-.225],[-.4,.9,-.07],-1,1.15,.075),BAINHA=eixo([-.255,1.215,-.19],[-.865,.5,-.02],-1,1,.06),feitas=new Map();
    function corta(geo,eixos){
      const chave=geo.uuid+eixos.length;let n=feitas.get(chave);if(n)return n;
      const P=geo.attributes.position,I=geo.attributes.skinIndex,W=geo.attributes.skinWeight,ix=geo.index.array,v=V3(),w=V3(),fora=new Uint8Array(P.count),novo=[];
      for(let i=0;i<P.count;i++){let peito=0;for(let k=0;k<4;k++)if(I.getComponent(i,k)===B.chest)peito+=W.getComponent(i,k);if(peito<.97)continue;v.fromBufferAttribute(P,i);
        for(const e of eixos){const t=w.subVectors(v,e.c).dot(e.d);if(t>e.de&&t<e.ate&&w.addScaledVector(e.d,-t).length()<e.raio){fora[i]=1;break;}}}
      for(let i=0;i<ix.length;i+=3)if(!(fora[ix[i]]&&fora[ix[i+1]]&&fora[ix[i+2]]))novo.push(ix[i],ix[i+1],ix[i+2]);
      n=new THREE.BufferGeometry();for(const k in geo.attributes)n.setAttribute(k,geo.attributes[k]);n.setIndex(novo);n.userData=geo.userData;n.boundingSphere=geo.boundingSphere;n.boundingBox=geo.boundingBox;feitas.set(chave,n);return n;
    }
    function semLanca(a,semBainha){const eixos=semBainha?[LANCA,BAINHA]:[LANCA];a.rig.root.traverse(m=>{if(m.isSkinnedMesh&&m.geometry.index&&m.geometry.attributes.skinIndex)m.geometry=corta(m.geometry,eixos);});}
    function ator(kind,x,z,yaw,opt={}){
      let rig;try{rig=createCharacter(G,kind,opt);}catch(e){console.error('finais',kind,e);return null;}
      const solto=kind==='ren'?{L:{cinto:1},R:{cai:1}}:kind==='aluno'?{L:{cai:1},R:{cai:1}}:null;
      const a={rig,x,z,yaw,face:yaw,lift:0,to:null,speed:1,maos:null,solto,livre:true,fase:x*3,nome:''};G.scene.add(rig.root);atores.push(a);rig.setArmed?.(false);coloca(a);rig.update(.001);return a;
    }
    const coloca=a=>{a.rig.root.position.set(a.x,h(a.x,a.z)+a.lift,a.z);a.rig.root.rotation.y=a.yaw;};
    const olha=(a,x,z)=>{if(a)a.face=a.yaw=Math.atan2(x-a.x,z-a.z);};
    const vira=(a,x,z)=>{if(a)a.face=Math.atan2(x-a.x,z-a.z);};
    const poe=(a,x,z,lx,lz)=>{a.x=x;a.z=z;a.to=null;a.livre=true;olha(a,lx,lz);};
    const anda=(a,x,z,v,chega)=>{if(a){a.to={x,z};a.speed=v;a.chega=chega;}};
    const toca=(a,n,opt)=>{if(a){a.livre=false;a.rig.play(n,opt);}};
    const libera=a=>{a.rig.stop?.();a.livre=true;};
    // braços apontados a um ponto (mesma técnica da abertura): mão no ombro, mãos na corda
    const BRACO={L:[6,7,8],R:[10,11,12]},mA=new THREE.Matrix4(),mB=new THREE.Matrix4(),mT=new THREE.Matrix4(),qR=new THREE.Quaternion(),vS=V3(),vH=V3(),vT=V3(),UM=V3(1,1,1);
    const vE=V3(),vD=V3(),vN=V3(),vC=V3();
    function gira(bones,ids,pivo,de,para){qR.setFromUnitVectors(de,para);mA.compose(pivo,qR,UM).multiply(mT.makeTranslation(-pivo.x,-pivo.y,-pivo.z));for(const i of ids)bones[i].matrixWorld.premultiply(mA);}
    function maos(a){
      const rig=a.rig,bones=rig.mesh.skeleton.bones;rig.root.updateMatrixWorld(true);mB.copy(rig.mesh.matrixWorld).invert();
      const m=a.maos||a.solto;for(const lado in m){const{at,cinto,cai,abre}=m[lado],ids=BRACO[lado];vS.setFromMatrixPosition(bones[ids[0]].matrixWorld);vE.setFromMatrixPosition(bones[ids[1]].matrixWorld);vH.setFromMatrixPosition(bones[ids[2]].matrixWorld);
        const l1=vS.distanceTo(vE),l2=vE.distanceTo(vH),sg=lado==='L'?1:-1,resp=Math.sin(relogio*1.7+a.fase)*.006;
        if(cai)vT.set(vS.x+sg*.075,vS.y-(l1+l2)*.965+resp,vS.z+.045);else if(cinto)vT.set(sg*.17,vS.y-.42+resp,.15);else vT.copy(at()).applyMatrix4(mB);vD.subVectors(vT,vS);const d=clamp(vD.length(),Math.abs(l1-l2)+.01,l1+l2-.005);vD.normalize();
        // cotovelo para baixo e para fora
        const x=(l1*l1-l2*l2+d*d)/(2*d),alt=Math.sqrt(Math.max(0,l1*l1-x*x));if(abre)vN.set(sg,-.25,-.15);else vN.set(sg*.6,cai?0:-1,cai?-1:-.3);vN.addScaledVector(vD,-vN.dot(vD)).normalize();vC.copy(vS).addScaledVector(vD,x).addScaledVector(vN,alt);
        gira(bones,ids,vS,vE.sub(vS).normalize(),vH.copy(vC).sub(vS).normalize());
        vE.setFromMatrixPosition(bones[ids[1]].matrixWorld);vH.setFromMatrixPosition(bones[ids[2]].matrixWorld).sub(vE).normalize();gira(bones,ids.slice(1),vE,vH,vN.copy(vT).sub(vE).normalize());}
    }
    const passo=(a,dt)=>{let v=0;if(a.to){const dx=a.to.x-a.x,dz=a.to.z-a.z,d=Math.hypot(dx,dz);if(d<.06){a.to=null;a.chega?.(a);}else{v=Math.min(a.speed,d*2.5+.25);a.x+=dx/d*v*dt;a.z+=dz/d*v*dt;a.face=Math.atan2(dx,dz);}}
      a.yaw+=Math.atan2(Math.sin(a.face-a.yaw),Math.cos(a.face-a.yaw))*Math.min(1,dt*6);a.rig.locomotion(0,v);coloca(a);a.rig.update(dt);if(a.maos||(a.solto&&a.livre&&!a.to))maos(a);};
    const osso=(a,n,out=V3())=>{a.rig.bonePos(n,out);return out;};
    let ren=null,tae=null,alunos=[];
    const armadura=()=>{const arm=G.home.armorItem?.();return arm?{id:arm.id,...arm.look,look:arm.look}:null;};
    function elenco(entregue){
      ren=ator('ren',0,18,0,{armor:armadura(),...(entregue?{weapon:'none'}:{})});semLanca(ren,entregue);tae=ator('monge',1.2,17.6,0);
      const da=(G.home.students||[]).slice(0,3),lista=[0,1,2].map(i=>({variant:da[i]?.variant??[1,2,0][i],nome:da[i]?.name||'Aluno'}));
      alunos=lista.map((s,i)=>{const a=ator('aluno',-.6+i*1.1,15.8+(i%2)*.5,0,{variant:s.variant,weapon:'none'});if(a)a.nome=s.nome;return a;}).filter(Boolean);
    }
    // o corpo vira luz de baixo para cima, translúcido e macio (mesmo efeito de passagem do Gorō, no corpo vivo de Ren)
    function vestirLuz(a){
      const mesh=a.rig.mesh,mat=mesh.material,u={uLuz:{value:0},uSome:{value:0}},base=mat.onBeforeCompile,chave=mat.customProgramCacheKey;
      mat.onBeforeCompile=function(sh,rd){base.call(this,sh,rd);Object.assign(sh.uniforms,u);sh.fragmentShader='uniform float uLuz,uSome;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',
        'float kl=1.-smoothstep(uLuz-.26,uLuz+.02,vR.y/1.8),beira=smoothstep(.1,0.,abs(vR.y/1.8-uLuz+.1))*step(.02,uLuz);outgoingLight=mix(outgoingLight,vec3(1.05,.86,.52)+outgoingLight*.3,kl*.85)+vec3(.7,.5,.2)*beira;\n#include <opaque_fragment>\ngl_FragColor.a*=(1.-kl*.55)*(1.-uSome);');};
      mat.customProgramCacheKey=()=>chave.call(mat)+'|luz';mat.transparent=true;mat.alphaToCoverage=false;mat.needsUpdate=true;mesh.renderOrder=-2;
      // passe de profundidade: sem ele se veria o avesso das roupas
      const pm=new THREE.MeshLambertMaterial({vertexColors:true,side:mat.side,transparent:true,colorWrite:false});pm.defines=mat.defines;pm.userData.U=mat.userData.U;pm.onBeforeRender=mat.onBeforeRender;pm.onBeforeCompile=mat.onBeforeCompile;pm.customProgramCacheKey=mat.customProgramCacheKey;
      const pre=new THREE.SkinnedMesh(mesh.geometry,pm);pre.bindMode='detached';pre.bind(mesh.skeleton,new THREE.Matrix4());pre.boundingSphere=mesh.boundingSphere;pre.renderOrder=-3;mesh.add(pre);
      const contorno=mesh.children.filter(c=>c.isSkinnedMesh&&c!==pre);extras.push({obj:pre,dispose:()=>pm.dispose()});
      return{...u,semContorno(){for(const c of contorno)c.visible=false;mesh.castShadow=false;}};
    }
    // ---------- câmera: enquadra um conjunto de pontos vindo de uma direção, em qualquer formato ----------
    const retrato=()=>innerWidth<innerHeight;
    // q: pts:()=>pontos; yaw (de onde a câmera olha, em volta do assunto); el; fov; folga; sobe (assunto acima do centro); giro e zoom lentos
    const rel=V3(),centro=V3(),dv=V3(),right=V3(),up=V3(),alvo=V3(),mn=V3(),mx=V3();
    function camera(c){
      const q=plano.cam;if(!q||!G.world)return false;
      if(q.a){const k=clamp((plano.t-(q.segura||0))/((q.dur||7)-(q.segura||0))),s=k*k*(3-2*k)*.6+k*.4,f=retrato()?q.fovR:q.fov;c.position.fromArray(q.a[0]).lerp(dv.fromArray(q.b[0]),s);c.lookAt(alvo.fromArray(q.a[1]).lerp(mn.fromArray(q.b[1]),s));
        if(c.fov!==f||c.far!==330){c.fov=f;c.far=330;c.updateProjectionMatrix();}return true;}
      const P=q.pts();mn.setScalar(1e9);mx.setScalar(-1e9);for(const p of P){mn.min(p);mx.max(p);}
      centro.copy(mn).add(mx).multiplyScalar(.5);const k=clamp(plano.t/(q.dur||9)),s=k*k*(3-2*k)*.5+k*.5;
      const yaw=q.yaw+(q.giro??.07)*s,elev=q.el??.06,fov=q.fov??34,asp=innerWidth/innerHeight,tv=Math.tan(fov*PI/360),th=tv*asp,folga=q.folga??.86;
      dv.set(Math.sin(yaw)*Math.cos(elev),Math.sin(elev),Math.cos(yaw)*Math.cos(elev));right.set(Math.cos(yaw),0,-Math.sin(yaw));up.crossVectors(dv,right);
      let dist=.6;for(const p of P){rel.subVectors(p,centro);const prof=rel.dot(dv);dist=Math.max(dist,prof+Math.abs(rel.dot(right))/(th*folga),prof+Math.abs(rel.dot(up))/(tv*folga*.78));}
      dist*=1.04-(q.zoom??.07)*s;
      alvo.copy(centro).addScaledVector(up,-(q.sobe??.14)*tv*dist);
      c.position.copy(alvo).addScaledVector(dv,dist);c.position.y=Math.max(c.position.y,h(c.position.x,c.position.z)+.3);c.lookAt(alvo);
      // quem ficaria colado na lente, entre a câmera e o assunto, sai do quadro
      for(const at of atores){const o=at.rig.root.position,ax=o.x-c.position.x,az=o.z-c.position.z,lx=alvo.x-c.position.x,lz=alvo.z-c.position.z,L=Math.hypot(lx,lz)||1,f=(ax*lx+az*lz)/L,lado=Math.abs(ax*lz-az*lx)/L,tapa=f>-.5&&f<L*.65&&lado<.75;
        if(tapa&&!at.oculto){at.oculto=true;at.rig.root.visible=false;}else if(!tapa&&at.oculto){at.oculto=false;at.rig.root.visible=true;}}
      if(c.fov!==fov||c.far!==330){c.fov=fov;c.far=330;c.updateProjectionMatrix();}
      return true;
    }
    const caixa=(a,y0=0,y1=1.75,r=.35)=>{const p=a.rig.root.position;return[V3(p.x-r,p.y+y0,p.z),V3(p.x+r,p.y+y1,p.z),V3(p.x,p.y+y1,p.z-r),V3(p.x,p.y+y1,p.z+r)];};
    const gente=(lista,y0,y1)=>()=>lista.filter(Boolean).flatMap(a=>caixa(a,y0,y1));
    const rosto=a=>()=>{const p=osso(a,'head');return[V3(p.x-.22,p.y-.34,p.z),V3(p.x+.22,p.y+.24,p.z),V3(p.x,p.y+.24,p.z-.22),V3(p.x,p.y+.24,p.z+.22)];};
    const frente=(a,k=.3)=>a.yaw+k;
    const cam=q=>{plano.cam=q;};
    // trajeto em coordenadas da casa: cada ponta é [x, altura sobre o chão da casa, z]
    const voo=(de,olhaDe,para,olhaPara,dur,fov=40,fovR=58,segura=0)=>{const y=h(0,24),p=v=>[v[0],v[1]+y,v[2]];cam({a:[p(de),p(olhaDe)],b:[p(para),p(olhaPara)],dur,fov,fovR,segura});};
    // por cima do ombro de quem olha a vila, subindo até voar sobre os telhados
    const sobreVila=(x,dur)=>{const r=retrato();voo([x-(r?.55:1),2.35,23.6],[x+(r?-.55:.5),r?-2.4:-.4,36],[x*.3,4.6,31],[0,r?-19:-12,r?56:66],dur,44,60,1.8);}

    // ---------- os planos. Cada um: falas (índices), duração mínima e a encenação ----------
    let motas=null,corda=null,disT=0;
    function descansar(){
      return[
      {falas:[0],monta(){monta('entardecer');elenco(true);poeKatana();
        poe(ren,-.4,18.2,SUP.x,SUP.z);poe(tae,.95,18.4,ren.x,ren.z);alunos.forEach((a,i)=>poe(a,-1.5+i*1.15,16.4,SUP.x,SUP.z));
        voo([1.1,1.95,22.6],[0,.85,17.8],[.7,1.85,22],[0,.9,17.8],6,36,54);},
       tick(){katana.position.copy(osso(ren,'haR'));katana.rotation.set(0,0,PI/2);}},
      {falas:[],dur:5.2,monta(){const de=katana.position.clone(),ate=V3(SUP.x-.35,supY(),SUP.z+.03);this.de=de;this.ate=ate;toca(ren,'kneel',{dur:2.4,loop:true,fade:.6});sfx('cloth');this.pousou=false;
        voo([-1.9,1.75,21.5],[-.45,.75,18.8],[-1.55,1.45,21],[-.45,.72,18.9],5.2,34,50);},
       tick(t){const k=clamp((t-.8)/2.2),e=k*k*(3-2*k);katana.position.lerpVectors(this.de,this.ate,e);katana.rotation.set(0,0,-PI/2);if(k>=1&&!this.pousou){this.pousou=true;sfx('sheath');}if(t>4)libera(ren);}},
      {falas:[1],monta(){libera(ren);katana.position.set(SUP.x-.35,supY(),SUP.z+.03);katana.rotation.set(0,0,-PI/2);cam({pts:rosto(tae),yaw:frente(tae,.4),fov:28,sobe:.2});}},
      {falas:[2],monta(){olha(ren,alunos[0].x,alunos[0].z);cam({pts:rosto(ren),yaw:frente(ren,-.45),fov:28,sobe:.2});}},
      {falas:[],dur:2.8,monta(){cam({pts:rosto(alunos[0]),yaw:frente(alunos[0],.35),fov:27,sobe:.08,dur:2.8});}},
      {falas:[],dur:2.8,monta(){cam({pts:rosto(alunos[1]),yaw:frente(alunos[1],-.3),fov:27,sobe:.08,dur:2.8});}},
      {falas:[3,4],monta(){cam({pts:rosto(alunos[2]),yaw:frente(alunos[2],.3),fov:28,sobe:.2});}},
      {falas:[5],monta(){poe(ren,-.6,17.8,-.6,15);poe(tae,.02,18,-.3,15.6);
        const ombro=V3();// a palma pousa por cima do ombro, do lado das costas
        tae.maos={L:{abre:1,at:()=>{ren.rig.bonePos('uaR',ombro);ombro.x-=.02;ombro.y+=.085;ombro.z+=.09;return ombro;}}};alunos.forEach((a,i)=>poe(a,-1.8+i*1.2,15.4,ren.x,ren.z));
        cam({pts:()=>[...rosto(ren)(),...rosto(tae)(),V3(ren.x,h(ren.x,ren.z)+.9,ren.z)],yaw:retrato()?.16:-.36,el:retrato()?.22:.12,fov:30,sobe:.06,giro:-.08});}},
      {falas:[6],monta(){tae.maos=null;const sx=5.7,sz=14.8,a=PI+.5,cx=sx+Math.sin(a)*1.75,cz=sz+Math.cos(a)*1.75,al=alunos[0];poe(al,cx+Math.sin(a)*.42,cz+Math.cos(a)*.42,sx,sz);
        corda=new THREE.Group();const y=h(cx,cz);malha(new THREE.CylinderGeometry(.028,.028,1.75,6),0xc8b47c,0,-.875,0,corda);malha(new THREE.SphereGeometry(.07,8,6),0x8e2e28,0,-1.75,0,corda);corda.position.set(cx,y+2.75,cz);poeExtra(corda,solta(corda));
        const p1=V3(),p2=V3();al.puxa=0;al.maos={L:{at:()=>p1.set(corda.position.x,corda.position.y-1.25-al.puxa,corda.position.z)},R:{at:()=>p2.set(corda.position.x,corda.position.y-1.55-al.puxa,corda.position.z)}};
        this.n=-1;cam({pts:()=>[...caixa(al,.3,1.85,.4),V3(sx,y+2.5,sz),V3(sx,y+1,sz)],yaw:a+1.15,el:.04,fov:38,sobe:.02});},
       tick(t){const al=alunos[0];al.puxa=Math.max(0,Math.sin(t*2.4))*.22;corda.rotation.x=Math.sin(t*2.4)*.14;const n=Math.floor(t*2.4/(2*PI));if(t>.5&&n!==this.n){this.n=n;sfx('bell',{vol:.8});}}},
      {falas:[],dur:7.5,monta(){alunos[0].maos=null;corda.visible=false;poe(ren,-.1,26.3,0,60);poe(tae,-1.6,23.4,0,60);alunos.forEach((a,i)=>poe(a,.6+i*.9,22.4,0,60));sfx('bell',{vol:.7,pitch:.85});
        sobreVila(-.1,7.5);},
       tick(t){if(t>.6)V.acende=V.recua=true;}},
      {falas:[7],dur:7.6,monta(){V.define(true,true);
        olha(ren,3,40);this.luz=vestirLuz(ren);
        cam({pts:()=>caixa(ren,.05,1.75,.4),yaw:.45,el:.1,fov:34,folga:1,sobe:.06,zoom:.12,dur:8,giro:.12});
        const n=110,P=new Float32Array(n*3),r=makeRng(8);for(let i=0;i<n;i++)P.set([r.range(-.3,.3),r.next(),r.range(-.3,.3)],i*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
        const cv=document.createElement('canvas');cv.width=cv.height=32;{const c=cv.getContext('2d'),gr=c.createRadialGradient(16,16,1,16,16,15);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;c.fillRect(0,0,32,32);}const tex=new THREE.CanvasTexture(cv);
        const m=new THREE.PointsMaterial({color:0xffdf9a,map:tex,size:.07,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});motas=new THREE.Points(g,m);motas.position.set(ren.x,h(ren.x,ren.z),ren.z);motas.userData.p0=P.slice();motas.frustumCulled=false;poeExtra(motas,()=>{g.dispose();m.dispose();tex.dispose();});disT=0;},
       // o corpo vira luz de baixo para cima e, no fim, se apaga inteiro
       tick(t,dt){if(t<1.6)return;disT+=dt;const sobe=clamp(disT/3.6),some=clamp((disT-3.4)/1.8);this.luz.uLuz.value=sobe*1.3;this.luz.uSome.value=some;if(sobe>.02)this.luz.semContorno();if(some>=1)ren.rig.root.visible=false;
         const a=motas.geometry.attributes.position,p0=motas.userData.p0,borda=sobe*1.9;for(let i=0;i<a.count;i++){const base=p0[i*3+1]*1.75,voa=Math.max(0,borda-base);a.setXYZ(i,p0[i*3]*(1+voa*.7)+Math.sin(t*1.3+i)*.04*voa,base+voa*(.7+(i%5)*.15),p0[i*3+2]*(1+voa*.7));}a.needsUpdate=true;
         motas.material.opacity=.85*clamp(disT)*(1-clamp((disT-4.4)/1.6));}},
      {falas:[],dur:8.5,titulo:ESCOLHA.descansar.rotulo,monta(){monta('aurora');V.define(true,true);elenco(true);poeKatana();
        atores.splice(atores.indexOf(ren),1);ren.rig.root.removeFromParent();ren.rig.dispose?.();ren=null;
        poe(tae,-1.5,19.6,BANCO.x,BANCO.z);alunos.forEach((a,i)=>{const x=retrato()?.2+i*.75:-1.1+i*1.1;poe(a,x,17-(i%2)*.7,x,30);a.livre=false;a.rig.activity?.('treinar');});sfx('bell',{vol:.5});
        if(retrato())voo([3.1,2.15,23.6],[1.55,.4,18],[2.95,2,23.2],[1.6,.45,18],8.5,40,58);else voo([1,1.95,23.2],[1.1,.55,18],[1.3,1.75,22.7],[1.2,.6,18],8.5,40,58);}}
      ];
    }
    function ficar(){
      let criancas=[];
      return[
      {falas:[0],monta(){monta('entardecer');elenco();V.define(true,false);V.recua=true;
        poe(ren,-.15,18.2,-1,14);poe(tae,1.05,18.4,ren.x,ren.z);alunos.forEach((a,i)=>poe(a,[-2.7,3.1,-3.5][i],[17.4,17.2,16][i],0,18.2));
        cam({pts:gente([ren,tae],.15,1.85),yaw:PI+.12,el:.13,fov:34,sobe:.08});}},
      {falas:[1],monta(){cam({pts:rosto(tae),yaw:frente(tae,.45),fov:28,sobe:.2});}},
      {falas:[2],monta(){cam({pts:rosto(ren),yaw:frente(ren,-.4),fov:28,sobe:.2});}},
      {falas:[3,4],monta(){poe(ren,0,26.2,0,60);poe(tae,-1.15,25.7,0,60);
        sobreVila(0,9.5);},tick(){V.acende=true;}},
      {falas:[5],monta(){alunos.forEach((a,i)=>poe(a,-.3+i*.85,16.6,-.6+i*.85,19));poe(ren,-2,17.4,.3,16.6);poe(tae,3.4,18.6,BANCO.x,BANCO.z);
        cam({pts:()=>(retrato()?[alunos[1]]:alunos).flatMap(a=>caixa(a,.9,1.8,.3)),yaw:.12,fov:30,sobe:.14});toca(alunos[1],'cheer',{dur:1.6});}},
      {falas:[6],monta(){cam({pts:rosto(ren),yaw:frente(ren,.35),fov:28,sobe:.2});}},
      {falas:[7],monta(){poe(ren,.7,18.6,CHA.x,CHA.z);poe(tae,CHA.x+.5,CHA.z-.55,CHA.x-.2,CHA.z);alunos.forEach((a,i)=>poe(a,-2.4+i*.9,14.5,0,20));
        const mao=V3(),y=h(BANCO.x,BANCO.z);tae.maos={R:{at:()=>mao.copy(bule.position)}};toca(tae,'kneel',{dur:2,loop:true,fade:.4});
        cam({pts:()=>[...rosto(tae)(),V3(CHA.x-.35,y+.45,CHA.z),V3(CHA.x+.2,y+.45,CHA.z)],yaw:-.5,el:.2,fov:32,sobe:.12});},
       tick(t){const y=h(BANCO.x,BANCO.z),k=clamp(t/1.2);bule.position.set(CHA.x-.06,y+.6+k*.22,CHA.z-.12+k*.14);bule.rotation.z=-clamp((t-1.2)/.8)*.75;}},
      {falas:[],dur:6,monta(){tae.maos=null;tae.rig.stop?.();bule.position.set(CHA.x+.02,h(BANCO.x,BANCO.z)+.6,CHA.z-.14);bule.rotation.z=0;poe(tae,3.85,19.5,BANCO.x,BANCO.z+1);
        poe(ren,BANCO.x-.1,BANCO.z,BANCO.x+.1,40);ren.lift=.36;toca(ren,'sit',{dur:2,loop:true,instant:true});
        // sentado, as mãos descansam nos joelhos
        const joelho=(osso,v)=>({abre:1,at:()=>{ren.rig.bonePos(osso,v);v.y+=.075;return v;}});ren.maos={L:joelho('shL',V3()),R:joelho('shR',V3())};for(let i=0;i<60;i++)passo(ren,1/30);
        if(retrato())voo([1.35,1.5,23.3],[2.2,.7,20],[1.55,1.4,22.8],[2.2,.75,20],6,42,50);else voo([.5,1.45,22.9],[2.15,.75,20],[.95,1.3,22.4],[2.15,.8,20],6,34,50);}},
      {falas:[],dur:6.5,monta(){criancas=[0,1,2].map(i=>{const a=ator('aldeao',[-.6,.5,-.1][i],25.2+i*.7,PI,{variant:[1,3,2][i],scale:.62});anda(a,[-.9,.7,-.1][i],20.4+i*.4,1.15,q=>{vira(q,0,14);toca(q,'cheer',{dur:1.4});});return a;}).filter(Boolean);
        {const r=retrato();voo([.5,1.75,r?15.6:18.2],[0,r?1.7:1.15,24.6],[.2,1.7,r?16.3:18.8],[0,r?1.7:1.15,24.6],6.5,40,54);}}},
      {falas:[],dur:8.5,titulo:ESCOLHA.ficar.rotulo,monta(){ren.rig.stop?.();ren.maos=null;ren.lift=0;poe(ren,1.3,22.2,.75,24.4);anda(ren,.75,24.3,.9,q=>vira(q,.3,14));
        criancas.forEach((a,i)=>poe(a,-3.2-i*.7,19+i*.8,0,18));sfx('bell',{vol:.5});
        {const r=retrato();voo([.2,1.85,r?18:19.6],[.45,r?1.45:1.25,24.4],[.35,1.7,r?20.2:20.4],[.6,r?1.35:1.25,24.4],8,40,52);}}}
      ];
    }

    // ---------- andamento ----------
    function mostraFala(l){const al=alunos[2]||alunos[0],q=l.who==='Tae'?tae:l.who==='Ren'?ren:al;quem.textContent=l.who==='Aluno'?(al?.nome||'Aluno'):l.who;texto.textContent=l.text;fala.hidden=false;plano.falaT=0;plano.falaD=1.9+l.text.length*.055;
      G.speech={who:l.who.toLowerCase(),until:performance.now()+plano.falaD*700};for(const a of atores){a.rig.vida?.(null);a.rig.gesto?.(null);}q?.rig.gesto?.('inclina',1.8);}
    const falaDoFinal=()=>mostraFala(FINAIS[final][plano.falas.shift()]);
    function proximoPlano(){
      const p=plano.fila[++plano.i];if(!p){creditos();return;}
      plano.t=0;plano.falas=p.falas.slice();plano.falaD=0;fala.hidden=true;fim.hidden=true;G.speech=null;
      for(const a of atores)if(a.oculto){a.oculto=false;a.rig.root.visible=true;}p.monta();
      for(const a of atores)passo(a,1/30);
      if(plano.falas.length)falaDoFinal();
    }
    function creditos(){
      fase='creditos';plano.t=0;fala.hidden=true;fim.hidden=true;G.speech=null;
      const box=el('div','fn-cred');box.append(el('h3','','Névoa de Kurogane'),el('p','fn-lema','Um jogo de samurais, névoa e lareiras'));ui.insertBefore(box,pular);plano.box=box;
      fetch(new URL('./creditos.txt',import.meta.url)).then(r=>r.ok?r.text():'').catch(()=>'').then(t=>{for(const l of t.split('\n').map(s=>s.trim()).filter(Boolean))box.append(el('p','',l));});
    }
    function depois(){fase='depois';plano.box?.remove();plano.falas=DEPOIS[final].chamado.slice();mostraFala(plano.falas.shift());}
    const avanca=()=>{
      if(fase==='planos'){if(plano.falaD&&plano.falaT>.35){if(plano.falas.length)falaDoFinal();else proximoPlano();}}
      else if(fase==='creditos'){if(plano.t>1.2)depois();}
      else if(fase==='depois'&&plano.falaT>.35){if(plano.falas.length)mostraFala(plano.falas.shift());else termina();}};
    const termina=()=>{if(fase!=='saida'){fase='saida';plano.t=0;veu.style.opacity=1;pular.hidden=true;}};
    function comeca(f){
      final=f;offMenu?.();offMenu=null;ui.querySelector('.fn-escolha')?.remove();pular.hidden=false;fase='planos';
      musica(f==='ficar'?'casa':'titulo');plano.fila=f==='ficar'?ficar():descansar();plano.i=-1;plano.veu=.2;veu.style.opacity=1;proximoPlano();}
    function escolha(){
      monta('entardecer');elenco();poe(ren,3.6,13.2,0,9);poe(tae,2.2,12.6,3.6,13.2);for(const a of alunos)a.rig.root.visible=false;
      cam({pts:gente([ren,tae],.1,1.85),yaw:PI+.55,el:.08,fov:38,folga:.6,sobe:.42,dur:30});
      musica('titulo');plano.veu=.2;
      const box=el('div','fn-escolha'),op=el('div','fn-op'),bts=['descansar','ficar'].map(id=>{const b=el('button');b.type='button';b.append(el('b','',ESCOLHA[id].rotulo),el('span','',ESCOLHA[id].texto));b.dataset.final=id;b.addEventListener('click',()=>{if(fase==='escolha'){sfx('bell',{vol:.6});comeca(id);}});op.append(b);return b;});
      box.append(el('h2','',ESCOLHA.titulo),el('p','',ESCOLHA.aviso),op);ui.append(box);let f=-1;
      offMenu=G.input.menu?.(k=>{if(k==='left'||k==='up'||k==='right'||k==='down'){f=f<0?0:1-f;bts[f].focus();}else if(k==='ok'&&bts.includes(document.activeElement))document.activeElement.click();});}

    const tecla=e=>{if(fase==='escolha')return;if((e.code==='Enter'||e.code==='Space')&&e.target!==pular){e.preventDefault();e.stopPropagation();if(!e.repeat)avanca();}else if(e.code==='Escape'){e.preventDefault();e.stopPropagation();termina();}};
    addEventListener('keydown',tecla,true);ui.addEventListener('pointerdown',e=>{if(fase!=='escolha'){e.preventDefault();avanca();}});
    pular.addEventListener('pointerdown',e=>e.stopPropagation());pular.addEventListener('click',e=>{e.stopPropagation();termina();});
    function encerra(){
      if(acabou)return;acabou=true;removeEventListener('keydown',tecla,true);offMenu?.();ui.remove();G.speech=null;
      limpa();G.renderer.localClippingEnabled=antes.local;G.cutscene=antes.cut;
      // a casa fica montada (quem chama faz enterHome); o jogador volta a existir no ponto de partida dela
      G.player=antes.player;if(G.player){G.player.rig.root.visible=true;const s=G.world.spawn;G.player.pos.set(s.x,G.world.heightAt(s.x,s.z),s.z);G.player.rig.root.position.copy(G.player.pos);}
      G.camera.far=200;G.camera.updateProjectionMatrix();G.state=antes.estado;G.input.reset();resolve({final});}

    G.cutscene={
      get active(){return true;},get shot(){return fase+':'+plano.i;},skip:termina,camera,
      update(dt){
        if(acabou)return;relogio+=dt;plano.t+=dt;plano.falaT+=dt;
        const I=G.input;if(I.device==='pad'){if(I.pressed('pause'))termina();else if(fase!=='escolha'&&['dodge','light','heavy','interact'].some(n=>I.pressed(n)))avanca();}
        if(plano.veu>0){plano.veu-=dt;if(plano.veu<=0&&fase!=='saida')veu.style.opacity=0;}
        for(const a of atores)passo(a,dt);
        V?.update(dt,relogio);
        if(vapor.length){const y=h(BANCO.x,BANCO.z);for(const s of vapor){const u=s.userData,k=(relogio*.28+u.k)%1;s.position.set(u.x+Math.sin(k*7+u.k*20)*.06*k,y+.64+k*.55,CHA.z+.06);s.scale.setScalar(.07+k*.2);s.material.opacity=.55*(1-k)*Math.min(1,k*6);}}
        if(fase==='planos'){const p=plano.fila[plano.i];p.tick?.(plano.t,dt);
          if(p.titulo&&plano.t>2){fim.textContent=p.titulo;fim.hidden=false;}
          if(plano.falaD){if(plano.falaT>plano.falaD){if(plano.falas.length)falaDoFinal();else if(plano.t>=(p.dur||0))proximoPlano();}}
          else if(plano.t>=(p.dur||3))proximoPlano();}
        else if(fase==='creditos'){if(plano.t>9)depois();}
        else if(fase==='depois'){if(plano.falaT>plano.falaD){if(plano.falas.length)mostraFala(plano.falas.shift());else termina();}}
        else if(fase==='saida'&&plano.t>.7)encerra();
      }
    };
    G.state='cut';
    if(final){monta('entardecer');comeca(final);}else escolha();
  });
}
