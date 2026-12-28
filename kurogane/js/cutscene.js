// Abertura narrada por Tae: sete quadros em 3D montados com o mundo, os bonecos e os efeitos do próprio jogo.
import * as THREE from 'three';
import {createWorld} from './world.js';
import {createCharacter} from './characters.js';
import {propMesh} from './props.js';
import {U} from './world_mat.js';
import {lookFor} from './style.js';
import {clamp,angleDelta} from './util.js';
import {CUT} from './story_lore.js';

const ABORT=Symbol('pular'),FADE=.35,LINE=Object.fromEntries(CUT.map(c=>[c.id,c.lines]));
const PI=Math.PI;
const portalMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uT:U.uT,k:{value:0}},vertexShader:'varying vec2 u_;void main(){u_=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 u_;uniform float uT,k;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec2 p=(u_-vec2(.5,.45))*vec2(1.05,1.);float d=length(p)*2.;float w=d*3.5-uT*.7;mat2 R=mat2(cos(w),-sin(w),sin(w),cos(w));vec2 q=R*p;float s=n(q*7.+9.)*.6+n(R*q*13.-vec2(uT*.6,0.)+4.)*.4;float body=smoothstep(1.02,.25,d+(s-.5)*.45);float rim=smoothstep(.3,.0,abs(d-.82+(s-.5)*.3));vec3 c=mix(vec3(.12,.5,.62),vec3(1.,.8,.42),smoothstep(.45,.8,s))*(body*.5*s+rim*.75);gl_FragColor=vec4(c*k*1.5*smoothstep(0.,.08,u_.y)*smoothstep(0.,.06,u_.x)*smoothstep(1.,.94,u_.x),1.);}`});

const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};

export function createCutscene(G){
  let on=false,dead=false,ui=null,shot=null,t=0,lineT=0,advance=false,shake=0,fadeV=1;
  const waits=new Set(),actors=[],extras=[],events=[];
  const h=(x,z)=>G.world?G.world.heightAt(x,z):0;
  const sfx=(n,o)=>{try{G.audio.sfx(n,o);}catch(e){console.error(e);}},music=n=>{try{G.audio.music(n);}catch(e){console.error(e);}};
  const portrait=()=>innerWidth<innerHeight;

  // ---- tempo: tudo avança por update(dt), então pular ou esconder a aba nunca deixa relógio solto
  const until=test=>new Promise((res,rej)=>{if(dead)return rej(ABORT);waits.add({test,res,rej});});
  const wait=s=>{let left=s;return until(dt=>(left-=dt)<=0);};
  const fade=to=>{const from=fadeV;let k=0;return until(dt=>{k=Math.min(1,k+dt/FADE);fadeV=from+(to-from)*k;ui.black.style.opacity=fadeV;return k>=1;});};
  const frames=n=>until(()=>--n<=0);
  async function say(text,big){
    const c=big?ui.big:ui.cap;(big?ui.cap:ui.big).hidden=true;c.hidden=false;c.querySelector('p').textContent=text;c.classList.remove('in');void c.offsetWidth;c.classList.add('in');
    let left=1.8+.05*text.length;lineT=0;advance=false;
    await until(dt=>{lineT+=dt;left-=dt;return left<=0||advance;});advance=false;
  }
  const hush=()=>{ui.cap.hidden=true;ui.big.hidden=true;};

  // ---- figurantes e adereços
  function actor(kind,x,z,yaw,opt={}){
    let rig;try{rig=createCharacter(G,kind,opt);}catch(e){console.error('cena',e);return null;}
    const a={rig,x,z,y:opt.lift||0,yaw,face:yaw,to:null,speed:1.2};G.scene.add(rig.root);actors.push(a);place(a);rig.update(.001);return a;
  }
  const place=a=>{a.rig.root.position.set(a.x,h(a.x,a.z)+a.y,a.z);a.rig.root.rotation.y=a.yaw;};
  const play=(a,name,o)=>a?.rig.play(name,o);
  const walk=(a,x,z,speed)=>{if(!a)return;a.to={x,z};a.speed=speed;};
  function stepActor(a,dt){
    let v=0;if(a.to){const dx=a.to.x-a.x,dz=a.to.z-a.z,d=Math.hypot(dx,dz);if(d<.08){a.to=null;a.arrive?.();}else{v=Math.min(a.speed,d*3+.3);a.x+=dx/d*v*dt;a.z+=dz/d*v*dt;a.face=Math.atan2(dx,dz);}}
    a.yaw+=angleDelta(a.yaw,a.face)*Math.min(1,dt*11);a.rig.locomotion(0,v);place(a);a.rig.update(dt);
  }
  function add(obj,dispose){G.scene.add(obj);extras.push({obj,dispose});return obj;}
  function glow(x,y,z,size,color,opacity){
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.35,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
    const tex=new THREE.CanvasTexture(c),m=new THREE.SpriteMaterial({map:tex,color,opacity,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),s=new THREE.Sprite(m);s.position.set(x,h(x,z)+y,z);s.scale.setScalar(size);s.renderOrder=6;s.userData={base:opacity,size};
    return add(s,()=>{m.dispose();tex.dispose();});
  }
  function arrow(from,to,dur,hit){
    const g=new THREE.Group(),sg=new THREE.CylinderGeometry(.014,.014,.85,5).rotateX(PI/2),hg=new THREE.ConeGeometry(.04,.14,4).rotateX(PI/2).translate(0,0,.47),sm=new THREE.MeshBasicMaterial({color:0xe8dcc0});
    g.add(new THREE.Mesh(sg,sm),new THREE.Mesh(hg,sm));add(g,()=>{sg.dispose();hg.dispose();sm.dispose();});g.position.copy(from);g.lookAt(to);let k=0;
    events.push(dt=>{k+=dt/dur;g.position.lerpVectors(from,to,Math.min(1,k));if(k>=1){g.visible=false;hit?.();return true;}return false;});
  }
  const V=(x,y,z)=>new THREE.Vector3(x,h(x,z)+y,z);
  // ações marcadas no relógio do quadro
  const at=(sec,f)=>{let left=sec;events.push(dt=>{if((left-=dt)>0)return false;f();return true;});};
  const ignite=(a,c=0xffd58a,n=10,y=1.15)=>{if(!a)return;const p=V(a.x,y,a.z);G.fx.sparks?.(p,n);G.fx.burst?.(p,c,6);};

  function clearCast(){
    for(const a of actors){G.scene.remove(a.rig.root);a.rig.dispose();}actors.length=0;
    for(const e of extras){G.scene.remove(e.obj);e.dispose?.();}extras.length=0;events.length=0;G.fx.clear();
  }
  function dropWorld(){clearCast();G.world?.dispose();G.world=null;}
  // carrega o mundo com a tela preta; home fictício só para a noite do cerco (G.home não é tocado)
  async function load(o,fake){
    dropWorld();await frames(2);
    const host=fake?Object.create(G,{home:{value:{level:()=>3,working:()=>0,placedAt:()=>null,plots:[]}}}):G;
    G.look=lookFor(o.time,o.weather||'limpo',o.kind);
    G.world=createWorld(host,{seed:7,stage:1,weather:'limpo',...o,...(o.kind==='home'?{home:host.home}:{})});
    try{G.audio.ambience({time:o.time,weather:o.weather||'limpo',kind:o.kind});}catch(e){console.error(e);}
    await frames(1);
  }
  // câmera: de um enquadramento ao outro em 'dur' segundos; alturas relativas ao chão
  function move(a,b,dur,fov=[46,66]){
    const P=k=>{const[x,y,z,lx,ly,lz]=k;return[x,h(x,z)+y,z,lx,h(lx,lz)+ly,lz];};const A=P(a),B=P(b),O=new Array(6);
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    t=0;shot.cam=()=>{const e=calm?.75:clamp(t/dur),s=e*.4+e*e*(3-2*e)*.6;// movimento reduzido: câmera parada
      for(let i=0;i<6;i++)O[i]=A[i]+(B[i]-A[i])*s;return O;};shot.fov=fov;
  }

  // ---- os quadros
  async function santuario(){
    if(G.world?.kind!=='sanctuary')await load({kind:'sanctuary',time:'entardecer'});
    if(G.world.ren)G.world.ren.root.visible=false;
    music('titulo');const L=LINE.santuario;
    if(portrait())move([.1,1.5,-9,0,2.4,3],[1,5.5,-13,5,8,16],13,[58,62]);
    else move([-.4,1.3,-8.5,0,2.3,3],[.6,6,-14,6,8.5,18],13);
    await fade(0);await say(L[0]);await say(L[1]);await fade(1);hush();
  }
  async function cerco(){
    await load({kind:'home',time:'noite'},true);
    const ren=actor('ren',-.35,14.2,0);if(ren)ren.rig.setCombat?.(true);
    // invasores chegam pelo portão; aldeões passam correndo pelos lados
    for(const[i,[k,x,z,tz,sp]]of[['bandido',-.2,26.5,19.6,1.15],['lanceiro',1.5,27.5,21,1.1],['bandido',-1.7,28,21.3,1.15],['bandido',2.3,25.5,20.6,.9],['arqueiro',-2.6,26,22,.8]].entries()){const a=actor(k,x,z,PI,{variant:i});walk(a,x*.85,tz,sp);}
    for(const[i,[x,z,tx,tz,sp]]of[[1,22.5,2.5,11.6,1.55],[-.9,20.8,-2.7,12.4,1.45],[1.4,24.5,3.1,15.5,1.3],[-1.4,25,-3.2,17,1.25]].entries()){const a=actor('aldeao',x,z,PI,{variant:i});walk(a,tx,tz,sp);if(a)a.arrive=()=>{a.face=Math.atan2(-a.x,21-a.z);};}
    const fires=[glow(-10,2.5,31,13,0xff6a1e,.62),glow(9,1.5,33,16,0xff5212,.55),glow(1.5,.6,34,12,0xff8a30,.42),glow(-4,5,38,20,0xc23a10,.4),glow(6,7,40,18,0x8a2408,.45)];
    let spit=0,f=0;events.push(dt=>{f+=dt;for(const[i,s]of fires.entries())s.material.opacity=s.userData.base*(.82+.18*Math.sin(f*(7+i)+i*2)*Math.sin(f*3.1+i));if((spit-=dt)<0){spit=.22;const x=(Math.random()-.5)*12;G.fx.burst?.(V(x,.4+Math.random()*2.5,25+Math.random()*7),0xff8a2a,2);}return false;});
    music('titulo');const L=LINE.cerco;
    if(portrait())move([.7,2.35,9.6,-.3,1.4,19],[.3,2.15,11,-.3,1.45,21],11,[62,64]);
    else move([1.5,2.15,10.4,-.6,1,20],[.6,1.85,12,-.5,1.1,22],11,[46,64]);
    await fade(0);await say(L[0]);await say(L[1]);await fade(1);hush();
  }
  async function queda(){
    clearCast();const Z=-4.8;
    const ren=actor('ren',0,15.2+Z,0),a=actor('bandido',.15,16.8+Z,PI,{variant:1}),b=actor('bandido',1.85,15.7+Z,-PI/2,{variant:2}),c=actor('lanceiro',-1.7,16.3+Z,2.1,{variant:0}),d=actor('arqueiro',-1.1,21.5+Z,PI,{variant:1});
    actor('bandido',2.9,18.6+Z,-2.3,{variant:4});actor('bandido',-3.1,18.3+Z,2.4,{variant:5});
    ren?.rig.setArmed?.(true);glow(-7,2,30,14,0xff6a1e,.6);glow(8,3,33,17,0xff5212,.5);
    const turn=(x,o)=>{if(x&&o)x.face=Math.atan2(o.x-x.x,o.z-x.z);},S=.5;shot.scale=S;
    const slow=(sec,f)=>at(sec,f);// segundos reais
    music('boss');
    slow(.15,()=>{play(a,'light1',{dur:.8});turn(ren,a);play(ren,'light1',{dur:.62});sfx('swing');});
    slow(.75,()=>{ignite(a);play(a,'hurt_head',{dur:.7});sfx('hit');});
    slow(1.5,()=>{turn(ren,b);play(b,'light2',{dur:.8});});
    slow(1.85,()=>{play(ren,'light3',{dur:.75});sfx('swing_heavy');});
    slow(2.55,()=>{ignite(b,0xffd58a,14);play(b,'launch',{dur:1.3});sfx('hit_heavy');if(b){walk(b,3,15.2+Z,2.2);b.rig.locomotion(0,0);b.arrive=null;const f=b.face;events.push(()=>{b.face=f;return!b.to;});}});
    slow(3.2,()=>{turn(ren,c);play(c,'thrust',{dur:.9});play(ren,'k_spin',{dur:.95});sfx('swing_heavy');});
    slow(3.85,()=>{ignite(c,0xffb060,14);play(c,'death',{dur:1.2});play(a,'death',{dur:1.3});ignite(a);sfx('hit_heavy');G.fx.dust?.(V(0,0,15.4+Z),10);shake=.35;});
    slow(4.3,()=>{turn(ren,d);play(d,'shoot',{dur:.7});sfx('bow_shoot');arrow(V(-1.1,1.45,21+Z),V(-.08,1.25,15.4+Z),.55,()=>{ignite(ren,0xff7a40,8);play(ren,'hurt_gut',{dur:.8});sfx('arrow_hit');shake=.3;});});
    slow(5.35,()=>{play(d,'shoot',{dur:.7});arrow(V(-1.6,1.6,20.5+Z),V(.05,1.05,15.35+Z),.5,()=>{ignite(ren,0xff7a40,8);sfx('arrow_hit');play(ren,'kneel',{dur:1.6,loop:true,fade:.3});});});
    slow(6,()=>{walk(d,-.9,18.6+Z,.5);});
    if(portrait())move([-3.2,1.25,11+Z,.1,1,16.2+Z],[-1.3,.95,12.5+Z,0,.8,15.7+Z],8,[60,66]);
    else move([-3.9,1.2,13+Z,.2,.6,16.3+Z],[-2.1,.95,13.4+Z,0,.45,15.6+Z],8,[46,66]);
    await fade(0);let dur=0;events.push(dt=>{dur+=dt;return false;});
    await say(LINE.queda[0]);if(!advance&&dur<7.4&&lineT>=4)await wait(7.4-dur);await fade(1);hush();
  }
  async function sino(){
    dropWorld();shot.cam=null;music(null);
    try{G.audio.ambience(null);}catch(e){console.error(e);}
    const L=LINE.sino;sfx('bell');await wait(.5);
    // a primeira frase fica na tela enquanto o caminho até a arena é montado
    const first=say(L[0],true);first.catch(()=>{});await frames(3);await load({kind:'arena',time:'entardecer',weather:'nevoa'});await first;
    try{G.audio.ambience(null);}catch(e){console.error(e);}
    sfx('bell',{pitch:.84});await say(L[1],true);hush();
  }
  async function generais(){
    if(G.world?.kind!=='arena')await load({kind:'arena',time:'entardecer',weather:'nevoa'});
    const g=actor('goro',0,9.5,PI);G.fx.dust?.(V(0,0,9.5),8);glow(0,3.2,13.5,7,0xff9a48,.32);
    try{G.audio.ambience({time:'entardecer',weather:'nevoa',kind:'arena'});}catch(e){console.error(e);}
    const L=LINE.generais;
    // o Gorō inteiro, dos pés aos chifres, desde o primeiro quadro
    if(portrait())move([1.3,.5,.4,0,1.9,9.5],[.55,1.1,1.6,0,2.2,9.5],9,[60,64]);
    else move([2.4,.5,1.6,0,1.9,9.5],[1,1.3,3.0,-.1,2.25,9.5],9,[46,64]);
    await fade(0);await say(L[0]);
    play(g,'roar',{dur:2.2});sfx('roar');shake=.55;G.fx.dust?.(V(0,0,9.2),18);await say(L[1]);await fade(1);hush();
  }
  async function torii(){
    await load({kind:'mission',missionType:'resgate',seed:33,time:'entardecer'});
    const W=G.world,e=W.exit,d=[Math.sin(e.yaw),Math.cos(e.yaw)],s=[d[1],-d[0]],P=(f,l,y)=>[e.x+d[0]*f+s[0]*l,y,e.z+d[1]*f+s[1]*l];
    const geo=new THREE.PlaneGeometry(4.9,4.6),mat=portalMat(),m=new THREE.Mesh(geo,mat);m.position.set(e.x,h(e.x,e.z)+2.25,e.z);m.rotation.y=e.yaw;m.renderOrder=8;add(m,()=>{geo.dispose();mat.dispose();});
    let k=0;events.push(dt=>{k=Math.min(1,k+dt*.35);mat.uniforms.k.value=k;return false;});
    music('casa');const L=LINE.torii;
    if(portrait())move([...P(12.5,1,1.5),...P(0,0,2.7)],[...P(9,.4,1.6),...P(0,0,2.8)],8,[62,66]);
    else move([...P(10.5,3,1.2),...P(0,-.6,2.6)],[...P(7.6,1.2,1.5),...P(0,-.3,2.7)],8,[46,66]);
    sfx('portal');await fade(0);await say(L[0]);await fade(1);
    // as jaulas, no acampamento
    clearCast();
    const C={x:-3,z:41,yaw:2},f=[Math.sin(C.yaw),Math.cos(C.yaw)],r=[f[1],-f[0]],Q=(a,b,y)=>[C.x+f[0]*a+r[0]*b,y,C.z+f[1]*a+r[1]*b];
    for(const[i,side]of[[0,-1.15],[1,1.15]]){
      const[x,,z]=Q(i?-.3:0,side*1.05,0),g=new THREE.Group();g.position.set(x,h(x,z),z);g.rotation.y=C.yaw;g.add(propMesh('cagebase',G.quality));const door=propMesh('cagedoor',G.quality);door.position.set(-.76,0,.86);g.add(door);add(g);
      const[vx,,vz]=Q(i?0:.3,side*1.05,0),[bx,,bz]=Q(i?-.9:-.6,side*1.05,0);glow(bx,1.05,bz,2.3,0xffa850,.5);
      const v=actor('aldeao',vx,vz,C.yaw+(i?-.2:.15),{variant:i?2:1,lift:.17});if(i&&v)v.rig.activity?.('preso');else play(v,'kneel',{dur:1.8,loop:true});
    }
    if(portrait())move([...Q(5.6,.2,1.5),...Q(0,-1,.95)],[...Q(3.6,-.6,1.2),...Q(0,-1.1,.9)],9,[62,62]);
    else move([...Q(4,.9,1.45),...Q(0,-.2,.95)],[...Q(2.9,-.5,1.2),...Q(0,-.4,.9)],9,[46,66]);
    await fade(0);await say(L[1]);await fade(1);hush();
  }
  async function casa(){
    await load({kind:'home',time:'aurora',stage:0});
    let wpn=null,armor=null;try{wpn=G.home.weapon?.('main')||null;armor=G.home.armorItem?.()||null;}catch(e){console.error(e);}
    const ren=actor('ren',.75,-10.6,-2.3,{weapon:wpn,armor}),tae=actor('monge',-1.15,-11.3,1.25);
    play(ren,'death',{dur:.05,instant:true});play(tae,'sweep_floor',{dur:1.8,loop:true});
    at(2.4,()=>play(ren,'kneel',{dur:1.6,loop:true,fade:.6}));at(5.2,()=>{ren?.rig.stop();if(ren)ren.face=-.15;});
    at(6.4,()=>{if(tae)tae.face=1;tae?.rig.stop();tae?.rig.activity?.('conversar');if(ren)tae?.rig.setLook?.(ren.rig.root.position);});
    music('casa');const L=LINE.casa;
    if(portrait())move([.5,2.4,-17.6,-.2,.7,-10.8],[-.5,11,-24,-.2,.5,0],14,[60,70]);
    else move([2,1.6,-15.2,-.3,.35,-10.8],[-.6,8.5,-23,-.6,.5,1],14,[46,66]);
    await fade(0);await say(L[0]);await say(L[1]);await fade(1);hush();
  }
  const SHOTS=[santuario,cerco,queda,sino,generais,torii,casa];

  // ---- tela
  function mount(){
    const el=make('div','cut'),black=make('div','cut-black'),cap=make('div','cut-cap'),big=make('div','cut-big'),skip=make('button','cut-skip','Pular');
    for(const c of[cap,big]){c.append(make('small',null,'Tae'),make('p'));c.hidden=true;c.setAttribute('aria-live','polite');}
    skip.type='button';skip.addEventListener('pointerdown',e=>e.stopPropagation());skip.addEventListener('click',e=>{e.stopPropagation();abort();});
    el.append(black,make('i','cut-bar top'),make('i','cut-bar bot'),cap,big,skip);
    const next=()=>{if(lineT>.25)advance=true;};
    el.addEventListener('pointerdown',e=>{e.preventDefault();next();});
    const key=e=>{if(e.code==='Tab'||(e.target===skip&&(e.code==='Enter'||e.code==='Space')))return;e.preventDefault();e.stopPropagation();if(!e.repeat)next();};
    addEventListener('keydown',key,true);document.body.append(el);black.style.opacity=fadeV=1;
    ui={el,black,cap,big,next,remove(){removeEventListener('keydown',key,true);el.remove();}};
  }
  function abort(){if(!on||dead)return;dead=true;for(const w of waits)w.rej(ABORT);waits.clear();}

  return{
    get active(){return on;},
    get shot(){return on&&shot?shot.id:null;},
    skip:abort,
    async play({first=false}={}){
      if(on)return;on=true;dead=false;shake=0;G.state='cut';G.ui.hud(false);G.ui.setPrompt(null);G.input.reset();G.input.unlockPointer();mount();
      // vindo do título, o santuário já está de pé e a cena abre direto nele
      try{for(const f of SHOTS){shot={id:f.name,cam:shot?.cam||null,fov:shot?.fov||[46,66],scale:1};events.length=0;t=0;await f();}}
      catch(e){if(e!==ABORT)console.error('abertura',e);}
      finally{
        waits.clear();
        try{await G.ui.fade(true,0);}catch(e){console.error(e);}
        try{dropWorld();}catch(e){console.error(e);}
        ui.remove();ui=null;shot=null;on=false;G.input.reset();G.state='choice';
        const c=G.camera;c.fov=portrait()?72:58;c.updateProjectionMatrix();
      }
    },
    update(dt){
      if(!on||dead)return;
      const I=G.input;if(I.device==='pad'){if(I.pressed('pause'))return abort();if(['dodge','light','heavy','interact'].some(n=>I.pressed(n)))ui.next();}
      t+=dt;shake=Math.max(0,shake-dt*.7);
      try{
        for(let i=0;i<events.length;i++){const e=events[i];if(e(dt)){const j=events.indexOf(e);if(j>=0){events.splice(j,1);i--;}}}
        const rdt=dt*(shot?.scale||1);for(const a of actors)stepActor(a,rdt);
      }catch(e){console.error('cena',e);}
      for(const w of [...waits]){if(!waits.has(w))continue;if(w.test(dt)){waits.delete(w);w.res();}}
    },
    camera(c){
      if(!on||!shot?.cam||!G.world)return false;
      const o=shot.cam(),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
      c.position.set(o[0],o[1],o[2]);c.lookAt(o[3],o[4],o[5]);
      if(shake>0&&!calm&&G.settings.shake!==false){const q=shake*shake*.3;c.position.x+=(Math.random()-.5)*q;c.position.y+=(Math.random()-.5)*q;}
      const fov=shot.fov[portrait()?1:0];if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix();}
      return true;
    }
  };
}
