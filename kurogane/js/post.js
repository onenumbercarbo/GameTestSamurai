// Pós-processamento enxuto: cena (HDR com MSAA) -> brilho em 1/4 -> uma única passada final (tom, paleta, nitidez, vinheta).
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {LOOKS} from './style.js';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat=(fs,uni)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:uni,depthTest:false,depthWrite:false,toneMapped:false});
export function createPost(G){
  const {renderer:R,scene,camera}=G,v=()=>({value:null});let rt=null,b=[];
  const bright=mat(`varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);vec3 s=min(texture2D(t,u+o*px).rgb,vec3(12.));c+=s*max(0.,max(s.r,max(s.g,s.b))-1.05)/(1.+max(s.r,max(s.g,s.b)));}gl_FragColor=vec4(c*.25,1.);}`,{t:v(),px:{value:new THREE.Vector2()}});
  const blur=mat(`varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,{t:v(),d:{value:new THREE.Vector2()}});
  const fin=mat(`varying vec2 u;uniform sampler2D t,b0,b1;uniform vec2 px;uniform vec3 lift,gain;uniform float sat,con,expo,vig,acc,hurt,bl,sharp,focus;
  vec3 aces(vec3 c){c*=expo;const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*(c/.6);c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(B*c,0.,1.);}
  vec3 at(vec2 p){return aces(max(texture2D(t,p).rgb,0.));}
  void main(){vec3 c=at(u);
    // nitidez adaptativa ao contraste (sem halos)
    vec3 n=at(u+vec2(0.,px.y)),s=at(u-vec2(0.,px.y)),e=at(u+vec2(px.x,0.)),w=at(u-vec2(px.x,0.));vec3 mn=min(c,min(min(n,s),min(e,w))),mx=max(c,max(max(n,s),max(e,w)));
    vec3 k=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.))*-sharp;c=clamp((c+(n+s+e+w)*k)/(1.+4.*k),0.,1.);
    c+=(texture2D(b0,u).rgb*.6+texture2D(b1,u).rgb*.5)*bl;
    c=pow(clamp(c,0.,1.),vec3(1./2.2));
    float l=dot(c,vec3(.2126,.7152,.0722)),hot=smoothstep(.06,.34,c.r-max(c.g*.82,c.b));// o vermelho e o laranja são o acento da cena
    c=mix(vec3(l),c,mix(sat,1.12,hot*acc)*mix(1.,.55,focus));c=c*gain+lift*(1.-c)*(1.-l);c=mix(c,c*c*(3.-2.*c),con);
    float d=length((u-.5)*vec2(1.,.92));c*=1.-(vig+focus*.3)*smoothstep(.34,.86,d);c=mix(c,vec3(.42,.03,.03),hurt*smoothstep(.25,.8,d)*.75);
    c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(c,1.);}`,
    {t:v(),b0:v(),b1:v(),px:{value:new THREE.Vector2()},lift:{value:new THREE.Vector3()},gain:{value:new THREE.Vector3(1,1,1)},sat:{value:1},con:{value:.3},expo:{value:1},vig:{value:.35},acc:{value:.6},hurt:{value:0},bl:{value:.5},sharp:{value:.16},focus:{value:0}});
  const q=new FullScreenQuad(),pass=(m,to)=>{q.material=m;R.setRenderTarget(to);q.render(R);};
  const build=()=>{rt?.dispose();b.forEach(x=>x.dispose());const s=R.getDrawingBufferSize(new THREE.Vector2()),o={type:THREE.HalfFloatType,depthBuffer:false};
    rt=new THREE.WebGLRenderTarget(s.x,s.y,{type:THREE.HalfFloatType,samples:G.quality==='alta'?4:2});
    const mk=k=>new THREE.WebGLRenderTarget(Math.max(1,s.x>>k),Math.max(1,s.y>>k),o);b=[mk(2),mk(2),mk(4),mk(4)];
    fin.uniforms.px.value.set(1/s.x,1/s.y);bright.uniforms.px.value.set(1/s.x,1/s.y);};
  build();const U=fin.uniforms;let foc=0;
  return{rebuild:build,uniforms:U,render(hurt=0){
    const k=G.look||LOOKS.dia;U.lift.value.fromArray(k.lift);U.gain.value.fromArray(k.gain);U.sat.value=k.sat;U.con.value=k.con;U.expo.value=k.exp;U.vig.value=k.vig;U.acc.value=k.acc;U.hurt.value=hurt;
    foc+=((G.focus||0)-foc)*.14;U.focus.value=foc;// G.focus 0..1: instante de finalização, cor recua e a cena fecha
    const tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;R.setRenderTarget(rt);R.clear();R.render(scene,camera);
    if(G.quality!=='baixa'){U.bl.value=.5;bright.uniforms.t.value=rt.texture;pass(bright,b[0]);const bp=(a,c,x,y)=>{blur.uniforms.t.value=a.texture;blur.uniforms.d.value.set(x,y);pass(blur,c);};
      bp(b[0],b[1],1/b[0].width,0);bp(b[1],b[0],0,1/b[0].height);bp(b[0],b[3],1/b[2].width,0);bp(b[3],b[2],0,1/b[2].height);U.b0.value=b[0].texture;U.b1.value=b[2].texture;}
    else{U.bl.value=0;U.b0.value=U.b1.value=null;}
    U.t.value=rt.texture;pass(fin,null);R.toneMapping=tm;}};
}
