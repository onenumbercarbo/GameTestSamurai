import {PEDIDOS_ALAGADA} from './story_alagada.js';
import {PEDIDOS_MONTANHA} from './story_montanha.js';
// Textos da parte 2B: pedidos, cozinha, horta, expedições, decoração, gato e Badaladas. Tudo devolve [{who,text}] ou texto simples.
const L=(who,...t)=>t.map(x=>x.startsWith('R:')?{who:'Ren',text:x.slice(2)}:x.startsWith('T:')?{who:'Tae',text:x.slice(2)}:{who,text:x});
const mem=new Map(),pick=(k,a)=>{let i=(Math.random()*a.length)|0;if(a.length>1&&i===mem.get(k))i=(i+1)%a.length;mem.set(k,i);return a[i];};

/* ---- pedidos: ask ao receber, done ao entregar. As falas servem para Tae, alunos ou moradores ---- */
export const REQ_TEXT={
  r_abater:['Minha tia vende tofu do outro lado da mata. Há um mês ninguém come tofu.','Chegou tofu. Está horrível. Todo mundo repetiu.'],
  r_bruto:['Os grandes sentam na ponte e cobram passagem. A ponte já está pedindo socorro.','A ponte parou de gemer. Obrigado em nome dela.'],
  r_arqueiro:['Arqueiros sem olhos atiram das pedras. Acertam mesmo assim, o que é uma falta de educação.','Hoje a roupa secou sem furo. Quase estranhei.'],
  r_aparar:['Do quintal dá para ouvir quando você apara. É o único sino afinado por aqui.','Ouvi todos. Errou o tempo no terceiro, mas ficou bonito.'],
  r_combo:['Você luta sempre igual. O boneco do dojo já sabe a sua próxima frase.','Mudou a conversa. O boneco ficou sem resposta.'],
  r_final:['Deixar inimigo de joelhos na estrada é deixar serviço pela metade.','Serviço inteiro. A estrada agradece.'],
  r_resgate:['Vi uma lanterna piscando no vale. Três vezes, pausa, três vezes. Isso é gente.','A lanterna parou de piscar. Está aqui, na varanda, acesa normal.'],
  r_defesa:['O altar da encosta ainda tem óleo. Alguém sobe toda noite para apagar. Suba antes.','Acesa. Dá para ver daqui. Para quem pode ver, claro.'],
  r_caca:['Um Capitão Esquecido anda rebatizando estrada com nome de cem anos atrás. Quero os nossos.','A Rua do Poço voltou a ser Rua do Poço. Falta o poço.'],
  r_madeira:['O inverno vem, e a pilha de lenha virou só o lugar da pilha de lenha.','Empilhei por tamanho. Depois por cheiro. Fiquei com o cheiro.'],
  r_erva:['O pote de remédio está no fim, e aqui todo mundo se machuca com muita dedicação.','Pote cheio. Agora ninguém se corte só para experimentar.'],
  r_cozinhar:['Fogão apagado faz a casa parecer visita. Cozinhe alguma coisa. Qualquer coisa.','Vieram três vizinhos por causa do cheiro. Eu nem sabia que tínhamos três vizinhos.'],
  r_colher:['Quero mastigar algo que não tenha vindo de um saco roubado.','Estava com gosto de terra. Da nossa. Faz diferença.'],
  r_expedicao:['As pernas novas da casa só conhecem o quintal. Deixe-as ver uma estrada.','Voltaram falando todos ao mesmo tempo. Foi um bom sinal e uma péssima tarde.'],
  r_vencer:['O portão voltou para o lugar. Ouvi de noite, assentando no chão. Vá dizer boa-noite.','Dormi a noite inteira. O chão também.']};
export function reqText2(q){return REQ_TEXT[q?.id]||['Preciso de um favor. Pequeno. Do tamanho que você conseguir.','Era isso mesmo. Obrigado.'];}
/** Fala de um pedido: o que se pede ou, se já concluído, o agradecimento. q = item de G.home.reqs */
export function reqLine(G,q){const t=reqText2(q);return L(q?.who||'Tae',q&&q.prog>=q.need?t[1]:t[0]);}

/* ---- cozinha e horta ---- */
export const MEAL_TEXT={
  caldo:'Nabo, água e paciência. O nabo é opcional.',onigiri:'Cabe na mão e no caminho. Não aperte como se fosse o cabo da espada.',cha_monte:'Amargo de um lado, amargo do outro. No meio, você acorda.',
  ensopado:'Se chorar, diga que foi a cebola. Não leva cebola.',doce:'Guarde um para quem for com você. Eu conto os doces.',banquete:'Pus a mesa para vinte. Somos menos. Deixe assim.'};
export const CROP_TEXT={nabo:'Cresce até em quem não acredita nele.',arroz:'Pede água, lama e que ninguém tenha pressa.',cha:'O riacho sobe torto, mas o chá gosta.',pimenta:'Plante longe do nabo. Eles não se falam.',abobora:'Três jornadas parada, engordando. Tenho inveja.'};
export const mealLine=(G,id)=>L('Tae',MEAL_TEXT[id]||'Coma. Depois você decide se gostou.');
export const cropLine=(G,id)=>L('Tae',CROP_TEXT[id]||'Plante. A terra resolve o resto.');

/* ---- expedições ---- */
export const TRIP_TEXT={
  bosque:{go:'Bosque do Norte. Se eu vir um urso, digo que é com você.',ok:'Tinha neblina, lenha e um pássaro que não calava. Trouxe a lenha.',hurt:'O pássaro não calava porque havia gente embaixo dele.'},
  pedreira:{go:'Pedreira Velha. Vou levar duas cordas, uma para a pedra e outra para mim.',ok:'A pedra veio quieta. O chão, não. Contei quatro sustos.',hurt:'O chão cedeu. Eu cedi junto, por educação.'},
  vale:{go:'O vale. Faz tempo que ninguém da minha gente passa por lá em paz.',ok:'Cresceu erva onde eram as casas. Colhi pedindo licença.',hurt:'Tinha espinho na erva e lâmina atrás do espinho. Voltei com a erva.'},
  ruinas:{go:'Posto Leste. Deixei meu pão com a Tae. É para eu ter que voltar.',ok:'No posto havia um livro de guarda aberto. A última página era daquela noite. Estava em branco.',hurt:'Não estávamos a sós nas ruínas. Eles também não esperavam companhia.'}};
export const tripGoLine=(G,s,id)=>L(s?.name||'Aluno',TRIP_TEXT[id]?.go||'Estou indo. Guardem sopa.');
/** t = item de rep.trips {name,trip,hurt} */
export const tripBackLine=(G,t)=>L(t?.name||'Aluno',TRIP_TEXT[t?.trip]?.[t?.hurt?'hurt':'ok']||'Voltei. Tem sopa?');

/* ---- decoração ---- */
export const DECOR_TEXT={lanternas:'Me disseram que são vermelhas. Eu ouço o papel, já está ótimo.',banco:'Um lugar para sentar sem motivo. Revolucionário.',sinos_vento:'Mais um sino. Este pelo menos tem corda.',bonsai:'Sessenta anos para ficar deste tamanho. Aprenda.',
  cerejeira:'Vai florir quando quiser. Ninguém nesta casa aceita ordens, por que ela aceitaria?',carpas:'Pus nome nas carpas. Todas se chamam Saburo.',jardim_pedra:'Varri a areia em linhas. O gato vai discordar.',estandarte:'Faz barulho de asa. Fazia anos que o clã não se mexia ao vento.',
  gato:'Não tem dono. Nós, aparentemente, temos.',mascara_goro:'Pendurei virada para a porta. Ele gosta de vigiar porta.',sino_rachado:'Rachado, e ainda assim afinado. Não vou dizer quem me lembra.'};
export const decorLine=(G,id)=>L('Tae',DECOR_TEXT[id]||'Bonito. Imagino.');
const CAT=['O gato está sentado em cima do seu mapa. Pronto, está decidido aonde você não vai.','Trouxe um rato até a porta. Agradeci. A gente agradece presente.','Ele dorme em cima do sino caído do telhado. É o único que não acorda com badalada.','Perguntei de quem ele era. Ele olhou para você. Deve ser coincidência.','Já comeu três vezes hoje. Contou para cada um de nós que era a primeira.'];
export const catLine=G=>L('Tae',pick('gato',CAT));

/* ---- moradores que passam pelo portão ---- */
const FOLK=[['Vendedora de tofu','Voltei a abrir às manhãs. Se vir minha placa na mata, ela é azul e fugiu.'],['Carpinteiro','Este batente fui eu que fiz. O antigo também. O antigo era melhor, eu era mais novo.'],['Barqueiro','O rio anda subindo sem chover. Cobro o mesmo preço, mas remo olhando para baixo.'],['Pescadora','Puxei a rede e veio uma porta. Com tranca e tudo. Devolvi para a água.'],['Velho do vale','Eu estava naquela encosta. Alguém abriu. Nunca consegui agradecer, só me lembro do braço.'],['Menina da ponte','Meu avô diz que você morre toda hora. Você está muito bem para isso.'],['Lavadeira','Na Vila Alagada já se lava roupa da janela. Dizem que a dama ajuda a torcer.'],['Monge andarilho','Contei onze sinos nesta estrada e dez torres. Um deles é de alguém.']];
export function villagerLine(G,i){const f=FOLK[(Number.isInteger(i)?Math.abs(i):(Math.random()*FOLK.length)|0)%FOLK.length];return L(f[0],f[1]);}

/* ---- Badaladas: uma conversa por nível liberado ---- */
export const BELL_TEXT=[
  ['O sino toca uma vez por aurora. Se você puxar mais uma, a névoa vem conferir quem chamou.'],
  ['Você tocou de novo. Ouviu a mata prender a respiração?','R:Ouvi alguém respirar.','É. Também ouvi.'],
  ['Com duas badaladas, voltam os que morreram com mais raiva.','R:Dá para saber a diferença?','Eles não limpam os pés.'],
  ['Três. Agora andam em bando. Gente que não dorme procura companhia.'],
  ['Quatro. Gorō se lembrou de um golpe que usava antes de ser portão.','R:Isso é mau.','Para você. Para ele, é a primeira lembrança boa em anos.'],
  ['Cinco. Eles já não esperam a vez.','R:Nunca foram educados.','Foram, sim. Esperaram do lado de fora até alguém abrir.'],
  ['Seis badaladas e o meu chá azeda no bule. Seus frascos também. Beba antes de pensar.'],
  ['Sete. Os capitães escolheram sucessores. Até do lado de lá alguém ensina alguém.'],
  ['Oito. Ele acorda em brasa. Não é fúria, é pressa.','R:Pressa de quê?','De ouvir você dizer quem foi.'],
  ['Nove. O bronze está quente ao toque. Cheira a cabelo queimado e a madeira de escada.','R:Eu conheço esse cheiro.','Eu sei. Eu estava dois degraus acima.'],
  ['Dez. Rachou. Ouça, tem uma voz dentro da rachadura.','R:“Abra. São nossos.” Eu conheço essa voz.','Conhece. Ainda não diga o nome. Há um lugar para isso, e o chão de lá é só cinza.']];
/** Conversa ao liberar ou escolher a Badalada n (0 a 10). */
export const bellLine=(G,n)=>L('Tae',...(BELL_TEXT[n|0]||BELL_TEXT[0]));

/* ---- altar: Tae ensina quando sobram ecos ---- */
export const ALTAR_TEACH=['Você está tilintando.','R:São os ecos. Não sei o que fazer com eles.','Leve ao altar de pedra, perto do sino. Eles viram fôlego, vida, fio de lâmina. E isso você não perde quando cai.'];
export const ALTAR_NUDGE=['Tem eco sobrando no seu bolso e altar sobrando no quintal. Apresente um ao outro.','Eco guardado não rende. O altar aceita até moeda pequena.','Antes de sair, passe no altar. Custa menos que uma costela.'];
export const altarLine=G=>L('Tae',...(G?.meta?.data?.said?.casa_altar?[pick('altar',ALTAR_NUDGE)]:ALTAR_TEACH));

/* ---- Gorō conforme a Badalada e a história com ele ---- */
const K=(...t)=>L('Gorō',...t);
const GORO_B=[null,['Mais uma badalada. Você também não consegue dormir.'],['Trouxe os mortos zangados com você. Eles fazem fila. Boa gente.'],['Ouço muitos passos. Só os seus hesitam.'],['Lembrei de uma coisa que eu sabia fazer. Olhe bem. É rápido.'],['Cinco vezes o sino. Na quinta, naquela noite, eu já estava com a mão na tranca.'],['Você está com sede. Eu também estive. Ninguém trouxe água ao portão.'],['Ensinei um rapaz a segurar esta clava. Ele a segura melhor que eu. Hoje ele não veio.'],['Está quente aqui dentro. Não apague ainda.'],['Diga logo o nome.','R:Que nome?','O de quem mandou abrir.'],['Rachou. Eu ouvi daqui.','R:Gorō, aquela voz...','Ainda não. Diga diante de quem precisa ouvir.','Agora me ajude a sair daqui. Sem dó.']];
const GORO_BACK=[['Outra vez você. O portão cai, o portão levanta.','R:E a gente se cumprimenta.'],['Seus passos mudaram. Tem alguém ensinando você a pisar?','R:Tem alguém aprendendo comigo.'],['Contei as pedras da clareira enquanto esperava. Falta uma. Está no seu sapato.'],['Hoje sonhei que era porta de casa. Rangia. Foi bom.']];
/** Abertura da luta: na primeira vez vale a história inteira; depois, falas curtas que mudam com a Badalada. */
export function goroIntro(G,first){try{const s=G?.meta?.data?.stats,n=G?.run?.bell?.n|0,said=G?.meta?.data?.said;if(!s||!(s.bossSeen>0))return first;
  if(n>0&&said&&!said['goro_b'+n]){said['goro_b'+n]=1;return K(...GORO_B[Math.min(10,n)]);}
  if(!(s.wins>0))return K(pick('gn',['Você voltou. Eu também. Continua fechado.','Já nos vimos. Você caiu ali, perto daquela pedra.','Não precisa se apresentar. Eu reconheço o silêncio.']));
  return n>=10?K('De novo a voz verdadeira. Gosto mais dela.'):K(...pick('gb',GORO_BACK));}catch(e){return first;}}
const GORO_END=[['Bem fechado.','R:Bem fechado.','Até a aurora, então.'],['Assim o peso quase some.'],['Leve uma lasca. Portão velho dá boa dobradiça.'],['Shizuku perguntou por você. Diga que o último nome ainda está molhado.']];
export function goroOutro(G,first){try{const s=G?.meta?.data?.stats,n=G?.run?.bell?.n|0,said=G?.meta?.data?.said;if(!s||!(s.wins>0))return first;
  if(n>=10&&said&&!said.goro_fim10){said.goro_fim10=1;return[...K('Você quase disse. Vi a sua boca.','R:Metade deles estava viva por causa daquela porta.','E a outra metade, presa. As duas coisas cabem num portão. Eu testei.'),...L('Tae','Guarde o resto para o castelo. O sino rachou e continua tocando.')];}
  return K(...pick('ge',GORO_END));}catch(e){return first;}}

/* ---- novidades da casa que Tae conta uma única vez (id, condição, falas) ---- */
export const TAE_ONCE2=[
  {id:'altar',p:1,cond:(s,h,d,G)=>s.runs>0&&G.meta.UPGRADES.some(u=>G.meta.canBuy(u.id))&&!Object.values(G.meta.data.levels).some(v=>v>0),l:ALTAR_TEACH},
  {id:'pedidos',cond:(s,h)=>s.runs>=1&&h.reqs?.length>0,l:['Preguei um quadro ao lado do portão. As pessoas deixam pedidos.','R:Que pessoas?','As que sobraram. Você passa pela estrada, elas não. Traga o que der.']},
  {id:'pedido1',cond:(s,h,d)=>d.reqDone>=1,l:['Riscaram o primeiro pedido do quadro com tanta força que rasgou o papel. É alegria, acho.']},
  {id:'horta1',cond:(s,h)=>h.level('horta')>=1,l:['Achei duas sementes na terra velha. Alguém plantou e não teve tempo de colher.','R:Ainda prestam?','Semente é teimosa. Plante. As outras vêm nos bolsos e nos baús da estrada.']},
  {id:'cozinha1',cond:(s,h)=>h.level('cozinha')>=1,l:['O fogão acendeu. Eu cozinho, você come, ninguém comenta.','O que sair daqui vai com você na próxima jornada. Escolha no portão, antes de partir.']},
  {id:'oficina1',cond:(s,h)=>h.level('oficina')>=1,l:['A oficina cheira a laca e a couro. Deixe que façam uma armadura para você.','R:Eu sempre lutei sem.','E eu sempre fiz curativo. Repare na ligação.']},
  {id:'envio',cond:(s,h)=>h.level('dojo')>=1&&h.students.length>=2,l:['Um aluno vai com você, e os outros gastam meu assoalho. Mande alguém numa expedição.','Voltam com material e com histórias. Às vezes com um corte. Mas voltam.']},
  {id:'volta1',cond:(s,h)=>h.students.some(x=>x.trip),l:['Quem saiu em expedição voltou. Abracei. Disse que era para conferir se não faltava pedaço.']},
  {id:'combo',cond:(s,h)=>h.level('dojo')>=1&&s.runs>=2,l:['No dojo há uma lista de sequências na parede. Leve, leve, pesado, essas coisas.','R:Eu sei lutar.','Sabe um pouco. Leia a parede. Ela não ri.']},
  {id:'gato',cond:(s,h,d)=>d.decor?.includes('gato'),l:['Tem um gato no pátio.','R:De quem é?','Ele está fazendo a mesma pergunta sobre a casa.']},
  {id:'enfeite',cond:(s,h,d)=>Object.keys(d.placed||{}).some(k=>!['gato','mascara_goro','sino_rachado'].includes(d.placed[k])),l:['Você enfeitou o pátio.','R:Ficou bonito?','O dojo está mais calmo. Quem treina em lugar cuidado aprende mais depressa. Deve ser isso, bonito.']},
  {id:'mascara',cond:(s,h,d)=>d.decor?.includes('mascara_goro'),l:['Você trouxe a máscara dele.','R:Achei que deixar no chão era falta de respeito.','Era. Pendure onde ele possa vigiar alguma coisa.']},
  {id:'horta3',cond:(s,h)=>h.level('horta')>=3,l:['Seis canteiros. Já dá para alimentar gente que ainda não chegou.']},
  {id:'cozinha3',cond:(s,h)=>h.level('cozinha')>=3,l:['Com um fogão deste tamanho, dá vergonha cozinhar para poucos. Vou pôr mais pratos e ver quem aparece.']},
  {id:'oficina3',cond:(s,h)=>h.level('oficina')>=3,l:['O ferro do portão aceitou virar couraça. Vista. Ele sempre quis ficar entre alguém e o golpe.']},
  {id:'harmonia',cond:(s,h)=>h.harmony?.()>=15,l:['Hoje ninguém falou durante a tarde inteira, e não foi por tristeza. Fazia tempo que eu não ouvia esse tipo de silêncio.']},
  ...BELL_TEXT.map((l,n)=>({id:'bell'+n,cond:(s,h,d)=>n===0?s.wins>=1&&d.bell?.max>=1:d.bell?.max>n||(n===10&&d.bell?.max>=10&&s.wins>0&&d.decor?.includes('sino_rachado')&&d.bell.cur===10),l})).map((o,n)=>n?o:{...o,l:['O selo de Gorō cedeu, e a corda do sino apareceu no lugar. Eu não a pus lá.',...o.l,'Escolha no portão quantas badaladas a mais. Quanto mais fundo o som, mais ele devolve.']})
];
// dia a dia: [falas, condição, peso]
export const TAE2=[
  ...[0,1,2].map(i=>[ALTAR_NUDGE[i],(s,h,d,G)=>G.meta.UPGRADES.some(u=>G.meta.canBuy(u.id)),3]),
  ...CAT.map(t=>[t,(s,h,d)=>d.decor?.includes('gato'),2]),
  ...Object.keys(DECOR_TEXT).filter(k=>k!=='gato').map(k=>[DECOR_TEXT[k],(s,h,d)=>Object.values(d.placed||{}).includes(k)]),
  ['Tem coisa madura na horta. Se esperar mais um pouco, ela se colhe sozinha e vai embora.',(s,h)=>h.plots?.some(p=>p&&p.left<=0),5],
  ['Canteiro vazio me dá aflição. Parece cama feita de quem não voltou.',(s,h)=>h.level('horta')>0&&h.plots?.some(p=>!p)&&h.mat('semente')>0,4],
  ['Um dos papéis do quadro já pode ser riscado. Vá receber, antes que mudem de ideia.',(s,h)=>h.reqs?.some(q=>q.prog>=q.need),5],
  ['A panela está cheia. Leve comida para a estrada, em vez de só levar pancada.',(s,h,d)=>Object.values(d.meals||{}).some(n=>n>0)&&!d.eat,5],
  [(s,h,d)=>`${h.student(d.trips[0].sid)?.name||'Alguém'} ainda não voltou da expedição. Não estou preocupada. Só varri a entrada quatro vezes.`,(s,h,d)=>d.trips?.length>0,3],
  ['Refeição no fogo, roupa no varal, pedido no quadro. Se eu não souber o que é paz, alguém me avise.',(s,h)=>h.level('cozinha')>0&&h.reqs?.length>0,1],
  ['Conheço cada badalada pelo gosto que deixa na boca. A de hoje é de moeda.',(s,h,d)=>d.bell?.cur>0,2],
  ['Um velho do vale passou no portão e ficou olhando o seu braço. O direito. Depois agradeceu à cerca.',(s,h)=>s.wins>=2,1]
];
// alunos: [falas, condição(s,G), peso]
const near=(s,G)=>s.tripDay>0&&G.home.data.day===s.tripDay;
export const STUDENT2=[
  ...Object.keys(TRIP_TEXT).map(k=>[TRIP_TEXT[k].ok,(s,G)=>near(s,G)&&s.trip===k&&!(s.rest>0),12]),...Object.keys(TRIP_TEXT).map(k=>[TRIP_TEXT[k].hurt,(s,G)=>near(s,G)&&s.trip===k&&s.rest>0,14]),
  ['Me mandem de novo. A estrada tem um jeito de deixar a gente mais alto.',s=>!!s.trip&&s.level>=4,2],['Na estrada perguntei por você. Cada um contou uma história diferente. Em todas havia uma porta.',s=>!!s.trip&&s.bond>=8,3],
  ['Hoje tem comida de verdade. Comi devagar para durar e depressa para repetir.',(s,G)=>G.home.level('cozinha')>0,2],['Fiz a massa do bolinho. O formato é livre. Muito livre.',(s,G)=>s.role==='casa'&&G.home.level('cozinha')>0,5],
  ['Falei com os nabos. Não responderam, mas cresceram.',(s,G)=>s.role==='casa'&&G.home.level('horta')>0,5],['Arranquei o mato e uma pimenta. A pimenta estava com cara de mato.',(s,G)=>G.home.level('horta')>0,2],
  ['O gato dormiu em cima da minha roupa de treino. Hoje treino com a de dormir.',(s,G)=>G.home.hasDecor('gato'),3],['O gato me venceu no dojo. Ele não respeita distância.',(s,G)=>G.home.hasDecor('gato')&&s.level>=3,2],
  ['Treinei leve, leve, pesado até o boneco voar. Agora preciso de outro boneco e de uma escada.',(s,G)=>G.home.level('dojo')>=1&&s.level>=2,2],['Essa Roda de Névoa dá tontura. Você também fica assim ou faz cara de sério por fora?',(s,G)=>G.home.knowsCombo('roda'),2],
  ['O pátio está bonito. A gente erra com mais calma.',(s,G)=>G.home.harmony()>=6,3],['Quando o sino toca duas vezes, a Tae fica muito tempo sem se mexer. Já reparou?',(s,G)=>G.home.bell().cur>=1,3],
  ['Se vai tocar tantas badaladas, coma direito antes. Isso foi a Tae que mandou dizer. E eu também.',(s,G)=>G.home.bell().cur>=5,4],['Essa armadura combina com você. Faz barulho de gente que pretende voltar.',(s,G)=>!!G.home.armorItem(),3]
];
export const CHRON2=[
  ['duas_sementes','Duas sementes','Entre as raízes da horta velha havia um embrulho de pano com o nome de Saburo. Dentro, sementes separadas por cor e um bilhete: “Plantar quando a menina sarar”.','Reerga a horta.',{horta:1}],
  ['lugar','Um lugar à mesa','Tae põe sempre um prato a mais, na ponta, virado para a porta. Perguntaram de quem era. “De quem abrir”, ela disse, e serviu o arroz.','Reerga a cozinha.',{cozinha:1}],
  ['quadro','Papéis do quadro','Entre os pedidos há um sem assinatura, em letra de criança: “Se achar o moço da porta diz que eu aprendi a ler”. Ninguém riscou esse ainda.','Conclua 6 pedidos.',{pedidos:6}],
  ['gato','O gato do Santuário','Há um gato em todas as pinturas do Santuário, sempre no mesmo degrau. O pintor jurava que não era ele quem o pintava.','Receba o gato em casa.',{gato:1}],
  ['bronze','Nota do fundidor','“O sino foi fundido a pedido do primeiro guardião de Kurogane. Disse que assim, toda vez que tocasse, alguém se lembraria dele.” O nome está raspado.','Libere a 3ª Badalada.',{badalada:3}],
  ['silencio','O General sem Rosto','Há uma estátua sem face no caminho do castelo. Foi o primeiro a guardar Kurogane. Ninguém varreu aos seus pés por trezentos anos.','Libere a 6ª Badalada.',{badalada:6}],
  ['partido','O Sino Partido','A rachadura começa do lado de dentro. O bronze guardou a voz enquanto pôde. Quem encosta o ouvido escuta um moço respirar fundo e, em seguida, decidir.','Libere a 10ª Badalada.',{badalada:10}]
];

for(const p of[...PEDIDOS_ALAGADA,...PEDIDOS_MONTANHA])REQ_TEXT[p.id]=p.falas;
