// PARTE 3, Montanha Nevada: todos os textos da região. NADA aqui está ligado; quem liga:
//   ESTRUTURA: CHEGADA (1ª entrada), GELADOS (morador salvo lá), PEDIDOS_MONTANHA (REQUESTS/REQ_TEXT),
//     CRONICAS_MONTANHA (CHRONICLES), DICAS_MONTANHA (LOADING_TIPS quando abrir), TAE_* e ALUNOS_MONTANHA (casa),
//     LIVRO_DE_SINAIS (após a libertação). Região 'montanha', chefe 'gemeos' (ids já em js/regions.js).
//   YOKAI: GEMEOS (chefe) e YOKAIS_MONTANHA.monge / .tengu (1º encontro e libertação).
// Gêmeos: Tobei começa a frase, Yahei completa. Caído um, o outro não fala até a libertação.
// Segredo: não dizer quem mandou abrir. Pista: alguém de dentro. Não apontar para Ren.
export const MONTANHA_ID='montanha';
const T=text=>({who:'Tae',text}),R=text=>({who:'Ren',text}),A=text=>({who:'Tobei',text}),B=text=>({who:'Yahei',text});
const L=(who,text)=>({who,text});

export const CHEGADA=[
  T('Escute. Neve não faz barulho. O que estiver fazendo, não é neve.'),
  R('Há uma torre no alto. Com uma luz.'),
  T('Os Gêmeos Corvo. Dois irmãos, um turno só. Nunca desceram dele.'),
  T('Ande com cuidado onde o chão brilhar. E olhe para cima de vez em quando.')];

export const GEMEOS={
  antes:[
    A('Alto. Quem sobe a esta hora...'),B('...traz o sinal.'),
    R('Sou Ren. Não trago sinal nenhum.'),
    A('Então não podemos descer.'),B('Nem deixar descer.'),
    A('Esperamos a noite inteira.'),B('Ainda é a mesma.')],
  fase2:[A('Ele não vai embora...'),B('...então fica.'),T('A luz da torre mudou. Agora eles vêm juntos, um por cima e outro por baixo.')],
  // chamados de vigia durante a luta
  chamados:[[A('Norte?'),B('Névoa.')],[A('Vale?'),B('Gente.')],[A('Portão?'),B('Uma lanterna.')],[A('Sinal?'),B('Ainda não.')],[A('Frio?'),B('Já não.')]],
  // um caiu: o outro luta calado; quem fala é a Tae
  umCaiu:[[T('Um caiu. O outro parou de falar. Cuidado, silêncio assim pesa.')],[T('Ele ainda espera o irmão completar. Bata sem pressa e sem descuido.')],[T('Sumiu uma voz. A outra não tem como terminar a frase.')]],
  renVencido:[[A('Fique de vigia...'),B('...conosco.')],[A('Este também não trouxe...'),B('...o sinal.')],[A('Anote a hora.'),B('É a de sempre.')]],
  revanche:[[A('Você de novo...'),B('...e de mãos vazias.')],[A('Ouvimos o sino.'),B('Não era o nosso sinal.')],[A('Subiu depressa.'),B('Caiu depressa, da outra vez.'),R('Obrigado por lembrar.')],[A('A escada range.'),B('Reconhecemos o passo.')]],
  libertacao:[
    A('Irmão. A lanterna...'),B('...já apagou.'),
    R('Que sinal vocês esperavam?'),
    A('Perguntamos da torre se era para tocar o alarme.'),B('O portão respondeu com uma lanterna.'),
    A('Três para o lado, uma parada, uma para cima.'),B('Alguém da casa balançava assim.'),
    R('Quem?'),
    A('Ficamos esperando um segundo sinal para ter certeza...'),B('...e não quisemos ter.'),
    T('Podem descer, meninos. O turno acabou.'),
    A('Ouviu?'),B('Acabou.')]};

export const YOKAIS_MONTANHA={
  monge:{nome:'Monge do Gelo',
    sussurro:'Reza sem pausa para respirar. Onde a prece passa, o chão vira vidro. Não corra nele.',
    liberta:['Terminou a prece. Pediu desculpa pela demora.','Juntou as mãos, curvou a cabeça, e o gelo estalou.','Perguntou que ano era. Preferi não dizer de uma vez.']},
  tengu:{nome:'Sombra Alada',
    sussurro:'Vem de cima. Quando a sombra no chão crescer, saia de baixo dela.',
    liberta:['Pousou pela primeira vez em muito tempo. Depois subiu sem asa.','Deixou cair uma pena e um suspiro. Fiquei com o suspiro.','Disse que lá de cima se vê o caminho de casa. Foi por ele.']}};

// moradores presos no frio, resgatados na região
export const GELADOS=[
  L('Lenhador','Fiquei abraçado no machado para não esquecer meu ofício. Agora não sinto o braço.'),
  L('Carvoeira','O forno apagou na primeira noite. Guardei uma brasa na tigela. Quase.'),
  L('Guia da trilha','Eu conhecia cada pedra deste caminho. A névoa trocou todas, por capricho.'),
  L('Aprendiz do templo','Recitei o que sabia. Eram duas linhas. Recitei muito as duas.'),
  L('Caçador','Vi a luz da torre e subi. Lá ninguém descia. Devia ter desconfiado.'),
  L('Velha da hospedaria','Há chá no fogo desde aquela noite. Não recomendo.')];

export const TAE_ANTES=[
  T('Os gêmeos brigavam pelo último bolinho. Um começava a queixa, o outro terminava.'),
  T('Leve mais uma camada de roupa. Morto você já sabe como é; resfriado é novidade.'),
  T('Da torre se via o portão, o vale e a minha horta. Reclamavam da horta.'),
  T('Naquela noite vi nada, como sempre. Mas ouvi a torre chamar duas vezes.'),
  T('Se um dos dois cair, não cante vitória. O que sobra não gosta.')];
export const TAE_DEPOIS=[
  T('A torre apagou. Primeira noite em que ninguém precisa ficar acordado lá.'),
  T('Falaram de uma lanterna. Muita gente nesta casa tinha lanterna. Eu não precisava de uma.'),
  T('Reconhecer um jeito de balançar é coisa de quem convive. Pense nisso sem pressa.'),
  T('Deixei dois bolinhos no degrau. Assim não há discussão.'),
  T('A neve parou de cair de baixo para cima. Já é alguma ordem.')];

export const ALUNOS_MONTANHA=[
  'Escorreguei no gelo do monge. Chamei de técnica. Ninguém acreditou.',
  'Aquela sombra passa por cima e o pescoço sabe antes dos olhos.',
  'Lá em cima a respiração faz barulho. Passei a respirar pedindo licença.',
  'Os gêmeos terminam a frase um do outro. Meu medo terminava as minhas.',
  'Não sinto dois dedos do pé. Estou contando que sejam os menos importantes.',
  'Da torre dá para ver a nossa fumaça. Voltei com vontade de sopa.'];

// need usa estatísticas novas: montanhaRuns, gemeosSeen, gemeosWins, montanhaSaved (ESTRUTURA cria e conta)
const C=(id,title,text,hint,need)=>({id,title,text,hint,need});
export const CRONICAS_MONTANHA=[
  C('mo_torre','A torre','Sete lances de escada e uma janela para cada lado. Na mesa, duas tigelas. Uma foi lavada; a outra ficou esperando o dono terminar.','Chegue à Montanha Nevada.',{montanhaRuns:1}),
  C('mo_turno','Regra da vigia','“Névoa no vale: perguntar ao portão. Lanterna parada, tocar o alarme. Lanterna em movimento, obedecer.” Alguém sublinhou a última palavra.','Enfrente os Gêmeos Corvo.',{gemeosSeen:1}),
  C('mo_irmaos','Carta à mãe','“Yahei começa a dormir e eu termino. Fora isso, o posto é bom. Daqui se vê quem sai da casa de noite, e a gente finge que não viu.”','Salve 3 moradores na montanha.',{montanhaSaved:3}),
  C('mo_resposta','A resposta','“Hora do porco. Perguntamos. Responderam do portão com lanterna: três ao lado, pausa, uma ao alto.” Embaixo, outra letra: “Conhecemos o jeito.”','Liberte os Gêmeos Corvo.',{gemeosWins:1}),
  C('mo_lanterna','A lanterna do prego','No prego da casa de guarda cabiam cinco lanternas. Cada morador de dentro usava a que achasse. Na manhã seguinte, uma estava no chão, ainda morna.','Liberte os Gêmeos Corvo duas vezes.',{gemeosWins:2})];

export const DICAS_MONTANHA=[
  'Chão que brilha é gelo de prece: ande, não corra.',
  'A sombra no chão avisa o mergulho antes do tengu chegar.',
  'O Monge do Gelo não interrompe a prece sozinho. Ajude.',
  'Os Gêmeos falam antes de agir: escute a frase para saber de onde vem o golpe.',
  'Quando um gêmeo cai, o outro fica calado. Olhe mais, porque o aviso acabou.',
  'Contra quem voa, espere o pouso.',
  'Vento assobiando e bandeirola esticada: a rajada vem. Procure pedra, muro ou lanterna de pedra.',
  'A rajada empurra também o inimigo e desvia flechas. Gelo quebra com golpe pesado ou fogo.'];

export const PEDIDOS_MONTANHA=[
  {id:'r_monge',kind:'abater',type:'monge',need:[3,5,8],title:'Silêncio no passo',text:'Liberte {n} Monges do Gelo.',
    falas:['A reza desce o morro à noite e congela a água do balde. Com todo o respeito, chega.','O balde amanheceu líquido. Fiquei olhando um tempão.']},
  {id:'r_tengu',kind:'abater',type:'tengu',need:[2,3,5],title:'Olhos no céu',text:'Liberte {n} Sombras Aladas.',
    falas:['Alguma coisa passa por cima do telhado e leva a roupa do varal. Só a boa.','Voltou uma meia. Uma. Já é um começo de justiça.']},
  {id:'r_neve',kind:'missao',type:'resgate',need:[1,1,2],title:'Fumaça na encosta',text:'Conclua {n} resgate(s) na montanha.',
    falas:['Vi fumaça lá no alto, fina, de quem está queimando o último banco.','Desceram. Agora estão queimando o nosso banco.']}];

export const LIVRO_DE_SINAIS={titulo:'Livro de sinais da torre',linhas:['Hora do cão. Vale quieto.','Hora do porco. Névoa. Gente subindo com crianças.','Perguntado ao portão: alarme?','Resposta por lanterna: três ao lado, pausa, uma ao alto. “Abrir.”','Mão na lanterna:'],
  emBranco:'',nota:T('Não escreveram o nome. Escreveram que conheciam. Isso é quase pior.')};
