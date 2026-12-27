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
  const pa=new THREE.BufferAttribute(pos,3),na=new THREE.BufferAttribute(nor,3),mat=terrainMat(),B=3,C=[0,53,107,GN],geos=[];
  for(let bj=0;bj<B;bj++)for(let bi=0;bi<B;bi++){const I=[];let o=0,y0=1e9,y1=-1e9;for(let j=C[bj];j<C[bj+1];j++)for(let i=C[bi];i<C[bi+1];i++){if(Math.hypot(i+.5-GN/2,j+.5-GN/2)*GS>92)continue;const a=j*W+i,b=a+1,c=a+W,d=c+1;I[o++]=a;I[o++]=c;I[o++]=b;I[o++]=b;I[o++]=c;I[o++]=d;y0=Math.min(y0,H[a]);y1=Math.max(y1,H[a]);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setAttribute('normal',na);g.setIndex(new THREE.BufferAttribute(new Uint32Array(I),1));const s=54*GS;g.boundingSphere=new THREE.Sphere(new THREE.Vector3((C[bi]+C[bi+1])/2*GS-HALF,(y0+y1)/2,(C[bj]+C[bj+1])/2*GS-HALF),Math.hypot(s*.71,(y1-y0)/2+1));geos.push(g);const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.matrixAutoUpdate=false;group.add(m);}
  let water=null;if(L.water)water=buildWater(L,group);
  return{dispose(){for(const g of geos)g.dispose();tH.dispose();tC.dispose();tD.dispose();water?.geometry.dispose();}};
}
let tm=null;
// fronteira suave + máscara lida com filtro bicúbico (sem degrau de texel)
const EDGES=`float kEdge(float v,float t,float w){w=max(w,fwidth(v)*.9);return smoothstep(t-w,t+w,v);}
vec4 kBic(sampler2D s,vec2 uv){vec2 r=vec2(textureSize(s,0)),p=uv*r-.5,i=floor(p),f=p-i,f2=f*f,f3=f2*f;
  vec2 w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,h0=(i-.5+w1/g0)/r,h1=(i+1.5+w3/g1)/r;
  return g0.y*(g0.x*textureLod(s,h0,0.)+g1.x*textureLod(s,vec2(h1.x,h0.y),0.))+g1.y*(g0.x*textureLod(s,vec2(h0.x,h1.y),0.)+g1.x*textureLod(s,h1,0.));}
`;
// Chão pintado: uma camada por ponto, com fronteira recortada de pincel entre relva, terra, folhas, lajes e rocha.
function terrainMat(){return tm||(tm=patch(new THREE.MeshLambertMaterial(),'kt',s=>{
  s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position;vWN=normal;');
  s.fragmentShader='varying vec3 vWP;varying vec3 vWN;uniform vec4 uMist;\n#define KMIST\n#define RIMK .0\nuniform sampler2DArray tSolid;uniform sampler2D uC,uD,uL,tNz;uniform vec3 uSky,uRim;uniform float uWet,uT,uFire;uniform vec3 uPl;float kPud;\n'+EDGES+FIELD+s.fragmentShader
    .replace('#include <map_fragment>',`
      vec2 p=vWP.xz,mu=p/200.+.5;vec4 C=kBic(uC,mu),D=kBic(uD,mu),N=texture2D(tNz,p*.031),N2=texture2D(tNz,p*.19);
      vec2 q=vec2(p.x*.96+p.y*.28,p.y*.96-p.x*.28)*.17;vec2 gx=dFdx(q),gy=dFdy(q);
      float br=textureGrad(tSolid,vec3(q,0.),gx,gy).a*2.-1.;// carga do pincel só amacia e ondula as fronteiras
      vec3 an=abs(vWN);bool sx=an.x>an.z;vec2 ruv=(sx?vWP.zy:vWP.xy)*.11,rgx=dFdx(ruv),rgy=dFdy(ruv);
      // pesos suaves (antisserrilhados por fwidth), um por camada de chão
      float up=vWN.y+br*.02+(N2.g-.5)*.05;float wRock=max(1.-kEdge(up,.80,.035),kEdge(D.a,.6,.1)*(1.-kEdge(up,.93,.025)));
      float vStone=D.b+br*.05+(N2.r-.5)*.18,vDirt=C.r+br*.055+(N.g-.5)*.34+(N2.g-.5)*.22,vLit=D.g+br*.08+(N.g-.5)*.3+(N2.r-.5)*.2;
      float wStone=kEdge(vStone,.5,.07),wDirt=kEdge(vDirt,.5,.13),wLit=kEdge(vLit,.62,.14);
      vec3 col=vec3(0.);float cb=.5;vec4 kt;
      #define LAYER(w,uv,dx,dy,lay,c) if(w>.003){kt=textureGrad(tSolid,vec3(uv,lay),dx,dy);col=mix(col,(c)*kt.rgb*2.,w);cb=mix(cb,kt.a,w);}
      if(max(max(wRock,wStone),wDirt)<.997){vec3 g=kField(p+br*.5)*mix(1.,.93,smoothstep(0.,.5,-br));
        // manchas pintadas: tufos escuros e claros, um toque quente
        vec4 N3=texture2D(tNz,p*.085+.37);g*=1.+(N2.g-.5)*.5+(N2.b-.5)*.28;g=mix(g,g*vec3(1.22,1.12,.72),smoothstep(.52,.68,N3.g)*.7);g*=1.-.2*smoothstep(.55,.7,N3.b);float wg=1.;LAYER(wg,q,gx,gy,0.,g)
        LAYER(wLit,q,gx,gy,2.,vec3(.145,.118,.078))}
      float dm=smoothstep(.55,1.,vDirt);vec3 dirt=mix(vec3(.165,.170,.122),vec3(.240,.226,.155),smoothstep(.3,.7,N.r+br*.05))*(1.-.12*dm);
      // chão batido: manchas macias e seixos com sombrinha
      if(wDirt>.003){vec2 pp=vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8)*.71+(N2.gb-.5)*.22;float P0=texture2D(tNz,pp).a,P1=texture2D(tNz,pp+vec2(.02,.027)).a,on=smoothstep(.5,.62,N2.r)*smoothstep(.38,.55,N.g);float peb=smoothstep(.73,.82,P0+(N2.b-.5)*.14)*on,sh=smoothstep(.71,.82,P1+(N2.b-.5)*.14)*on*(1.-peb);dirt*=1.+(N2.g-.5)*.34+(N2.b-.5)*.2;dirt=mix(dirt,dirt*vec3(1.16,1.20,1.22),peb);dirt*=1.-.26*sh;}
      LAYER(wDirt,q,gx,gy,1.,dirt)
      LAYER(wStone,q,gx,gy,7.,vec3(.215,.242,.222))
      if(wRock>.003){vec3 rc=mix(vec3(.125,.155,.150),vec3(.205,.215,.185),smoothstep(.35,.65,N.r));kt=textureGrad(tSolid,vec3(ruv,3.),rgx,rgy);rc*=kt.rgb*2.;
        float ms=kEdge(vWN.y*.7+(N.g-.5)*.9+(kt.a-.5)*.16,.5,.12);rc=mix(rc,kField(p)*1.05,ms*.85);col=mix(col,rc,wRock);cb=mix(cb,kt.a,wRock);}
      kBrush=(cb*2.-1.)*.6;
      float wet=C.a;kPud=kEdge(wet*(.6+uWet*.44)+(N.r-.5)*.6+br*.02,.70,.025)*kEdge(vWN.y,.93,.01)*(1.-wRock);
      col*=1.-.3*kEdge(wet+br*.05,.55,.16);col*=(1.-uWet*.24)*mix(.5,1.,D.r);diffuseColor.rgb=mix(col,vec3(.03,.036,.036),kPud*.7);`)
    .replace('#include <normal_fragment_maps>','')
    .replace('#include <opaque_fragment>',`outgoingLight*=mix(vec3(.95,1.02,1.02),vec3(1.09,1.09,.99),1.-smoothstep(3.5,14.5,distance(vWP.xz,uPl.xz)));// área de luta iluminada em tom quente (estilo Sifu)
      outgoingLight+=diffuseColor.rgb*vec3(1.,.44,.14)*texture2D(uL,mu).r*uFire*2.6;
      if(kPud>.003){vec3 V=normalize(vViewPosition);float fr=1.-clamp(dot(normal,V),0.,1.);outgoingLight+=uSky*(.10+.5*smoothstep(.45,.9,fr+kBrush*.05))*kPud;}
      #include <opaque_fragment>`);
  }));}
let wm;
function buildWater(L,group){
  const P=[],D=[],I=[],id=new Map(),s=1,Y=L.waterY,at=(i,j)=>{const k=i*1000+j;if(!id.has(k)){id.set(k,P.length/3);const x=i*s,z=j*s;P.push(x,Y,z);D.push(Y-L.ground(x,z));}return id.get(k);};
  for(let j=-96;j<96;j++)for(let i=-96;i<96;i++){if(L.watD(i+.5,j+.5)>3.6)continue;const a=at(i,j),b=at(i+1,j),c=at(i,j+1),d=at(i+1,j+1);I.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setAttribute('dp',new THREE.Float32BufferAttribute(D,1));g.setIndex(I);
  if(!wm)wm=patch(new THREE.MeshLambertMaterial({transparent:true,depthWrite:false}),'kw',s=>{
    s.vertexShader='attribute float dp;varying float vD;varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvD=dp;vWP=position;');
    s.fragmentShader='varying float vD;varying vec3 vWP;uniform vec4 uMist;\n#define KMIST\nuniform sampler2D tNz;uniform vec3 uSky;uniform float uT;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`vec2 p=vWP.xz;float a=texture2D(tNz,p*vec2(.03,.075)+uT*vec2(.008,.004)).r,b=texture2D(tNz,p*vec2(.055,.13)-uT*vec2(.005,.011)).g;float h=(a+b)*.5;kBrush=(h-.5)*1.5;
        float dp2=vD+(h-.5)*.16;float fw=fwidth(dp2)+.012;float foam=(1.-smoothstep(.07-fw,.07+fw,dp2))*smoothstep(.43,.51,b+.06*sin(uT*1.2+vD*24.));diffuseColor.rgb=mix(mix(vec3(.115,.165,.135),vec3(.03,.085,.09),smoothstep(.22,.38,dp2)),vec3(.8,.78,.7),foam);diffuseColor.a=smoothstep(.0,.04,dp2)*mix(.62,.94,smoothstep(.22,.38,dp2));`)
      .replace('#include <opaque_fragment>',`
        {vec3 V=normalize(vViewPosition);float fr=1.-clamp(dot(normal,V),0.,1.);outgoingLight=mix(outgoingLight,uSky*1.05,smoothstep(.45,.95,fr)*.62*step(.02,vD)+.16*smoothstep(.56,.6,h));
        #if NUM_DIR_LIGHTS > 0
        float sp=dot(normalize(reflect(-directionalLights[0].direction,normal)),V);outgoingLight+=directionalLights[0].color*step(.93,sp+(h-.5)*.55)*.55*smoothstep(.75,.97,sp);
        #endif
        }
        #include <opaque_fragment>`);});
  const m=new THREE.Mesh(g,wm);m.receiveShadow=true;m.renderOrder=2;m.matrixAutoUpdate=false;group.add(m);return m;
}
