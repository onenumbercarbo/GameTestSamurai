// Oficina de malhas: tudo é uma "superfície" paramétrica costurada numa única geometria com pele (skin) e material por vértice.
import * as THREE from 'three';
export const TAU=Math.PI*2;
export const S=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
export const mix=(a,b,t)=>a+(b-a)*t;
const cc=new THREE.Color();
export const hex=(h,k=1)=>{cc.setHex(h,THREE.SRGBColorSpace);return[cc.r*k,cc.g*k,cc.b*k];};
export const mixc=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export const mulc=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
// ruído suave barato e determinístico
const h1=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s);};
export const hash=h1;
export const noise=(x,y=0)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=S(0,1,x-ix),fy=S(0,1,y-iy);const g=(a,b)=>h1(a+b*57.31);
  return mix(mix(g(ix,iy),g(ix+1,iy),fx),mix(g(ix,iy+1),g(ix+1,iy+1),fx),fy)*2-1;};
// tabela interpolada: rows=[[t,v1,v2..],..] suavizada
export function table(rows){const n=rows[0].length;const out=new Array(n);
  return t=>{let i=0;while(i<rows.length-2&&t>rows[i+1][0])i++;const a=rows[i],b=rows[i+1],p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+2)];
    const k=Math.min(1,Math.max(0,(t-a[0])/((b[0]-a[0])||1))),k2=k*k,k3=k2*k,d=b[0]-a[0];
    for(let j=1;j<n;j++){const m0=(b[j]-p[j])/((b[0]-p[0])||1)*d,m1=(q[j]-a[j])/((q[0]-a[0])||1)*d;
      out[j-1]=(2*k3-3*k2+1)*a[j]+(k3-2*k2+k)*m0+(-2*k3+3*k2)*b[j]+(k3-k2)*m1;}
    return out;};}
export class Builder{
  constructor(){this.p=[];this.n=[];this.uv=[];this.c=[];this.m=[];this.si=[];this.sw=[];this.ix=[];this.lx=[];this.M=null;this.v=new THREE.Vector3();}
  at(m,f){const o=this.M;this.M=o?o.clone().multiply(m):m;f();this.M=o;}
  // f(u,v)->[x,y,z]; o:{closed,skin,col,mat,uv:[su,sv]}
  surf(nu,nv,f,o){if(o.vs)nv=o.vs.length-1;const VV=j=>o.vs?o.vs[j]:j/nv;
    const w=nu+1,h=nv+1,P=new Float32Array(w*h*3),v=this.v,b0=this.p.length/3;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=(o.closed&&i===nu)?0:i/nu,r=f(u,VV(j));v.set(r[0],r[1],r[2]);if(this.M)v.applyMatrix4(this.M);v.toArray(P,(j*w+i)*3);}
    const N=new Float32Array(w*h*3);const g=(i,j,k)=>P[(j*w+i)*3+k];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      let i0=i-1,i1=i+1;if(o.closed){if(i0<0)i0=nu-1;if(i1>nu)i1=1;}else{i0=Math.max(0,i0);i1=Math.min(nu,i1);}
      let j0=Math.max(0,j-1),j1=Math.min(nv,j+1),nx,ny,nz,l=0;
      for(let q=0;q<2&&l<1e-9;q++){const jj=q?(j===0?1:j===nv?nv-1:j):j;
        const ax=g(i1,jj,0)-g(i0,jj,0),ay=g(i1,jj,1)-g(i0,jj,1),az=g(i1,jj,2)-g(i0,jj,2),bx=g(i,j1,0)-g(i,j0,0),by=g(i,j1,1)-g(i,j0,1),bz=g(i,j1,2)-g(i,j0,2);
        nx=ay*bz-az*by;ny=az*bx-ax*bz;nz=ax*by-ay*bx;l=Math.hypot(nx,ny,nz);}
      l=l||1;N[(j*w+i)*3]=nx/l;N[(j*w+i)*3+1]=ny/l;N[(j*w+i)*3+2]=nz/l;}
    // pólos: média da linha
    if(o.closed)for(const j of[0,nv]){let dx=0;for(let i=1;i<nu;i++)dx=Math.max(dx,Math.hypot(g(i,j,0)-g(0,j,0),g(i,j,1)-g(0,j,1),g(i,j,2)-g(0,j,2)));
      if(dx<1e-5){let a=0,b=0,c=0;for(let i=0;i<nu;i++){a+=N[(j*w+i)*3];b+=N[(j*w+i)*3+1];c+=N[(j*w+i)*3+2];}const l=Math.hypot(a,b,c)||1;for(let i=0;i<w;i++){N[(j*w+i)*3]=a/l;N[(j*w+i)*3+1]=b/l;N[(j*w+i)*3+2]=c/l;}}}
    const su=o.uv?o.uv[0]:1,sv=o.uv?o.uv[1]:1;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*3,u=i/nu,vv=VV(j),q=[P[k],P[k+1],P[k+2]];
      this.p.push(q[0],q[1],q[2]);this.n.push(N[k],N[k+1],N[k+2]);if(o.uvf){const t=o.uvf(q);this.uv.push(t[0],t[1]);}else this.uv.push(u*su,vv*sv);
      const c=typeof o.col==='function'?o.col(u,vv,q,[N[k],N[k+1],N[k+2]]):o.col;this.c.push(c[0],c[1],c[2]);
      const m=typeof o.mat==='function'?o.mat(u,vv,q):o.mat;this.m.push(m[0],m[1],m[2],m[3]||0);
      const s=typeof o.skin==='function'?o.skin(q,u,vv):o.skin;
      if(typeof s==='number'){this.si.push(s,0,0,0);this.sw.push(1,0,0,0);}
      else{let a=[];for(let t=0;t<s.length;t+=2)if(s[t+1]>.002)a.push([s[t],s[t+1]]);a.sort((x,y)=>y[1]-x[1]);a.length=Math.min(4,a.length);let W=0;for(const x of a)W+=x[1];
        for(let t=0;t<4;t++){this.si.push(a[t]?a[t][0]:0);this.sw.push(a[t]?a[t][1]/W:0);}}}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){if(o.vs&&o.vs[j+1]-o.vs[j]<.002)continue;const a=b0+j*w+i,b=a+1,c=a+w,d=c+1;
      const e=(x,y)=>Math.abs(this.p[x*3]-this.p[y*3])+Math.abs(this.p[x*3+1]-this.p[y*3+1])+Math.abs(this.p[x*3+2]-this.p[y*3+2])<1e-6;
      if(!e(a,b))this.ix.push(a,b,d);if(!e(c,d))this.ix.push(a,d,c);}
    // índice reduzido para personagens distantes (mesmos vértices, passo 2)
    let ext=0;for(let k=0;k<P.length;k+=3)ext=Math.max(ext,Math.abs(P[k]-P[0])+Math.abs(P[k+1]-P[1])+Math.abs(P[k+2]-P[2]));
    if(ext>.075||o.keep){const a2=nu>=6&&nu%2===0?2:nu>=9&&nu%3===0?3:1,b2=o.vs?1:nv>=4&&nv%2===0?2:nv>=9&&nv%3===0?3:1;for(let j=0;j<nv;j+=b2)for(let i=0;i<nu;i+=a2){const a=b0+j*w+i,b=a+a2,c=a+w*b2,d=c+a2;this.lx.push(a,b,d,a,d,c);}}
  }
  // elipsoide/superquádrica: centro, raios, expoente (1=elipse, menor=caixa arredondada)
  blob(c,r,o){const e=o.e||1,e2=o.e2||e,pw=(x,k)=>Math.sign(x)*Math.pow(Math.abs(x),k);
    const nu=o.nu||12,nv=o.nv||8;
    this.surf(nu,nv,(u,v)=>{const a=(u+(o.ph??.5/nu))*TAU,b=(v-.5)*Math.PI,cb=pw(Math.cos(b),e2);let x=pw(Math.sin(a),e)*cb*r[0],y=pw(Math.sin(b),e2)*r[1],z=pw(Math.cos(a),e)*cb*r[2];
      if(o.def){const d=o.def(x,y,z);x=d[0];y=d[1];z=d[2];}return[c[0]+x,c[1]+y,c[2]+z];},{...o,closed:true,uv:o.uv||[r[0]*4+r[2]*2,r[1]*3]});}
  // tubo ao longo de pontos; rad(t)->raio | [rx,ry]; up define o eixo ry
  tube(pts,rad,o){const cv=pts.length>2&&!o.straight?new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),false,'centripetal'):null;
    const A=new THREE.Vector3(),T=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),up=new THREE.Vector3(...(o.up||[0,0,1]));
    const n=o.nv||8,sd=o.nu||8,fr=[];let len=0;
    for(let j=0;j<=n;j++){const t=j/n;if(cv){cv.getPoint(t,A);cv.getTangent(t,T);}else{const s=t*(pts.length-1),i=Math.min(pts.length-2,Math.floor(s)),f=s-i;A.set(mix(pts[i][0],pts[i+1][0],f),mix(pts[i][1],pts[i+1][1],f),mix(pts[i][2],pts[i+1][2],f));T.set(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1],pts[i+1][2]-pts[i][2]).normalize();}
      X.crossVectors(up,T);if(X.lengthSq()<1e-6)X.set(1,0,0);X.normalize();Y.crossVectors(T,X);fr.push([A.x,A.y,A.z,X.x,X.y,X.z,Y.x,Y.y,Y.z]);if(j)len+=Math.hypot(A.x-fr[j-1][0],A.y-fr[j-1][1],A.z-fr[j-1][2]);}
    const g=o.shape;
    this.surf(sd,n,(u,v)=>{const F=fr[Math.round(v*n)],r=rad(v),a=u*TAU;let rx=r[0]??r,ry=r[1]??r;let c=Math.cos(a),s=Math.sin(a);if(o.sq){c=Math.sign(c)*Math.pow(Math.abs(c),o.sq);s=Math.sign(s)*Math.pow(Math.abs(s),o.sq);}
      const k=g?g(u,v):1;const x=c*rx*k,y=s*ry*k;return[F[0]+F[3]*x+F[6]*y,F[1]+F[4]*x+F[7]*y,F[2]+F[5]*x+F[8]*y];},{...o,closed:true,uv:o.uv||[(rad(.5)[0]??rad(.5))*TAU,len]});}
  // torno em torno do eixo y local: prof=[[r,y],...]
  lathe(prof,o){const n=prof.length-1;this.surf(o.nu||12,n,(u,v)=>{const p=prof[Math.round(v*n)],a=u*TAU,k=o.shape?o.shape(u,v):1;return[Math.sin(a)*p[0]*k,p[1],Math.cos(a)*p[0]*k*(o.flat||1)];},{...o,closed:true});}
  // fita (cabelo, faixas): pontos, largura(t), direção da largura, leve curvatura
  ribbon(pts,wid,side,o){const cv=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),false,'centripetal');const A=new THREE.Vector3(),T=new THREE.Vector3(),X=new THREE.Vector3(...side).normalize(),N=new THREE.Vector3();
    const n=o.nv||8,q=o.nu||2,b=o.bow??.25;
    if(o.th){this.surf(o.nu||6,n,(u,v)=>{cv.getPoint(v,A);cv.getTangent(v,T);N.crossVectors(T,X).normalize();const w=wid(v),a=u*TAU,s=Math.cos(a),k=(1-s*s)*w*b+Math.sin(a)*o.th*(1-.6*S(.8,1,v));return[A.x+X.x*s*w+N.x*k,A.y+X.y*s*w+N.y*k,A.z+X.z*s*w+N.z*k];},{uv:[wid(.4)*2,cv.getLength()],...o,closed:true});return;}
    this.surf(q,n,(u,v)=>{cv.getPoint(v,A);cv.getTangent(v,T);N.crossVectors(T,X).normalize();const w=wid(v),s=(u-.5)*2,k=(1-s*s)*w*b;return[A.x+X.x*s*w+N.x*k,A.y+X.y*s*w+N.y*k,A.z+X.z*s*w+N.z*k];},{uv:[wid(.4)*2,cv.getLength()],...o});}
  build(){const g=new THREE.BufferGeometry(),F=(a,n)=>new THREE.Float32BufferAttribute(a,n);
    g.setAttribute('position',F(this.p,3));g.setAttribute('normal',F(this.n,3));g.setAttribute('uv',F(this.uv,2));g.setAttribute('color',F(this.c,3));
    g.setAttribute('amat',new THREE.Uint8BufferAttribute(this.m.map((x,i)=>i%4===2?x*25:Math.round(Math.min(1,Math.max(0,x))*255)),4,true));
    g.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(this.si,4));g.setAttribute('skinWeight',F(this.sw,4));g.setIndex(this.ix);
    g.userData.tris=this.ix.length/3;const l=new THREE.BufferGeometry();for(const k in g.attributes)l.setAttribute(k,g.attributes[k]);l.setIndex(this.lx);l.userData.tris=this.lx.length/3;g.userData.low=l;return g;}
}
// linhas de v com corte seco em `c` (barra, debrum): cor chapada dos dois lados
export const VS=(n,...c)=>{const o=[];let a=0;for(const k of[...c,1]){const m=k===1&&c.length?1:Math.max(1,Math.round(n*(k-a)));for(let i=0;i<=m;i++)o.push(a+(k-a)*i/m+(i===0&&a>0?.001:0));a=k;}return o;};
export const mat4=(p=[0,0,0],r=[0,0,0],s=1)=>new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r,'YXZ')),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s));
// matriz que leva +y local para a direção d, com z local perto de e
export const aim=(p,d,e=[0,0,1])=>{const y=new THREE.Vector3(...d).normalize(),z=new THREE.Vector3(...e);z.addScaledVector(y,-z.dot(y));if(z.lengthSq()<1e-6)z.set(1,0,0).addScaledVector(y,-y.x);z.normalize();const x=new THREE.Vector3().crossVectors(y,z);return new THREE.Matrix4().makeBasis(x,y,z).setPosition(...p);};
