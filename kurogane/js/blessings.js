// Bênçãos: escolas do Vento, do Ferro, da Chama e da Lua. Cada uma altera números em G.run.mods, lidos pelo combate.
export const defaultMods=()=>({
  dmg:1,light:1,heavy:1,arrow:1,fury:0,vsBurn:1,crit:.05,critMul:1.6,critStam:0,posture:1,stealth:1,
  atkSpeed:1,hp:0,stamina:0,stamRegen:1,dodgeCost:1,dodgeDist:1,dodgeFire:0,dodgeBuff:0,
  armor:1,blockCost:1,blockPosture:0,parry:0,parryHeal:0,parryBuff:0,
  burn:0,fireArrow:0,pyre:0,windBlade:0,arrows:0,twin:0,quake:0,ironWill:0,
  flasks:0,flaskPower:1,killHeal:0,finisherHeal:0,eclipse:0,detect:1,echo:1
});
const B=(id,name,school,rarity,icon,max,desc,apply)=>({id,name,desc,school,rarity,icon,max,apply});
export const BLESSINGS=[
  // Vento: ritmo, esquiva e arco
  B('passo_brisa','Passo da Brisa','vento',1,'vento',3,'A esquiva custa 25% menos fôlego e vai 12% mais longe.',m=>{m.dodgeCost*=.75;m.dodgeDist*=1.12;}),
  B('lamina_veloz','Lâmina Veloz','vento',1,'espada',3,'Seus golpes ficam 10% mais rápidos.',m=>{m.atkSpeed*=1.1;}),
  B('pulmoes','Fôlego da Montanha','vento',1,'folego',3,'+20 de fôlego máximo e recuperação 15% mais rápida.',m=>{m.stamina+=20;m.stamRegen*=1.15;}),
  B('aljava','Aljava do Falcão','vento',1,'flecha',3,'+4 flechas e +20% de dano com o arco.',m=>{m.arrows+=4;m.arrow*=1.2;}),
  B('rastro','Rastro Cortante','vento',2,'esquiva',2,'Esquivar de um golpe no último instante dá +60% de dano no próximo ataque (3 s).',m=>{m.dodgeBuff+=.6;}),
  B('flechas_gemeas','Flechas Gêmeas','vento',2,'flecha',1,'Cada disparo solta mais 2 flechas, com 45% do dano cada, sem gastar munição.',m=>{m.twin=.45;}),
  B('corte_ar','Corte de Ar','vento',3,'vento',2,'O 3º golpe do combo lança uma lâmina de vento que atravessa inimigos com 70% do dano.',m=>{m.windBlade+=.7;}),
  // Ferro: vida, defesa e postura
  B('coracao','Coração de Bigorna','ferro',1,'vida',3,'+25 de vida máxima, já curada.',m=>{m.hp+=25;}),
  B('pele','Pele de Ferro','ferro',1,'escudo',3,'Você recebe 10% menos dano.',m=>{m.armor*=.9;}),
  B('punho','Punho do Ferreiro','ferro',1,'martelo',3,'+25% de dano à postura dos inimigos.',m=>{m.posture*=1.25;}),
  B('muralha','Muralha','ferro',2,'escudo',2,'Bloquear gasta 40% menos fôlego e devolve 10 de postura ao atacante.',m=>{m.blockCost*=.6;m.blockPosture+=10;}),
  B('contragolpe','Contragolpe','ferro',2,'aparar',2,'Depois de aparar, seu próximo ataque (3 s) causa +100% de dano.',m=>{m.parryBuff+=1;}),
  B('terremoto','Terremoto','ferro',3,'martelo',2,'O golpe pesado carregado abre uma onda de 4,5 m com 60% do dano e muita postura.',m=>{m.quake+=.6;}),
  B('vontade','Vontade de Ferro','ferro',3,'vida',1,'Uma vez por fase, um golpe fatal deixa você de pé com 30% da vida.',m=>{m.ironWill=1;}),
  // Chama: fogo e agressão
  B('fio_brasa','Fio em Brasa','chama',1,'fogo',3,'Golpes de espada incendeiam: 5 de dano por segundo durante 3 s.',m=>{m.burn+=5;}),
  B('furia','Fúria Ardente','chama',1,'espada',3,'+8% de dano. O bônus dobra com menos de metade da vida.',m=>{m.fury+=.08;}),
  B('rastro_brasa','Rastro de Brasas','chama',2,'esquiva',2,'A esquiva deixa fogo no chão por 2,5 s: 6 de dano por segundo a quem pisar.',m=>{m.dodgeFire+=6;}),
  B('flecha_fogo','Flechas Incendiárias','chama',2,'flecha',1,'Flechas incendeiam o alvo e explodem em 2,5 m com 50% do dano.',m=>{m.fireArrow=1;}),
  B('pira','Pira','chama',2,'fogo',2,'Inimigos que morrem em chamas explodem: 25 de dano em 3,5 m, e o fogo se espalha.',m=>{m.pyre+=25;}),
  B('fornalha','Fornalha','chama',3,'fogo',2,'+35% de dano contra inimigos em chamas.',m=>{m.vsBurn+=.35;}),
  // Lua: crítico, cura e astúcia
  B('crescente','Lua Crescente','lua',1,'lua',3,'+8% de chance de acerto crítico.',m=>{m.crit+=.08;}),
  B('orvalho','Orvalho Prateado','lua',1,'frasco',2,'+1 frasco, já cheio, e os frascos curam 20% mais.',m=>{m.flasks+=1;m.flaskPower+=.2;}),
  B('barqueiro','Moeda do Barqueiro','lua',1,'eco',2,'Inimigos rendem 25% mais ecos.',m=>{m.echo+=.25;}),
  B('cheia','Lua Cheia','lua',2,'lua',2,'Críticos causam +50% de dano e devolvem 10 de fôlego.',m=>{m.critMul+=.5;m.critStam+=10;}),
  B('mare','Maré Vermelha','lua',2,'vida',2,'Cada inimigo derrotado cura 4 de vida.',m=>{m.killHeal+=4;}),
  B('espelho','Espelho d\'Água','lua',2,'aparar',2,'A janela de aparar cresce 0,06 s, e aparar cura 5 de vida.',m=>{m.parry+=.06;m.parryHeal+=5;}),
  B('veu','Véu da Névoa','lua',2,'nevoa',1,'Inimigos demoram 40% mais para notar você, e golpes furtivos causam +50% de dano.',m=>{m.detect*=1/1.4;m.stealth*=1.5;}),
  B('eclipse','Eclipse','lua',3,'lua',1,'Finalizar um inimigo cura 12 de vida e deixa os outros a até 10 m 40% mais lentos por 5 s.',m=>{m.finisherHeal+=12;m.eclipse=5;})
];
const BY=new Map(BLESSINGS.map(b=>[b.id,b]));
export const getBlessing=id=>BY.get(id);
const count=(run,id)=>{let n=0;for(const b of run.blessings)if(b===id)n++;return n;};
// Sorteio ponderado: raras aparecem mais nas fases altas; escolas já escolhidas pesam mais, para o conjunto combinar.
export function rollBlessings(rng,run,n=3){
  const st=run.stage||1,W=[0,60,28+st*5,5+st*5],own={};for(const id of run.blessings){const b=BY.get(id);if(b)own[b.school]=(own[b.school]||0)+1;}
  const pool=BLESSINGS.filter(b=>count(run,b.id)<b.max),out=[],used={};
  while(out.length<n&&pool.length){
    let sum=0;const w=pool.map(b=>{let v=W[b.rarity]*(1+.35*Math.min(3,own[b.school]||0))*(used[b.school]?.35:1);
      if((b.id==='fornalha'||b.id==='pira')&&!run.mods.burn&&!run.mods.fireArrow&&!run.mods.dodgeFire)v*=.1;sum+=v;return v;});
    let r=rng.next()*sum,i=0;while(i<w.length-1&&(r-=w[i])>0)i++;
    const b=pool.splice(i,1)[0];used[b.school]=1;const k=count(run,b.id);
    out.push(Object.assign({},b,{stack:k,owned:k}));
  }
  return out;
}
export function applyBlessing(G,id){
  const b=BY.get(id),run=G.run;if(!b||!run)return false;if(count(run,id)>=b.max)return false;
  const hp0=run.mods.hp,fl0=run.mods.flasks,ar0=run.mods.arrows;b.apply(run.mods);run.blessings.push(id);
  const dh=run.mods.hp-hp0,df=run.mods.flasks-fl0,da=run.mods.arrows-ar0,p=G.player;
  if(run.hp!=null)run.hp+=dh;if(run.flasks!=null)run.flasks+=df;if(run.arrows!=null)run.arrows+=da;
  if(p&&p.alive&&p.refresh){p.refresh();if(dh)p.hp=Math.min(p.maxHp,p.hp+dh);if(df)p.flasks=Math.min(p.maxFlasks,p.flasks+df);if(da)p.arrows=Math.min(p.maxArrows,p.arrows+da);}
  return true;
}
