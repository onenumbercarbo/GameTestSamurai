// Texturas de pincelada (canvas) e materiais compartilhados do mundo: planos de cor, borda de luz pincelada, sombras de recorte.
import * as THREE from 'three';
import './style.js';
import {foliageInto,groundData} from './world_assets.js';
import {makeRng,clamp,lerp,smooth} from './util.js';
const S=256,SB=512;
// Uniformes globais do mundo (mesmos objetos em todos os materiais).
export const U={uT:{value:0},uWind:{value:new THREE.Vector3(.8,.6,1)},uMist:{value:new THREE.Vector4(0,0,0,0)},uPl:{value:new THREE.Vector3(0,-99,0)},uIso:{value:0},
  uSky:{value:new THREE.Color()},uRim:{value:new THREE.Color()},uWet:{value:0},uH:{value:null},uC:{value:null},uD:{value:null},uL:{value:null},uFire:{value:0},tSolid:{value:null},tFlora:{value:null},tGA:{value:null},tGN:{value:null},tNz:{value:null}};

// Névoa com espalhamento da luz do sol (vale também para personagens) e neblina baixa nos materiais do mundo.
if(!THREE.ShaderChunk.__kuro){
  THREE.ShaderChunk.__kuro=1;
// névoa pela distância real (não pela profundidade): nas bordas da tela ela já cobre o que vai ser cortado
THREE.ShaderChunk.fog_vertex='#ifdef USE_FOG\n\tvFogDepth=length(mvPosition.xyz);\n#endif';
  THREE.ShaderChunk.fog_fragment=`
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor=1.0-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
  #else
    float fogFactor=pow(smoothstep(fogNear,fogFar,vFogDepth),.8)*.86+.14*smoothstep(fogFar*.86,fogFar*1.12,vFogDepth);
  #endif
  vec3 fogC=fogColor;
  #if (defined(STANDARD)||defined(LAMBERT)||defined(PHONG)||defined(TOON))
  #if NUM_DIR_LIGHTS > 0
    float fogS=max(0.,dot(normalize(-vViewPosition),directionalLights[0].direction));
    fogC+=directionalLights[0].color*(.022*pow(fogS,3.)+.05*pow(fogS,14.));
  #endif
  #endif
  #ifdef KMIST
    { // bancos de névoa rasteira que andam devagar (uMist: nível, força, queda com a altura, tempo)
      float t=uMist.w;float bk=sin(vWP.x*.071+t*.11+sin(vWP.z*.043-t*.07)*2.1)*sin(vWP.z*.063-t*.09+sin(vWP.x*.037)*1.7)+.45*sin((vWP.x-vWP.z)*.163+t*.21);
      float mk=uMist.y*exp(-max(0.,vWP.y-uMist.x)*uMist.z)*smoothstep(fogNear*.55,fogNear*1.45,vFogDepth)*clamp(.45+.75*bk,0.,1.);
      fogFactor=clamp(fogFactor+bk*.11*smoothstep(fogNear,fogFar,vFogDepth)*(1.-smoothstep(fogFar*.86,fogFar*1.12,vFogDepth)),0.,1.);
      fogFactor=fogFactor+(1.-fogFactor)*mk;}
  #endif
  gl_FragColor.rgb=mix(clamp(gl_FragColor.rgb,vec3(0.),vec3(40.)),fogC,fogFactor);
#endif`;
}


// Sombras: borda macia e sem degrau. Raio > 1 (media/alta): 9 amostras com pesos de B-spline quadrática (penumbra de ~3 texels); senão 4 amostras.
// Luz 0 = sol com mapa dos objetos parados; luz 1 = só o mapa dos lutadores, somada à luz 0.
if(!THREE.ShaderChunk.__kuroSh){
  THREE.ShaderChunk.__kuroSh=1;let c=THREE.ShaderChunk.shadowmap_pars_fragment;const a=c.indexOf('#if defined( SHADOWMAP_TYPE_PCF )',c.indexOf('float getShadow(')),b=c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',a);
  if(a>0&&b>a)c=c.slice(0,a)+`#if defined( SHADOWMAP_TYPE_PCF )
    vec2 kp=shadowCoord.xy*shadowMapSize,kd=1./shadowMapSize;
    #ifdef KURO_RAMP
    kp+=vec2(kBrush,-kBrush)*.35;
    #endif
    if(shadowRadius>1.&&(shadowRadius>1.4||kShD<11.)){
      vec2 kc=(floor(kp)+.5)*kd,f=fract(kp)-.5;
      vec3 wx=vec3(.5*(.5-f.x)*(.5-f.x),.75-f.x*f.x,.5*(.5+f.x)*(.5+f.x)),wy=vec3(.5*(.5-f.y)*(.5-f.y),.75-f.y*f.y,.5*(.5+f.y)*(.5+f.y));
      #define KT(i,j) texture2DCompare(shadowMap,kc+vec2(i,j)*kd,shadowCoord.z)
      shadow=dot(wx,vec3(KT(-1.,-1.),KT(0.,-1.),KT(1.,-1.)))*wy.x+dot(wx,vec3(KT(-1.,0.),KT(0.,0.),KT(1.,0.)))*wy.y+dot(wx,vec3(KT(-1.,1.),KT(0.,1.),KT(1.,1.)))*wy.z;
      #undef KT
    }else{
      vec2 q=kp-.5,f=fract(q);q=(floor(q)+.5)*kd;
      shadow=mix(mix(texture2DCompare(shadowMap,q,shadowCoord.z),texture2DCompare(shadowMap,q+vec2(kd.x,0.),shadowCoord.z),f.x),mix(texture2DCompare(shadowMap,q+vec2(0.,kd.y),shadowCoord.z),texture2DCompare(shadowMap,q+kd,shadowCoord.z),f.x),f.y);
    }
    shadow=smoothstep(.04,.96,shadow);
  `+c.slice(b);
  THREE.ShaderChunk.shadowmap_pars_fragment=c.replace('float getShadow(','float kShD=0.;// distância à câmera: a penumbra de 9 amostras só perto\n\tfloat getShadow(');
  c=THREE.ShaderChunk.lights_fragment_begin;const i=c.indexOf('DirectionalLight directionalLight;'),e=c.indexOf('#pragma unroll_loop_end',i)+'#pragma unroll_loop_end'.length;
  if(i>0&&e>i)c=c.slice(0,i)+`DirectionalLight directionalLight=directionalLights[0];getDirectionalLightInfo(directionalLight,directLight);
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if(receiveShadow){kShD=length(vViewPosition);DirectionalLightShadow kq=directionalLightShadows[0];float ks=getShadow(directionalShadowMap[0],kq.shadowMapSize,kq.shadowIntensity,kq.shadowBias,kq.shadowRadius,vDirectionalShadowCoord[0]);
    #if NUM_DIR_LIGHT_SHADOWS > 1
      kq=directionalLightShadows[1];ks=min(ks,getShadow(directionalShadowMap[1],kq.shadowMapSize,kq.shadowIntensity,kq.shadowBias,kq.shadowRadius,vDirectionalShadowCoord[1]));
    #endif
    directLight.color*=ks;}
  #endif
  RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  `+c.slice(e);
  THREE.ShaderChunk.lights_fragment_begin=c;
}

function tileNoise(rng){
  const g=new Float32Array(4096);for(let i=0;i<4096;i++)g[i]=rng.next();
  const at=(x,y,p,k)=>g[((((y%p)+p)%p)*67+((x%p)+p)%p*13+k*997)&4095];
  const n=(x,y,p,k=0)=>{const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);const q=at(a,b,p,k),r=at(a+1,b,p,k),s=at(a,b+1,p,k),t=at(a+1,b+1,p,k);return q+(r-q)*u+(s-q)*v+(q-r-s+t)*u*v;};
  n.fbm=(u,v,p,o=4,k=0)=>{let s=0,a=.5,w=0;for(let i=0;i<o;i++){s+=a*n(u*p,v*p,p,k+i);w+=a;a*=.5;p*=2;}return s/w;};
  n.cell=(u,v,p,k)=>{const x=u*p,y=v*p,a=Math.floor(x),b=Math.floor(y);let d1=9,d2=9,id=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const cx=a+i+at(a+i,b+j,p,k)*.9,cy=b+j+at(a+i,b+j,p,k+3)*.9,d=(cx-x)**2+(cy-y)**2;if(d<d1){d2=d1;d1=d;id=at(a+i,b+j,p,k+5);}else if(d<d2)d2=d;}return[Math.sqrt(d1),Math.sqrt(d2),id];};
  return n;
}
let cache=null;
export function getTextures(renderer){
  if(cache)return cache;
  const rng=makeRng(77),n=tileNoise(rng);
  const gd=groundData(renderer.capabilities.isWebGL2&&matchMedia('(pointer:coarse)').matches);U.tGA.value=arr(gd.a,gd.S,4,renderer);U.tGN.value=arr(gd.n,gd.S,4,renderer);
  cache={solid:arr(paintSolid(rng),SB,9,renderer),flora:arr(floraData(rng),S,13,renderer),noise:noiseTex(n)};U.tSolid.value=cache.solid;U.tFlora.value=cache.flora;U.tNz.value=cache.noise;return cache;
}
function arr(D,s,N,r){const t=new THREE.DataArrayTexture(D,s,s,N);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,r?.capabilities.getMaxAnisotropy()||1);t.needsUpdate=true;return t;}
// Pincel chato: feixe de cerdas com carga de tinta que falha no fim. Repete nas bordas do ladrilho.
function brush(x,R,cx,cy,len,w,a,rgb,al,cur=0){
  const n=Math.max(4,Math.round(w/3.2)),dx=Math.cos(a),dy=Math.sin(a),B=[];for(let i=0;i<n;i++){const e=1-Math.abs(i/(n-1)*2-1);B.push([(i/(n-1)-.5)*w,R(-.09,.05)*len,R(-.26,.04)*len,R(.55,1)*(.45+.55*Math.sqrt(e+.15)),R(-10,10)]);}
  const m=len/2+w;for(const ox of[-SB,0,SB])for(const oy of[-SB,0,SB]){const X=cx+ox,Y=cy+oy;if(X<-m||Y<-m||X>SB+m||Y>SB+m)continue;x.lineWidth=w/n*1.7;x.lineCap='butt';
    for(const[o,s0,s1,k,t]of B){x.strokeStyle=`rgba(${rgb.map(v=>clamp(v*255+t,0,255)|0)},${al*k})`;const p=q=>[X+dx*q-dy*(o+cur*Math.pow(q/len,2)*len),Y+dy*q+dx*(o+cur*Math.pow(q/len,2)*len)];x.beginPath();x.moveTo(...p(-len/2+s0));x.quadraticCurveTo(...p(0),...p(len/2+s1));x.stroke();}}}
function poly(x,P,rgb,al){for(const ox of[-SB,0,SB])for(const oy of[-SB,0,SB]){x.fillStyle=`rgba(${rgb.map(v=>clamp(v)*255|0)},${al})`;x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0]+ox,p[1]+oy):x.moveTo(p[0]+ox,p[1]+oy));x.closePath();x.fill();}}
function leafShape(x,d,l,w,rgb,al,both){for(const ox of[-SB,0,SB])for(const oy of[-SB,0,SB]){const q=(a,b)=>{const p=d(a,b);return[p[0]+ox,p[1]+oy];};x.fillStyle=`rgba(${rgb.map(v=>clamp(v)*255|0)},${al})`;x.beginPath();x.moveTo(...q(-l,0));x.bezierCurveTo(...q(-l*.6,w*1.3),...q(l*.3,w*1.1),...q(l,0));if(both)x.bezierCurveTo(...q(l*.3,-w*1.1),...q(-l*.6,-w*1.3),...q(-l,0));else x.lineTo(...q(-l,0));x.fill();}}
// camadas: 0 relva, 1 terra, 2 folhas no chão, 3 rocha, 4 madeira, 5 pedra/reboco, 6 tecido/palha, 7 lajes, 8 telha. RGB em torno de .5; alfa = carga do pincel (borda da luz)
function paintSolid(rng){
  const N=9,out=new Uint8Array(SB*SB*4*N),c=document.createElement('canvas');c.width=c.height=SB;const x=c.getContext('2d',{willReadFrequently:true}),R=rng.range,V=(b,sp,w=0)=>{const v=b+R(-sp,sp),t=R(-w,w);return[v*(1+t),v,v*(1-t)];};
  const many=(n,l0,l1,w0,w1,a0,a1,sp,al,warm=.05,cur=.2)=>{for(let i=0;i<n;i++)brush(x,R,R(0,SB),R(0,SB),R(l0,l1),R(w0,w1),R(a0,a1),V(.5,sp*lerp(1,.62,i/n),warm),al,R(-cur,cur));};
  for(let L=0;L<N;L++){x.fillStyle='#808080';x.fillRect(0,0,SB,SB);
    if(L===0){many(46,220,420,60,110,-.5,.5,.085,.5,.1);many(60,90,220,22,46,-.9,.9,.1,.42,.12);}
    if(L===1){many(40,260,460,60,120,-.25,.25,.075,.5,.05);many(46,90,240,16,40,-.35,.35,.1,.4,.05);for(let i=0;i<9;i++){const X=R(0,SB),Y=R(0,SB),q=R(7,15),a=R(0,6);const d=(u,v)=>[X+Math.cos(a)*u-Math.sin(a)*v*.7,Y+Math.sin(a)*u*.7+Math.cos(a)*v];leafShape(x,d,q,q*.55,[.42,.41,.4],.75,1);leafShape(x,d,q*.7,q*.3,[.6,.59,.57],.8,1);}}
    if(L===2){many(40,200,380,50,100,-.5,.5,.08,.5,.06);for(let i=0;i<74;i++){const X=R(0,SB),Y=R(0,SB),l=R(15,30),a=R(0,6.28),w=l*R(.3,.45),d=(p,q)=>[X+Math.cos(a)*p-Math.sin(a)*q,Y+Math.sin(a)*p+Math.cos(a)*q],red=rng.chance(.5),k=R(.75,1.1);leafShape(x,d,l*.85,w,red?[.68*k,.34*k,.22*k]:[.6*k,.5*k,.31*k],.85,1);leafShape(x,d,l*.85,w,red?[.5*k,.22*k,.15*k]:[.45*k,.37*k,.24*k],.6,0);}}
    if(L===3){many(26,240,420,90,170,.85,1.15,.15,.62,.05,.05);many(20,160,320,60,110,-.5,-.2,.16,.55,.06,.05);many(26,60,200,10,26,.8,1.25,.2,.5,.05,.05);for(let i=0;i<7;i++){const X=R(0,SB),Y=R(0,SB);brush(x,R,X,Y,R(120,260),R(5,9),R(.8,1.2),[.25,.25,.27],.7,R(-.1,.1));}}
    if(L===4){// madeira: tábuas com veios finos que contornam os nós, frestas e rachas
      many(26,300,560,34,70,1.54,1.6,.09,.5,.04,.02);
      const knots=[];for(let k=0;k<5;k++)knots.push([R(0,SB),R(0,SB),R(9,18)]);
      x.lineCap='round';for(let i=0;i<70;i++){const X=(i+R(-.4,.4))*SB/70,ph=R(0,6.28),am=R(1,5),dark=rng.chance(.68),v=dark?R(52,92):R(160,196);x.strokeStyle=`rgba(${v+8|0},${v|0},${v-8|0},${R(.18,.5)})`;x.lineWidth=R(2,dark?5:3.6);
        for(const ox of[-SB,0,SB]){x.beginPath();for(let y=0;y<=SB;y+=8){let px=X+Math.sin(y/SB*6.283*2+ph)*am+ox;for(const[kx,ky,kr]of knots){const dy=(y-ky)/(kr*2.6),dx=px-kx;if(Math.abs(dx)<kr*2.4)px+=Math.sign(dx||1)*kr*Math.exp(-dy*dy)*Math.max(0,1-Math.abs(dx)/(kr*2.4));}y?x.lineTo(px,y):x.moveTo(px,y);}x.stroke();}}
      for(const[kx,ky,kr]of knots){x.fillStyle='rgba(52,40,30,.85)';x.beginPath();x.ellipse(kx,ky,kr*.45,kr,0,0,6.29);x.fill();x.strokeStyle='rgba(60,48,36,.6)';x.lineWidth=2;x.beginPath();x.ellipse(kx,ky,kr*.75,kr*1.6,0,0,6.29);x.stroke();}
      for(let i=0;i<4;i++){x.fillStyle='rgb(44,38,32)';x.fillRect(i*SB/4+R(-4,4),0,R(3,6),SB);x.fillStyle='rgba(190,180,164,.55)';x.fillRect(i*SB/4+7,0,3,SB);}
      for(let i=0;i<9;i++)brush(x,R,R(0,SB),R(0,SB),R(50,150),R(3,5),R(1.5,1.64),[.17,.15,.13],.85,R(-.06,.06));}
    if(L===5){// reboco e pedra: manchas de umidade, escorridos, lascas e grão
      many(42,200,420,70,130,-.5,.9,.07,.5,.04);many(26,70,200,18,44,-.8,.8,.09,.42,.04);
      for(let i=0;i<24;i++){const X=R(0,SB),Y=R(0,SB),q=R(18,64),wet=rng.chance(.6);for(const ox of[-SB,0,SB])for(const oy of[-SB,0,SB]){const gr=x.createRadialGradient(X+ox,Y+oy,q*.3,X+ox,Y+oy,q);gr.addColorStop(0,wet?'rgba(84,80,66,.3)':'rgba(184,180,170,.26)');gr.addColorStop(1,'rgba(128,128,128,0)');x.fillStyle=gr;x.beginPath();x.arc(X+ox,Y+oy,q,0,6.29);x.fill();}}
      for(let i=0;i<22;i++)brush(x,R,R(0,SB),R(0,SB),R(80,220),R(5,14),1.57+R(-.06,.06),[.33,.31,.27],.35,0);
      for(let i=0;i<1700;i++){const v=rng.chance(.5)?70:190;x.fillStyle=`rgba(${v},${v},${v},${R(.2,.55)})`;x.beginPath();x.arc(R(0,SB),R(0,SB),R(.8,2.4),0,6.29);x.fill();}
      for(let i=0;i<7;i++){let X=R(0,SB),Y=R(0,SB);x.strokeStyle='rgba(58,52,46,.65)';x.lineWidth=1.6;x.beginPath();x.moveTo(X,Y);for(let k=0;k<7;k++){X+=R(-14,14);Y+=R(8,24);x.lineTo(X,Y);}x.stroke();}}
    if(L===6){many(30,300,560,60,120,1.45,1.69,.055,.55,.03,.05);many(16,200,420,12,30,1.45,1.7,.12,.45,.03,.05);}
    if(L===7){x.fillStyle='#4a4b46';x.fillRect(0,0,SB,SB);for(let r=0;r<4;r++)for(let q=0;q<3;q++){const w=SB/3,h=SB/4,ox=(r%2)*w*.5,X=q*w+ox,Y=r*h,j=()=>R(-7,7),P=[[X+7+j(),Y+7+j()*.6],[X+w*.5,Y+6+j()*.6],[X+w-7+j(),Y+7+j()*.6],[X+w-7+j(),Y+h-7+j()*.6],[X+w*.45,Y+h-6+j()*.6],[X+7+j(),Y+h-7+j()*.6]],b=R(.44,.58);poly(x,P,[b*1.01,b,b*.98],1);x.save();x.beginPath();for(const oX of[0,-SB])P.forEach((p,i)=>i?x.lineTo(p[0]+oX,p[1]):x.moveTo(p[0]+oX,p[1]));x.clip();for(let i=0;i<9;i++)brush(x,R,X+R(0,w)-(X+w>SB&&rng.chance(.5)?SB:0),Y+R(0,h),R(90,170),R(18,42),R(-.3,.3),V(b,.07,.04),.5,0);x.restore();poly(x,[P[0],P[1],P[2],[P[2][0]-5,P[2][1]+8],[P[0][0]+6,P[0][1]+8]],[b*1.25,b*1.24,b*1.18],.5);}}
    if(L===8){for(let r=0;r<4;r++){const h=SB/4,Y=r*h;for(let q=0;q<4;q++){const b=R(.42,.6);x.fillStyle=`rgb(${b*250|0},${b*255|0},${b*262|0})`;x.fillRect(q*SB/4,Y,SB/4+1,h+1);}}many(26,90,230,18,44,1.45,1.7,.1,.45,.04,.03);for(let r=0;r<4;r++){const Y=r*SB/4;for(let i=0;i<5;i++)brush(x,R,i*SB/5+R(0,30),Y+9,190,20,R(-.03,.03),[.2,.21,.24],.72,0);for(let i=0;i<4;i++)brush(x,R,i*SB/4+R(0,40),Y+SB/4-9,170,10,R(-.03,.03),[.68,.69,.7],.45,0);}}
    const d=x.getImageData(0,0,SB,SB).data,o=L*SB*SB*4;let m=0;for(let i=0;i<d.length;i+=64)m+=d[i+1];m/=d.length/64;for(let i=0;i<d.length;i+=4){out[o+i]=d[i];out[o+i+1]=d[i+1];out[o+i+2]=d[i+2];const v=128+(d[i+1]-m)*2.6;out[o+i+3]=v<0?0:v>255?255:v;}}
  return out;}
function noiseTex(n){const D=new Uint8Array(S*S*4);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4,u=x/S,v=y/S;D[i]=n.fbm(u,v,4,5,1)*255;D[i+1]=n.fbm(u,v,8,4,21)*255;D[i+2]=n.fbm(u,v,16,3,33)*255;const c=n.cell(u,v,8,9);D[i+3]=clamp(1-c[0])*255;}
  const t=new THREE.DataTexture(D,S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}

// camadas de folhagem (massas pintadas): 0 casca, 1 agulhas, 2 bordo, 3 samambaia, 4 capim florido, 5 cipó, 6 livre, 7 arbusto, 8 miolo
function floraData(rng){
  const N=13,out=new Uint8Array(S*S*4*N),c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d',{willReadFrequently:true}),R=rng.range,g=(v,t=0)=>{v=clamp(v);return `rgb(${clamp(v*(1+t))*255|0},${v*255|0},${clamp(v*(.92-t*.6))*255|0})`;};
  // folha angulosa em dois planos
  const leaf=(cx,cy,a,l,w,v,t=0)=>{x.save();x.translate(cx,cy);x.rotate(a);x.fillStyle=g(v,t);x.beginPath();x.moveTo(0,0);x.lineTo(w,-l*.42);x.lineTo(0,-l);x.lineTo(-w,-l*.5);x.closePath();x.fill();x.fillStyle=g(v*.74,t);x.beginPath();x.moveTo(0,0);x.lineTo(w,-l*.42);x.lineTo(0,-l);x.closePath();x.fill();x.restore();};
  const dab=(cx,cy,a,l,w,v,t=0)=>{x.save();x.translate(cx,cy);x.rotate(a);const n=Math.max(3,Math.round(w/3));for(let i=0;i<n;i++){const o=(i/(n-1)-.5)*w,e=1-Math.abs(i/(n-1)*2-1);x.strokeStyle=g(v*R(.93,1.07),t);x.lineWidth=w/n*1.8;x.beginPath();x.moveTo(o,R(0,.12)*l);x.lineTo(o*.55,-l*(.6+.4*e)*R(.86,1));x.stroke();}x.restore();};
  for(let L=0;L<N;L++){x.clearRect(0,0,S,S);x.lineCap='butt';x.lineJoin='miter';
    if(L===0){x.fillStyle=g(.42);x.fillRect(0,0,S,S);for(let i=0;i<60;i++){const X=R(0,S),l=R(60,200),v=lerp(.3,.68,rng.next());for(const o of[-S,0,S])dab(X+o,R(0,S+90),R(-.09,.09),l,R(10,26),v,R(-.03,.06));}for(let i=0;i<14;i++){const X=R(0,S);dab(X,R(40,S+60),R(-.12,.12),R(50,120),4,.16);}}
    if(L===1)for(let q=0;q<3;q++)for(let i=0;i<[46,42,30][q];i++){const a=R(0,6.28),d=Math.sqrt(rng.next())*[92,80,66][q],cx=128+Math.cos(a)*d,cy=138+Math.sin(a)*d*.74-q*9;dab(cx,cy,Math.atan2(cx-128,(150-cy)*.9+22)+R(-.5,.5),R(30,50),R(9,16),[.4,.66,.95][q]*R(.92,1.05),R(-.03,.07));}
    if(L===2)for(let q=0;q<3;q++)for(let i=0;i<[30,26,18][q];i++){const a=R(0,6.28),d=Math.sqrt(rng.next())*[96,84,66][q],cx=128+Math.cos(a)*d,cy=132+Math.sin(a)*d*.85-q*8,b=R(0,6.28);for(const[o,m]of[[0,1],[.75,.78],[-.75,.78]])leaf(cx,cy,b+o,R(24,34)*m,9*m,[.42,.68,.96][q]*R(.92,1.05),R(-.04,.04));}
    if(L===3){for(let i=0;i<13;i++){const t=i/13,y=244-t*224,l=(Math.sin(Math.PI*Math.min(1,t*.8+.2))*98+8)*(1-t*.25);for(const s of[-1,1])leaf(128,y,s*(1.3-t*.55),l,12*(1-t*.5),.62+.35*t,.02);}x.fillStyle=g(.5);x.fillRect(125,10,6,246);}
    if(L===4)for(let i=0;i<13;i++){const a=R(-.42,.42),l=R(120,205),X=128+R(-70,70);x.fillStyle=g(.6+.3*(i/13));const ex=X+Math.sin(a)*l,ey=256-Math.cos(a)*l;x.beginPath();x.moveTo(X-6,257);x.lineTo(ex,ey);x.lineTo(X+6,257);x.fill();if(i>4){x.fillStyle=i%3?'#f4ead0':'#e8b04a';for(let k=0;k<4;k++){const b=k*1.57+a;x.beginPath();x.moveTo(ex,ey);x.lineTo(ex+Math.cos(b-.5)*15,ey+Math.sin(b-.5)*15);x.lineTo(ex+Math.cos(b+.5)*15,ey+Math.sin(b+.5)*15);x.fill();}}}
    if(L===5)for(let i=0;i<5;i++){const X=R(34,222),len=R(130,250);for(let y=0;y<len;y+=15)leaf(X+Math.sin(y*.04+i)*10+R(-7,7),y,Math.PI+R(-.9,.9),R(22,34)*(1-y/len*.35),9,R(.5,.98),R(-.02,.05));}
    if(L===7)for(let q=0;q<3;q++)for(let i=0;i<[40,32,20][q];i++){const a=R(0,6.28),d=Math.sqrt(rng.next())*[98,84,64][q],cx=128+Math.cos(a)*d,cy=134+Math.sin(a)*d*.85-q*8;leaf(cx,cy,Math.atan2(cx-128,150-cy)+R(-.6,.6),R(28,42),R(9,13),[.4,.66,.95][q]*R(.92,1.05),R(-.02,.05));}
    if(L===6){ // pinheiro distante inteiro, em três valores
      x.fillStyle=g(.2);const T=t=>128+Math.sin(t*4.4+.6)*20*(1.1-t*.4);x.beginPath();x.moveTo(118,256);for(let t=0;t<=1;t+=.1)x.lineTo(T(t)-9*(1-t),256-t*215);for(let t=1;t>=0;t-=.1)x.lineTo(T(t)+9*(1-t),256-t*215);x.lineTo(140,256);x.fill();
      const P=[];for(let i=0;i<9;i++){const t=.36+.6*i/8,s=i%2?1:-1;P.push([T(t)+s*(56*(1-t*.85))*R(.7,1.1)*(i>7?.1:1),256-t*225-4,lerp(58,30,(t-.36)/.6)*R(.9,1.15)]);}
      for(const[px,py,w]of P){x.strokeStyle=g(.2);x.lineWidth=4;x.beginPath();x.moveTo(T(.4),py+22);x.lineTo(px,py+6);x.stroke();}
      for(let q=0;q<3;q++)for(const[px,py,w]of P)for(let i=0;i<[26,20,13][q];i++){const a=R(-1,1);dab(px+a*w*[1,.86,.62][q],py+R(-.2,.3)*w*.5-q*6+Math.abs(a)*5,a*1.15+R(-.3,.3),R(15,25),R(6,11),[.36,.6,.9][q]*R(.92,1.06),R(-.03,.06));}}
    if(L>=9){// árvores distantes: 9 pinheiro ao vento, 10 cedro alto, 11 folhosa aberta, 12 bordo largo
      const trunk=(pts,w)=>{x.strokeStyle=g(.2);x.lineWidth=w;x.beginPath();pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.stroke();};
      const clump=(px,py,rx,ry,n,flat)=>{for(let q=0;q<3;q++)for(let i=0;i<n*[1,.75,.5][q];i++){const a=R(0,6.28),d=Math.sqrt(rng.next())*[1,.82,.6][q],X=px+Math.cos(a)*d*rx,Y=py+Math.sin(a)*d*ry-q*ry*.22;flat?dab(X,Y,(X-px)/rx*1.2+R(-.3,.3),R(12,20),R(5,9),[.36,.6,.9][q]*R(.92,1.06),R(-.03,.06)):leaf(X,Y+6,Math.atan2(X-px,py-Y+8)+R(-.6,.6),R(12,21),R(4,7),[.4,.64,.94][q]*R(.92,1.06),R(-.03,.05));}};
      if(L===9){trunk([[112,256],[126,190],[118,130],[150,60]],9);for(const[px,py,w]of[[176,54,54],[104,86,48],[182,112,50],[82,142,38],[160,162,42]]){trunk([[124,py+30],[px,py+8]],4);clump(px,py,w,w*.34,34,true);}}
      if(L===10){trunk([[128,256],[128,30]],10);for(let i=0;i<13;i++){const t=i/12,y=214-t*196,w=(1-t*.86)*R(38,56);clump(128+R(-10,10),y,w,15,24,true);}}
      if(L===11){trunk([[128,256],[124,170],[96,116]],10);trunk([[124,170],[164,110]],7);for(const[px,py,w]of[[128,48,44],[78,84,40],[180,80,42],[56,134,32],[150,122,38],[202,136,30],[104,150,30]])clump(px,py,w,w*.72,40,false);}
      if(L===12){trunk([[132,256],[128,180],[84,132]],9);trunk([[128,180],[176,128]],8);for(const[px,py,w]of[[128,74,56],[62,116,46],[196,112,48],[104,128,40],[160,158,34],[60,166,30]])clump(px,py,w,w*.46,46,false);}}
    if(L===8){x.fillStyle=g(.6);x.fillRect(0,0,S,S);for(let i=0;i<46;i++)dab(R(0,S),R(0,S+40),R(-.9,.9),R(50,110),R(22,46),R(.46,.74),R(-.03,.05));}
    const d=x.getImageData(0,0,S,S).data;let r0=0,g0=0,b0=0,w=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200){r0+=d[i];g0+=d[i+1];b0+=d[i+2];w++;}r0/=w||1;g0/=w||1;b0/=w||1;for(let i=0;i<d.length;i+=4)if(d[i+3]<40){d[i]=r0*.9;d[i+1]=g0*.9;d[i+2]=b0*.9;}
    out.set(d,L*S*S*4);}
  foliageInto(out);// ramos e tufos renderizados no Blender
  return out;
}

const COMMON='varying vec3 vWP;uniform vec4 uMist;\n#define KMIST\n';
export const patch=(m,key,fn)=>{m.onBeforeCompile=s=>{for(const k in U)s.uniforms[k]=U[k];fn(s);};m.customProgramCacheKey=()=>key;return m;};
export const WPOS='vec4 wq_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq_=instanceMatrix*wq_;\n#endif\nvWP=(modelMatrix*wq_).xyz;\n';
export const FLATN='vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;';
// Luz de recorte: faixa pintada na silhueta virada para o céu/sol. Barata e com borda de pincel.
export const RIM='{float kr_=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);outgoingLight+=uRim*diffuseColor.rgb*smoothstep(.60,.72,kr_+kBrush*.07)*RIMK;}\n';
const mats=new Map();const memo=(k,f)=>{if(!mats.has(k))mats.set(k,f());return mats.get(k);};

// Objetos sólidos: atributo ex=(camada, musgo, brilho, balanço). near=true dissolve o que fica entre a câmera e Ren.
export function solidMaterial(tri=false,q='media',near=false){const low=q==='baixa';return memo('solid'+tri+near+low,()=>{
  const m=new THREE.MeshLambertMaterial({vertexColors:true,side:tri?THREE.FrontSide:THREE.DoubleSide,shadowSide:THREE.DoubleSide,alphaToCoverage:!!near});
  return patch(m,'ks'+tri+near+low,s=>{
    s.vertexShader='attribute vec4 ex;varying vec4 vEx;varying vec2 vU;varying vec3 vWN;varying float vF;uniform float uT,uFire;uniform vec3 uWind;uniform sampler2D uL;varying vec3 vWP;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>\nvEx=ex;vU=uv;if(ex.w>0.){float ph=uT*(2.2+uWind.z)+position.x*.7+position.z*.9+position.y*1.7;transformed.xz+=(uWind.xy*(.35+.5*sin(ph*.7))*uWind.z+vec2(uWind.y,-uWind.x)*sin(ph*1.6)*.35)*ex.w*.42;}`)
      .replace('#include <project_vertex>',WPOS+'vec3 wn_=objectNormal;\n#ifdef USE_INSTANCING\nwn_=mat3(instanceMatrix)*wn_;\n#endif\nvWN=normalize(mat3(modelMatrix)*wn_);vF=texture2D(uL,vWP.xz/200.+.5).r*uFire*(.92+.08*sin(uT*9.+vWP.x));\n#include <project_vertex>');
    s.fragmentShader=COMMON+'uniform sampler2DArray tSolid;uniform sampler2D tNz;uniform vec3 uRim;uniform float uWet;varying vec4 vEx;varying vec2 vU;varying vec3 vWN;varying float vF;\n#define RIMK .5\n'+(near?FADE:'')+s.fragmentShader
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vec4( diffuse, opacity );diffuseColor.rgb*=vColor;').replace('#include <color_fragment>','')
      .replace('#include <map_fragment>',`${near?'diffuseColor.a=kfade(vWP,vViewPosition.z);':''}
        float lay=floor(vEx.x+.5);
        ${tri?`vec3 tw=abs(vWN);tw*=tw;tw*=tw;tw/=tw.x+tw.y+tw.z;vec4 kt=texture(tSolid,vec3(vWP.zy*.24,lay))*tw.x+texture(tSolid,vec3(vWP.xz*.24,lay))*tw.y+texture(tSolid,vec3(vWP.xy*.24,lay))*tw.z;`:'vec4 kt=texture(tSolid,vec3(vU*.5,lay));'}
        kBrush=kt.a*2.-1.;vec3 kc=diffuseColor.rgb*kt.rgb*2.;
        if(lay>3.5&&lay<5.5){float cur=length(fwidth(normalize(vNormal)))/max(length(fwidth(vViewPosition)),1e-4);float ew=smoothstep(2.5,9.,cur)*(1.-smoothstep(8.,18.,vViewPosition.z))*smoothstep(.35,.62,texture2D(tNz,vWP.xz*.9+vWP.y*.7).b+.12);kc=mix(kc,kc*1.7+.018,ew);}
        ${tri?'{float top_=smoothstep(.55,.88,vWN.y+(texture2D(tNz,vWP.xz*.21).g-.5)*.9);kc*=.8+.45*smoothstep(-.3,.8,vWN.y)+.3*(texture2D(tNz,vec2(vWP.x+vWP.z,vWP.y*3.2)*.13).r-.5);kc=mix(kc,vec3(.085,.135,.040)*(.7+.7*kt.a),top_*.9);}':''}
        if(vEx.y>.01){float mn=texture2D(tNz,vWP.xz*.045+vWP.y*.03).r;float ms=smoothstep(.0,.16,vEx.y*.62+vWN.y*.3+(mn-.5)*1.5+kBrush*.1-.52);kc=mix(kc,vec3(.115,.135,.055)*(.8+.4*kt.a),ms*.9);}
        {float wr=texture2D(tNz,vec2(vWP.x+vWP.z,vWP.y*.6)*.11).g,st=texture2D(tNz,vec2((vWP.x-vWP.z)*.9,vWP.y*.09)).b;kc*=(.82+.36*wr)*(1.-.22*smoothstep(.56,.72,st)*(1.-step(.5,abs(vWN.y))));}
        diffuseColor.rgb=kc*(1.-uWet*.28);`)
      .replace('#include <normal_fragment_begin>',tri?'vec3 normal=normalize(mix(normalize(vNormal),normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),.3));vec3 nonPerturbedNormal=normal;float faceDirection=1.;':FLATN).replace('#include <normal_fragment_maps>',low?'':`{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);float hh=kt.a*(lay>3.5&&lay<4.5?.004:.014)*(1.-smoothstep(9.,22.,vViewPosition.z));if(abs(det)>1e-9&&vEx.z>-.5)normal=normalize(abs(det)*normal-sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2));}`)
      .replace('#include <opaque_fragment>',`${tri?'':`if(vEx.z>.3){vec3 V=normalize(vViewPosition);float sp=dot(normal,normalize(V+directionalLights[0].direction));outgoingLight+=reflectedLight.directDiffuse*smoothstep(.86,.93,sp+kBrush*.03)*vEx.z*2.4;}`}
        outgoingLight+=diffuseColor.rgb*vec3(1.,.46,.16)*vF*(1.6-.5*step(.5,vWN.y));
        `+RIM+`if(vEx.z<-.5){float fc=abs(dot(normal,normalize(vViewPosition)));float rib=smoothstep(.0,.55,abs(fract(vWP.y*15.)-.5)*2.);outgoingLight=vColor*mix(vec3(.55,.3,.2),vec3(1.15),fc*fc*fc)*(.7+.3*rib)*(.92+.16*kt.g);}// papel aceso: varetas, fibra e miolo quente
        #include <opaque_fragment>`);
  });});}

// Folhagem: atributo ex=(camada, balanço, translucidez, fase)
const SWAY=`{vec3 wo_=vec3(0.);
#ifdef USE_INSTANCING
wo_=instanceMatrix[3].xyz;
#endif
float ph=uT*(1.1+uWind.z*.5)+dot(wo_.xz,vec2(.13,.17));float gust=.55+.45*sin(uT*.6+dot(wo_.xz,uWind.xy)*.09);vec2 sw=uWind.xy*(gust*.5+.25*sin(ph))*uWind.z;
float fl=sin(uT*(3.+uWind.z)+ex.w*6.28+position.x*1.3+position.z*1.7)*.05*(.5+uWind.z*.5);
#ifdef USE_INSTANCING
sw=vec2(dot(sw,normalize(instanceMatrix[0].xz)),dot(sw,normalize(instanceMatrix[2].xz)));
#endif
transformed.xz+=sw*ex.y*.24;transformed+=vec3(fl,fl*.8,-fl)*min(ex.y,1.6);}
`;
// no modo isométrico, reduz suavemente o raio da copa das árvores sem mexer no tronco (ex.y == 0)
const ISO_CANOPY=`
#ifdef USE_INSTANCING
if(uIso>.001&&ex.x>.5&&ex.y>.05){transformed.xz*=mix(1.,.56,uIso);}
#endif
`;
// opaque: volumes de copa sem recorte (a maior parte da tela); recorte só nas cartas de borda
export function floraMaterial(opaque=false,near=false){return memo('flora'+opaque+near,()=>patch(new THREE.MeshLambertMaterial({vertexColors:true,side:opaque?THREE.FrontSide:THREE.DoubleSide,alphaToCoverage:!opaque||near===true}),'kf'+opaque+near,s=>{
  s.vertexShader='attribute vec4 ex;varying vec4 vEx;varying vec2 vU;varying float vF;uniform float uT,uFire,uIso;uniform vec3 uWind;uniform sampler2D uL;varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEx=ex;vU=uv;'+(near==='planta'?'':ISO_CANOPY)+SWAY).replace('#include <project_vertex>',WPOS+'vF=texture2D(uL,vWP.xz/200.+.5).r*uFire;\n#include <project_vertex>');
  if(near==='planta')s.vertexShader='uniform vec3 uPl;\n'+s.vertexShader.replace('#include <project_vertex>',`#ifdef USE_INSTANCING
{vec2 o_=instanceMatrix[3].xz,d_=o_-uPl.xz;float dl_=length(d_),push_=1.-smoothstep(.22,1.35,dl_);
if(push_>.001){vec2 dir_=dl_>.02?d_/dl_:vec2(1.,0.);
vec2 ldir_=vec2(dot(dir_,normalize(instanceMatrix[0].xz)),dot(dir_,normalize(instanceMatrix[2].xz)));
float h_=clamp(transformed.y,0.,1.2),wig_=sin(uT*6.5+dot(o_,vec2(1.9,2.7)))*.12*push_;
transformed.xz+=ldir_*((push_*.58+wig_)*h_);transformed.y*=1.-push_*.16*smoothstep(.05,.65,h_);}}
#endif
#include <project_vertex>`);
  else if(near)s.vertexShader='uniform vec3 uPl;varying float vTF;\n'+s.vertexShader.replace('#include <project_vertex>',`{vec2 o_=instanceMatrix[3].xz,ab_=uPl.xz-cameraPosition.xz,q_=o_-cameraPosition.xz;float t_=clamp(dot(q_,ab_)/max(dot(ab_,ab_),.01),0.,.85);vTF=smoothstep(1.05,1.2,length(q_-ab_*t_));}\n#include <project_vertex>`);
  s.fragmentShader=COMMON+'uniform vec3 uRim;varying float vF;\n#define RIMK .55\n'+(opaque?'uniform sampler2DArray tFlora;varying vec4 vEx;varying vec2 vU;\n'+(near===true?TFADE:''):FALPHA+FADE)+s.fragmentShader.replace('#include <map_fragment>',(opaque?(near===true?'diffuseColor.a=ktree();':'')+'vec4 kt=texture(tFlora,vec3(vU,floor(vEx.x+.5)));':'float kf_=kfade(vWP,vViewPosition.z);vec4 kt=kfl();diffuseColor.a=kt.a*kf_;')+'kBrush=clamp((kt.g-.62)*2.6,-1.,1.);diffuseColor.rgb*=kt.rgb*1.5;').replace('#include <normal_fragment_begin>',FLATN).replace('#include <normal_fragment_maps>','').replace('#include <opaque_fragment>',TRANS+RIM+'outgoingLight+=diffuseColor.rgb*vec3(1.,.46,.16)*vF*1.2;\n#include <opaque_fragment>'+(opaque?'':'\ngl_FragColor.a=diffuseColor.a;'));
}));}
// sumiço de quem fica entre a câmera e o herói: cobertura do MSAA (sem o pontilhado em grade)
export const FADE=`uniform vec3 uPl;uniform float uIso;float kfade(vec3 w,float dep){vec3 ab=uPl+vec3(0.,1.3,0.)-cameraPosition,q=w-cameraPosition;float t=clamp(dot(q,ab)/max(dot(ab,ab),.01),0.,mix(.86,.93,uIso));float r0=mix(.58,1.5,uIso),r1=mix(1.08,2.3,uIso);float f=min(smoothstep(r0,r1,length(q-ab*t)),smoothstep(1.5,2.05,dep));if(uIso>.5&&w.y<uPl.y+.35)f=1.;/* isométrica: o chão e o tablado não furam */if(f<.04)discard;return f;}\n`;
export const TFADE=`varying float vTF;float ktree(){if(vTF<.04)discard;return min(vTF,1.);}\n`;
export const FALPHA=`uniform sampler2DArray tFlora;varying vec4 vEx;varying vec2 vU;
vec4 kfl(){vec4 t=texture(tFlora,vec3(vU,floor(vEx.x+.5)),-.6);vec2 dx=dFdx(vU*256.),dy=dFdy(vU*256.);float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));float al=t.a*(1.+lod*.22);float a=(al-.42)/max(fwidth(al),.08)+.5;if(a<.1)discard;return vec4(t.rgb,clamp(a,0.,1.));}\n`;
// luz atravessando a folha contra o sol, em um plano só
export const TRANS=`
#if NUM_DIR_LIGHTS > 0
{float bk=max(0.,-dot(normalize(vViewPosition),directionalLights[0].direction));outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vec3(1.05,1.,.62)*(.2*smoothstep(.55,.9,bk+kBrush*.08)*vEx.z);}
#endif
`;
export function floraDepth(){return memo('floraD',()=>{const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});return patch(m,'kfd',s=>{
  s.vertexShader='attribute vec4 ex;varying vec4 vEx;varying vec2 vU;uniform float uT,uIso;uniform vec3 uWind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEx=ex;vU=uv;'+ISO_CANOPY+SWAY);
  s.fragmentShader='uniform sampler2DArray tFlora;varying vec4 vEx;varying vec2 vU;\n'+s.fragmentShader.replace('#include <map_fragment>','float lay_=floor(vEx.x+.5);if(((lay_>.5&&lay_<7.5)||lay_>8.5)&&texture(tFlora,vec3(vU,lay_)).a<.4)discard;');
});});}
