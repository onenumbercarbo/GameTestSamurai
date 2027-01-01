// PARTE 4, Castelo em Cinzas: todos os textos da região, a revelação e os dois finais. NADA aqui está ligado; quem liga:
//   ESTRUTURA: CHEGADA, CINZENTOS (morador salvo lá), ESCOLHA e FINAIS (tela de escolha depois da vitória; o outro
//     final fica disponível em REVER), DEPOIS (casa, conforme o último final visto), PEDIDOS_CASTELO, CRONICAS_CASTELO,
//     DICAS_CASTELO. Região 'castelo', chefe 'general' (ids já em js/regions.js).
//   YOKAI: GENERAL (chefe) e YOKAIS_CASTELO.incensario / .guarda.
// Verdade: Ren abriu o portão porque havia gente lá fora; a névoa entrou junto. Compaixão com custo, não traição.
// Finais: nenhum é o certo. 'Descansar' é a paz de quem já morreu e cumpriu o dever: nunca desistência.
export const CASTELO_ID='castelo';
const T=text=>({who:'Tae',text}),R=text=>({who:'Ren',text}),G=text=>({who:'General Sem Rosto',text}),L=(who,text)=>({who,text});

export const CHEGADA=[
  T('Cheira a madeira queimada há muito tempo. Chegamos ao começo disto.'),
  R('O castelo ainda está de pé.'),
  T('De pé, não. Lembrando que esteve.'),
  T('A armadura lá em cima foi do primeiro guardião. Ele partiu há séculos. Quem a veste agora é a névoa.'),
  R('Então não há ninguém dentro.'),
  T('Ninguém. Cuidado: ninguém aprende depressa.')];

export const GENERAL={
  antes:[G('Pare aí. Este portão não abre.'),R('Essas palavras são de Gorō.'),G('Silêncio, por favor. Estou no meio de um nome.'),R('Devolva. Não são suas.'),G('Tudo o que se esquece é meu.')],
  // fase 1: os golpes de Ren e as vozes dos companheiros
  fase1:[T('Cheiro de ferro. É o rancor sem sepultura, o mais antigo, dentro da armadura do primeiro guardião.'),G('Alto. Quem sobe a esta hora...'),G('...traz o sinal.'),G('Ren. Presente.'),T('Ele luta como você. Lembre o que você erra.')],
  // fase 2: o portão daquela noite, desenhado na névoa
  fase2:[G('Por favor. As crianças estão com frio.'),G('Troque comigo, só hoje. Minha filha está doente.'),R('Saburo…'),
    G('Há um pano de criança no chão. Ainda dá tempo?'),G('A ordem é fechado. A ordem é fechado. A ordem é fechado.')],
  // fase 3: entra depois de REVELACAO
  fase3:[G('“Abra. São nossos.”'),R('São. Ainda são.'),G('Você abriu para mim.'),R('Abri para eles. Você veio de penetra.'),T('Agora ele copia tudo, menos o motivo. Bata com o motivo.')],
  renVencido:[[G('“Abra.” Você abre sempre.')],[G('Fique. Aqui ninguém precisa lembrar de nada.')],[G('“Devagar. Quem volta costuma cair de novo.”'),R('Essa voz não é sua.')]],
  revanche:[[G('Outra aurora. Outro Ren. O mesmo portão.')],[G('Guardei o seu último golpe.'),R('Tenho outros.')],[G('Ela ainda toca para você?'),R('Toda aurora.')],[G('Você voltou sabendo. Isso pesa.'),R('Pesa. Eu carrego.')]],
  queda:[G('Quem… abre… agora?'),R('Quem estiver de guarda.'),T('A armadura caiu. Ouço metal vazio. Só metal.')]};

// entre a fase 2 e a 3: o sino toca e a voz de Tae atravessa a névoa
export const REVELACAO=[
  T('Ren. Escute a mim, não a ele. Você já sabe de quem é a voz.'),
  R('É minha.'),
  T('É sua. A torre perguntou, e você respondeu com a lanterna. Três para o lado, uma parada, uma para cima.'),
  R('Eu abri o portão.'),
  T('Abriu. Havia duzentas pessoas lá fora e a névoa no fim da fila. Você não quis fechar na cara delas.'),
  R('Ela entrou junto. Gorō, Shizuku, os gêmeos…'),
  T('Entrou. Foi o preço, e foi alto. Também houve quarenta que passaram por baixo do seu braço.'),
  T('Não foi traição. Foi pena de quem estava no frio. Custou caro e continua sendo pena.'),
  R('Você sabia. Sempre soube.'),
  T('Eu estava dois degraus acima. Cega, não surda.'),
  R('Por que não disse?'),
  T('Shizuku raspou a linha, os meninos não quiseram ter certeza. Eu esperei você aguentar ouvir inteiro.'),
  T('Inteiro quer dizer os que morreram e os que vivem. Um não apaga o outro.'),
  R('Se fosse hoje, eu abriria.'),
  T('Eu sei. Por isso ainda toco para você. Agora termine.')];

export const ESCOLHA={
  titulo:'O sino espera a sua resposta',
  aviso:'Nenhuma resposta é a certa. Depois, você poderá ver o outro final.',
  descansar:{rotulo:'Descansar',texto:'O turno termina. Os alunos tocam o sino por você e passam a cuidar da casa.'},
  ficar:{rotulo:'Ficar',texto:'Você continua guardando Kurogane, agora por escolha.'},
  rever:'Ver o outro final'};

export const FINAIS={
  descansar:[
    R('A porta está guardada. Há quem saiba guardar.'),
    T('Há. Ensinados por alguém teimoso.'),
    R('Gorō, Shizuku, os gêmeos?'),
    T('Já atravessaram. Deixaram lugar no banco.'),
    L('Aluno','Aprendemos a fechar a porta. E quando abrir. Pode deixar conosco.'),
    R('Limpem os pés.'),
    T('Toquem. Devagar, como ensinei. Este toque não chama: acompanha.'),
    T('Boa noite, Ren. Turno cumprido.')],
  ficar:[
    R('Eu fico.'),
    T('Ninguém está segurando você. A névoa já não pode.'),
    R('Eu sei. É a primeira vez que posso ir.'),
    T('E escolhe a porta.'),
    R('Escolho quem mora do lado de dentro. E quem ainda vem chegando.'),
    L('Aluno','Então o treino continua amanhã?'),
    R('Cedo.'),
    T('Vou fazer chá. Agora que é escolha, você não tem desculpa para recusar.')]};

// depois de cada final: por que o sino ainda chama, e falas da casa
export const DEPOIS={
  descansar:{
    chamado:[T('A névoa voltou para as fendas. Hoje, enfim, alguém enterrou os mortos.'),T('Chegaram notícias: a névoa deixou bolsões em outras províncias. Há gente presa.'),
      L('Aluno','O sino daqui responde aos de lá. Desta vez, vamos nós.'),
      T('Ren deixou a porta guardada. Guardar inclui buscar quem ficou de fora.')],
    tae:[T('Toco toda aurora, ainda. Para acompanhar, não para chamar.'),T('Sobrou uma tigela. Deixo no degrau. O gato discorda.'),
      T('Vocês brigam com a porta igual a Ren. Empurrem pelo lado certo.'),T('Ele perguntaria se vocês comeram. Comeram?'),T('Saudade é o nome disso. Dá para varrer com ela.')],
    alunos:['Toquei o sino hoje. Errei o tempo. Acho que Ren teria rido.','Uso o passo que aprendi aqui. Às vezes ouço: “menos ombro”.','Deixei a porta encostada. É regra da casa agora.','Vou aos bolsões. Volto para o arroz.']},
  ficar:{
    chamado:[T('A névoa voltou para as fendas. Hoje, enfim, alguém enterrou os mortos.'),T('A névoa daqui cedeu. A de outras províncias, não. Ouço sinos pequenos pedindo resposta.'),
      R('Há gente presa.'),T('Há. Vá, volte e limpe os pés.')],
    tae:[T('Agora você volta porque quer. Nota-se: chega reclamando menos.'),T('Contei as lareiras. Perdi a conta. Que ótimo.'),
      T('Saburo tinha uma filha. Ela cresceu, mora depois do rio. Passe lá um dia.'),T('Há dias em que aquela noite pesa. Nesses, sente aqui. O chá continua ruim.'),T('Guardião por gosto também tira folga. Foi o que eu decidi por você.')],
    alunos:['O treino começou cedo. Cedo demais, mas não reclamei alto.','Ren deixa a gente escolher a lição. Escolhi portas.','Perguntei por que ficou. Apontou para o arroz. Depois para nós.','Quando eu guardar a porta, quero saber também quando abrir.']}};

export const YOKAIS_CASTELO={
  incensario:{nome:'Portador do Incenso',
    sussurro:'Sente o cheiro? A fumaça dele esconde e a brasa fica no chão. Não respire parado.',
    liberta:['Acendeu a última vareta para si mesmo. Já era hora.','A fumaça subiu reta. Há séculos não subia.','Era quem rezava pelos mortos. Faltava alguém rezar por ele.']},
  guarda:{nome:'Guarda Sem Nome',
    sussurro:'Ele devolve o último golpe que levou. Escolha bem o que vai ensinar.',
    liberta:['Lembrou o nome e disse bem alto. Depois repetiu, por gosto.','Baixou a guarda. Acho que alguém o rendeu.','Perguntou se o posto ficou guardado. Eu disse que sim.']}};

export const CINZENTOS=[
  L('Cozinheira do castelo','Fiquei mexendo a panela para não esquecer o meu nome. O fundo queimou em todos os anos.'),
  L('Escrivão','Copiei a mesma linha até a tinta acabar. Depois copiei sem tinta.'),
  L('Jardineiro','Há um broto no pátio. No meio da cinza. Não pisem, por favor.'),
  L('Mensageiro','Trago um recado. De quem e para quem, a névoa levou. O recado era “voltem”.'),
  L('Ama','Cantei a mesma cantiga a noite inteira. Uma noite comprida.'),
  L('Guarda do vale','Eu passei por baixo do braço dele naquela porta. Agora passo por esta.')];

// need usa estatísticas novas: casteloRuns, generalSeen, generalWins, finalDescansar, finalFicar
const C=(id,title,text,hint,need)=>({id,title,text,hint,need});
export const CRONICAS_CASTELO=[
  C('ca_armadura','A armadura do primeiro','Lavada todo ano, por costume, até que ninguém soube mais de quem era. Na primavera em que esqueceram de lavar, ela se levantou.','Chegue ao Castelo em Cinzas.',{casteloRuns:1}),
  C('ca_eco','Aviso do mestre de armas','“Não mostre a um espelho o seu melhor golpe. Mostre o que sabe errar de propósito.” À margem: “vale para certas armaduras”.','Enfrente o General Sem Rosto.',{generalSeen:1}),
  C('ca_carta','Mestre, assumo sozinho','“Mestre, assumo sozinho a ordem de abrir. Saburo estava no vale por troca minha. Gorō só obedeceu. Se der errado, a culpa tem um nome.” Sem assinatura.','Vença o General uma vez.',{generalWins:1}),
  C('ca_banco','O banco do pátio','Cinco lugares marcados pelo uso. Alguém passou óleo na madeira depois do fim, nos cinco, sem pular nenhum.','Veja o final Descansar.',{finalDescansar:1}),
  C('ca_escala','A nova escala','“Porta: Ren, porque quer. Folga: um dia em sete, porque Tae mandou.” Abaixo, os nomes dos alunos, por turno.','Veja o final Ficar.',{finalFicar:1})];

export const DICAS_CASTELO=[
  'O General usa os seus golpes. A abertura dele é a mesma que a sua.',
  'O Guarda Sem Nome devolve o último golpe que levou. Termine com o que você sabe aparar.',
  'A fumaça do incenso esconde o corpo, não a brasa. Olhe para o chão.',
  'Não há ninguém dentro da armadura do General. Não espere que ele hesite.',
  'Variar golpes confunde quem só sabe copiar.',
  'Os dois finais ficam guardados. Você pode ver o outro quando quiser.'];

export const PEDIDOS_CASTELO=[
  {id:'r_incenso',kind:'abater',type:'incensario',need:[3,5,8],title:'Ar limpo',text:'Liberte {n} Portadores do Incenso.',
    falas:['A roupa volta do varal cheirando a enterro. Ninguém quer vestir.','Cheira a sabão. Cheirei três vezes para ter certeza.']},
  {id:'r_guarda',kind:'abater',type:'guarda',need:[2,3,5],title:'Posto rendido',text:'Liberte {n} Guardas Sem Nome.',
    falas:['Há guardas no castelo que nunca foram rendidos. Alguém precisa dizer que podem ir.','Rendidos. Um deles perguntou pelo jantar.']},
  {id:'r_cinzas',kind:'missao',type:'resgate',need:[1,1,2],title:'Debaixo da cinza',text:'Conclua {n} resgate(s) no castelo.',
    falas:['Ouvi bater num porão do castelo. Duas vezes, depois silêncio educado.','Abriram o porão. Pediram água e notícia, nessa ordem.']}];
