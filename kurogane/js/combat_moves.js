// Golpes de Ren: correntes de leves com variações espelhadas, combos por sequência, situações e finalizações.
// hit = fração do acerto · link = s após o acerto para encadear · react = reação no inimigo · mo = tipo de deslocamento
const S={range:2.35,cost:7,push:.45,stop:.045};
const mk=(id,anim,alt,dur,hit,link,base,posture,o)=>({...S,id,anim,alt,dur,hit,link,base,posture,...o});
// ---- lâmina: cada passo tem duas formas; nunca a mesma animação duas vezes seguidas
export const BLADE=[
  [mk('l1','light1','light1',.44,.4,.1,16,8,{half:1.15,tilt:.45,reach:2.6,react:'l'}),mk('l1b','light1b','light2',.44,.4,.1,16,8,{half:1.15,tilt:-.45,reach:2.6,react:'r'})],
  [mk('l2','light2','light2',.44,.4,.1,18,9,{half:1.2,tilt:-.45,reach:2.4,react:'r'}),mk('l2b','light2b','light1',.44,.4,.1,18,9,{half:1.2,tilt:.35,reach:2.4,react:'l'})],
  [mk('l3','light3','light3',.54,.42,.13,24,13,{range:2.5,half:1.1,tilt:1.25,reach:2.6,react:'head',third:true,stop:.06}),mk('l3b','light3b','light3',.54,.42,.13,24,13,{range:2.5,half:1.1,tilt:-1.1,reach:2.6,react:'gut',third:true,stop:.06})],
  [mk('l4','light4','light2',.48,.4,.12,21,10,{half:1.2,tilt:-.2,reach:2.4,react:'gut'}),mk('l4b','light2b','light1',.48,.4,.12,21,10,{half:1.2,tilt:.2,reach:2.4,react:'l'})],
  [mk('l5','light5','light3',.74,.45,.24,34,20,{range:2.6,half:Math.PI,tilt:.05,reach:2.4,react:'push',push:1.7,stop:.085,cost:10,combo:'corrente',ring:true})]];
// ---- lança: estocadas em linha, varrida no 3º e no 5º
export const SPEAR=[
  [mk('y1','yari1','thrust',.48,.42,.11,16,9,{line:.95,tilt:1.4,reach:2.2,react:'gut'}),mk('y1b','yari1b','thrust',.48,.42,.11,16,9,{line:.95,tilt:1.2,reach:2.2,react:'head'})],
  [mk('y2','yari2','thrust',.46,.42,.11,18,10,{line:.95,tilt:1.4,reach:2,react:'head'}),mk('y2b','yari2b','thrust',.46,.42,.11,18,10,{line:.95,tilt:1.6,reach:2,react:'gut'})],
  [mk('y3','yari3','sweep',.66,.46,.16,25,15,{range:2.15,half:1.9,tilt:.1,reach:1.6,react:'l',sweep:true,third:true,push:1,stop:.06})],
  [mk('y4','yari4','thrust',.5,.42,.12,21,11,{line:1,tilt:1.4,reach:2.4,react:'gut'})],
  [mk('y5','yari5','sweep',.82,.48,.25,34,20,{range:2.2,half:2.4,tilt:.05,reach:1.4,react:'push',sweep:true,push:1.8,stop:.085,cost:10,combo:'chuva'})]];
export const PIERCE=mk('y3p','yari4','thrust',.62,.44,.16,26,16,{range:2.9,line:1.1,tilt:1.4,reach:1.8,react:'head',third:true,pierce:true,push:1.4,stop:.08});
const H={cost:16,heavy:true,tilt:1.5,react:'head',stop:.1,push:2};
export const HEAVY=[mk('h1','heavy','heavy',.7,.42,.2,36,24,{...H,range:2.75,half:.95,reach:3}),mk('h2','heavy2','heavy',.7,.42,.2,36,24,{...H,range:2.75,half:.95,reach:3,tilt:.6,react:'gut'})];
export const YHEAVY=[mk('yh','yari_heavy','jumpslam',.8,.5,.22,38,25,{...H,range:2.3,half:.85,reach:4.2,push:2.2})];
// ---- combos (chave = id em COMBOS de home_data2)
const C={cost:14,heavy:true,stop:.1};
export const COMBO={
  ceifa:mk('ceifa','k_trip','sweep',.62,.44,.24,24,16,{...C,range:2.7,half:1.35,tilt:-.1,low:true,reach:2,react:'trip',push:.6}),
  garra:mk('garra','k_launch','heavy',.62,.44,.16,28,20,{...C,range:2.5,half:.95,tilt:1.9,reach:2.2,react:'launch',push:.35}),
  roda:mk('roda','k_spin','sweep',.98,.3,.26,20,13,{...C,cost:18,range:2.8,half:Math.PI,tilt:.05,reach:1.2,react:'push',push:1.1,hits:[.3,.58],ring:true,stop:.06}),
  dobra:mk('dobra','k_cross','light3',.62,.46,.18,36,18,{...C,line:1.7,tilt:.1,mo:'through',reach:4.6,react:'r',push:.2}),
  gancho:mk('gancho','y_trip','sweep',.68,.46,.22,22,17,{...C,line:1.3,tilt:-.1,low:true,reach:1.6,react:'trip',push:-.7}),
  salto:mk('salto','y_vault','jumpslam',.82,.52,.24,34,22,{...C,range:1.6,half:.9,tilt:1,reach:2.8,react:'far',push:3.4,stop:.12}),
  moinho:mk('moinho','y_spin','sweep',1.02,.3,.26,19,13,{...C,cost:18,range:2.2,half:Math.PI,tilt:.05,reach:.9,react:'push',push:1.5,hits:[.3,.58],sweep:true,ring:true,stop:.06}),
  recuo:mk('recuo','y_retreat','thrust',.74,.54,.2,36,20,{...C,line:1.1,tilt:1.4,mo:'retreat',reach:0,react:'gut',push:1.4,far2:true})};
export const DASH={lamina:mk('arranque','k_dash','light3',.52,.5,.12,24,13,{half:1.1,tilt:.2,reach:5.4,look:6.6,react:'l',push:1,cost:9,combo:'arranque',stop:.06}),
  lanca:mk('arranque','y_dash','thrust',.54,.5,.12,24,13,{line:1.1,tilt:1.4,reach:5.2,look:6.6,react:'gut',push:1,cost:9,combo:'arranque',stop:.06})};
export const BACK={lamina:mk('passo_atras','k_back','light2',.56,.34,.2,18,9,{half:1.2,tilt:-.3,mo:'away',reach:.7,react:'r',push:.7,combo:'passo_atras'}),
  lanca:mk('passo_atras','y_back','thrust',.58,.36,.2,18,10,{line:1.1,tilt:1.4,mo:'away',reach:.6,react:'gut',push:.7,combo:'passo_atras'})};
export const WALL={lamina:mk('parede','k_wall','heavy',.74,.48,.26,38,48,{...C,cost:16,range:2.6,half:.9,tilt:1.4,reach:1.6,react:'wall',push:1,combo:'parede',stop:.14}),
  lanca:mk('parede','y_wall','thrust',.74,.48,.26,38,48,{...C,cost:16,line:1.2,tilt:1.4,reach:1.4,react:'wall',push:1,combo:'parede',stop:.14})};
const R={range:2.6,cost:5,reach:2.8,react:'head',push:1,stop:.08};
export const RIPOSTE={lamina:mk('riposte','riposte','light3',.5,.36,.13,24,14,{...R,half:1.2,tilt:1}),lanca:mk('riposte','riposte','thrust',.5,.36,.13,24,14,{...R,line:1.1,tilt:1.4})};
export const SAIDA={lamina:mk('saida','k_dash','light3',.4,.36,.12,16,12,{range:2.6,half:1.3,tilt:.2,reach:3.6,react:'l',push:1,saida:true,stop:.07}),lanca:mk('saida','y_dash','thrust',.4,.36,.12,16,12,{range:2.6,line:1.1,tilt:1.4,reach:3.6,react:'gut',push:1,saida:true,stop:.07})};
export const GARCA={lamina:mk('garca','k_dash','thrust',.78,.5,.18,44,26,{...C,line:1.3,cost:18,tilt:1.4,reach:6,look:7.5,react:'far',push:2,dash:true}),lanca:mk('garca','y_dash','thrust',.78,.5,.18,44,26,{...C,line:1.3,cost:18,tilt:1.4,reach:6,look:7.5,react:'far',push:2,dash:true})};
// sequência digitada antes do pesado -> combo
export const SEQ={lamina:{LH:'ceifa',LLH:'garra',LLLH:'roda',HL:'dobra'},lanca:{LH:'gancho',LLH:'salto',LLLH:'moinho',HL:'recuo'}};
for(const k in COMBO)COMBO[k].combo=k;
// ---- animação com reserva: devolve true se o rig conhece a principal
export function playAlt(rig,a,alt,o){rig.play(a,o);if(rig.current===a||a===alt)return true;if(alt)rig.play(alt,o);return false;}
export const REACT={l:'hurt_l',r:'hurt_r',gut:'hurt_gut',head:'hurt_head',low:'hurt_low'};
