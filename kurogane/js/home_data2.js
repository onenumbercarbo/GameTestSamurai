import {PEDIDOS_ALAGADA} from './story_alagada.js';
import {PEDIDOS_CASTELO} from './story_castelo.js';
import {PEDIDOS_MONTANHA} from './story_montanha.js';
// Dados da parte 2B: oficina, cozinha, horta, expedições, pedidos, decoração, Badaladas e combos.
export const BUILDINGS2={
  oficina:{id:'oficina',name:'Oficina',icon:'oficina',desc:'Couro, laca e linha encerada.',levels:[
    {cost:{madeira:14,pedra:6,ferro:6,seda:3},echo:20,days:0,gain:'Cria a primeira armadura e amuletos simples.'},
    {cost:{madeira:34,pedra:28,ferro:18,seda:14},echo:130,days:1,gain:'Cria armaduras de mestre e amuletos finos.'},
    {cost:{madeira:78,pedra:40,ferro:48,seda:40,portao:4},echo:480,days:1,gain:'Cria a Couraça do Portão. Você usa dois amuletos.'}]},
  cozinha:{id:'cozinha',name:'Cozinha',icon:'cozinha',desc:'O fogo que ninguém deixa apagar.',levels:[
    {cost:{madeira:10,pedra:10,erva:3},echo:15,days:0,gain:'Prepara refeições simples para a próxima jornada.'},
    {cost:{madeira:30,pedra:36,erva:14},echo:110,days:1,gain:'Libera ensopado, chá e bolinhos. Cada preparo rende 1 porção a mais.'},
    {cost:{madeira:66,pedra:48,ferro:26,erva:32,portao:3},echo:440,days:1,gain:'Libera o Banquete do Sino. Cada preparo rende 2 porções a mais.'}]},
  horta:{id:'horta',name:'Horta',icon:'horta',desc:'Terra que esqueceu a guerra.',levels:[
    {cost:{madeira:8,erva:4},echo:10,days:0,gain:'2 canteiros, com 2 sementes esquecidas na terra.'},
    {cost:{madeira:26,pedra:20,erva:14},echo:90,days:1,gain:'4 canteiros.'},
    {cost:{madeira:64,pedra:36,erva:36,seda:18},echo:360,days:1,gain:'6 canteiros. Colheitas rendem 1 a mais.'}]}};
export const PLOTS=[0,2,4,6],CHARM_SLOTS=[1,1,1,2],PORTIONS=[1,1,2,3];
export const SEED={id:'semente',name:'Sementes',icon:'semente',color:0xd8c27a,desc:'Vêm no bolso de quem planejava voltar.'};
export const CROPS=[
  {id:'nabo',name:'Nabo',icon:'nabo',days:1,seeds:1,yield:2,color:0xf0ead8},
  {id:'arroz',name:'Arroz',icon:'arroz',days:2,seeds:1,yield:3,color:0xe8d9a0},
  {id:'cha',name:'Chá',icon:'cha',days:2,seeds:2,yield:3,color:0x7fa060},
  {id:'pimenta',name:'Pimenta',icon:'pimenta',days:2,seeds:2,yield:3,color:0xd8452e},
  {id:'abobora',name:'Abóbora',icon:'abobora',days:3,seeds:2,yield:4,color:0xe08a35}];
export const CROP=Object.fromEntries(CROPS.map(c=>[c.id,c]));
// eff é lido pelo combate em G.home.effects(): somas e multiplicadores
export const MEALS=[
  {id:'caldo',name:'Caldo de Nabo',tier:1,need:{nabo:2},desc:'+20 de vida máxima na jornada.',eff:{hp:20}},
  {id:'onigiri',name:'Bolinho de Arroz',tier:1,need:{arroz:2},desc:'+20 de fôlego e +1 frasco na jornada.',eff:{stamina:20,flasks:1}},
  {id:'cha_monte',name:'Chá do Monte',tier:2,need:{cha:3},desc:'O fôlego volta 30% mais rápido.',eff:{staminaRegen:1.3}},
  {id:'ensopado',name:'Ensopado de Pimenta',tier:2,need:{pimenta:2,nabo:2},desc:'+12% de dano.',eff:{dmg:1.12}},
  {id:'doce',name:'Doce de Abóbora',tier:2,need:{abobora:2,arroz:1},desc:'Frascos curam 35% mais. O aluno ganha 20% mais experiência.',eff:{flaskPower:1.35,xp:1.2}},
  {id:'banquete',name:'Banquete do Sino',tier:3,need:{arroz:3,abobora:2,pimenta:2,cha:2},desc:'+30 de vida, +10% de dano e 15% mais materiais.',eff:{hp:30,dmg:1.1,loot:1.15}}];
export const MEAL=Object.fromEntries(MEALS.map(m=>[m.id,m]));
export const GEAR=[
  {id:'tinteiro',name:'Tinteiro do Registro',slot:'amuleto',tier:2,desc:'+20 de fôlego e +4% de chance de crítico.',cost:{seda:16,erva:10,tinta:2},echo:140,eff:{stamina:20,crit:.04}},
  {id:'capa_corvo',name:'Capa de Penas',slot:'armadura',tier:3,desc:'Você sofre 12% menos dano, esquivar gasta 25% menos fôlego e há +5% de crítico.',cost:{seda:34,erva:24,pena:4},echo:320,eff:{armor:.88,dodgeCost:.75,crit:.05},look:{body:0x1c1a28,trim:0x8a7ac0}},
  {id:'couro',name:'Couro de Javali',slot:'armadura',tier:1,desc:'Você sofre 8% menos dano.',cost:{seda:8,ferro:6,erva:4},echo:40,eff:{armor:.92},look:{body:0x5a3a26,trim:0x2a1c14}},
  {id:'manto_nevoa',name:'Manto da Névoa',slot:'armadura',tier:2,desc:'Esquivar gasta 25% menos fôlego, e os yokais demoram 30% mais para notar você.',cost:{seda:28,erva:20},echo:150,eff:{dodgeCost:.75,stealth:1.3},look:{body:0x4a5a66,trim:0xb9c4c6}},
  {id:'lamelar',name:'Lamelar de Pinho',slot:'armadura',tier:2,desc:'Você sofre 15% menos dano, e bloquear gasta 15% menos fôlego.',cost:{madeira:26,ferro:32,seda:18},echo:160,eff:{armor:.85,blockCost:.85},look:{body:0x7a2a22,trim:0x2b2d33}},
  {id:'couraca',name:'Couraça do Portão',slot:'armadura',tier:3,desc:'Você sofre 22% menos dano. Golpes leves não interrompem seu ataque pesado.',cost:{ferro:64,seda:34,portao:6},echo:420,eff:{armor:.78,poise:1},look:{body:0x2c2e33,trim:0xff8a4c}},
  {id:'guizo',name:'Guizo de Cobre',slot:'amuleto',tier:1,desc:'+15% de ecos.',cost:{ferro:6,seda:3},echo:30,eff:{echo:1.15}},
  {id:'raposa',name:'Rabo de Raposa',slot:'amuleto',tier:1,desc:'+15% de materiais nas jornadas.',cost:{seda:6,erva:6},echo:40,eff:{loot:1.15}},
  {id:'cabaca_dupla',name:'Cabaça Dupla',slot:'amuleto',tier:1,desc:'+1 frasco.',cost:{madeira:10,erva:8},echo:45,eff:{flasks:1}},
  {id:'presa',name:'Presa de Lobo',slot:'amuleto',tier:2,desc:'+7% de chance de crítico.',cost:{ferro:18,seda:12},echo:130,eff:{crit:.07}},
  {id:'carpa',name:'Escama de Carpa',slot:'amuleto',tier:2,desc:'Cada yokai liberto cura 3 de vida.',cost:{seda:18,erva:18},echo:140,eff:{killHeal:3}},
  {id:'espelho_bronze',name:'Espelho de Bronze',slot:'amuleto',tier:2,desc:'A janela de aparar cresce 0,03 s.',cost:{ferro:22,pedra:26},echo:140,eff:{parry:.03}}];
export const GEARS=Object.fromEntries(GEAR.map(g=>[g.id,g]));
export const TRIPS=[
  {id:'bosque',name:'Bosque do Norte',days:1,level:1,desc:'Perto e quieto.',loot:{madeira:7,seda:2},risk:.08},
  {id:'pedreira',name:'Pedreira Velha',days:2,level:3,desc:'Pedra boa, chão ruim.',loot:{pedra:9,ferro:6},risk:.18},
  {id:'vale',name:'Vale das Ervas',days:2,level:4,desc:'Volta-se com o cheiro na roupa.',loot:{erva:7,semente:4,seda:3},risk:.15},
  {id:'ruinas',name:'Ruínas do Posto Leste',days:3,level:7,desc:'Quem vai volta com menos sono e mais ferro.',loot:{ferro:11,seda:7,pedra:7,semente:3},risk:.28}];
export const TRIP=Object.fromEntries(TRIPS.map(t=>[t.id,t]));
// lugares de decoração no pátio: o MUNDO expõe world.decorSpots[slot]={x,z,yaw}
export const DECOR_SLOTS=['entrada','patio_e','patio_d','lago','varanda','jardim','fundo_e','fundo_d'];
export const DECOR=[
  {id:'lanternas',name:'Lanternas de Papel',cost:{madeira:6,seda:4},echo:15,harm:1},
  {id:'banco',name:'Banco de Pinho',cost:{madeira:10},echo:10,harm:1},
  {id:'sinos_vento',name:'Sinos de Vento',cost:{ferro:5,seda:3},echo:20,harm:1},
  {id:'bonsai',name:'Bonsai Paciente',cost:{erva:14,pedra:12},echo:60,harm:2},
  {id:'cerejeira',name:'Cerejeira',cost:{erva:28,madeira:30},echo:180,harm:3},
  {id:'carpas',name:'Carpas do Lago',cost:{erva:20,seda:18},echo:160,harm:3},
  {id:'jardim_pedra',name:'Jardim de Pedra',cost:{pedra:50},echo:120,harm:2},
  {id:'estandarte',name:'Estandarte do Clã',cost:{seda:34,madeira:20},echo:220,harm:3},
  {id:'gato',name:'Gato sem Dono',harm:3,gift:true,desc:'Apareceu sozinho. Não aceita ordens.'},
  {id:'mascara_goro',name:'Máscara de Gorō',harm:4,trophy:'goro',desc:'Troféu da primeira vitória.'},
  {id:'sino_rachado',name:'Sino Rachado',harm:5,trophy:'bell5',desc:'Troféu da quinta Badalada.'}];
export const DECORS=Object.fromEntries(DECOR.map(d=>[d.id,d]));
// harmonia: +1% de experiência dos alunos por ponto (até 25%)
// Pedidos: metas que avançam nas jornadas. kind: abater{type?} | aparar | missao{type} | fase | trazer{mat} | coletar | combo | finalizar | cozinhar | colher | expedicao | vencer
export const REQUESTS=[
  {id:'r_abater',kind:'abater',need:[12,20,30],title:'Trilha mais segura',text:'Liberte {n} yokais.'},
  {id:'r_bruto',kind:'abater',type:'bruto',need:[2,3,5],title:'Gente grande demais',text:'Liberte {n} Oni de Carga.'},
  {id:'r_arqueiro',kind:'abater',type:'arqueiro',need:[3,5,8],title:'Olhos na mata',text:'Liberte {n} Arqueiros sem Olhos.'},
  {id:'r_aparar',kind:'aparar',need:[4,8,14],title:'Ouvir a lâmina',text:'Apare {n} golpes.'},
  {id:'r_combo',kind:'combo',need:[4,8,14],title:'Sem repetir o gesto',text:'Termine {n} combos diferentes do básico.'},
  {id:'r_final',kind:'finalizar',need:[3,6,10],title:'Terminar o que começa',text:'Finalize {n} yokais de postura quebrada.'},
  {id:'r_resgate',kind:'missao',type:'resgate',need:[1,1,2],title:'Ainda há gente lá',text:'Conclua {n} resgate(s).'},
  {id:'r_defesa',kind:'missao',type:'defesa',need:[1,1,2],title:'O altar da encosta',text:'Conclua {n} defesa(s).'},
  {id:'r_caca',kind:'missao',type:'caca',need:[1,1,2],title:'Um capitão a menos',text:'Conclua {n} caçada(s).'},
  {id:'r_madeira',kind:'trazer',mat:'madeira',need:[14,20,28],title:'Lenha para o inverno',text:'Junte {n} de madeira nas jornadas.'},
  {id:'r_erva',kind:'trazer',mat:'erva',need:[5,8,12],title:'Remédio no fim',text:'Junte {n} ervas nas jornadas.'},
  {id:'r_cozinhar',kind:'cozinhar',b:'cozinha',need:[1,2,3],title:'Cheiro de casa',text:'Prepare {n} refeição(ões).'},
  {id:'r_colher',kind:'colher',b:'horta',need:[4,8,12],title:'O que a terra devolve',text:'Colha {n} produtos da horta.'},
  {id:'r_expedicao',kind:'expedicao',b:'dojo',need:[1,2,2],title:'Pernas novas',text:'Receba {n} expedição(ões) de volta.'},
  {id:'r_vencer',kind:'vencer',need:[1,1,1],title:'O portão outra vez',text:'Liberte Gorō.'}];
// Badaladas: desafio opcional. Cada vitória no nível mais alto libera o seguinte. Os efeitos se acumulam.
export const BELL_MAX=10;
export const BELL_STEPS=[null,'Yokais mais fortes.','Elites aparecem com mais frequência.','Patrulhas maiores.','Gorō ganha um golpe novo.','Três yokais atacam ao mesmo tempo.','Frascos curam 20% menos.','Capitães têm um segundo no comando.','Gorō começa a luta em brasa.','Elites carregam dois traços.','O Sino Partido: Gorō tem uma terceira fase.'];
export const bellMods=n=>({n,enemyHp:1+.10*n,enemyDmg:1+.11*n,loot:1+.08*n,echo:1+.10*n,elite:n>=2,packs:n>=3,goroMove:n>=4,attackers:n>=5?1:0,flask:n>=6?.8:1,lieutenant:n>=7,goroEmber:n>=8,elite2:n>=9,goroP3:n>=10,trophy:Math.floor(n/2)});
// Combos. seq: L leve, H pesado. from: situação que abre a sequência. dojo: nível do dojo que ensina (0 = já sabe). mul: dano sobre o leve.
export const COMBOS=[
  {id:'corrente',name:'Corrente',slot:'lamina',seq:'LLLLL',dojo:0,desc:'Cinco cortes, o último em giro.'},
  {id:'ceifa',name:'Ceifa Baixa',slot:'lamina',seq:'LH',dojo:0,desc:'Rasteira de lâmina: derruba yokais comuns.'},
  {id:'garra',name:'Garra Ascendente',slot:'lamina',seq:'LLH',dojo:0,desc:'Lança o yokai ao ar. O golpe seguinte o alcança.'},
  {id:'roda',name:'Roda de Névoa',slot:'lamina',seq:'LLLH',dojo:1,desc:'Giro duplo que acerta todos em volta.'},
  {id:'dobra',name:'Dobra do Vento',slot:'lamina',seq:'HL',dojo:2,desc:'Depois do pesado, corte que atravessa e troca de lado.'},
  {id:'chuva',name:'Chuva de Agulhas',slot:'lanca',seq:'LLLLL',dojo:0,desc:'Estocadas alternadas que terminam em varrida.'},
  {id:'gancho',name:'Gancho',slot:'lanca',seq:'LH',dojo:0,desc:'Engancha a perna e derruba.'},
  {id:'salto',name:'Salto da Vara',slot:'lanca',seq:'LLH',dojo:0,desc:'Apoia a lança e chuta para longe.'},
  {id:'moinho',name:'Moinho',slot:'lanca',seq:'LLLH',dojo:1,desc:'Gira a lança e abre espaço em volta.'},
  {id:'recuo',name:'Recuo da Garça',slot:'lanca',seq:'HL',dojo:2,desc:'Recua um passo e estoca com alcance dobrado.'},
  {id:'arranque',name:'Arranque',slot:'*',seq:'L',from:'corrida',dojo:0,desc:'Leve durante a corrida: corte que fecha a distância.'},
  {id:'passo_atras',name:'Passo Atrás',slot:'*',seq:'L',from:'recuando',dojo:0,desc:'Leve ao recuar: corta e ganha espaço.'},
  {id:'parede',name:'Contra a Parede',slot:'*',seq:'H',from:'parede',dojo:3,desc:'Pesado em yokai encostado em obstáculo: dano dobrado na postura.'}];

// pedidos da Vila Alagada: só aparecem para quem já pode ir até lá
for(const {falas,...d} of PEDIDOS_ALAGADA){void falas;REQUESTS.push({...d,region:'alagada'});}
for(const {falas,...d} of PEDIDOS_MONTANHA){void falas;REQUESTS.push({...d,region:'montanha'});}
for(const {falas,...d} of PEDIDOS_CASTELO){void falas;REQUESTS.push({...d,region:'castelo'});}
