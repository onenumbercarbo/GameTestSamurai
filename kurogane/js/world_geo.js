// Construtor de geometria mesclada: caixas chanfradas, tubos, superfícies, telhados e rochas com cor por vértice.
import * as THREE from 'three';
const v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3(),nm=new THREE.Matrix3(),col=new THREE.Color();
const TAU=Math.PI*2;
export class Geo{
  constructor(rnd=Math.random){this.late=null;this.p=[];this.n=[];this.u=[];this.c=[];this.e=[];this.i=[];this.m=new THREE.Matrix4();this.stack=[];this.rnd=rnd;this.col=[1,1,1];this.ex=[0,0,0,0];this.baseY=null;this.aoH=.7;}
  // hq (media/alta): cantos arredondados, mais lados e telhas curvas; 'baixa' fica com a malha enxuta
  static hq=true;
  color(hex,j=.08){col.set(hex);const k=1+(this.rnd()-.5)*2*j;this.col=[col.r*k,col.g*k*(1+(this.rnd()-.5)*j*.5),col.b*k];return this;}
  mat(layer,moss=0,gloss=0,sway=0){this.ex=[layer,moss,gloss,sway];return this;}
  push(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){this.stack.push(this.m.clone());a.set(x,y,z);const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ'));this.m.multiply(new THREE.Matrix4().compose(a,q,typeof s==='number'?b.set(s,s,s):b.set(...s)));return this;}
  pop(){this.m=this.stack.pop();return this;}
  vert(x,y,z,nx,ny,nz,u,w,k=1){v.set(x,y,z).applyMatrix4(this.m);nm.setFromMatrix4(this.m);n.set(nx,ny,nz).applyMatrix3(nm).normalize();
    if(this.baseY!==null){const t=Math.min(1,Math.max(0,(v.y-this.baseY)/this.aoH));k*=.52+.48*t;}
    this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z);this.u.push(u,w);this.c.push(this.col[0]*k,this.col[1]*k,this.col[2]*k);this.e.push(...this.ex);return this.p.length/3-1;}
  quad(A,B,C,D,uw=1,vh=1,k=1){a.set(B[0]-A[0],B[1]-A[1],B[2]-A[2]);b.set(D[0]-A[0],D[1]-A[1],D[2]-A[2]);c.crossVectors(a,b).normalize();const{x,y,z}=c,i=this.vert(...A,x,y,z,0,0,k);this.vert(...B,x,y,z,uw,0,k);this.vert(...C,x,y,z,uw,vh,k);this.vert(...D,x,y,z,0,vh,k);this.i.push(i,i+1,i+2,i,i+2,i+3);return this;}
  // caixa centrada em x,z e apoiada em y=0 (cy=true centraliza); bev = chanfro
  box(w,h,d,{bev=0,cy=false,taper=1,us=1,jit=0,twist=0}={}){
    if(Geo.hq){const mn=Math.min(w,h,d);if(mn>.11&&Math.max(w,h,d)>.45)bev=Math.max(bev,Math.min(.045,mn*.2));}
    const X=w/2,Z=d/2,y0=cy?-h/2:0,y1=y0+h,s=us*.5,j=()=>jit?(this.rnd()-.5)*2*jit:0;
    const long=h>=w&&h>=d?1:w>=d?0:2,o=this.rnd()*7;
    const P=(sx,sy,sz)=>{const t=sy>0?taper:1;return[sx*X*t,sy>0?y1:y0,sz*Z*t];};
    const F=[[[1,0,0],[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,0,0],[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],[[0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[0,0,-1],[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[0,1,0],[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[0,-1,0],[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]];
    const jm={};const pt=(sx,sy,sz)=>{const k=sx+','+sy+','+sz;if(!jm[k]){const q=P(sx,sy,sz);jm[k]=[q[0]+j(),q[1]+(sy>0?j():0),q[2]+j()];}return jm[k];};
    const uvOf=(ax,p)=>{const x=p[0],y=p[1],z=p[2];let u,w2;if(ax===0){u=z;w2=y;}else if(ax===2){u=x;w2=y;}else{u=x;w2=z;}
      if(long===0&&ax!==0)[u,w2]=[w2,u];if(long===2&&ax===0)[u,w2]=[w2,u];return[u*s+o,w2*s+o*.37];};
    const cor=[];
    for(const f of F){const N=f[0],ax=N[0]?0:N[1]?1:2,ids=[];for(let q=1;q<5;q++){const g=f[q],p=pt(...g).slice();for(let t=0;t<3;t++)if(t!==ax)p[t]-=g[t]*Math.min(bev,(t===0?w:t===1?h:d)*.4);const[u,w2]=uvOf(ax,p);
        // normais levemente arredondadas suavizam o chanfro
        const k=ax===1&&N[1]<0?.55:1;const id=this.vert(p[0],p[1],p[2],N[0],N[1],N[2],u,w2,k);ids.push(id);cor.push([g,ax,id]);}
      this.i.push(ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]);}
    if(bev){const get=(g,ax)=>cor.find(q=>q[1]===ax&&q[0][0]===g[0]&&q[0][1]===g[1]&&q[0][2]===g[2])[2];
      const E=[];for(const s1 of[-1,1])for(const s2 of[-1,1]){E.push([[s1,s2,-1],[s1,s2,1],0,1],[[s1,-1,s2],[s1,1,s2],0,2],[[-1,s1,s2],[1,s1,s2],1,2]);}
      for(const[g0,g1,x0,x1]of E)this.i.push(get(g0,x0),get(g1,x0),get(g1,x1),get(g0,x0),get(g1,x1),get(g0,x1));
      for(const sx of[-1,1])for(const sy of[-1,1])for(const sz of[-1,1])this.i.push(get([sx,sy,sz],0),get([sx,sy,sz],1),get([sx,sy,sz],2));}
    return this;}
  // tubo ao longo de pontos [x,y,z] com raios
  tube(pts,rad,seg=7,{us=1,vs=1,cap=true,jit=0,k0=1,k1=1}={}){
    const up=new THREE.Vector3(),T=new THREE.Vector3(),X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3();let len=0;const R=t=>typeof rad==='number'?rad:Array.isArray(rad)?rad[t]:rad(t/(pts.length-1));
    if(Geo.hq&&seg>=5){let m=0;for(let q=0;q<pts.length;q++)m=Math.max(m,R(q));if(m>=.07)seg=Math.max(seg,Math.min(14,Math.round(seg*1.35)));}
    let first=0;for(let q=0;q<pts.length;q++){const A=pts[Math.max(0,q-1)],B=pts[Math.min(pts.length-1,q+1)];T.set(B[0]-A[0],B[1]-A[1],B[2]-A[2]).normalize();X.addScaledVector(T,-X.dot(T));if(X.lengthSq()<.01)X.set(0,0,1).addScaledVector(T,-T.z);X.normalize();Y.crossVectors(T,X);
      if(q)len+=Math.hypot(pts[q][0]-pts[q-1][0],pts[q][1]-pts[q-1][1],pts[q][2]-pts[q-1][2]);
      for(let s=0;s<=seg;s++){const an=s/seg*TAU,r=R(q)*(1+(jit&&s<seg?(this.rnd()-.5)*jit:0)),cx=Math.cos(an),sy=Math.sin(an);up.copy(X).multiplyScalar(cx).addScaledVector(Y,sy);const id=this.vert(pts[q][0]+up.x*r,pts[q][1]+up.y*r,pts[q][2]+up.z*r,up.x,up.y,up.z,s/seg*us,len*vs,k0+(k1-k0)*q/(pts.length-1));if(!q&&!s)first=id;}}
    const w=seg+1;for(let q=0;q+1<pts.length;q++)for(let s=0;s<seg;s++){const i=first+q*w+s;this.i.push(i,i+1,i+w+1,i,i+w+1,i+w);}
    if(cap)for(const e of[0,pts.length-1]){const p=pts[e],q=pts[e?e-1:1];T.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]).normalize();const ci=this.vert(...p,T.x,T.y,T.z,.5,.5),b0=first+e*w,ids=[];for(let s=0;s<seg;s++){const o=(b0+s)*3;this.p.push(this.p[o],this.p[o+1],this.p[o+2]);n.copy(T).applyMatrix3(nm.setFromMatrix4(this.m)).normalize();this.n.push(n.x,n.y,n.z);const an=s/seg*TAU;this.u.push(.5+Math.cos(an)*R(e)*.5,.5+Math.sin(an)*R(e)*.5);this.c.push(this.c[o],this.c[o+1],this.c[o+2]);this.e.push(...this.ex);ids.push(this.p.length/3-1);}
      for(let s=0;s<seg;s++)e?this.i.push(ci,ids[s],ids[(s+1)%seg]):this.i.push(ci,ids[(s+1)%seg],ids[s]);}
    return this;}
  cyl(r0,r1,h,seg=8,o){const R=Math.max(r0,r1);if(Geo.hq&&R>.1&&h>.12&&!o?.jit&&o?.cap!==false){const b=Math.min(.035,R*.2,h*.2),a=Math.min(b,r0*.5),c=Math.min(b,r1*.5);return this.tube([[0,0,0],[0,b,0],[0,h-b,0],[0,h,0]],[r0-a,r0,r1,r1-c],seg,o);}return this.tube([[0,0,0],[0,h,0]],[r0,r1],seg,o);}
  lathe(prof,seg=8,us=1){if(Geo.hq&&seg>=6&&seg<=12&&prof.some(q=>q[0]>.15))seg=Math.round(seg*1.4);const f=this.p.length/3,w=seg+1;let l=0;for(let q=0;q<prof.length;q++){const A=prof[Math.max(0,q-1)],B=prof[Math.min(prof.length-1,q+1)],dx=B[0]-A[0],dy=B[1]-A[1];if(q)l+=Math.hypot(prof[q][0]-prof[q-1][0],prof[q][1]-prof[q-1][1]);for(let s=0;s<=seg;s++){const an=s/seg*TAU;this.vert(Math.sin(an)*prof[q][0],prof[q][1],Math.cos(an)*prof[q][0],Math.sin(an)*dy,-dx,Math.cos(an)*dy,s/seg*us,l);}}
    for(let q=0;q+1<prof.length;q++)for(let s=0;s<seg;s++){const i=f+q*w+s;this.i.push(i,i+1,i+w+1,i,i+w+1,i+w);}return this;}
  surf(fn,nu,nv,{us=1,vs=1,k}={}){const f=this.p.length/3,w=nu+1,e=.01;for(let j=0;j<=nv;j++)for(let q=0;q<=nu;q++){const u=q/nu,t=j/nv,p=fn(u,t),pu=fn(Math.min(1,u+e),t),mu=fn(Math.max(0,u-e),t),pv=fn(u,Math.min(1,t+e)),mv=fn(u,Math.max(0,t-e));a.set(pu[0]-mu[0],pu[1]-mu[1],pu[2]-mu[2]);b.set(pv[0]-mv[0],pv[1]-mv[1],pv[2]-mv[2]);c.crossVectors(a,b).normalize();this.vert(p[0],p[1],p[2],c.x,c.y,c.z,u*us,t*vs,k?k(u,t):1);}
    for(let j=0;j<nv;j++)for(let q=0;q<nu;q++){const i=f+j*w+q;this.i.push(i,i+1,i+w+1,i,i+w+1,i+w);}return this;}
  // rocha/almofada deslocada por ruído
  blob(r,det,noise,{amp=.35,fr=1,sq=[1,1,1],flat=.0,off=0,us=.4,k}={}){const g=new THREE.IcosahedronGeometry(1,det),P=g.attributes.position,f=this.p.length/3,map=new Map(),pts=[];
    for(let q=0;q<P.count;q++){const x=P.getX(q),y=P.getY(q),z=P.getZ(q),ky=Math.round(x*999)+'_'+Math.round(y*999)+'_'+Math.round(z*999);let id=map.get(ky);if(id===undefined){id=pts.length;map.set(ky,id);
        let d=1+amp*(noise(x*fr+off+z*.7*fr,y*fr*1.2+z*fr*.8+off*2)+.5*noise(x*fr*2.3+off,(z-y)*fr*2.3));if(amp>.2){const s=Math.max(Math.abs(x*.9+y*.3),Math.abs(z*.85-y*.35),Math.abs(y*.9+x*.2));d*=.72+.28/Math.max(s,.62)*.8;}
        let Y=y*d*r*sq[1];if(flat&&Y<-flat*r)Y=-flat*r;pts.push([x*d*r*sq[0],Y,z*d*r*sq[2],0,0,0]);}
      this.i.push(f+id);}
    const T=this.i.length-P.count;for(let q=T;q<this.i.length;q+=3){const A=pts[this.i[q]-f],B=pts[this.i[q+1]-f],C=pts[this.i[q+2]-f];a.set(B[0]-A[0],B[1]-A[1],B[2]-A[2]);b.set(C[0]-A[0],C[1]-A[1],C[2]-A[2]);c.crossVectors(a,b);for(const o of[A,B,C]){o[3]+=c.x;o[4]+=c.y;o[5]+=c.z;}}
    for(const p of pts){const l=Math.hypot(p[3],p[4],p[5])||1;this.vert(p[0],p[1],p[2],p[3]/l,p[4]/l,p[5]/l,p[0]*us+p[2]*us*.5,p[1]*us+p[2]*us*.5,k?k(p):.62+.38*Math.min(1,Math.max(0,p[1]/r*.7+.6)));}g.dispose();return this;}
  // água de telhado com telhas em meia-cana: cumeeira em z=0,y=rise; beiral em z=run,y=0
  roofSlope(W,run,rise,{curve=1.32,lift=.12,pitch=.38,moss=.55,hex=0x4b5560,under=0x4a3626,det=1}={}){
    const Y=(x,t)=>rise*Math.pow(1-t,curve)+lift*Math.pow(Math.abs(x)/(W/2),3)*t,L=Math.hypot(run,rise);
    this.color(hex,.03).mat(8,moss,.35);const kk=[this.col[0]*.6,this.col[1]*.6,this.col[2]*.62];this.col=kk;this.surf((u,t)=>{const x=(u-.5)*W;return[-x,Y(x,t),run*t];},Math.max(2,Math.round(W/1.6)),3,{us:W*.5,vs:-L});
    const n0=Math.round(W/pitch),r=pitch*.37,sg=Geo.hq?3:2,nv=Geo.hq?3:2,ne=Geo.hq?6:4;
    const main_=this.i;if(this.late)this.i=this.late;for(let q=0;q<=n0;q++){const x0=(q/n0-.5)*(W-.08);this.color(hex,.13).mat(8,moss*(.75+this.rnd()*.5),.4);const j=(this.rnd()-.5)*.03;
      this.surf((u,t)=>{const an=u*Math.PI,x=x0+Math.cos(an)*r;return[x,Y(x0,t)+Math.sin(an)*r+.01+j*t,(run+.05)*t];},sg,nv,{us:.3,vs:-L});
      if(det>0){const yy=Y(x0,1)+.01+j,z=run+.055,ci=this.vert(x0,yy+.0,z,0,0,1,.1,.1,.9);let pr=-1;for(let s=0;s<=ne;s++){const an=s/ne*TAU,id=this.vert(x0+Math.cos(an)*r,yy+Math.sin(an)*r,z,0,0,1,.1,.1,1.1);if(s)this.i.push(ci,pr,id);pr=id;}}}
    this.i=main_;// forro de madeira
    this.color(under).mat(4,0,0);this.surf((u,t)=>{const x=(u-.5)*W;return[x,Y(x,t)-.1,run*t];},Math.max(2,Math.round(W/1.6)),3,{us:W*.5,vs:run,k:()=>.55});
    this.push(0,Y(0,1)-.12+lift*.12,run-.05).color(under).box(W,.1,.07,{cy:true}).pop();return this;}
  roof(W,run,rise,o={}){this.roofSlope(W,run,rise,o);this.push(0,0,0,Math.PI);this.roofSlope(W,run,rise,o);this.pop();
    const h=o.hex??0x4b5560,m=(o.moss??.55);this.color(h,.05).mat(5,m,.2);this.push(0,rise-.04,0).box(W+.08,.2,.26,{bev:.03,us:.6}).pop();this.color(h,.05).mat(8,m*.9,.35);this.tube([[-W/2-.1,rise+.2,0],[0,rise+.17,0],[W/2+.1,rise+.2,0]],.1,7,{us:.4,vs:1});
    for(const s of[-1,1]){this.color(h,.05).mat(5,m,.2);this.push(s*(W/2+.08),rise+.12,0).box(.12,.42,.36,{cy:true,bev:.05,taper:.7}).pop();}return this;}
  // detalhe: triângulos que somem na sombra e à distância
  detail(fn){const m=this.i;if(this.late)this.i=this.late;fn();this.i=m;return this;}
  get tris(){return(this.i.length+(this.late?.length||0))/3;}
  build(){const g=new THREE.BufferGeometry();if(this.late?.length){g.userData.early=this.i.length;this.i=this.i.concat(this.late);this.late=null;}const f=(k,a,s)=>g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(a),s));f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('color',this.c,3);f('ex',this.e,4);g.setIndex(this.p.length/3>65535?new THREE.BufferAttribute(new Uint32Array(this.i),1):new THREE.BufferAttribute(new Uint16Array(this.i),1));g.computeBoundingSphere();return g;}
}

// malha com triângulos de detalhe no fim do índice: a sombra e a distância desenham só a parte principal
export function lateRange(m,geo,g){const e=geo.userData.early;if(!e)return;m.userData.early=e;m.userData.far=false;m.onBeforeShadow=()=>geo.setDrawRange(0,e);m.onAfterShadow=()=>geo.setDrawRange(0,m.userData.far?e:Infinity);}
