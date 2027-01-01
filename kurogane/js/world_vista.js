// Câmera nas regiões: dissolve o que fica entre ela e o herói e, na isométrica (16 m atrás), empurra a névoa para longe.
import {U} from './world_mat.js';
export const isoOn=G=>G.settings?.cameraMode==='iso30';
export const isoRecuo=G=>isoOn(G)?11:0;
export function focoHeroi(G,foco){const h=G.player?.pos||foco;U.uPl.value.set(h.x,h.y||0,h.z);return h;}
// o pedaço (esfera s) toca a faixa câmera→herói?
export function naFrente(s,c,h){const ax=h.x-c.x,az=h.z-c.z,qx=s.center.x-c.x,qz=s.center.z-c.z,t=Math.max(0,Math.min(1,(qx*ax+qz*az)/(ax*ax+az*az||1)));return Math.hypot(qx-ax*t,qz-az*t)-s.radius<1.6;}
