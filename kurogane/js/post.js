// Pós-processamento: cena HDR (MSAA + profundidade) -> efeitos em resolução reduzida (desfoque, raios de sol e,
// na qualidade alta, oclusão em tela) -> uma passada final (oclusão, névoa por altura, foco suave, tom e paleta).
// Na 'baixa' só a passada final roda, sem profundidade.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {LOOKS} from './style.js';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat=(fs,uni,def)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 u;\n'+fs,uniforms:uni,defines:def||{},depthTest:false,depthWrite:false,toneMapped:false});
// profundidade -> distância em z de câmera
const LIN=`uniform sampler2D tD;uniform vec2 nf;float lin(vec2 p){float d=texture2D(tD,p).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}\n`;
export function createPost(G){
  const {renderer:R,scene,camera}=G,v=()=>({value:null}),f=x=>({value:x}),v2=()=>({value:new THREE.Vector2()}),v3=()=>({value:new THREE.Vector3()});
  let rt=null,qa=null,qb=null,qc=null,ray=null,ao=null,ao2=null;
  // 1/4: média de 4 amostras bilineares
  const down=mat(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(max(texture2D(t,u+o*px).rgb,0.),vec3(8.));}gl_FragColor=vec4(c*.25,1.);}`,{t:v(),px:v2()});
  const blur=mat(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,{t:v(),d:v2()});
  // raios: marcha radial até o sol sobre a máscara de céu claro (1/4)
  const shafts=mat(LIN+`uniform sampler2D t;uniform vec2 sp;uniform float asp;void main(){vec2 d=(sp-u)/20.;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.0058))));vec2 p=u+d*j;float s=0.,w=1.;
    for(int i=0;i<20;i++){vec2 q=clamp(p,0.,1.);float sky=step(.999999,texture2D(tD,q).x);vec3 c=texture2D(t,q).rgb;float a=(q.x-sp.x)*asp,b=q.y-sp.y;s+=sky*w*smoothstep(.55,.0,a*a+b*b)*min(1.6,dot(c,vec3(.3,.6,.1)));w*=.94;p+=d;}
    gl_FragColor=vec4(vec3(s/11.),1.);}`,{t:v(),tD:v(),nf:v2(),sp:v2(),asp:f(1)});
  // oclusão em tela (só 'alta'): 10 amostras em espiral, meia resolução, normal pela profundidade
  const ssao=mat(LIN+`uniform vec2 px,tn;vec3 P(vec2 p){float z=lin(p);return vec3((p*2.-1.)*tn*z,-z);}
    void main(){vec3 c=P(u);if(-c.z>60.){gl_FragColor=vec4(1.);return;}
    vec3 a=P(u+vec2(px.x,0.))-c,b=c-P(u-vec2(px.x,0.)),e=P(u+vec2(0.,px.y))-c,g=c-P(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(e.z)<abs(g.z)?e:g));
    float rot=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.0058))))*6.283,R=.65,o=0.;vec2 rad=R/(tn*-c.z)*.5;
    for(int i=0;i<10;i++){float k=(float(i)+.5)/10.,an=float(i)*2.39996+rot;vec3 q=P(u+vec2(cos(an),sin(an))*rad*k)-c;float l=dot(q,q);o+=max(0.,dot(q,n)-.03)/(l+.06)*smoothstep(R*R*2.,0.,l);}
    float k=clamp(1.-o*.22,0.,1.);gl_FragColor=vec4(k,-c.z/80.,0.,1.);}`,{tD:v(),nf:v2(),px:v2(),tn:v2()});
  const aoBlur=mat(`uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,u).rg;float s=c.r,w=1.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.5:1.5,(i==0||i==2)?-1.5:1.5);vec2 q=texture2D(t,u+o*px).rg;float k=max(0.,1.-abs(q.g-c.g)*60./(c.g*8.+1.));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`,{t:v(),px:v2()});
  const fin=()=>mat(`uniform sampler2D t;uniform vec2 px;uniform vec3 shade,light,lift;uniform float sat,con,expo,vig,acc,hurt,sharp,focus;
  #ifdef DEPTH
  `+LIN+`uniform sampler2D tB,tS,tAO;uniform vec2 tn;uniform mat3 camR;uniform float camY,bl,dofK,aoK;uniform vec3 hazeC,sunH,sunD;uniform vec4 haze;uniform float rayK;
  #endif
  // curva filmica que preserva o matiz (ombro suave, sem amarelar)
  vec3 tone(vec3 c){c*=expo;float x=min(c.r,min(c.g,c.b)),off=x<.08?x-6.25*x*x:.04;c-=off;float pk=max(c.r,max(c.g,c.b));if(pk>.76){float d=.24,np=1.-d*d/(pk+d-.76);c*=np/pk;float g=1.-1./(.15*(pk-np)+1.);c=mix(c,vec3(np),g);}return clamp(c,0.,1.);}
  void main(){
    vec3 h=max(texture2D(t,u).rgb,0.);
    #ifdef SHARP
    {vec3 n=texture2D(t,u+vec2(0.,px.y)).rgb,s=texture2D(t,u-vec2(0.,px.y)).rgb,e=texture2D(t,u+vec2(px.x,0.)).rgb,w=texture2D(t,u-vec2(px.x,0.)).rgb;vec3 m=(n+s+e+w)*.25;float l=dot(h,vec3(.3,.6,.1)),lm=dot(m,vec3(.3,.6,.1));h*=1.+clamp((l-lm)/(l+lm+.03),-.25,.25)*sharp;}
    #endif
    #ifdef DEPTH
    {float z=lin(u),sky=step(.999999,texture2D(tD,u).x);vec3 vr=vec3((u*2.-1.)*tn,-1.);vec3 wd=camR*vr;float dist=z*length(vr);
      vec3 B=texture2D(tB,u).rgb;
      // foco suave no fundo: separa lutadores do cenário distante
      h=mix(h,B,smoothstep(14.,55.,dist)*dofK*(1.-sky*.6));
      #ifdef SSAO
      {vec2 a=texture2D(tAO,u).rg;h*=mix(1.,a.r,aoK*(1.-smoothstep(25.,55.,z)));}
      #endif
      // névoa por altura (integral ao longo do olhar) com cor do céu e do sol
      vec3 rd=wd/length(wd);float ry=rd.y*haze.z,dd=min(dist,160.);float k=abs(ry)>1e-4?(1.-exp(-ry*dd))/ry:dd;float fg=(1.-exp(-haze.x*exp(-max(-2.,camY-haze.y)*haze.z)*k))*haze.w;fg*=(1.-sky)*smoothstep(12.,45.,dist);
      float sn=max(0.,dot(rd,sunD));vec3 hc=mix(hazeC,sunH,sn*sn*sn*.7);h=mix(h,hc,clamp(fg,0.,.9));
      // brilho só do que é realmente luz
      float pk=max(B.r,max(B.g,B.b));h+=B*max(0.,pk-1.1)/(1.+pk)*bl;
      h+=texture2D(tS,u).r*sunH*rayK;}
    #endif
    vec3 c=pow(tone(h),vec3(1./2.2));
    float l=dot(c,vec3(.2126,.7152,.0722)),hot=smoothstep(.10,.40,c.r-max(c.g*.9,c.b));
    // sombras frias, luzes quentes, brancos limpos
    c*=mix(shade,light,smoothstep(.08,.72,l));
    l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,mix(sat,max(sat,1.14),hot*acc)*mix(1.,.55,focus));
    c=mix(c,c*c*(3.-2.*c),con);c=c+lift*(1.-c)*(1.-c);
    float d=length((u-.5)*vec2(1.,.92));c*=1.-(vig+focus*.3)*smoothstep(.36,.9,d);c=mix(c,vec3(.42,.03,.03),hurt*smoothstep(.25,.8,d)*.75);
    c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,
    {t:v(),px:v2(),shade:v3(),light:v3(),lift:v3(),sat:f(1),con:f(.2),expo:f(1),vig:f(.3),acc:f(.6),hurt:f(0),sharp:f(.5),focus:f(0),
     tD:v(),nf:v2(),tB:v(),tS:v(),tAO:v(),tn:v2(),camR:{value:new THREE.Matrix3()},camY:f(0),bl:f(.6),dofK:f(.7),aoK:f(.9),hazeC:v3(),sunH:v3(),sunD:v3(),haze:{value:new THREE.Vector4(.01,0,.15,1)},rayK:f(0)});
  let F=null;
  const q=new FullScreenQuad(),pass=(m,to)=>{q.material=m;R.setRenderTarget(to);q.render(R);};
  const dispose=()=>{for(const x of[rt,qa,qb,qc,ray,ao,ao2])x?.dispose();rt?.depthTexture?.dispose();qa=qb=qc=ray=ao=ao2=null;};
  const build=()=>{dispose();const s=R.getDrawingBufferSize(new THREE.Vector2()),low=G.quality==='baixa',hi=G.quality==='alta';
    rt=new THREE.WebGLRenderTarget(s.x,s.y,{type:THREE.HalfFloatType,samples:hi?4:2});
    if(!low){rt.depthTexture=new THREE.DepthTexture(s.x,s.y,THREE.UnsignedIntType);
      const mk=(k,o)=>new THREE.WebGLRenderTarget(Math.max(1,s.x>>k),Math.max(1,s.y>>k),{type:THREE.HalfFloatType,depthBuffer:false,...o});
      qa=mk(2);qb=mk(2);qc=mk(2);ray=mk(2);if(hi){ao=mk(1,{type:THREE.UnsignedByteType});ao2=mk(1,{type:THREE.UnsignedByteType});}}
    const def=low?{SHARP:1}:hi?{SHARP:1,DEPTH:1,SSAO:1}:{DEPTH:1,SHARP:1};
    const old=F;F=fin();F.defines=def;old?.dispose();F.uniforms.px.value.set(1/s.x,1/s.y);down.uniforms.px.value.set(1/s.x,1/s.y);if(ao){ssao.uniforms.px.value.set(1/(s.x>>1),1/(s.y>>1));aoBlur.uniforms.px.value.set(1/(s.x>>1),1/(s.y>>1));}};
  build();let foc=0,soft=0;const sv=new THREE.Vector3(),m3=new THREE.Matrix3(),size=new THREE.Vector2();
  return{rebuild:build,get uniforms(){return F.uniforms;},render(hurt=0){
    const k=G.look||LOOKS.dia,U=F.uniforms;U.shade.value.fromArray(k.shade);U.light.value.fromArray(k.light);U.lift.value.fromArray(k.lift);U.sat.value=k.sat;U.con.value=k.con;U.expo.value=k.exp;U.vig.value=k.vig;U.acc.value=k.acc;U.hurt.value=hurt;
    foc+=((G.focus||0)-foc)*.14;U.focus.value=foc;// G.focus 0..1: instante de finalização, cor recua e a cena fecha
    soft+=(Math.max(G.focus||0,G.state==='cut'||G.state==='dialog'?1:0)-soft)*.12;// fundo desfocado só em cutscene, diálogo e finalização
    const tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;R.setRenderTarget(rt);R.clear();R.render(scene,camera);
    U.t.value=rt.texture;
    if(G.quality!=='baixa'&&qa){
      // (o desfoque pequeno continua servindo ao brilho das luzes)
      const A=G.atmo,tanY=Math.tan(camera.fov*Math.PI/360),tanX=tanY*camera.aspect,D=rt.depthTexture;
      down.uniforms.t.value=rt.texture;pass(down,qa);
      const bp=(a,c,x,y)=>{blur.uniforms.t.value=a.texture;blur.uniforms.d.value.set(x,y);pass(blur,c);};bp(qa,qb,1/qa.width,0);bp(qb,qc,0,1/qa.height);
      U.tB.value=qc.texture;U.tD.value=D;U.nf.value.set(camera.near,camera.far);U.tn.value.set(tanX,tanY);U.camY.value=camera.position.y;
      U.camR.value.setFromMatrix4(camera.matrixWorld);
      let rays=0;
      if(A){U.hazeC.value.copy(A.haze);U.sunH.value.copy(A.sun);U.sunD.value.copy(A.dir);U.haze.value.set(A.density,A.base,A.falloff,A.max);U.dofK.value=A.dof*soft;U.bl.value=A.bloom;
        // sol na tela: raios só quando ele está à frente
        m3.setFromMatrix4(camera.matrixWorldInverse);sv.copy(A.dir).applyMatrix3(m3);
        if(sv.z<-.25&&A.rays>0){const sx=.5+.5*sv.x/(-sv.z*tanX),sy=.5+.5*sv.y/(-sv.z*tanY);
          if(sx>-.5&&sx<1.5&&sy>-.3&&sy<1.6){rays=A.rays*THREE.MathUtils.smoothstep(-sv.z,.25,.8);const s=shafts.uniforms;s.t.value=qa.texture;s.tD.value=D;s.nf.value.copy(U.nf.value);s.sp.value.set(sx,sy);s.asp.value=camera.aspect;pass(shafts,ray);}}}
      else{U.haze.value.set(0,0,.1,0);U.dofK.value=0;}
      U.rayK.value=rays;U.tS.value=ray.texture;
      if(ao){const s=ssao.uniforms;s.tD.value=D;s.nf.value.copy(U.nf.value);s.tn.value.set(tanX,tanY);pass(ssao,ao2);aoBlur.uniforms.t.value=ao2.texture;pass(aoBlur,ao);U.tAO.value=ao.texture;}
    }
    pass(F,null);R.toneMapping=tm;},dispose};
}
