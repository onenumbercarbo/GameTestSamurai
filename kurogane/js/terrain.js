// Terreno em blocos com mistura de texturas por máscara, e a água.
import * as THREE from 'three';
import {HALF,GN,GS,MN} from './world_layout.js';
import {U,patch,getTextures} from './world_mat.js';
import {FIELD} from './world_flora.js';
export function buildTerrain(L,group,q){
  const W=GN+1,H=L.H;
  const half=new Uint16Array(W*W);for(let i=0;i<half.length;i++)half[i]=THREE.DataUtils.toHalfFloat(H[i]);
  const tex=(d,n,type,fmt)=>{const t=new THREE.DataTexture(d,n,n,fmt||THREE.RGBAFormat,type||THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;};
  const tH=tex(half,W,THREE.HalfFloatType,THREE.RedFormat),tC=tex(L.C,MN),tD=tex(L.D,MN);U.uH.value=tH;U.uC.value=tC;U.uD.value=tD;
  const pos=new Float32Array(W*W*3),nor=new Float32Array(W*W*3);
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){const k=j*W+i,x0=H[j*W+Math.max(0,i-1)],x1=H[j*W+Math.min(GN,i+1)],z0=H[Math.max(0,j-1)*W+i],z1=H[Math.min(GN,j+1)*W+i],nx=(x0-x1)/(2*GS),nz=(z0-z1)/(2*GS),l=Math.hypot(nx,1,nz);pos[k*3]=i*GS-HALF;pos[k*3+1]=H[k];pos[k*3+2]=j*GS-HALF;nor[k*3]=nx/l;nor[k*3+1]=1/l;nor[k*3+2]=nz/l;}
  const pa=new THREE.BufferAttribute(pos,3),na=new THREE.BufferAttribute(nor,3),mat=terrainMat(q),st=q==='baixa'&&L.kind==='home'?2:1,B=st>1?2:3,C=st>1?[0,GN>>2<<1,GN]:[0,53,107,GN],geos=[],meshes=[];// quintal plano: meia resolução na 'baixa'
  for(let bj=0;bj<B;bj++)for(let bi=0;bi<B;bi++){const I=[];let o=0,y0=1e9,y1=-1e9;for(let j=C[bj];j<C[bj+1];j+=st)for(let i=C[bi];i<C[bi+1];i+=st){if(Math.hypot(i+.5-GN/2,j+.5-GN/2)*GS>92)continue;const a=j*W+i,b=j*W+Math.min(GN,i+st),c=Math.min(GN,j+st)*W+i,d=c+b-a;I[o++]=a;I[o++]=c;I[o++]=b;I[o++]=b;I[o++]=c;I[o++]=d;y0=Math.min(y0,H[a]);y1=Math.max(y1,H[a]);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setAttribute('normal',na);g.setIndex(new THREE.BufferAttribute(new Uint32Array(I),1));const s=(st>1?82:54)*GS;g.boundingSphere=new THREE.Sphere(new THREE.Vector3((C[bi]+C[bi+1])/2*GS-HALF,(y0+y1)/2,(C[bj]+C[bj+1])/2*GS-HALF),Math.hypot(s*.71,(y1-y0)/2+1));geos.push(g);const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.matrixAutoUpdate=false;m.renderOrder=3;meshes.push(m);group.add(m);}// por último no chão: o que está na frente poupa o sombreador mais caro
  let water=null;if(L.water)water=buildWater(L,group);
  return{setTier(q){const m=terrainMat(q);for(const o of meshes)o.material=m;},dispose(){for(const g of geos)g.dispose();tH.dispose();tC.dispose();tD.dispose();water?.geometry.dispose();}};
}
const tm={};
// fronteira suave + máscara lida com filtro bicúbico (sem degrau de texel)
const EDGES=`float kEdge(float v,float t,float w){w=max(w,fwidth(v)*.9);return smoothstep(t-w,t+w,v);}
vec4 kBic(sampler2D s,vec2 uv){vec2 r=vec2(textureSize(s,0)),p=uv*r-.5,i=floor(p),f=p-i,f2=f*f,f3=f2*f;
  vec2 w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,h0=(i-.5+w1/g0)/r,h1=(i+1.5+w3/g1)/r;
  return g0.y*(g0.x*textureLod(s,h0,0.)+g1.x*textureLod(s,vec2(h1.x,h0.y),0.))+g1.y*(g0.x*textureLod(s,vec2(h0.x,h1.y),0.)+g1.x*textureLod(s,h1,0.));}
`;
// Chão: relva, terra batida, lajes e folhas pintadas com relevo, misturadas pela altura de cada textura
// (pedra aparece por cima da terra, a relva invade pelas frestas), mais rocha nas encostas e poças.
// 'media': máscaras bilineares (2 leituras em vez de 8), o segundo ladrilho só na faixa de troca e relevo só perto
function terrainMat(q){const low=q==='baixa',med=q==='media';return tm[q]||(tm[q]=patch(new THREE.MeshLambertMaterial(),'kt2'+q,s=>{
  s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position;vWN=normal;');
  s.fragmentShader='varying vec3 vWP;varying vec3 vWN;uniform vec4 uMist;\n#define KMIST\n#define RIMK .0\nuniform sampler2DArray tSolid,tGA,tGN;uniform sampler2D uC,uD,uL,tNz;uniform vec3 uSky,uRim;uniform float uWet,uT,uFire;uniform vec3 uPl;float kPud,kAo;vec3 kN;\n'+EDGES+(low||med?'#define kBic(s,u) texture2D(s,u)\n':'')+FIELD+s.fragmentShader
    .replace('#include <map_fragment>',`
      vec2 p=vWP.xz,mu=p/200.+.5;vec4 C=kBic(uC,mu),D=kBic(uD,mu),N=texture2D(tNz,p*.031),N2=texture2D(tNz,p*.19);
      // dois sentidos de ladrilho trocados em manchas: sem repetição visível
      vec2 wp=p+(texture2D(tNz,p*.011).rg-.5)*.9;// coordenada entortada: o ladrilho não se alinha nem se repete igual
      vec2 q=vec2(wp.x*.96+wp.y*.28,wp.y*.96-wp.x*.28)*.29;vec2 gx=dFdx(q),gy=dFdy(q);
      vec2 q2=vec2(wp.x*.60-wp.y*.80,wp.x*.80+wp.y*.60)*.223+.37;vec2 hx=dFdx(q2),hy=dFdy(q2);
      float alt=smoothstep(${med?'.47,.53':'.42,.58'},texture2D(tNz,p*.115+.61).g);
      float kNear=1.-smoothstep(11.,17.,length(vViewPosition));
      vec3 an=abs(vWN);bool sx=an.x>an.z;vec2 ruv=(sx?vWP.zy:vWP.xy)*.11,rgx=dFdx(ruv),rgy=dFdy(ruv);
      float up=vWN.y+(N2.g-.5)*.05;float wRock=max(1.-kEdge(up,.80,.035),kEdge(D.a,.6,.1)*(1.-kEdge(up,.93,.025)));
      float vStone=D.b+(N2.r-.5)*.14,vDirt=C.r+(N.g-.5)*.34+(N2.g-.5)*.22,vLit=D.g+(N.g-.5)*.3+(N2.r-.5)*.3;
      vec3 col=vec3(0.);vec2 slope=vec2(0.);float hA=0.;
      vec4 ga,gn,gb,gm;
      ${low?`// 'baixa': uma leitura por camada, altura estimada pela cor, sem relevo
      #define GRAB(lay) ga=textureGrad(tGA,vec3(q,lay),gx,gy);gn=vec4(.5,.5,clamp(ga.g*1.1-.1,0.,1.),1.);`:med?`#define GRAB(lay) if(alt<.99){ga=textureGrad(tGA,vec3(q,lay),gx,gy);}if(alt>.01){gb=textureGrad(tGA,vec3(q2,lay),hx,hy);ga=alt<.99?mix(ga,gb,alt):gb;}gn=vec4(.5,.5,clamp(ga.g*1.1-.1,0.,1.),1.);if(kNear>.01){vec4 t_=vec4(0.);if(alt<.99)t_=textureGrad(tGN,vec3(q,lay),gx,gy);if(alt>.01){gm=textureGrad(tGN,vec3(q2,lay),hx,hy);gm.rg=vec2(.5)+mat2(.674,.739,-.739,.674)*(gm.rg-.5);t_=alt<.99?mix(t_,gm,alt):gm;}gn=mix(gn,t_,kNear);}`:`#define GRAB(lay) ga=textureGrad(tGA,vec3(q,lay),gx,gy);gn=textureGrad(tGN,vec3(q,lay),gx,gy);if(alt>.01){gb=textureGrad(tGA,vec3(q2,lay),hx,hy);gm=textureGrad(tGN,vec3(q2,lay),hx,hy);gm.rg=vec2(.5)+mat2(.674,.739,-.739,.674)*(gm.rg-.5);ga=mix(ga,gb,alt);gn=mix(gn,gm,alt);}`}
      // peso de uma camada: a máscara empurra, a altura das duas decide a borda
      #define MIXL(w,base,str) {float a_=clamp(((w)*2.-1.)*1.4+(gn.b-hA)*.9+.5*sign((w)-.5)*abs((w)*2.-1.),-.5,.5)+.5;a_=smoothstep(.3,.7,a_);if((w)<.02)a_=0.;col=mix(col,(base)*ga.rgb*2.,a_);slope=mix(slope,(gn.rg*2.-1.)*str,a_);hA=mix(hA,gn.b,a_);}
      // relva: verdes em manchas, com capim seco
      {GRAB(0.)
        vec4 N3=texture2D(tNz,p*.085+.37);vec3 g=kField(p)*(1.+(N2.g-.5)*.4+(N2.b-.5)*.22);g=mix(g,g*vec3(1.35,1.14,.7),smoothstep(.54,.70,N3.g)*.75);g*=1.-.18*smoothstep(.55,.72,N3.b);
        col=g*ga.rgb*2.;slope=(gn.rg*2.-1.)*.8;hA=gn.b;}
      if((vDirt>.12&&vStone<.86)||wRock>.0){GRAB(1.)
        vec3 dirt=mix(vec3(.150,.108,.070),vec3(.250,.188,.118),smoothstep(.34,.66,N.r+(N2.g-.5)*.2))*(.8+.42*texture2D(tNz,p*.19+.2).g)*(1.-.14*smoothstep(.62,1.,vDirt));
        MIXL(clamp((vDirt-.5)*1.7+.5,0.,1.),dirt,.9)}
      if(vLit>.3&&vStone<.86){GRAB(3.) float wl=clamp((vLit-.72)*1.6+.5,0.,1.)*smoothstep(.36,.62,texture2D(tNz,p*.21+.13).g+(N2.r-.5)*.3);// folhas em montes, terra e relva aparecem
        MIXL(wl,vec3(.150,.112,.072)*(.8+.45*N.b),.9)}
      if(vStone>.22){GRAB(2.) float a_=smoothstep(.40,.60,vStone+(gn.b-.45)*.55);
        vec3 sc=vec3(.215,.212,.196)*(.9+.3*N.g)*ga.rgb*2.;sc=mix(sc,kField(p)*1.1,smoothstep(.34,.2,gn.b)*smoothstep(.45,.65,N2.g));
        col=mix(col,sc,a_);slope=mix(slope,gn.rg*2.-1.,a_);hA=mix(hA,gn.b,a_);}
      kAo=.72+.28*smoothstep(.05,.5,hA);
      vec3 nw=normalize(vWN);
      {vec2 sw=vec2(slope.x*.96-slope.y*.28,slope.x*.28+slope.y*.96)*(1.-.75*smoothstep(14.,40.,distance(p,cameraPosition.xz)));nw=normalize(nw+vec3(sw.x,0.,sw.y)*1.15);}
      if(wRock>.003){vec3 rc=mix(vec3(.130,.142,.150),vec3(.225,.212,.190),smoothstep(.35,.65,N.r));vec4 kt=textureGrad(tSolid,vec3(ruv,3.),rgx,rgy);rc*=kt.rgb*2.;
        float ms=kEdge(vWN.y*.7+(N.g-.5)*.9+(kt.a-.5)*.16,.5,.12);rc=mix(rc,kField(p)*1.05,ms*.85);col=mix(col,rc,wRock);nw=normalize(mix(nw,normalize(vWN+vec3(kt.a-.5,(kt.r-.5)*1.4,kt.a-.5)*.7),wRock));kAo=mix(kAo,1.,wRock);}
      kN=nw;kBrush=(N2.g-.5)*.25;
      float wet=C.a;kPud=kEdge(wet*(.6+uWet*.44)+(N.r-.5)*.6-hA*.12+.06,.70,.025)*kEdge(vWN.y,.93,.01)*(1.-wRock);
      col*=1.-.3*kEdge(wet,.55,.16);col*=(1.-uWet*.24)*mix(.5,1.,D.r)*kAo;diffuseColor.rgb=mix(col,vec3(.03,.036,.036),kPud*.7);kN=normalize(mix(kN,vec3(0.,1.,0.),kPud));`)
    .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(kN,0.)).xyz);')
    .replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(1.,.44,.14)*texture2D(uL,mu).r*uFire*2.6;
      if(kPud>.003){vec3 V=normalize(vViewPosition);float fr=1.-clamp(dot(normal,V),0.,1.);vec3 rc=uSky*(.14+.7*smoothstep(.35,.95,fr));
      #if NUM_DIR_LIGHTS > 0
      rc+=directionalLights[0].color*pow(max(0.,dot(normalize(reflect(-directionalLights[0].direction,normal)),V)),60.)*.5;
      #endif
      outgoingLight=mix(outgoingLight,outgoingLight*.4+rc,kPud);}
      #include <opaque_fragment>`);
  }));}
let wm;
function buildWater(L,group){
  const P=[],D=[],I=[],id=new Map(),s=1,Y=L.waterY,at=(i,j)=>{const k=i*1000+j;if(!id.has(k)){id.set(k,P.length/3);const x=i*s,z=j*s;P.push(x,Y,z);D.push(Y-L.ground(x,z));}return id.get(k);};
  for(let j=-96;j<96;j++)for(let i=-96;i<96;i++){if(L.watD(i+.5,j+.5)>3.6)continue;const a=at(i,j),b=at(i+1,j),c=at(i,j+1),d=at(i+1,j+1);I.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setAttribute('dp',new THREE.Float32BufferAttribute(D,1));g.setIndex(I);
  // água: ondas em normal, fundo pela profundidade, reflexo barato (céu + massas de mata nas margens), brilhos e espuma
  if(!wm)wm=patch(new THREE.MeshLambertMaterial({transparent:true,depthWrite:false}),'kw2',s=>{
    s.vertexShader='attribute float dp;varying float vD;varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvD=dp;vWP=position;');
    s.fragmentShader='varying float vD;varying vec3 vWP;uniform vec4 uMist;\n#define KMIST\nuniform sampler2D tNz;uniform vec3 uSky;uniform float uT;vec3 kW;\nfloat kwh(vec2 p){return texture2D(tNz,p*vec2(.075,.11)+uT*vec2(.012,.006)).g+.6*texture2D(tNz,p*vec2(.17,.21)-uT*vec2(.008,.017)).b;}\n'+s.fragmentShader
      .replace('#include <map_fragment>',`vec2 p=vWP.xz;float h=kwh(p),hx=kwh(p+vec2(.12,0.))-h,hz=kwh(p+vec2(0.,.12))-h;kW=normalize(vec3(-hx*.9,1.,-hz*.9));
        float dp2=vD+(h-.8)*.1;float fw=fwidth(dp2)+.012;float foam=(1.-smoothstep(.06-fw,.06+fw,dp2))*smoothstep(.35,.6,texture2D(tNz,p*.21+uT*.02).r);
        diffuseColor.rgb=mix(mix(vec3(.085,.105,.060),vec3(.008,.050,.062),smoothstep(.12,.55,dp2)),vec3(.62,.66,.66),foam);diffuseColor.a=smoothstep(.0,.05,dp2)*mix(.55,.93,smoothstep(.15,.5,dp2));`)
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(kW,0.)).xyz);')
      .replace('#include <opaque_fragment>',`
        {vec3 V=normalize(vViewPosition);vec3 wv=inverseTransformDirection(-V,viewMatrix),rf=reflect(wv,kW);float fr=.06+.94*pow(1.-clamp(-wv.y,0.,1.),3.5);
        float tree=smoothstep(.05,.16,texture2D(tNz,vec2(atan(rf.x,rf.z)*.9,.3)).r*.34-rf.y+.06);
        vec3 refl=mix(uSky*(.75+.5*smoothstep(0.,.5,rf.y)),uSky*vec3(.16,.26,.2),tree*.85);
        outgoingLight=mix(outgoingLight,refl,fr*step(.03,vD));diffuseColor.a=max(diffuseColor.a,fr*smoothstep(0.,.05,vD));
        #if NUM_DIR_LIGHTS > 0
        float sp=max(0.,dot(rf,inverseTransformDirection(directionalLights[0].direction,viewMatrix)));outgoingLight+=directionalLights[0].color*(pow(sp,220.)*2.2+pow(sp,18.)*.05);
        #endif
        }
        #include <opaque_fragment>`);});
  const m=new THREE.Mesh(g,wm);m.receiveShadow=true;m.renderOrder=2;m.matrixAutoUpdate=false;group.add(m);return m;
}
