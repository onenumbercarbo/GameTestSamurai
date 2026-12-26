// Efeitos: um único lote de partículas (1 draw call), arcos de pincel, anéis e avisos que acompanham o terreno.
import * as THREE from 'three';
import {brushTex,trailMaterial} from './char_trail.js';
const V=THREE.Vector3,PI=Math.PI,TAU=PI*2,R=Math.random,rr=(a,b)=>a+(b-a)*R();
// atlas 4x2: 0 névoa 1 respingo de tinta 2 pétala 3 traço 4 brilho 5 cinza 6 folha 7 estrela
function atlas(){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;const at=(i,f)=>{x.save();x.beginPath();x.rect(i%4*128,(i/4|0)*128,128,128);x.clip();x.translate(i%4*128+64,(i/4|0)*128+64);f();x.restore();};
  const soft=(X,Y,q,a)=>{const g=x.createRadialGradient(X,Y,0,X,Y,q);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.25,`rgba(255,255,255,${a*.56})`);g.addColorStop(.5,`rgba(255,255,255,${a*.22})`);g.addColorStop(.75,`rgba(255,255,255,${a*.055})`);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(X-q,Y-q,q*2,q*2);};x.fillStyle='#fff';
  const shard=(n,r0,r1,s0)=>{x.beginPath();for(let i=0;i<n*2;i++){const a=i/n*Math.PI+(r()-.5)*.35,k=i%2?r0*(.7+r()*.6):r1*(.55+r()*.45);x.lineTo(Math.cos(a)*k,Math.sin(a)*k);}x.closePath();x.fill();};
  at(0,()=>{for(let k=0;k<3;k++){x.globalAlpha=[.45,.7,1][k];const R=[54,44,32][k];x.beginPath();for(let i=0;i<=11;i++){const a=i/11*TAU,q=R*(.78+.22*r());x.lineTo(Math.cos(a)*q-6+k*4,Math.sin(a)*q*.86);}x.fill();}});
  at(1,()=>{shard(9,17,60);x.globalCompositeOperation='destination-out';x.lineWidth=2.5;x.strokeStyle='#fff';for(let i=0;i<7;i++){const a=r()*TAU;x.beginPath();x.moveTo(Math.cos(a)*22,Math.sin(a)*22);x.lineTo(Math.cos(a)*60,Math.sin(a)*60);x.stroke();}});
  at(2,()=>{x.beginPath();x.moveTo(0,50);x.bezierCurveTo(-46,18,-36,-38,-8,-48);x.lineTo(0,-36);x.lineTo(8,-48);x.bezierCurveTo(36,-38,46,18,0,50);x.fill();x.globalCompositeOperation='destination-out';x.globalAlpha=.25;x.fillRect(-1.5,-30,3,70);});
  at(3,()=>{const g=x.createLinearGradient(0,-60,0,60);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.8,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.beginPath();x.moveTo(0,-60);x.quadraticCurveTo(11,30,0,60);x.quadraticCurveTo(-11,30,0,-60);x.fill();});
  at(4,()=>{soft(0,0,60,.55);soft(0,0,22,1);});
  at(5,()=>{for(let i=0;i<3;i++){x.globalAlpha=1;x.beginPath();const X=(r()-.5)*40,Y=(r()-.5)*40,q=10+r()*18;for(let k=0;k<7;k++){const a=k/7*TAU,z=q*(.5+r()*.6);x.lineTo(X+Math.cos(a)*z,Y+Math.sin(a)*z);}x.fill();}});
  at(6,()=>{x.beginPath();x.moveTo(0,-56);x.bezierCurveTo(26,-20,22,24,0,56);x.bezierCurveTo(-22,24,-26,-20,0,-56);x.fill();});
  at(7,()=>{shard(7,11,60);});
  const t=new THREE.CanvasTexture(c);t.flipY=false;t.anisotropy=4;t.colorSpace=THREE.NoColorSpace;return t;}
const TM='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const BL={transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor};
export function createFX(G){
  const N={baixa:260,media:480,alta:760}[G.quality]||480,scene=G.scene,grp=new THREE.Group();grp.name='fx';scene.add(grp);
  // ---- partículas
  const q=new THREE.InstancedBufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));q.setIndex([0,1,2,0,2,3]);
  const dyn=n=>new THREE.InstancedBufferAttribute(new Float32Array(N*n),n).setUsage(THREE.DynamicDrawUsage),aP=dyn(4),aC=dyn(4),aT=dyn(4),aW=dyn(3);q.setAttribute('p',aP);q.setAttribute('c',aC);q.setAttribute('t',aT);q.setAttribute('w',aW);q.instanceCount=0;
  const pm=new THREE.ShaderMaterial({...BL,uniforms:{m:{value:atlas()}},vertexShader:`attribute vec4 p,c,t;attribute vec3 w;varying vec2 u;varying vec4 k;varying float ad;
void main(){vec4 v=viewMatrix*vec4(p.xyz,1.);vec2 o=position.xy;float s=sin(t.y),z=cos(t.y);if(t.z>0.){vec3 d=(viewMatrix*vec4(w,0.)).xyz;vec2 e=normalize(d.xy+vec2(1e-4));float l=1.+t.z*length(d.xy);v.xy+=(vec2(-e.y,e.x)*o.x*.9*-1.+e*o.y*l)*p.w;}else{o=vec2(o.x*z-o.y*s,o.x*s+o.y*z);if(t.z<0.)o.x*=.25+.75*abs(sin(t.y*1.7+p.w*40.));v.xy+=o*p.w;}
float f=floor(t.x+.5);u=(vec2(mod(f,4.),floor(f/4.))+(position.xy*.5+.5))*vec2(.25,.5);k=c;if(f<.5)k.a*=smoothstep(1.,3.2,-v.z)*.8;ad=t.w;gl_Position=projectionMatrix*v;}`,
    fragmentShader:'varying vec2 u;varying vec4 k;varying float ad;uniform sampler2D m;void main(){float a=texture2D(m,u).a*k.a;if(a<.004)discard;gl_FragColor=vec4(k.rgb*a,a*(1.-ad));'+TM+'}'});
  const pts=new THREE.Mesh(q,pm);pts.frustumCulled=false;pts.renderOrder=8;pts.visible=false;grp.add(pts);
  // estado em vetores planos
  const X=new Float32Array(N*3),W=new Float32Array(N*3),L=new Float32Array(N),ML=new Float32Array(N),S0=new Float32Array(N),S1=new Float32Array(N),C=new Float32Array(N*4),F=new Float32Array(N),RO=new Float32Array(N),RV=new Float32Array(N),ST=new Float32Array(N),AD=new Float32Array(N),GR=new Float32Array(N),DR=new Float32Array(N),FL=new Uint8Array(N);let n=0,alive=0;const col=new THREE.Color();
  const light=()=>{const f=scene.fog;return f?Math.min(1,.28+(f.color.r+f.color.g+f.color.b)*.42):1;};
  // f quadro, x..z, vx..vz, vida, s0->s1, cor, alfa, opções
  function put(f,x,y,z,vx,vy,vz,life,s0,s1,c,a,o){const i=n;n=(n+1)%N;X[i*3]=x;X[i*3+1]=y;X[i*3+2]=z;W[i*3]=vx;W[i*3+1]=vy;W[i*3+2]=vz;L[i]=ML[i]=life;S0[i]=s0;S1[i]=s1;col.set(c);const k=o?.k??1;C[i*4]=col.r*k;C[i*4+1]=col.g*k;C[i*4+2]=col.b*k;C[i*4+3]=a;F[i]=f;RO[i]=R()*TAU;RV[i]=o?.rv??0;ST[i]=o?.st??0;AD[i]=o?.ad??0;GR[i]=o?.g??0;DR[i]=o?.dr??1;FL[i]=o?.fl??0;alive=1;}
  const hAt=(x,z)=>G.world?.heightAt?G.world.heightAt(x,z):0;
  function parts(dt){if(!alive){pts.visible=false;return;}let k=0;const p=aP.array,c=aC.array,t=aT.array,w=aW.array;
    for(let i=0;i<N;i++){if(L[i]<=0)continue;L[i]-=dt;if(L[i]<=0)continue;const a=1-L[i]/ML[i],j=i*3,d=Math.exp(-DR[i]*dt);W[j]*=d;W[j+1]=W[j+1]*d-GR[i]*dt;W[j+2]*=d;if(FL[i]&1){W[j]+=Math.sin(L[i]*5+i)*dt*1.6;W[j+2]+=Math.cos(L[i]*4+i*2)*dt*1.6;}
      X[j]+=W[j]*dt;X[j+1]+=W[j+1]*dt;X[j+2]+=W[j+2]*dt;RO[i]+=RV[i]*dt;if(FL[i]&2){const h=hAt(X[j],X[j+2])+.02;if(X[j+1]<h){X[j+1]=h;W[j+1]*=-.35;W[j]*=.5;W[j+2]*=.5;RV[i]*=.3;}}
      const o=k*4;p[o]=X[j];p[o+1]=X[j+1];p[o+2]=X[j+2];p[o+3]=S0[i]+(S1[i]-S0[i])*(1-(1-a)*(1-a));c[o]=C[i*4];c[o+1]=C[i*4+1];c[o+2]=C[i*4+2];c[o+3]=C[i*4+3]*Math.min(1,a*12)*(1-a*a);t[o]=F[i];t[o+1]=RO[i];t[o+2]=ST[i];t[o+3]=AD[i];w[k*3]=W[j];w[k*3+1]=W[j+1];w[k*3+2]=W[j+2];k++;}
    alive=k;q.instanceCount=k;pts.visible=k>0;for(const a of[aP,aC,aT,aW]){a.clearUpdateRanges();a.addUpdateRange(0,k*a.itemSize);a.needsUpdate=true;}}
  // ---- arcos de pincel
  const arcG=(()=>{const g=new THREE.BufferGeometry(),p=[],u=[],ix=[],m=30;for(let i=0;i<=m;i++){const t=i/m,a=(t-.5)*2.7;for(let j=0;j<=4;j++){const s=j/4,w=.075*Math.pow(Math.sin(PI*t),.8),r=1-w*(1-s);p.push(Math.sin(a)*r,(s-.5)*.05,Math.cos(a)*r);u.push(t,s);if(i<m&&j<4){const b=i*5+j;ix.push(b,b+1,b+6,b,b+6,b+5);}}}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g;})();
  const slashes=[];const mkSlash=()=>{const m=new THREE.ShaderMaterial({...BL,uniforms:{t:{value:brushTex()},a:{value:0},c:{value:new THREE.Color()},f:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 u;uniform sampler2D t;uniform float a,f;uniform vec3 c;void main(){float x=f>0.?u.x:1.-u.x;float h=a*2.6+.35;float rev=step(x,h);float q=clamp((h-x)*.62,0.,1.);vec4 b=texture2D(t,vec2(q*.9+x*.13,u.y));
float in0=mix(.02,.80,smoothstep(.15,1.,q))+(b.g-.5)*.10;float body=rev*smoothstep(in0,in0+.04,u.y);float dry=mix(1.,b.r,smoothstep(.2,.75,q));float ink=smoothstep(.90,.925,u.y),hot=smoothstep(.55,.60,u.y)*(1.-ink);float al=body*dry*mix(.55,.82,max(ink,hot))*(1.-smoothstep(.7,1.,a));if(al<.01)discard;gl_FragColor=vec4(mix(c*mix(.45,1.,hot),vec3(.012,.014,.02),ink)*al,al);${TM}}`});
    const h=new THREE.Mesh(arcG,m);h.visible=false;h.frustumCulled=false;h.renderOrder=7;grp.add(h);const o={h,m,t:9,d:.3};slashes.push(o);return o;};
  // ---- discos no terreno (anéis e avisos): malha polar que copia o relevo
  const NA=40,NR=8,discs=[];const mkDisc=()=>{const g=new THREE.BufferGeometry(),n0=(NA+1)*(NR+1),p=new THREE.BufferAttribute(new Float32Array(n0*3),3).setUsage(THREE.DynamicDrawUsage),u=new THREE.BufferAttribute(new Float32Array(n0*2),2).setUsage(THREE.DynamicDrawUsage),ix=[];for(let i=0;i<NA;i++)for(let j=0;j<NR;j++){const b=i*(NR+1)+j;ix.push(b,b+1,b+NR+2,b,b+NR+2,b+NR+1);}g.setAttribute('position',p);g.setAttribute('uv',u);g.setIndex(ix);
    const m=new THREE.ShaderMaterial({...BL,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,uniforms:{t:{value:brushTex()},c:{value:new THREE.Color()},a:{value:0},k:{value:0},o:{value:1},z:{value:new THREE.Vector2(1,1)}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // k: 0 círculo 1 cone 2 linha 3 anel de choque ; u.x ao redor/lateral, u.y do centro à borda
      fragmentShader:`varying vec2 u;uniform sampler2D t;uniform vec3 c;uniform float a,k,o;uniform vec2 z;float n(vec2 p){return texture2D(t,p).a;}
void main(){float al,co;if(k>2.5){float br=n(vec2(fract(u.x*2.),.2+.6*u.y));float w=smoothstep(.55,.92,u.y)*(1.-smoothstep(.95,1.,u.y));al=w*(.35+.65*br)*(1.-a)*(1.-a);co=al;}
else{float ed=k>1.5?max(smoothstep(1.-.10/z.x,1.-.03/z.x,abs(u.x*2.-1.)),max(smoothstep(1.-.10/z.y,1.-.03/z.y,u.y),1.-smoothstep(.03/z.y,.10/z.y,u.y))):smoothstep(1.-.14/z.y,1.-.05/z.y,u.y)*(1.-smoothstep(1.-.02/z.y,1.,u.y)*.6);
if(k>.5&&k<1.5)ed=max(ed,max(smoothstep(.012,.004,u.x),smoothstep(.988,.996,u.x))*step(.08,u.y));float br=n(vec2(fract(u.x*3.+u.y*.3),.15+.7*fract(u.y*z.y*.35+u.x*.5)));float fill=step(u.y,a)*(.20+.22*br)*(.55+.45*u.y);float fr=smoothstep(.10,0.,abs(u.y-a))*.55*step(u.y,a+.02);float fl=smoothstep(.86,1.,a)*.5;
al=ed*(.55+.45*br)+fill+fr+.07+fl*(.4+.6*br);co=ed*.9+fr+fill*.7+fl;al*=smoothstep(0.,.10,a+.02);}
al*=o;co*=o;if(al<.004)discard;al=min(al,1.);gl_FragColor=vec4(c*(al*.55+co*.75),al*.55);${TM}}`});
    const h=new THREE.Mesh(g,m);h.visible=false;h.frustumCulled=false;h.renderOrder=4;grp.add(h);const o={h,m,p,u,t:0,d:1,on:false,kind:0,id:0};discs.push(o);return o;};
  function lay(o,kind,x,z,yaw,r,ang,w,y0){const p=o.p.array,u=o.u.array,s=Math.sin(yaw),c=Math.cos(yaw);let k=0;for(let i=0;i<=NA;i++)for(let j=0;j<=NR;j++){const a=i/NA,b=j/NR;let lx,lz;if(kind===2){lx=(a-.5)*w;lz=b*r;}else{const an=kind===1?(a-.5)*ang:a*TAU;const q=kind===3?.55+.45*b:b;lx=Math.sin(an)*q*r;lz=Math.cos(an)*q*r;}const wx=x+lx*c+lz*s,wz=z-lx*s+lz*c;p[k*3]=wx;p[k*3+1]=(y0??hAt(wx,wz))+.05;p[k*3+2]=wz;u[k*2]=a;u[k*2+1]=kind===3?.55+.45*b:b;k++;}o.p.needsUpdate=o.u.needsUpdate=true;}
  const free=(a,mk,max)=>a.find(o=>!o.on)||(a.length<max?mk():null);
  const motes=[];// dissoluções em curso
  const v=new V();
  let finT=0;G.bus?.on?.('combo',()=>{finT=.2;});
  const fx={
    update(dt){parts(dt);if(finT>0)finT-=dt;
      for(const o of slashes)if(o.on){o.t+=dt;const a=o.t/o.d;if(a>=1){o.on=false;o.h.visible=false;}else o.m.uniforms.a.value=a;}
      for(const o of discs)if(o.on){o.t+=dt;const U=o.m.uniforms;if(o.out>0){o.out-=dt;U.o.value=Math.max(0,o.out/.16);if(o.out<=0){o.on=false;o.h.visible=false;}continue;}const a=o.t/o.d;if(o.kind===3){if(a>=1){o.on=false;o.h.visible=false;continue;}const e=1-Math.pow(1-a,2.6);o.h.scale.set(e,1,e);o.h.position.set(o.x*(1-e),0,o.z*(1-e));U.a.value=a;}else{U.a.value=Math.min(1,a);if(a>=1&&!o.out)o.out=.16;}}
      for(let i=motes.length-1;i>=0;i--){const m=motes[i];m.t+=dt;const a=m.t/m.d;const rg=m.e.rig;if(!rg){motes.splice(i,1);continue;}const k=Math.min(1,Math.max(0,(a-.12)/.88));rg.setDissolve?.(k);m.acc+=dt*(a<.85?m.rate:0);const r=(m.e.radius||.4),lit=light();while(m.acc>1){m.acc--;const pp=rg.root.position;const an=R()*TAU,d=R()*r*2.4,y=pp.y+R()*.5*(m.e.height||1.8);if(R()<.62)put(5,pp.x+Math.cos(an)*d,y,pp.z+Math.sin(an)*d,rr(-.2,.5),rr(.5,1.5),rr(-.3,.3),rr(.9,1.9),.045,.02,0x15151a,.85,{fl:1,rv:rr(-3,3)});else if(R()<.5)put(4,pp.x+Math.cos(an)*d,y,pp.z+Math.sin(an)*d,rr(-.2,.4),rr(.6,1.8),rr(-.3,.3),rr(.6,1.3),.05,.0,0xff7a30,1,{fl:1,ad:1,k:2.4});else put(0,pp.x+Math.cos(an)*d,y,pp.z+Math.sin(an)*d,rr(-.1,.3),rr(.2,.6),0,rr(1.2,2.2),.35,1.0,0xa9b4bc,.16*lit,{rv:rr(-.4,.4),k:lit});}
        if(a>=1){motes.splice(i,1);}}},
    slash(p,yaw,o={}){const strong=o.strong??((o.scale||1)>=1.12||finT>0);if(!strong)return;for(const q of slashes)if(q.on&&q.t<.12&&Math.hypot(q.h.position.x-p.x,q.h.position.z-p.z)<1)return;const s=free(slashes,mkSlash,3);if(!s)return;const k=Math.min(1.35,o.scale||1)*1.75;s.on=true;s.t=0;s.d=o.dur||.13;s.h.visible=true;s.h.position.set(p.x,p.y,p.z);s.h.rotation.set(0,yaw,o.tilt||(s.sg=-(s.sg||1))*.32,'YXZ');s.h.scale.setScalar(k);const f=o.flip!=null?(o.flip?-1:1):(R()<.5?1:-1);s.m.uniforms.f.value=o.tilt?(o.tilt>0?1:-1):f;s.m.uniforms.c.value.set(o.color??0xffffff).multiplyScalar(1.05);s.m.uniforms.a.value=0;},
    hit(p,o={}){const k=o.kind||'blood';if(k==='spark'){fx.sparks(p,12);put(7,p.x,p.y,p.z,0,0,0,.11,.24,.80,0xffe6b0,1,{ad:.6,k:2.6});return;}const big=k==='heavy',m=big?2:1;
      put(1,p.x,p.y,p.z,0,0,0,big?.17:.13,big?.45:.26,big?1.05:.64,0x0a0c12,1,{rv:.4});put(7,p.x,p.y,p.z,0,0,0,big?.12:.09,big?.30:.16,big?.78:.46,0xfff0d4,1,{ad:0,k:2.2});
      for(let i=0;i<5*m;i++){const a=R()*TAU,s=rr(2.4,6.5);put(3,p.x,p.y,p.z,Math.cos(a)*s,rr(.2,3.6),Math.sin(a)*s,rr(.16,.32),rr(.05,.09),.02,R()<.5?0x0d0a10:0x9c2418,1,{st:.8,g:10,dr:2.2});}
      for(let i=0;i<6*m;i++){const a=R()*TAU,s=rr(.6,2.6);put(2,p.x,p.y,p.z,Math.cos(a)*s,rr(.8,2.6),Math.sin(a)*s,rr(.9,1.7),rr(.05,.09),.045,R()<.65?0x6a121a:0x17121a,.95,{st:-1,g:2.6,dr:2,rv:rr(-7,7),fl:3});}
      if(big)fx.ring(p,{r:1.6,color:0xe8dcc8});},
    sparks(p,m=10){for(let i=0;i<m;i++){const a=R()*TAU,s=rr(2,7.5);put(3,p.x,p.y,p.z,Math.cos(a)*s,rr(-.5,4.5),Math.sin(a)*s,rr(.18,.5),rr(.035,.06),.012,R()<.5?0xffd58a:0xff9a3c,1,{st:1.1,g:12,dr:1.4,ad:1,k:3.2,fl:2});}put(4,p.x,p.y,p.z,0,0,0,.10,.3,.12,0xffc870,.6,{ad:1,k:1.6});},
    dust(p,m=8){const l=light();for(let i=0;i<m;i++){const a=R()*TAU,s=rr(.3,1.9)*(m>14?1.7:1);put(0,p.x+Math.cos(a)*.15,hAt(p.x,p.z)+.08,p.z+Math.sin(a)*.15,Math.cos(a)*s,rr(.1,.7),Math.sin(a)*s,rr(.5,1.2),.14,rr(.38,.75),0xc4b38c,.50,{dr:3.2,rv:rr(-.8,.8),k:l});if(i%3===0)put(6,p.x,hAt(p.x,p.z)+.1,p.z,Math.cos(a)*s*1.4,rr(.8,2.2),Math.sin(a)*s*1.4,rr(.7,1.3),.05,.045,R()<.5?0x4c5a2c:0x6d5a30,.9,{st:-1,g:4,dr:1.6,rv:rr(-6,6),fl:3,k:l});}},
    ring(p,o={}){const d=free(discs,mkDisc,14);if(!d)return;const r=o.r||3;d.on=true;d.kind=3;d.t=0;d.d=o.dur||Math.min(.75,.32+r*.045);d.out=0;d.x=p.x;d.z=p.z;const gy=hAt(p.x,p.z);lay(d,3,p.x,p.z,0,r,0,0,p.y-gy>.6?p.y:undefined);const U=d.m.uniforms;U.k.value=3;U.o.value=1;U.a.value=0;U.z.value.set(1,r);U.c.value.set(o.color??0xffffff).multiplyScalar(1.5);d.h.visible=true;d.h.scale.set(.01,1,.01);d.h.position.set(p.x,0,p.z);},
    telegraph(o){const d=free(discs,mkDisc,14);if(!d)return{cancel(){}};const kind=o.shape==='cone'?1:o.shape==='line'?2:0,id=++d.id;d.on=true;d.kind=kind;d.t=0;d.d=Math.max(.05,o.dur||.8);d.out=0;const r=o.r||2,w=o.width||1.2;lay(d,kind,o.x,o.z,o.yaw||0,r,o.angle||1.2,w);const U=d.m.uniforms;U.k.value=kind;U.o.value=1;U.a.value=0;U.z.value.set(kind===2?w*.5:1,r);U.c.value.set(o.color??0xff5a2a).multiplyScalar(1.25);d.h.scale.set(1,1,1);d.h.position.set(0,0,0);d.h.visible=true;return{cancel(){if(d.id===id&&d.on&&!d.out)d.out=.16;}};},
    dissolve(e,o={}){if(!e||!e.rig)return;if(motes.some(m=>m.e===e))return;const S=e.rig.scale||1;motes.push({e,t:0,d:o.dur||1.25*Math.sqrt(S),acc:0,rate:(G.quality==='baixa'?22:44)*S});},
    pickup(p,c=0x9fe8ff){for(let i=0;i<10;i++){const a=i/10*TAU;put(4,p.x+Math.cos(a)*.35,p.y+.1,p.z+Math.sin(a)*.35,-Math.sin(a)*1.1,rr(1.2,2.6),Math.cos(a)*1.1,rr(.5,.95),.055,.0,c,1,{ad:1,k:2,dr:1.6});}put(7,p.x,p.y+.3,p.z,0,.6,0,.3,.15,.6,c,.9,{ad:1,k:1.6});},
    burst(p,c=0xffffff,m=12){for(let i=0;i<m;i++){const a=R()*TAU,e=rr(-.4,1),s=rr(1,4.2);const w=Math.sqrt(Math.max(0,1-e*e));put(i%3?4:3,p.x,p.y,p.z,Math.cos(a)*w*s,e*s+.8,Math.sin(a)*w*s,rr(.35,.95),i%3?.05:.03,0,c,1,{ad:1,k:2.2,dr:2.4,g:.5,st:i%3?0:.4,fl:1});}if(m>6)put(4,p.x,p.y,p.z,0,0,0,.22,.25,.85,c,.55,{ad:1,k:1.4});},
    debris(p,m=14,c=0x7a5434){const l=light();for(let i=0;i<m;i++){const a=R()*TAU,s=rr(1.2,5);put(5,p.x+rr(-.2,.2),p.y+rr(0,.5),p.z+rr(-.2,.2),Math.cos(a)*s,rr(1.6,5),Math.sin(a)*s,rr(.7,1.5),rr(.05,.13),rr(.05,.10),R()<.3?0x2a1c14:c,1,{g:11,dr:1,rv:rr(-9,9),fl:2,k:l});}fx.dust(p,8);},
    step(p,k=1){const l=light();for(let i=0;i<2;i++)put(0,p.x+rr(-.08,.08),hAt(p.x,p.z)+.05,p.z+rr(-.08,.08),rr(-.4,.4)*k,rr(.15,.5)*k,rr(-.4,.4)*k,rr(.3,.55),.06,.26*k,0xc4b38c,.38,{dr:3,rv:rr(-1,1),k:l});},
    petals(p,m=8,c=0xd98a94){for(let i=0;i<m;i++)put(2,p.x+rr(-1,1),p.y+rr(0,1.5),p.z+rr(-1,1),rr(-.5,.8),rr(-.4,.3),rr(-.5,.5),rr(1.8,3.4),.05,.045,c,.9,{st:-1,g:.35,dr:.8,rv:rr(-3,3),fl:3,k:light()});},
    clear(){L.fill(0);alive=0;q.instanceCount=0;pts.visible=false;for(const o of slashes){o.on=false;o.h.visible=false;}for(const o of discs){o.on=false;o.h.visible=false;o.id++;}motes.length=0;}
  };
  // compila tudo já no primeiro quadro de cada cena (sob a tela de carregamento): nenhum efeito estreia no meio da luta
  const warmG=new THREE.BufferGeometry();warmG.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(9),3));warmG.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(6),2));warmG.setAttribute('alp',new THREE.Float32BufferAttribute(new Float32Array(3),1));
  const tm=trailMaterial();let ww=null;const warm=()=>{if(ww===G.world||!G.world)return;ww=G.world;if(!slashes.length)mkSlash();if(!discs.length)mkDisc();for(const m of[slashes[0].m,discs[0].m,tm,pm]){const w=new THREE.Mesh(warmG,m);w.frustumCulled=false;w.onAfterRender=()=>queueMicrotask(()=>grp.remove(w));grp.add(w);}};
  const up=fx.update;fx.update=dt=>{up(dt);warm();};
  return fx;
}
