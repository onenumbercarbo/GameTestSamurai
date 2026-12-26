// Rostos pintados: um atlas 4x4, traços a pincel sobre a cor da pele do vértice (o alfa diz quanto cobre).
import * as THREE from 'three';
export const FACE={ren:0,bandido0:1,bandido1:2,lanceiro:3,bruto:4,mascara:5,aldeao0:6,aldeao1:7,aluno0:8,aluno1:9,aluno2:10,aluno3:11,monge:12,arqueiro:13,lanceiro1:14,bruto1:15};
let tex=null;
export function faceAtlas(){if(tex)return tex;const N=256,c=document.createElement('canvas');c.width=c.height=N*4;const x=c.getContext('2d');x.lineCap='round';x.lineJoin='round';
  // o = {eye altura, w largura, tilt, brow [inclinação, espessura], iris, lip, shade, beard, scar, paint, closed, age}
  const F=(i,o)=>{x.save();x.beginPath();x.rect(i%4*N,(i/4|0)*N,N,N);x.clip();x.translate(i%4*N+N/2,(i/4|0)*N);const ey=118,ex=o.gap||39,ink=o.ink||'#1a100c';
    const poly=(p,f,a=1)=>{x.globalAlpha=a;x.fillStyle=f;x.beginPath();p.forEach((q,k)=>k?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fill();x.globalAlpha=1;};const sh=o.shade||'#7a3f2c';
    for(const s of[1,-1]){const X=v=>s*v;
      // planos de sombra: órbita, face, têmpora
      poly([[X(10),104],[X(30),96],[X(66),102],[X(70),118],[X(52),134],[X(22),134],[X(9),124]],sh,.30);poly([[X(60),134],[X(92),120],[X(96),176],[X(62),206],[X(50),176]],sh,s>0?.30:.16);
      if(o.blush)poly([[X(28),148],[X(50),138],[X(80),140],[X(72),160],[X(46),168]],o.blush,.16);
      const t=o.tilt??4,h=o.eye??8,w=o.w??17;
      if(o.closed){x.strokeStyle=ink;x.lineWidth=4.5;x.beginPath();x.moveTo(X(ex-w),ey+2);x.quadraticCurveTo(X(ex),ey+11,X(ex+w),ey);x.stroke();}
      else{poly([[X(ex-w),ey+4],[X(ex-5),ey-h],[X(ex+w*.6),ey-h-1],[X(ex+w+3),ey-t+1],[X(ex+w*.4),ey+h*.62],[X(ex-6),ey+h*.7]],'#e6dac6');x.fillStyle=o.iris||'#2c1a10';x.beginPath();x.ellipse(X(ex+1),ey-1,Math.min(7.2,h*.95),h*.95,0,0,7);x.fill();x.fillStyle='#0a0605';x.beginPath();x.arc(X(ex+1),ey-1,3.6,0,7);x.fill();x.fillStyle='#fff6e6';x.fillRect(X(ex+1)-(s>0?-1:3),ey-5,3,3);
        poly([[X(ex-w-3),ey+5],[X(ex-6),ey-h-2],[X(ex+w*.6),ey-h-3],[X(ex+w+8),ey-t-4],[X(ex+w+2),ey-t+3],[X(ex+w*.5),ey-h+3],[X(ex-5),ey-h+4]],ink);if(o.lash)poly([[X(ex+w),ey-t],[X(ex+w+13),ey-t-8],[X(ex+w+3),ey-t+5]],ink);}
      const[bt,bw]=o.brow||[0,7],by=o.by||97;poly([[X(ex-w-7),by+bt+2],[X(ex-2),by-bt*.2-bw*.7],[X(ex+w+12),by-bt*.45-2],[X(ex+w+9),by-bt*.45+2],[X(ex-1),by-bt*.2+bw*.5],[X(ex-w-5),by+bt+bw]],o.bc||ink,o.closed?.6:1);
      if(o.age){x.strokeStyle=sh;x.globalAlpha=.55;x.lineWidth=3;x.beginPath();x.moveTo(X(20),160);x.quadraticCurveTo(X(33),170,X(34),190);x.stroke();x.beginPath();x.moveTo(X(ex+22),ey+4);x.lineTo(X(ex+34),ey+9);x.moveTo(X(ex-10),ey+17);x.quadraticCurveTo(X(ex+4),ey+22,X(ex+16),ey+14);x.stroke();x.globalAlpha=1;}}
    // nariz: um lado em sombra, base escura
    poly([[4,104],[15,150],[17,160],[3,164],[2,140]],sh,.42);poly([[-15,161],[-5,165],[5,165],[15,161],[9,169],[-9,169]],sh,.40);
    // boca
    const m=o.mouth||0,L=o.lip||'#8a3a30',ww=o.mw||24;poly([[-ww,190+m],[-8,184],[0,187],[8,184],[ww,190+m],[10,191],[-10,191]],L,.85);poly([[-ww+5,192+m*.6],[0,193],[ww-5,192+m*.6],[10,203],[-10,203]],L,.60);x.strokeStyle='#2a0f0c';x.lineWidth=3;x.beginPath();x.moveTo(-ww-2,190+m);x.quadraticCurveTo(0,194,ww+2,190+m);x.stroke();poly([[-14,212],[14,212],[8,219],[-8,219]],sh,.30);
    if(o.beard){const b=o.beard;poly([[-100,140],[-74,172],[-40,178],[-28,182],[-26,206],[0,210],[26,206],[28,182],[40,178],[74,172],[100,140],[100,256],[-100,256]],b,o.ba||.55);poly([[-30,182],[-8,174],[8,174],[30,182],[14,182],[0,180],[-14,182]],b,o.ba||.55);}
    if(o.scar){x.strokeStyle='#c98a78';x.lineWidth=5;x.beginPath();x.moveTo(o.scar*58,84);x.lineTo(o.scar*44,158);x.stroke();}
    if(o.paint){poly([[-90,136],[90,136],[90,152],[-90,150]],o.paint,.85);}
    x.restore();};
  F(0,{eye:7.5,tilt:7,w:18,brow:[4,8],iris:'#3a2415',lip:'#8a4236',scar:0});F(1,{eye:6,tilt:3,brow:[9,11],beard:'#1c120d',ba:.42,scar:1});F(2,{eye:6.5,tilt:-1,brow:[7,9],age:1,paint:'#7a2418'});F(3,{eye:7,tilt:3,brow:[5,8]});F(14,{eye:6,tilt:4,brow:[7,9],beard:'#1a110c',ba:.35});
  F(4,{eye:5.5,tilt:0,brow:[11,14],beard:'#17100c',ba:.75,gap:36,by:101});F(15,{eye:5.5,tilt:2,brow:[12,13],scar:-1,paint:'#2a2a30',by:101});F(5,{eye:6.5,tilt:8,brow:[12,6],shade:'#2a1210'});
  F(6,{eye:8,tilt:-2,brow:[-3,6],age:1});F(7,{eye:9,tilt:3,brow:[-3,4],lash:1,lip:'#9c3a34',blush:'#c8604c'});F(8,{eye:9,tilt:4,brow:[3,7],iris:'#3a2415'});F(9,{eye:10,tilt:6,brow:[-1,4.5],lash:1,lip:'#a4483e',blush:'#d0685a',iris:'#4a3018'});F(10,{eye:7.5,tilt:3,brow:[7,10],scar:0});F(11,{eye:11,tilt:4,brow:[-5,4],lash:1,lip:'#a4483e',blush:'#d0685a',iris:'#3a4a30'});
  F(12,{closed:1,brow:[-5,3.5],lip:'#a05a50',age:1,blush:'#c98070',bc:'#8a807a'});F(13,{eye:6.5,tilt:7,brow:[5,7]});
  // rostos dos modelos esculpidos: traços curvos e sombra mínima (a forma vem da malha)
  const G=(i,o)=>{x.save();x.beginPath();x.rect(i%4*N,(i/4|0)*N,N,N);x.clip();x.clearRect(i%4*N,(i/4|0)*N,N,N);x.translate(i%4*N+N/2,(i/4|0)*N);const ey=117,ex=36,ink=o.ink||'#1c1009',h=o.eye||9,w=o.w||17,t=o.tilt??3;
    const soft=(cx,cy,rx,ry,col,a)=>{x.save();x.translate(cx,cy);x.scale(rx,ry);const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');x.globalAlpha=a;x.fillStyle=g;x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore();};
    for(const s of[1,-1]){const X=v=>s*v;soft(X(ex),ey-5,30,17,'#7a3a28',o.soft?.16:.30);soft(X(52),152,26,18,o.blush||'#b8503c',.20);
      const eye=()=>{x.beginPath();x.moveTo(X(ex-w),ey+2);x.bezierCurveTo(X(ex-w*.5),ey-h*1.05,X(ex+w*.45),ey-h*1.15,X(ex+w),ey-t);x.bezierCurveTo(X(ex+w*.45),ey+h*.62,X(ex-w*.4),ey+h*.72,X(ex-w),ey+2);x.closePath();};
      if(o.closed){x.strokeStyle=ink;x.lineCap='round';x.lineWidth=3.6;x.beginPath();x.moveTo(X(ex-w),ey+1);x.quadraticCurveTo(X(ex),ey+10,X(ex+w),ey-1);x.stroke();if(o.age){x.strokeStyle='#8a5040';x.lineWidth=1.8;x.globalAlpha=.55;x.beginPath();x.moveTo(X(ex+w+4),ey);x.lineTo(X(ex+w+13),ey+5);x.moveTo(X(ex-w*.6),ey+15);x.quadraticCurveTo(X(ex+3),ey+20,X(ex+w),ey+12);x.moveTo(X(19),165);x.quadraticCurveTo(X(31),174,X(32),192);x.stroke();x.globalAlpha=1;}}else{
      eye();x.fillStyle='#efe4d4';x.fill();x.save();eye();x.clip();x.fillStyle=o.iris||'#4a2a14';x.beginPath();x.arc(X(ex+.5),ey-1,h*.82,0,7);x.fill();x.fillStyle='#100806';x.beginPath();x.arc(X(ex+.5),ey-1,h*.42,0,7);x.fill();x.fillStyle='rgba(60,30,20,.35)';x.fillRect(X(ex)-w-2,ey-h-4,w*2+4,h*.75);x.fillStyle='#fff8ee';x.beginPath();x.arc(X(ex+.5)-2.4,ey-3.6,2,0,7);x.fill();x.restore();
      x.strokeStyle=ink;x.lineCap='round';x.lineWidth=o.lid||4.2;x.beginPath();x.moveTo(X(ex-w-1),ey+2);x.bezierCurveTo(X(ex-w*.5),ey-h*1.1,X(ex+w*.45),ey-h*1.22,X(ex+w+4),ey-t-2);x.stroke();
      x.lineWidth=1.6;x.globalAlpha=.55;x.beginPath();x.moveTo(X(ex-w*.6),ey+h*.62);x.quadraticCurveTo(X(ex+2),ey+h*.85,X(ex+w*.8),ey+h*.15);x.stroke();
      x.strokeStyle='#8a4a34';x.lineWidth=2;x.globalAlpha=o.soft?.28:.5;x.beginPath();x.moveTo(X(ex-w*.7),ey-h-2);x.quadraticCurveTo(X(ex),ey-h-9,X(ex+w),ey-t-6);x.stroke();x.globalAlpha=1;}
      const[bt,bw]=o.brow||[3,7],by=o.by||96;x.fillStyle=o.bc||ink;x.beginPath();x.moveTo(X(ex-w-3),by+bt+1);x.quadraticCurveTo(X(ex+1),by-bw*.9-bt*.2,X(ex+w+10),by-bt-1);x.quadraticCurveTo(X(ex+2),by-bt*.2+bw*.15,X(ex-w-2),by+bt+bw*.85);x.closePath();x.fill();}
    soft(0,150,12,30,'#ffd9b0',.14);soft(0,166,17,6,'#6a2e20',o.soft?.2:.34);
    const m=o.mouth||0,L=o.lip||'#a8584a';x.fillStyle=L;x.globalAlpha=.72;x.beginPath();x.moveTo(-21,189+m);x.quadraticCurveTo(-9,182,0,185.5);x.quadraticCurveTo(9,182,21,189+m);x.quadraticCurveTo(0,191,-21,189+m);x.fill();x.globalAlpha=.5;x.beginPath();x.moveTo(-18,191+m);x.quadraticCurveTo(0,204,18,191+m);x.quadraticCurveTo(0,193,-18,191+m);x.fill();x.globalAlpha=1;
    x.strokeStyle='#4a1e16';x.lineWidth=2.4;x.beginPath();x.moveTo(-22,189+m);x.quadraticCurveTo(-8,191,0,189.5);x.quadraticCurveTo(8,191,22,189+m);x.stroke();soft(0,211,18,6,'#6a2e20',.25);
    if(o.beard){x.save();x.fillStyle=o.beard;let q=11+i;const r=()=>(q=(q*16807)%2147483647)/2147483647;x.globalAlpha=.34;for(let k=0;k<900;k++){const a=(r()-.5)*150,b=170+r()*58;if(Math.abs(a)<24&&b<204&&b>181)continue;if(b<186&&Math.abs(a)>55)continue;x.fillRect(a,b,1.8,3);}x.restore();}
    if(o.scar){x.strokeStyle='#d8a090';x.lineWidth=3.5;x.globalAlpha=.8;x.beginPath();x.moveTo(o.scar*56,88);x.quadraticCurveTo(o.scar*50,125,o.scar*44,156);x.stroke();x.globalAlpha=1;}
    if(o.paint){x.strokeStyle=o.paint;x.globalAlpha=.6;x.lineWidth=5;for(const q of[1,-1])for(const k of[0,11]){x.beginPath();x.moveTo(q*38,140+k);x.lineTo(q*62,135+k);x.stroke();}x.globalAlpha=1;}
    x.restore();};
  G(0,{eye:8.8,tilt:3.5,w:17,brow:[3,6],lip:'#b06a58',lid:3.4,bc:'#2a1a12',soft:1});G(1,{eye:7.5,tilt:2,brow:[8,10],beard:'#1c120d',scar:1,lip:'#8a4a3c',mouth:3});G(2,{eye:7.8,tilt:0,brow:[7,9],paint:'#7a2418',lip:'#8a4a3c',mouth:2});
  G(3,{eye:7.8,tilt:3,brow:[5,8]});G(14,{eye:7,tilt:4,brow:[7,9],beard:'#1a110c'});G(4,{eye:6.8,tilt:0,w:15,brow:[9,12],beard:'#17100c',by:100});G(15,{eye:6.8,tilt:2,w:15,brow:[10,11],scar:-1,paint:'#2a2a30',beard:'#17100c',by:100});G(5,{eye:7,tilt:8,brow:[10,7]});
  G(6,{eye:8,tilt:-2,brow:[-2,6],lip:'#9a5a4a'});G(7,{eye:9.5,tilt:3,brow:[-2,4],lid:3.6,lip:'#b4504a',blush:'#d86a54',soft:1});G(8,{eye:9.8,tilt:4,brow:[2,6],soft:1});G(9,{eye:10.5,tilt:6,brow:[-1,4],lid:3.8,lip:'#b4544c',blush:'#d86a5a',iris:'#5a3418',soft:1});G(10,{eye:8.5,tilt:3,brow:[5,9],scar:0});G(11,{eye:11.5,tilt:4,brow:[-4,3.6],lid:3.6,lip:'#b4544c',blush:'#d86a5a',iris:'#46603a',soft:1});
  G(12,{closed:1,brow:[-4,3.2],lip:'#a86a60',blush:'#c98070',bc:'#9a928a',ink:'#5a3428',soft:1,age:1});G(13,{eye:7,tilt:7,brow:[5,7]});
  tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;}
// face plana -> atlas. x,y relativos ao centro da cabeça
export const faceUV=(i,x,y)=>[(i%4+.5+Math.max(-.49,Math.min(.49,x*4.6)))/4,1-((i/4|0)+.5-Math.max(-.49,Math.min(.49,(y+.008)*4.0)))/4];
