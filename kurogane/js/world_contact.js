// Sombra de contato (oclusão analítica): manchas macias sob os pés e o corpo de cada personagem e no encontro
// dos objetos com o chão. Um único lote instanciado, multiplicado sobre a cena.
import * as THREE from 'three';
import {lightCharacter} from './world_charlight.js';
const N_DYN=72;
export function createContacts(G,L,group,cut=70){
  const stat=L.colliders.filter(c=>c.y1-c.y0>1.2&&(c.t?c.hw<6:c.r<3)),n=N_DYN+stat.length;
  const g=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),a=new THREE.InstancedBufferAttribute(new Float32Array(n*2),2);g.setAttribute('k',a);// k = (força, retangular)
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,
    vertexShader:'attribute vec2 k;varying vec2 u,w;varying float d;void main(){u=position.xz;w=k;vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader:'varying vec2 u,w;varying float d;void main(){float r=mix(length(u),max(abs(u.x),abs(u.y)),w.y);float s=1.-smoothstep(mix(.0,.45,w.y),1.,r);s=s*s*(3.-2.*s)*w.x*(1.-smoothstep(28.,55.,d));gl_FragColor=vec4(1.-s*vec3(.92,.88,.76),1.);}'});
  const im=new THREE.InstancedMesh(g,m,n);im.frustumCulled=false;im.renderOrder=1;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(im);
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3(),nr=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),yq=new THREE.Quaternion(),v=new THREE.Vector3();
  const put=(i,x,y,z,sx,sz,yaw,str,box)=>{nr.set(L.heightAt(x-.3,z)-L.heightAt(x+.3,z),.6,L.heightAt(x,z-.3)-L.heightAt(x,z+.3)).normalize();q.setFromUnitVectors(UP,nr).multiply(yq.setFromAxisAngle(UP,yaw));M.compose(p.set(x,y+.025,z),q,s.set(sx,1,sz));im.setMatrixAt(i,M);a.array[i*2]=str;a.array[i*2+1]=box;};
  stat.forEach((c,i)=>{const y=L.heightAt(c.x,c.z);if(c.t)put(N_DYN+i,c.x,y,c.z,c.hw+.42,c.hd+.42,Math.atan2(c.s,c.c),.42,1);else{const r=c.r*1.5+.3;put(N_DYN+i,c.x,y,c.z,r,r,0,.55,0);}});
  let list=[],scan=0,count=0;
  return{update(dt){
    scan-=dt;if(scan<=0||G.scene.children.length!==count){scan=.5;count=G.scene.children.length;list=[];for(const o of G.scene.children){if(!o.isGroup||o===group)continue;const mesh=o.children.find(c=>c.isSkinnedMesh);o.traverse(c=>{if(c.isSkinnedMesh&&c.userData.cast0===undefined)c.userData.cast0=c.castShadow;});if(mesh&&mesh.skeleton.bones.length>20){list.push(mesh);lightCharacter(mesh);}}}
    // sombra projetada só perto (a de contato continua); além do corte a névoa já escondeu o personagem
    const C=G.player?G.player.pos:G.camera.position;for(const first of list){const o=first.parent;if(!o)continue;const d=Math.hypot(o.position.x-C.x,o.position.z-C.z);
      for(const c of o.children){if(d>cut&&c.visible){c.visible=false;c.userData.hid=true;}else if(d<=cut&&c.userData.hid){c.visible=true;c.userData.hid=false;}
        if(!c.isSkinnedMesh)continue;c.castShadow=c.userData.cast0!==false&&d<(G.quality==='baixa'?0:18);// na 'baixa' fica só a sombra de contato
       }}
    let i=0;for(const mesh of list){if(i>N_DYN-3)break;if(!mesh.visible||!mesh.parent?.visible)continue;const b=mesh.skeleton.bones,W=mesh.matrixWorld;mesh.updateWorldMatrix(true,false);// ossos vivem no espaço da malha (bindMode 'detached')
      
      v.setFromMatrixPosition(b[0].matrixWorld).applyMatrix4(W);const gy=L.heightAt(v.x,v.z),hh=Math.max(0,v.y-gy),sc=mesh.scale.x;
      put(i++,v.x,gy,v.z,.62*sc,.62*sc,0,.42*Math.max(.25,1-Math.max(0,hh-1)*.8),0);
      for(const f of[16,20]){v.setFromMatrixPosition(b[f].matrixWorld).applyMatrix4(W);const y=L.heightAt(v.x,v.z),k=Math.max(0,1-Math.max(0,v.y-y-.06)/.4);if(k>0)put(i++,v.x,y,v.z,.21*sc,.21*sc,0,.62*k,0);}}
    for(;i<N_DYN;i++){a.array[i*2]=0;}
    im.instanceMatrix.needsUpdate=true;a.needsUpdate=true;},
    dispose(){g.dispose();m.dispose();im.dispose();}};
}
