// Peças reutilizáveis de corpo, roupa, armadura, cabelo e armas (espaço de repouso: 1,78 m, braços em A).
import {VS,Builder,TAU,S,mix,hex,mixc,mulc,noise,hash,table,mat4,aim} from './char_geo.js';
import {FACE,faceUV} from './char_face.js';
export {VS,FACE,faceUV,Builder,TAU,S,mix,hex,mixc,mulc,noise,hash,table,mat4,aim};
export const B={hips:0,spine:1,chest:2,neck:3,head:4,clL:5,uaL:6,faL:7,haL:8,clR:9,uaR:10,faR:11,haR:12,thL:13,shL:14,ftL:15,toL:16,thR:17,shR:18,ftR:19,toR:20,wpn:21,bow:22,str:23,arr:24};
export const NB=25;
const A=35*Math.PI/180;
export const AD=[Math.sin(A),-Math.cos(A)]; // direção do braço em repouso (x*lado, y)
export function joints(o={}){const sw=o.sw||.192,hw=o.hw||.095,al=o.al||1;const J=[];const set=(k,x,y,z)=>J[B[k]]=[x,y,z];
  set('hips',0,.97,0);set('spine',0,1.09,-.005);set('chest',0,1.25,-.012);set('neck',0,1.475,-.022);set('head',0,1.555,-.005);
  for(const[s,k]of[[1,'L'],[-1,'R']]){set('cl'+k,s*.045,1.425,-.01);const u=[s*sw,1.384,-.015];J[B['ua'+k]]=u;const e=[u[0]+s*AD[0]*.285*al,u[1]+AD[1]*.285*al,-.02];J[B['fa'+k]]=e;J[B['ha'+k]]=[e[0]+s*AD[0]*.255*al,e[1]+AD[1]*.255*al,-.012];
    set('th'+k,s*hw,.93,0);set('sh'+k,s*(hw+.004),.505,.012);set('ft'+k,s*(hw+.008),.088,-.012);set('to'+k,s*(hw+.012),.03,.10);}
  for(const k of['wpn','bow','str','arr'])set(k,0,0,0);J.al=al;J.sw=sw;return J;}
// ---- pesos
export const wTorso=J=>p=>{const y=p[1],ax=Math.abs(p[0]);const h=1-S(.98,1.09,y),c=S(1.13,1.28,y),sp=Math.max(0,1-h-c);const n=S(1.455,1.5,y)*(1-S(.07,.11,ax)),cl=S(.08,.17,ax)*S(1.30,1.42,y)*.75;const k=p[0]>0?B.clL:B.clR;return[B.hips,h,B.spine,sp,B.chest,c*(1-n)*(1-cl),B.neck,c*n,k,c*(1-n)*cl];};
export const wArm=(J,s)=>{const k=s>0?'L':'R',u=J[B['ua'+k]],al=J.al;return p=>{const t=(p[0]-u[0])*s*AD[0]+(p[1]-u[1])*AD[1];const a=S(-.05,.07,t),e=S(.285*al-.05,.285*al+.05,t),h=S(.54*al-.012,.54*al+.02,t);return[B['cl'+k],1-a,B['ua'+k],a*(1-e),B['fa'+k],e*(1-h),B['ha'+k],h];};};
export const wLeg=(J,s)=>{const k=s>0?'L':'R';return p=>{const y=p[1],h=S(.84,.97,y),kn=1-S(.45,.56,y),f=1-S(.075,.11,y);return[B.hips,h,B['th'+k],(1-h)*(1-kn),B['sh'+k],kn*(1-f),B['ft'+k],f];};};
// ---- tronco
export function torsoShape(rows){const t=table(rows);return(a,y,off=0)=>{const r=t(y),c=Math.cos(a),s=Math.sin(a);const rx=r[0]+off,rz=(c>0?r[1]:r[2])+off,e=.86;return[Math.sign(s)*Math.pow(Math.abs(s),e)*rx,y,Math.sign(c)*Math.pow(Math.abs(c),e)*rz-.008+(r[3]||0)];};}
export const TORSO=[[.86,.160,.112,.128],[.95,.162,.114,.130],[1.03,.146,.106,.110],[1.10,.144,.112,.110],[1.20,.166,.130,.124],[1.31,.196,.140,.134],[1.37,.204,.124,.128],[1.415,.188,.104,.116],[1.455,.128,.080,.096],[1.50,.068,.064,.070],[1.56,.056,.056,.058]];
export function torso(b,J,sh,o){const y0=o.y0??1.0,y1=o.y1??1.5,a0=o.a0??0,a1=o.a1??TAU,cl=!o.a1;
  b.surf(o.nu||(cl?18:9),o.nv||9,(u,v)=>{const a=a0+(a1-a0)*u,y=mix(y0,y1,v);let d=o.off||0;if(o.fold)d+=o.fold*noise(a*2.1+y*5,y*8+3)*S(y0,y0+.08,y)*(1-S(y1-.08,y1,y));if(o.puff)d+=o.puff*Math.exp(-(((y-1.12)/.05)**2));return sh(a,y,d);},
  {closed:cl,skin:wTorso(J),mat:o.mat,uv:[(a1-a0)*.17,y1-y0],col:typeof o.col==='function'?o.col:(u,v,p,n)=>mulc(o.col,ao(p,n))});}
export const ao=(p,n)=>.62+.38*S(.0,.35,p[1])*(1)*(.85+.15*n[1]);
// faixa colada ao tronco: path(v)->[ang,y]
export function band(b,J,sh,path,w,o){const q=o.nu||2,n=o.nv||16;b.surf(q,n,(u,v)=>{const p=path(v),p2=path(Math.min(1,v+.01)),p1=path(Math.max(0,v-.01));let da=(p2[0]-p1[0])*.16,dy=p2[1]-p1[1];const l=Math.hypot(da,dy)||1;da/=l;dy/=l;const s=(u-.5)*2*w*(o.wid?o.wid(v):1);const e=(1-(2*u-1)**4)*(o.th||.008);return sh(p[0]-dy*s/.16,p[1]+da*s,(o.off||.012)+e);},{skin:o.skin||wTorso(J),uv:[w*2,1.2],...o});}
// ---- manga
export function sleeve(b,J,s,o){const k=s>0?'L':'R',u0=J[B['ua'+k]],s0=(o.s0??-.05),s1=(o.s1??.5)*J.al,rt=table(o.rad),W=o.skin||wArm(J,s);const px=[s*-AD[1],AD[0]];
  b.surf(o.nu||9,o.nv||7,(u,v)=>{const t=mix(s0,s1,v),a=u*TAU+Math.PI/2,r=rt(t/J.al);let rx=r[0],rz=r[1]??rx;let f=1;if(o.fold)f+=o.fold*noise(a*1.4+t*16,t*22+s*5)*S(.02,.12,t);
    let x=Math.sin(a)*rx*f,z=Math.cos(a)*rz*f;let sag=0;if(o.sag&&x<0)sag=o.sag*S(s0+.1,s1,t)*(-x/rx);x-=sag;
    return[u0[0]+s*AD[0]*t+px[0]*x,u0[1]+AD[1]*t+px[1]*x,u0[2]+z];},
    {closed:true,vs:o.cuff?VS(o.nv||7,.90):undefined,skin:W,mat:o.mat,uv:[.55,(s1-s0)],col:typeof o.col==='function'?o.col:(u,v,p,n)=>mulc(o.col,(.80+.20*S(-.6,.5,n[1]))*(v>.96?.62:1))});}
// lâminas de armadura presas ao braço (sode) ou antebraço
export function sode(b,J,s,o){const k=s>0?'L':'R',u0=J[B['ua'+k]],n=o.n||4;const px=[s*-AD[1],AD[0]];const bone=o.bone??B['ua'+k];
  for(let i=0;i<n;i++){const t0=(o.t0??-.045)+i*(o.step||.052),h=(o.step||.052)*1.35,w=(o.w||.085)+i*.004,off=(o.off||.088)+i*(o.flare??.006);
    b.surf(o.q||5,2,(u,v)=>{const a=(u-.5)*(o.arc||2.0),t=t0+h*v,r=off+(v>.6?.006:0)-(v===0?.012:0);const x=Math.cos(a)*r+(o.lift||0)*(1-i/n),z=Math.sin(a)*w*1.15;return[u0[0]+s*AD[0]*t+px[0]*x,u0[1]+AD[1]*t+px[1]*x,u0[2]+z];},
    {skin:bone,mat:o.mat,uv:[.2,.06],vs:[0,.30,.301,.80,.801,1],col:(u,v)=>v>.8005?o.trim||o.col:v<=.3?mulc(o.col,.45):(o.lace&&Math.round(u*(o.q||5))%2)?o.lace:o.col});}}
// saia: n direções, 1 ou 2 fileiras de ossos. cfg guarda os índices
export function skirtBones(rig,o){const n=o.n||10,rows=o.rows||2,sk={n,rows,y0:o.y0??.98,y:[o.y1??.52,o.y2??.06],r:[o.r1??.235,o.r2??.29],rz:o.rz||1,first:rig.J.length,leg:o.leg||[.105,.10]};
  for(let r=0;r<rows;r++)for(let i=0;i<n;i++){const a=i/n*TAU;rig.J.push([Math.sin(a)*sk.r[r],sk.y[r],Math.cos(a)*sk.r[r]*sk.rz]);}rig.skirt=sk;return sk;}
export const wSkirt=sk=>(p,u,v,ang)=>{const a=((ang??Math.atan2(p[0],p[2]))/TAU+1)%1*sk.n,i=Math.floor(a),f=a-i,i0=sk.first+i%sk.n,i1=sk.first+(i+1)%sk.n,y=p[1];
  if(sk.rows===1||y>sk.y[0]){const t=S(sk.y0+.06,sk.y[0],y)*.55+.45*Math.min(1,Math.max(0,(sk.y0-y)/(sk.y0-sk.y[0])));return[B.hips,1-t,i0,t*(1-f),i1,t*f];}
  const t=Math.min(1,(sk.y[0]-y)/(sk.y[0]-sk.y[1]));return[i0,(1-t)*(1-f),i1,(1-t)*f,i0+sk.n,t*(1-f),i1+sk.n,t*f];};
export function skirt(b,sk,sh,o){const a0=o.a0??0,a1=o.a1??TAU,cl=o.a1==null,yT=o.yT??1.02,yB=o.yB??.045,np=o.pleats||0,W=wSkirt(sk);const ye=o.y1??sk.y[0];
  const rr=y=>y>ye?mix(1,0,(y-ye)/(yT-ye)):1;
  b.surf(o.nu||20,o.nv||5,(u,v)=>{const a=a0+(a1-a0)*u;let y=mix(yT,yB,v);if(o.hem)y+=o.hem(a,v)*v;const w=sh(a,Math.max(.9,y),o.off||.01);const rw=Math.hypot(w[0],w[2]);let R;
    if(y>sk.y[0])R=mix(rw,sk.r[0]+(o.off||0),S(yT-.02,sk.y[0]-.1,y));else R=mix(sk.r[0],sk.r[1],(sk.y[0]-y)/(sk.y[0]-sk.y[1]))+(o.off||0);if(sk.rows===1&&y<sk.y[0])R=sk.r[0]+(sk.y[0]-y)*.12+(o.off||0);
    if(np){const q=a/TAU*np,f=q-Math.floor(q);const saw=f<.72?f/.72:1-(f-.72)/.28;R+=(saw-.5)*(o.pd||.03)*S(0,.35,v)*(1+.3*noise(a*3,1));}
    if(o.fold)R+=o.fold*(Math.sin(a*7+1.3)*.5+noise(a*3.2,y*2.2)*.9+Math.sin(a*13+y*3)*.25)*S(0,.5,v);
    return[Math.sin(a)*R,y,Math.cos(a)*R*mix(1,sk.rz,S(yT,sk.y[0],y))];},
  {closed:cl,vs:VS(o.nv||5,.90),mat:o.mat,uv:[(a1-a0)*.27,yT-yB],skin:(p,u,v)=>W(p,u,v,a0+(a1-a0)*u),col:(u,v,p,n)=>{let c=typeof o.col==='function'?o.col(u,v,p):o.col;let k=mix(.80,1,S(0,.3,v));
    if(np){const a=a0+(a1-a0)*u,q=a/TAU*np,f=q-Math.floor(q);k*=f>.72?.45:.8+.28*f;}return mulc(c,k);}});}
// painel de lâminas (kusazuri) na direção a
export function tasset(b,sk,a,o){const W=wSkirt(sk),n=o.n||4,h=o.h||.075;const i=((a/TAU+1)%1)*sk.n;for(let r=0;r<n;r++){const y0=(o.y||.97)-r*h;
  b.surf(3,2,(u,v)=>{const w=(o.w||.085)*(1+r*.06),x=(u-.5)*2*w,y=y0-h*1.22*v,t=(o.y-y)/(n*h),R=mix(o.r0||.165,o.r1||.245,t)+(v===0?-.008:v>.6?.004:0)-x*x*1.2;const c=Math.cos(a),s=Math.sin(a);return[s*R+c*x,y,c*R*(o.rz||.92)-s*x];},
  {mat:o.mat,uv:[.18,.08],skin:p=>W(p,0,0,a),vs:[0,.26,.261,.82,.821,1],col:(u,v)=>v>.8205?o.trim||o.col:v<=.26?mulc(o.col,.45):(o.lace&&Math.round(u*3)%2)?o.lace:o.col});}}
// ---- pernas e pés
export function leg(b,J,s,o){const k=s>0?'L':'R',h=J[B['th'+k]],kn=J[B['sh'+k]],an=J[B['ft'+k]],r=table(o.rad||[[.07,.036,.04],[.16,.043,.05],[.34,.056,.062],[.48,.056,.06],[.56,.066,.068],[.78,.085,.088],[.96,.095,.1]]),y0=o.y0??.08,y1=o.y1??.95;
  b.surf(o.nu||9,o.nv||8,(u,v)=>{const y=mix(y1,y0,v),t=y>kn[1]?(h[1]-y)/(h[1]-kn[1]):1,t2=y<kn[1]?(kn[1]-y)/(kn[1]-an[1]):0,a=u*TAU,q=r(y);let x=mix(mix(h[0],kn[0],t),an[0],t2),z=mix(mix(h[2],kn[2],t),an[2],t2)-(y<.45?.012*Math.sin(Math.min(1,(.45-y)/.36)*Math.PI):0);const f=1+(o.fold||0)*noise(a*2,y*19)*1.4+(o.pleat?o.pleat*((Math.round(u*(o.nu||9))%2)-.5):0);return[x+Math.sin(a)*q[0]*f,y,z+Math.cos(a)*q[1]*f];},
  {closed:true,skin:wLeg(J,s),mat:o.mat,uv:[.35,y1-y0],col:(u,v,p,n)=>{const c=typeof o.col==='function'?o.col(p[1],u):o.col;return mulc(c,.7+.3*S(.2,.5,p[1]));}});}
export function foot(b,J,s,o){const k=s>0?'L':'R',an=J[B['ft'+k]],sc=o.sc||1;const f=(p)=>{const t=S(.07,.11,p[2]);return[B['ft'+k],1-t,B['to'+k],t];};
  const r=table([[-.075,.018,.012,.045],[-.055,.032,.05,.055],[0,.036,.062,.062],[.06,.042,.045,.045],[.115,.046,.03,.034],[.16,.036,.022,.026],[.182,.014,.01,.02]]);
  b.surf(8,6,(u,v)=>{const z=mix(-.075,.182,v),q=r(z),a=u*TAU,c=Math.cos(a),y=c>0?q[2]+(q[1])*.62*c:q[2]+Math.max(-q[2]+.012,q[2]*c);return[an[0]+(Math.sin(a)*q[0]+s*.006*S(.0,.15,z))*sc,Math.max(.012,y)*sc,an[2]+z*sc];},{closed:true,skin:f,mat:o.mat||[.8,0,1],uv:[.2,.25],col:o.col});
  if(o.sole)b.surf(8,3,(u,v)=>{const a=u*TAU,z=.055+Math.cos(a)*.142,x=Math.sin(a)*(.046+.008*Math.cos(a)),e=v===0||v===1?0:1;const y=v<.5?.018:0;return[an[0]+x*sc*e*1.04,y,an[2]+(e?z:.055)*sc];},{closed:true,skin:f,mat:[.95,0,5],uv:[.4,.3],col:o.sole});
  if(o.strap)for(const z of[.075])b.surf(4,2,(u,v)=>{const a=(u-.5)*Math.PI*1.15,q=r(z+v*.014);return[an[0]+Math.sin(a)*(q[0]+.004)*sc,(q[2]+q[1]*.62*Math.cos(a)+.004)*sc,an[2]+(z+v*.014+(z>.05?0:.012*Math.cos(a)))*sc];},{skin:f,mat:[.9,0,5],col:o.strap});}
// ---- mão semicerrada; ponto de pega = pulso + d*.082 + palma*.026
export const GRIP=[.082,.026];
export function hand(b,J,s,o){const k=s>0?'L':'R',w=J[B['ha'+k]],d=[s*AD[0],AD[1],0],pm=[s*AD[1],-AD[0]*1,0];/* palma p/ dentro */const sk=B['ha'+k],c=o.col,sc=o.sc||1;
  const P=(l,q,z)=>[w[0]+(d[0]*l+pm[0]*q)*sc,w[1]+(d[1]*l+pm[1]*q)*sc,w[2]+z*sc];const op={skin:sk,mat:o.mat||[.62,0,0],keep:1};
  // dorso chanfrado, bloco dos dedos dobrado em gancho com quatro facetas, polegar
  b.surf(6,4,(u,v)=>{const a=u*TAU+Math.PI/6,l=-.014+v*.094,r=[.027,.036,.043,.043,.036][Math.round(v*4)],t=[.022,.020,.018,.017,.013][Math.round(v*4)];return P(l,Math.sin(a)*t,Math.cos(a)*r);},{closed:true,...op,col:(u,v)=>mulc(c,.92+.08*v)});
  b.surf(8,4,(u,v)=>{const L=[[.066,-.013],[.096,-.006],[.104,.020],[.088,.044],[.062,.042]][Math.round(v*4)],z=(u-.5)*2*.040*(1-.10*v),kn=(Math.round(u*8)%2?1:.5)*.006*(v>0&&v<1?1:0),cv=1-.25*Math.abs(u-.5);return P(L[0]*cv+.008+kn,L[1]-kn*.4,z);},{...op,col:(u,v)=>mulc(c,Math.round(u*8)%2||v===0?1:.72)});
  b.tube([P(.012,.004,.027),P(.040,.022,.047),P(.070,.043,.030)],t=>.0145-.0045*t,{nu:5,nv:3,...op,col:c});}
// ---- cabeça
export const HC=[0,1.66,.004]; // centro
const G=(x,y,a,b)=>Math.exp(-(x*x/(a*a)+y*y/(b*b)));
// crânio e rosto em planos: maçãs, têmporas e mandíbula marcadas; os traços são pintados (char_face.js)
const HP_=table([[-1,.030,.074,.020],[-.90,.044,.088,.052],[-.72,.057,.091,.074],[-.48,.066,.089,.090],[-.20,.074,.086,.098],[.12,.0745,.088,.101],[.45,.072,.086,.099],[.74,.055,.066,.082],[.92,.031,.036,.050],[1,.004,.004,.006]]);
export function headPt(a,f,k=0){const sy=Math.sin(f),r=HP_(Math.max(-1,Math.min(1,sy))),c=Math.cos(a),s=Math.sin(a),e=c>0?.72:.92;let x=Math.sign(s)*Math.pow(Math.abs(s),e)*r[0],z=c>0?Math.pow(c,.80)*r[1]:-Math.pow(-c,.9)*r[2],y=sy*.118;if(c>.2&&sy>-.12&&sy<.16)z-=.005*(1-Math.abs(sy-.02)/.14)*S(.012,.03,Math.abs(x));const q=1+k;return[HC[0]+x*q,HC[1]+y*q,HC[2]+z*q];}
export function head(b,J,o){const c=o.col,F=o.face??FACE.ren;
  b.surf(o.nu||16,o.nv||11,(u,v)=>{const q=(u-.5)*2,a=Math.PI*Math.sign(q)*Math.pow(Math.abs(q),1.15);return headPt(a,Math.asin(Math.max(-1,Math.min(1,(v-.5)*2))));},{closed:true,keep:1,skin:B.head,mat:(u,v,p)=>[.58,0,p[2]>.012?7:0],uvf:p=>faceUV(F,p[0],p[1]-HC[1]),col:(u,v,p)=>mulc(c,p[2]<.012?.86:1)});
  // nariz em cunha
  {const y=HC[1],z=HC[2]+.082,V=[[0,y+.012,z+.004],[.0085,y-.034,z+.012],[0,y-.034,z+.027],[-.0085,y-.034,z+.012],[0,y-.046,z+.010]];const T=[[0,1,2],[0,2,3],[1,4,2],[2,4,3]];for(const t of T)b.surf(1,1,(u,v)=>v===0?V[t[0]]:u===0?V[t[1]]:V[t[2]],{skin:B.head,mat:[.58,0,0],col:mulc(c,t[1]===4||t[0]===2?.84:t[0]===0&&t[1]===1?.86:1.02)});}
  b.surf(9,4,(u,v)=>{const a=u*TAU,y=mix(1.440,1.590,v),r=mix(.074,.0515,Math.pow(v,.55));return[Math.sin(a)*r*(Math.cos(a)<0?1.12:1),y,Math.cos(a)*r*.98-.022+.010*v];},{closed:true,keep:1,skin:p=>{const t=S(1.485,1.575,p[1]);return[B.neck,1-t,B.head,t];},mat:[.6,0,0],col:(u,v)=>mulc(c,v>.7?.66:.84)});
  if(!o.noEars)for(const s of[1,-1])b.blob([s*.0755,HC[1]-.006,-.006],[.009,.029,.017],{skin:B.head,mat:[.6,0,0],col:mulc(c,.88),nu:5,nv:4});
}
export function hairCap(b,o){const line=o.line,k=o.k||.07;b.surf(o.nu||18,o.nv||6,(u,v)=>{const a=(u-.5)*TAU,yl=line(a);const f1=Math.asin(Math.max(-.99,Math.min(.99,yl/.118))),f=mix(Math.PI/2*.995,f1,v);return headPt(a,f,k*(1-.6*S(.85,1,v))+.018*noise(a*4,2)*(1-v));},{closed:true,keep:1,skin:B.head,mat:[.5,0,4],uv:[.9,.25],col:(u,v)=>mulc(o.col,(Math.round(u*18)%3?.85:1.35))});}
// ---- armas (no próprio referencial: pega na origem, +y para a ponta, +z o fio)
export function katana(b,bone,o={}){const L=o.L||.74,w=o.w||.0155,cur=o.cur??.035;const st=o.steel||hex(0xc3ccd4),gl=o.glow,cv=t=>-cur*t*t,crack=(u,v)=>o.ember?S(.10,.0,Math.abs(noise(u*5+3,v*26)))*S(-.35,.3,noise(u*2+7,v*9)):0;
  b.surf(8,8,(u,v)=>{const t=v<1?v*.93/.875*(v>.875?1:1):1,y=.055+L*t,tip=t>.93?1-(t-.93)/.07*.98:1;const pr=[[0,.0008],[.35,.0034],[.62,.0044],[1,.0032],[1,-.0032],[.62,-.0044],[.35,-.0034],[0,-.0008],[0,.0008]][Math.round(u*8)].map((x,i)=>i?x*(o.th||1):x);const wd=w*2*(1-.22*t);const zf=wd*.5;const sr=o.serr&&pr[0]>.8&&t<.93?.006*Math.abs((t*13)%1-.5)*2:0;let z=zf+sr-pr[0]*wd*(t>.93?mix(1,.5,(t-.93)/.07):1);if(t>.93)z=zf-pr[0]*wd*tip-(1-tip)*wd*.95;return[pr[1]*tip,y,z+cv(t)];},{skin:bone,mat:(u,v,p)=>{const e=Math.min(u,1-u);return gl&&(e<.13||o.ember)?[.4,.6,3,(e<.13?.22:0)+.5*crack(u,v)]:[e<.06?.5:.2,1,3];},uv:[.05,L],col:(u,v)=>{const e=Math.min(u,1-u);if(gl&&e<.13)return mixc(st,gl,.85);if(gl&&o.ember)return mixc(mulc(st,e<.3?1.2:.7),gl,crack(u,v));const c=e<.13?mulc(st,1.5+.3*Math.sin(v*70)):e<.3?st:mulc(st,.62);return o.chip&&hash(Math.round(v*16))>.7?mulc(c,.5):c;}});
  const brass=o.brass||hex(0xa87f3e);b.lathe([[.0,.045],[.034,.045],[.040,.048],[.040,.053],[.034,.056],[0,.056]],{nu:9,skin:bone,mat:[.38,1,3],col:o.guard||brass,shape:u=>1+.06*Math.cos(u*TAU*4)});
  const hl=o.H||.25;b.surf(10,8,(u,v)=>{const a=u*TAU,y=mix(.045,-hl+.045,v),r=1+.08*Math.sin(v*Math.PI)*-1+(v>.97?-.4:0);return[Math.sin(a)*.0125*r,y,Math.cos(a)*.0175*r];},{closed:true,skin:bone,mat:[.85,0,6],uv:[.1,.25],col:(u,v)=>{const d=Math.abs(((u*4+v*8)%1)-.5)+Math.abs(((u*4-v*8+20)%1)-.5);return v>.95?brass:d>.62?hex(0xb9ab92,.8):(o.wrap||hex(0x15151b));}});
  return{tip:.055+L,base:.10};}
export function scabbard(b,J,bone,c,d,o={}){b.at(aim(c,d,[0,.3,1]),()=>{const L=o.L||.8;const cur=-.035;b.tube([[0,-L,cur*1],[0,-L*.66,cur*.45],[0,-L*.33,cur*.11],[0,0,0]].map(p=>p),t=>[t<.02?.004:.0175,t<.02?.004:.0255],{nu:10,nv:10,up:[0,0,1],skin:bone,mat:[.32,0,3],col:(u,v)=>v<.07||v>.95?hex(0x9a7a42):(v>.7&&v<.74)||(v>.52&&v<.56)?hex(0x7c6a48):o.col||hex(0x14161c)});});}
export function yari(b,bone,o={}){const up=o.up||1.3,dn=o.dn||.8,r=o.r||.0135;b.tube([[0,-dn,0],[0,0,0],[0,up,0]],t=>r,{straight:1,nu:9,nv:4,skin:bone,mat:[.5,0,6],uv:[.1,2],col:(u,v)=>v<.03||v>.95?hex(0x6d5a36):o.col||hex(0x3a1a12)});
  const L=o.L||.26,w=o.w||.019,st=o.steel||hex(0xc3ccd4),bz=o.brass||hex(0xa87f3e),gl=o.glow;b.surf(4,8,(u,v)=>{const t=v,q=t<.18?mix(.45,1,t/.18):1-Math.pow((t-.18)/.82,1.6);const pr=[[0,1],[1,0],[0,-1],[-1,0],[0,1]][Math.round(u*4)];return[pr[0]*w*Math.max(.02,q)*.35,up+L*t,pr[1]*w*Math.max(.02,q)];},{skin:bone,mat:(u,v)=>gl&&Math.round(u*4)%2===0?[.4,.6,3,.2]:[.22,1,3],col:(u,v)=>Math.round(u*4)%2?mulc(st,.75):gl?mixc(st,gl,.8):mulc(st,1.35)});if(o.cross)for(const s of[1,-1])b.surf(6,7,(u,v)=>{const a=u*TAU,q=(1-Math.pow(v,1.5)*.97);return[Math.cos(a)*.006*q,up+.035+v*v*.055+Math.sin(a)*.014*q,s*(.008+v*.095)];},{closed:true,skin:bone,mat:[.25,1,3],col:mulc(st,1.1)});
  b.lathe([[r,up-.07],[r*1.5,up-.06],[r*1.4,up-.01],[r*1.9,up],[r*.9,up+.02]],{nu:10,skin:bone,mat:[.38,1,3],col:bz});
  if(o.deco){for(const t of[-dn+.18,-.30,.28,up-.42])b.lathe([[r,t-.03],[r*1.42,t-.025],[r*1.28,t],[r*1.42,t+.025],[r,t+.03]],{nu:6,skin:bone,mat:[.34,1,3],col:mulc(bz,.9)});b.lathe([[r,up-.24],[r*1.8,up-.20],[r*1.2,up-.14],[r*2,up-.085],[r*1.35,up-.04],[r,up-.01]],{nu:7,skin:bone,mat:[.3,1,3],col:mulc(bz,1.1)});}
  if(o.tassel)for(let i=0;i<5;i++){const a=i/5*TAU;b.ribbon([[Math.sin(a)*r,up-.05,Math.cos(a)*r],[Math.sin(a)*.03,up-.09,Math.cos(a)*.03],[Math.sin(a)*.03,up-.19,Math.cos(a)*.03]],t=>.012*(1-t*.5),[Math.cos(a),0,-Math.sin(a)],{nv:3,nu:1,skin:bone,mat:[.9,0,4],col:o.tassel});}
  return{tip:up+L,base:up-.25};}
export function club(b,bone,o={}){const L=o.L||.95,H=o.H||.42,r1=o.r||.05,ir=o.col||hex(0x3c3c42);
  b.lathe([[0,-H],[.026,-H],[.030,-H+.03],[.017,-H+.045],[.0165,.12],[.024,.14],[r1*.62,.2],[r1,L*.75],[r1*1.06,L*.97],[r1*.8,L],[0,L+.005]],{nu:8,skin:bone,mat:(u,v)=>v>.42?[.42,1,3]:[.9,0,6],uv:[.3,1.2],col:(u,v)=>v>.42?ir:(Math.round(v*10)%2?hex(0x33221a):hex(0x40291d))});
  for(let j=0;j<(o.rows||6);j++)for(let i=0;i<6;i++){const y=.26+j*(L-.32)/((o.rows||6)-1),a=(i+.5*(j&1))/6*TAU,R=mix(r1*.66,r1*1.02,S(.2,L*.75,y));b.at(aim([Math.sin(a)*R,y,Math.cos(a)*R],[Math.sin(a),.0,Math.cos(a)],[0,1,0]),()=>b.surf(4,2,(u,v)=>{const q=u*TAU,rr=[r1*.24,r1*.17,0][Math.round(v*2)],h=[-.004,r1*.16,r1*.3][Math.round(v*2)];return[Math.sin(q)*rr,h,Math.cos(q)*rr];},{closed:true,skin:bone,mat:[.35,1,3],col:mulc(ir,1.7)}));}
  if(o.ember)for(let j=0;j<4;j++)b.lathe([[r1*(.78+.08*j),.33+j*.16],[r1*(.80+.08*j)+.003,.337+j*.16],[r1*(.79+.08*j),.344+j*.16]],{nu:8,skin:bone,mat:[.8,0,0,1],col:hex(0xff5a14)});
  return{tip:L,base:.3};}
export function yumi(b,bow,str,arr,o={}){const cl=o.col||hex(0x2a1510);b.tube([[0,-.62,-.13],[0,-.52,-.035],[0,-.25,.03],[0,0,0],[0,.4,.055],[0,.85,.035],[0,1.13,-.06],[0,1.2,-.13]],t=>[.0125*(1-.5*Math.abs(t-.35)),.010],{nu:5,nv:12,skin:bow,mat:[.42,0,6],col:(u,v)=>(v*12|0)%4===0?(o.glow||hex(0xa08050)):(v>.3&&v<.4)?(o.wrap||hex(0x6a4a30)):cl});
  // corda: dois trechos, meio preso ao osso str (repouso em [0,.1,-.13])
  for(const[y]of[[-.62],[1.2]])b.surf(3,1,(u,v)=>{const a=u*TAU,q=v?[0,0,0]:[0,y,-.13];return[q[0]+Math.sin(a)*.0018,q[1],q[2]+Math.cos(a)*.0018];},{closed:true,skin:(p,u,v)=>v>.5?str:bow,mat:[.7,0,0],col:hex(0xd8d0bc)});
  b.tube([[0,0,0],[0,.45,0],[0,.88,0]],t=>.0038,{straight:1,nu:5,nv:2,skin:arr,mat:[.6,0,0],col:hex(0x7a6240)});b.surf(4,2,(u,v)=>{const a=u*TAU,r=[.004,.010,.0][Math.round(v*2)];return[Math.sin(a)*r*.4,.87+[0,.02,.075][Math.round(v*2)],Math.cos(a)*r];},{closed:true,skin:arr,mat:[.3,1,0],col:hex(0xaab2ba)});
  for(let i=0;i<3;i++){const a=i/3*TAU;b.surf(1,3,(u,v)=>[Math.sin(a)*u*.02,.02+v*.13+(u?-.015:0),Math.cos(a)*u*.02],{skin:arr,mat:[.9,0,0],col:hex(0xd8d2c4)});}}

export function broom(b,bone){b.tube([[0,-.62,0],[0,0,0],[0,.62,0]],()=>.0115,{straight:1,nu:7,nv:4,skin:bone,mat:[.7,0,6],col:hex(0x8a6a3c)});b.surf(9,6,(u,v)=>{const a=u*TAU,r=[.014,.026,.030,.045,.066,.078,.080][Math.round(v*6)];return[Math.cos(a)*r*(1+.10*noise(u*40,v*3)),.58+v*.34+(v>.95?.02*noise(u*50,1):0),Math.sin(a)*r*.55];},{closed:true,skin:bone,mat:[.95,0,5],uv:[3,.6],col:(u,v)=>v>.25&&v<.4?hex(0x7c2a20):mulc(hex(0xb08c50),v>.9?.6:.85+.3*noise(u*30,v)),keep:1});}
