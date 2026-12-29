// Dados da Casa do Sino: materiais, obras, armas, técnicas e alunos. Fonte única para regras, telas e combate.
import {BUILDINGS2,SEED} from './home_data2.js';
export const MATS=[
  {id:'madeira',name:'Madeira',icon:'madeira',color:0xb98a55,desc:'Pinho seco das trilhas.'},
  {id:'pedra',name:'Pedra',icon:'pedra',color:0x9aa3a8,desc:'Cantaria de muros caídos.'},
  {id:'ferro',name:'Ferro',icon:'ferro',color:0x8fa6b8,desc:'Lâminas quebradas e veios na rocha.'},
  {id:'seda',name:'Seda',icon:'seda',color:0xe8dcc0,desc:'Fardos levados na noite do cerco.'},
  {id:'erva',name:'Ervas',icon:'erva',color:0x86c08a,desc:'Erva do luar, colhida com orvalho.'},
  {id:'portao',name:'Lasca do Portão',icon:'portao',color:0xff8a4c,desc:'Ferro ainda quente da armadura de Gorō.',boss:'goro'},
  {id:'tinta',name:'Tinta do Registro',icon:'tinta',color:0x8fa6f0,desc:'A tinta que a Dama Shizuku usava para anotar os nomes.',boss:'shizuku'},
  {id:'pena',name:'Pena de Corvo',icon:'pena',color:0xb9a8e8,desc:'Pena das máscaras dos Gêmeos. Pesa mais do que parece.',boss:'gemeos'},SEED];
export const MAT=Object.fromEntries(MATS.map(m=>[m.id,m]));
// levels[i] = o que se paga e o que se ganha para chegar ao nível i+1. days: jornadas até a obra terminar (0 = na hora).
export const BUILDINGS={
  casa:{id:'casa',name:'Casa principal',icon:'casa',desc:'Onde Ren descansa entre uma aurora e outra.',levels:[
    {cost:{madeira:8,pedra:5},echo:0,days:0,gain:'+10 de vida máxima. Você mantém 65% dos materiais ao cair.'},
    {cost:{madeira:32,pedra:28,seda:8,erva:10},echo:80,days:1,gain:'+20 de vida máxima no total. Mantém 70% ao cair.'},
    {cost:{madeira:62,pedra:44,seda:22,erva:26,portao:2},echo:300,days:1,gain:'+35 de vida máxima no total. Mantém 80% ao cair.'}]},
  forja:{id:'forja',name:'Forja',icon:'forja',desc:'Carvão, bigorna e paciência.',levels:[
    {cost:{madeira:5,pedra:4,ferro:3},echo:0,days:0,gain:'Cria armas simples e aprimora até +2.'},
    {cost:{madeira:22,pedra:34,ferro:18},echo:90,days:1,gain:'Cria armas de mestre e aprimora até +4.'},
    {cost:{madeira:30,pedra:46,ferro:40,portao:2},echo:320,days:1,gain:'Cria armas lendárias e aprimora até +6.'}]},
  dojo:{id:'dojo',name:'Dojo',icon:'dojo',desc:'Um assoalho limpo muda quem pisa nele.',levels:[
    {cost:{madeira:9,seda:3},echo:0,days:0,gain:'2 alunos, até o nível 5. Libera as primeiras técnicas.'},
    {cost:{madeira:36,pedra:26,seda:14},echo:100,days:1,gain:'3 alunos, até o nível 8. Libera técnicas avançadas.'},
    {cost:{madeira:70,pedra:40,ferro:20,seda:30,portao:3},echo:340,days:1,gain:'4 alunos, até o nível 12. Libera as técnicas do mestre.'}]}};
Object.assign(BUILDINGS,BUILDINGS2);
export const DOJO_SLOTS=[0,2,3,4],DOJO_CAP=[1,5,8,12],FORGE_CAP=[0,2,4,6],KEEP=[.6,.65,.7,.8],HOUSE_HP=[0,10,20,35];
// stats: multiplicadores (dmg, speed, posture, range) e somas (crit). special é lido pelo combate.
export const WEAPONS=[
  {id:'fio_antigo',name:'Fio Antigo',slot:'lamina',tier:0,start:true,desc:'A espada com que Ren caiu. Equilibrada.',cost:{},echo:0,stats:{},look:{steel:0xc3ccd4,wrap:0x23252e,brass:0xa87f3e}},
  {id:'garca',name:'Garça',slot:'lamina',tier:1,desc:'Leve: golpes 18% mais rápidos e +8% de crítico, com 8% menos dano.',cost:{ferro:12,seda:5},echo:30,stats:{speed:1.18,dmg:.92,crit:.08},look:{steel:0xe6f0f2,wrap:0x8fb3b0,brass:0xd9d2b8}},
  {id:'cinza_viva',name:'Cinza Viva',slot:'lamina',tier:2,desc:'+10% de dano. Golpes incendeiam: 6 por segundo durante 3 s.',cost:{ferro:24,erva:16,seda:9},echo:110,stats:{dmg:1.1},special:{burn:6},look:{steel:0x5a3a34,wrap:0x7c1f1c,brass:0xd98a3a,glow:0xff6a2a}},
  {id:'dente_portao',name:'Dente do Portão',slot:'lamina',tier:3,desc:'Pesada: +38% de dano e +60% de postura, 12% mais lenta.',cost:{ferro:38,pedra:30,portao:4},echo:260,stats:{dmg:1.38,posture:1.6,speed:.88},look:{steel:0x33363c,wrap:0x1a1a1e,brass:0xff8a4c,glow:0xff7a30}},
  {id:'pinho',name:'Lança de Pinho',slot:'lanca',tier:1,desc:'Alcança 40% mais longe. Estocadas em linha e varrida no terceiro golpe.',cost:{madeira:16,ferro:8},echo:25,stats:{range:1.4,dmg:.95},look:{steel:0xb8c0c6,wrap:0x6b4a2c,brass:0x8a6a3a}},
  {id:'lamina_registro',name:'Lâmina do Registro',slot:'lamina',tier:2,desc:'+15% de dano e +10% de crítico. Risca o nome antes do corpo.',cost:{ferro:20,seda:10,tinta:3},echo:130,stats:{dmg:1.15,crit:.1},look:{steel:0x2b3560,wrap:0x1c2340,brass:0xd8e0ff,glow:0x8fa6f0}},
  {id:'agulha',name:'Agulha de Chuva',slot:'lanca',tier:2,desc:'Alcance +50%, +10% de crítico. O terceiro golpe atravessa todos em linha com dano dobrado.',cost:{madeira:22,ferro:20,seda:10},echo:110,stats:{range:1.5,crit:.1},special:{pierce3:2},look:{steel:0xd4e6f0,wrap:0x2f5168,brass:0xc8d4d8}},
  {id:'haste',name:'Haste do Guardião',slot:'lanca',tier:3,desc:'Alcance +50%, +25% de dano. Cada varrida que acerta cura 3 de vida.',cost:{madeira:34,ferro:30,erva:16,portao:4},echo:260,stats:{range:1.5,dmg:1.25,posture:1.2},special:{sweepHeal:3},look:{steel:0x9a8a5a,wrap:0x5a1c1c,brass:0xe0b050,glow:0xffc060}},
  {id:'arco_simples',name:'Arco de Caça',slot:'arco',tier:0,start:true,desc:'Faz o que se pede dele.',cost:{},echo:0,stats:{},look:{wood:0x3a2519,wrap:0x7c1f1c}},
  {id:'arco_corvo',name:'Arco da Vigia',slot:'arco',tier:3,desc:'+35% de dano, arma 20% mais rápido e leva 3 flechas a mais.',cost:{madeira:30,seda:22,pena:4},echo:240,stats:{dmg:1.35,speed:1.2,arrows:3},look:{wood:0x14121c,wrap:0x6a5a9a,glow:0xb9a8e8}},
  {id:'teixo',name:'Arco de Teixo',slot:'arco',tier:1,desc:'Arma 35% mais rápido e leva 4 flechas a mais.',cost:{madeira:16,seda:6},echo:35,stats:{speed:1.35,arrows:4},look:{wood:0x7a4a2a,wrap:0xd9d2b8}},
  {id:'corda_sino',name:'Corda do Sino',slot:'arco',tier:2,desc:'+30% de dano. Flechas carregadas ecoam e abalam a postura em 3 m.',cost:{madeira:28,seda:16,ferro:10},echo:120,stats:{dmg:1.3},special:{bell:30},look:{wood:0x1f2430,wrap:0xe0b050,glow:0xffe0a0}}];
export const WEAPON=Object.fromEntries(WEAPONS.map(w=>[w.id,w]));
export const UPG={dmg:.07,cost:(w,l)=>({[w.slot==='arco'?'madeira':'ferro']:4+w.tier*2+l*(3+w.tier),...(l>=1?{pedra:3+l*3}:{}),...(l>=2?{seda:l*2}:{}),...(l>=4?{portao:1}:{})}),echo:(w,l)=>12+w.tier*10+l*(16+w.tier*4)};
export const TECHS=[
  {id:'corte_saida',name:'Corte de Saída',dojo:1,icon:'esquiva',desc:'Ataque leve logo após a esquiva: corte veloz com +60% de dano.',cost:{seda:3,erva:4},echo:25},
  {id:'mao_firme',name:'Mão Firme',dojo:1,icon:'aparar',desc:'Bloquear gasta 30% menos fôlego.',cost:{ferro:5,erva:4},echo:25},
  {id:'resposta',name:'Resposta do Rio',dojo:2,icon:'aparar',desc:'Depois de aparar, o próximo golpe em 2 s causa +80% de dano.',cost:{ferro:10,seda:8,erva:14},echo:90},
  {id:'investida',name:'Investida da Garça',dojo:2,icon:'pesado',desc:'Golpe pesado durante a corrida: estocada que avança 6 m.',cost:{madeira:14,seda:9,erva:14},echo:90},
  {id:'redemoinho',name:'Redemoinho',dojo:3,icon:'pesado',desc:'O pesado com carga total acerta todos ao redor, com +25% de dano.',cost:{ferro:20,seda:16,erva:30},echo:240},
  {id:'brado',name:'Brado do Sino',dojo:3,icon:'sino',desc:'Todo finalizador abala a postura dos yokais a até 6 m.',cost:{portao:2,seda:16,erva:30},echo:260}];
export const TRAITS={
  corajoso:{id:'corajoso',name:'Corajoso',desc:'+12% de dano. Avança primeiro e pensa depois.'},
  cauteloso:{id:'cauteloso',name:'Cauteloso',desc:'+18% de vida. Conta as saídas antes de entrar.'},
  curioso:{id:'curioso',name:'Curioso',desc:'Quando acompanha você, os materiais rendem 10% mais.'},
  teimoso:{id:'teimoso',name:'Teimoso',desc:'Ferido, descansa sem perder o treino.'},
  gentil:{id:'gentil',name:'Gentil',desc:'Quando acompanha você, cura 10 de vida sua ao fim de cada fase.'}};
export const TRAINS={
  espada:{id:'espada',name:'Espada',icon:'espada',desc:'Equilíbrio entre dano e defesa.',skills:{3:'Apara o primeiro golpe de cada luta.',6:'Combo de três golpes.',9:'Finaliza yokais de postura quebrada.'}},
  lanca:{id:'lanca',name:'Lança',icon:'lanceiro',desc:'Mantém distância e quebra posturas.',skills:{3:'Estocada longa.',6:'Varrida que acerta vários.',9:'Protege Ren: intercepta quem ataca pelas costas.'}},
  arco:{id:'arco',name:'Arco',icon:'arco',desc:'Fere de longe, com pouca vida.',skills:{3:'Flechas mais rápidas.',6:'Dispara duas flechas.',9:'Marca o alvo: ele recebe +15% de dano.'}}};
export const ROLES={treinar:{id:'treinar',name:'Treinar',desc:'Ganha experiência enquanto você viaja.'},acompanhar:{id:'acompanhar',name:'Acompanhar',desc:'Luta ao seu lado na próxima jornada. Só um por vez.'},casa:{id:'casa',name:'Cuidar da casa',desc:'Obras e armas custam 5% menos.'}};
export const NAMES=['Haru','Sayo','Kenta','Mio','Daiki','Nao','Jiro','Aya','Shin','Tomo','Yuki','Rin','Goku-ji','Emi','Saburo','Chiyo','Kaede','Isamu','Hotaru','Botan'].filter(n=>n!=='Goku-ji');
export const xpFor=l=>30+l*22;
export const addTo=(a,b,k=1)=>{for(const i in b)a[i]=(a[i]||0)+b[i]*k;return a;};
