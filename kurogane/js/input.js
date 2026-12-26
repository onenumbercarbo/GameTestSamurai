// Entrada unificada: teclado + mouse, gamepad e toque (a interface chama press/release/setMove/addLook).
import {clamp} from './util.js';
const KEYS={KeyJ:'light',KeyK:'heavy',KeyF:'guard',ShiftLeft:'sprint',Space:'dodge',KeyR:'bow',KeyE:'interact',KeyQ:'heal',Tab:'lock',KeyT:'lock',Escape:'pause',KeyP:'pause'};
const MENU={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',Enter:'ok',Space:'ok',Escape:'back'};
const PAD=['dodge','heavy','light','interact','guard','lock','bow','heavy','heal','pause','sprint','lock',null,null,null,null];
export function createInput(G,canvas){
  const down=new Set(),src=new Map(),edge=new Set(),relEdge=new Set(),wasd=new Set();
  const touch={x:0,y:0},pad={x:0,y:0,prev:[],axis:0};
  const I={move:{x:0,y:0},look:{x:0,y:0},device:G.isTouch?'touch':'kbm',menuHandlers:new Set(),
    held:n=>down.has(n),pressed:n=>edge.has(n),released:n=>relEdge.has(n),consume:n=>edge.delete(n),
    press(n,s='touch'){if(!src.has(n))src.set(n,new Set());const q=src.get(n);if(!q.size){edge.add(n);down.add(n);}q.add(s);},
    release(n,s='touch'){const q=src.get(n);if(!q||!q.delete(s))return;if(!q.size){down.delete(n);relEdge.add(n);}},
    setMove(x,y){touch.x=x;touch.y=y;I.device='touch';},          // y>0 = frente
    addLook(dx,dy){I.look.x+=dx;I.look.y+=dy;},                   // pixels
    menu(fn){I.menuHandlers.add(fn);return()=>I.menuHandlers.delete(fn);}, // fn('up'|'down'|'left'|'right'|'ok'|'back')
    lockPointer(){if(!G.isTouch&&canvas.requestPointerLock&&document.pointerLockElement!==canvas){try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch{}}},
    unlockPointer(){if(document.pointerLockElement)document.exitPointerLock();},
    reset(){down.clear();src.clear();edge.clear();relEdge.clear();wasd.clear();touch.x=touch.y=0;},
    poll(){
      let x=(wasd.has('KeyD')||wasd.has('ArrowRight')?1:0)-(wasd.has('KeyA')||wasd.has('ArrowLeft')?1:0);
      let y=(wasd.has('KeyW')||wasd.has('ArrowUp')?1:0)-(wasd.has('KeyS')||wasd.has('ArrowDown')?1:0);
      const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}
      x+=touch.x;y+=touch.y;
      let gp=null;try{gp=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected);}catch{}
      if(gp){
        const dz=v=>Math.abs(v)<.16?0:(v-Math.sign(v)*.16)/.84;
        const gx=dz(gp.axes[0]||0),gy=-dz(gp.axes[1]||0),rx=dz(gp.axes[2]||0),ry=dz(gp.axes[3]||0);
        x+=gx;y+=gy;I.look.x+=rx*16;I.look.y+=ry*11;
        if(gx||gy||rx||ry)I.device='pad';
        gp.buttons.forEach((b,i)=>{const p=b.pressed||b.value>.4,was=pad.prev[i];
          if(p&&!was){I.device='pad';if(PAD[i])I.press(PAD[i],'pad'+i);const m={12:'up',13:'down',14:'left',15:'right',0:'ok',1:'back'}[i];if(m)I.fireMenu(m);}
          if(!p&&was&&PAD[i])I.release(PAD[i],'pad'+i);pad.prev[i]=p;});
        const ax=Math.abs(gy)>.6?(gy>0?'up':'down'):Math.abs(gx)>.6?(gx>0?'right':'left'):0;
        if(ax&&ax!==pad.axis)I.fireMenu(ax);pad.axis=ax;
      }
      I.move.x=clamp(x,-1,1);I.move.y=clamp(y,-1,1);
    },
    fireMenu(k){for(const f of [...I.menuHandlers])f(k);},
    endFrame(){edge.clear();relEdge.clear();I.look.x=I.look.y=0;}
  };
  addEventListener('keydown',e=>{
    if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName||''))return;
    if(G.state!=='play'&&MENU[e.code]&&!e.repeat){if(I.menuHandlers.size)e.preventDefault();I.fireMenu(MENU[e.code]);}
    if(['Tab','Space','ArrowUp','ArrowDown'].includes(e.code)&&G.state==='play')e.preventDefault();
    if(e.repeat)return;I.device='kbm';wasd.add(e.code);if(KEYS[e.code])I.press(KEYS[e.code],e.code);
  });
  addEventListener('keyup',e=>{wasd.delete(e.code);if(KEYS[e.code])I.release(KEYS[e.code],e.code);});
  const MB={0:'light',1:'lock',2:'heavy',3:'guard',4:'bow'};let drag=false;
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;I.device='kbm';if(G.state!=='play')return;I.lockPointer();drag=true;if(MB[e.button])I.press(MB[e.button],'m'+e.button);});
  addEventListener('pointerup',e=>{if(e.pointerType==='touch')return;drag=false;if(MB[e.button])I.release(MB[e.button],'m'+e.button);});
  addEventListener('mousemove',e=>{if(G.state!=='play')return;if(document.pointerLockElement===canvas||drag){I.look.x+=e.movementX;I.look.y+=e.movementY;}});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('blur',()=>I.reset());
  return I;
}
