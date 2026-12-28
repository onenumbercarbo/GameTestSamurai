// PARTE 2, Vila Alagada: todos os textos da região. NADA aqui está ligado; quem liga:
//   ESTRUTURA: CHEGADA (1ª entrada na região), MARE (avisos da maré), AFOGADOS (morador salvo lá, como RESGATADOS),
//     PEDIDOS_ALAGADA (somar a REQUESTS/REQ_TEXT: {id,title,text} e [pedido,entrega]), CRONICAS_ALAGADA (somar a CHRONICLES),
//     DICAS_ALAGADA (somar a LOADING_TIPS quando a região abrir), TAE_* e ALUNOS_ALAGADA (casa), REGISTRO (após a libertação).
//   YOKAI: SHIZUKU (chefe 'shizuku'), YOKAIS_ALAGADA.afogada / .barqueiro (1º encontro e libertação).
// Segredo: não dizer quem mandou abrir o portão. Só pistas.
export const ALAGADA_ID='alagada';// atenção: js/regions.js ainda usa 'vila'
const T=text=>({who:'Tae',text}),R=text=>({who:'Ren',text}),S=text=>({who:'Dama Shizuku',text});
const L=(who,text)=>({who,text});

export const CHEGADA=[
  T('Ouça a água. Havia uma vila embaixo. Havia, não: eles ainda estão lá.'),
  R('Telhados. Lanternas. Alguém as acendeu.'),
  T('Shizuku acende uma para cada nome. Conte, se quiser. Eu parei nas cento e noventa.'),
  T('Quando as lanternas mudarem de cor, a água vai subir. Suba antes dela.')];

// avisos curtos da maré (HUD)
export const MARE={subindo:'A maré vai subir',funda:'Água funda: procure as passarelas',baixando:'A maré está baixando',baixa:'Maré baixa: há caminho novo'};

export const SHIZUKU={
  antes:[
    S('Silêncio, por favor. Estou no meio de um nome.'),
    R('Shizuku. Sou eu.'),
    S('Todos dizem “sou eu”. Por isso existe o registro.'),
    S('Ren. Guarda da porta. Morto no sétimo degrau. Os mortos não andam na minha página.'),
    R('Então apague a linha.'),
    S('Eu só apaguei uma. Não apago mais.')],
  fase2:[S('A maré sabe os nomes melhor que eu. Vamos perguntar a ela.'),T('Ela se partiu em muitas. Procure a que a água reflete.')],
  nomes:[S('Hana, sete anos. Presente.'),S('Jinbei, barqueiro. Presente.'),S('Sayo, que lavava roupa. Presente.'),S('O velho Toku, e o cachorro dele. Presentes.'),
    S('Kiyo, do moinho, que voltou pela boneca. Presente.'),S('Saburo, porteiro da noite. Presente.'),S('Okane, parteira. Ninguém nasceu depois. Presente.')],
  fase3:[S('Falta um. O último da página.'),S('Ren.'),T('Não responda! Apare quando a escrita subir e rasgue o pergaminho.')],
  renVencido:[[S('Ren. Presente. Agora a página fecha.')],[S('Pronto. Anotado outra vez. Vou precisar de mais tinta.')],[S('Fique. Aqui embaixo ninguém esquece o seu nome.')]],
  revanche:[[S('Risquei você e você voltou. Isso estraga o registro.')],[S('De novo? O sino daquela monja não respeita escrituração.'),R('Ela manda lembranças.')],
    [S('Deixei a sua linha aberta. Não é gentileza, é método.')],[S('Você demorou. A tinta secou duas vezes.')]],
  libertacao:[
    S('A máscara... Há quanto tempo estou lendo?'),
    R('Desde aquela noite.'),
    S('Então deixe-me terminar direito. Hana. Jinbei. Sayo. Toku. Kiyo. Saburo. Okane.'),
    S('Pronto. Podem subir. Levem as lanternas, o caminho é escuro.'),
    R('A linha em branco, Shizuku. Quem mandou abrir?'),
    S('Fui eu que apaguei. Era alguém desta casa. Deixei essa pessoa dormir.'),
    S('Leia você, quando conseguir. A tinta raspada ainda marca o papel.'),
    T('Olhe para cima e me conte. Ouço papel subindo. Muitas.')]};

export const YOKAIS_ALAGADA={
  afogada:{nome:'Afogada Que Chama',
    sussurro:'Se ouvir cantar, não fique para o segundo verso. E não pare na água.',
    liberta:['Ela parou de cantar. Disse que o filho já pode dormir.','A água saiu do cabelo dela. Depois ela saiu também, para cima.','Chamava por alguém. Acho que responderam.']},
  barqueiro:{nome:'Barqueiro do Fundo',
    sussurro:'Remo de ferro e rede. Deixe ele errar primeiro. Ele é lento; o remo, nem tanto.',
    liberta:['Largou o remo. Perguntou quanto era a travessia. Hoje é de graça.','A rede abriu sozinha. Saiu um sapato, uma panela e um homem agradecido.','Disse que remou a noite toda sem achar a margem. Achou.']}};

// moradores afogados, resgatados na região
export const AFOGADOS=[
  L('Pescador','Contei telhado por telhado para não esquecer qual era o meu. Era o azul. Acho.'),
  L('Tecelã','A água levou o tear. O desenho eu guardei na cabeça, está só um pouco úmido.'),
  L('Menino do barco','A moça da lanterna disse meu nome e eu não respondi. Minha mãe mandou não falar com estranho.'),
  L('Sineiro','Meu sino está no fundo. Ainda toca quando a maré vira. Desafinado.'),
  L('Vendedor de arroz','Trinta sacos debaixo d’água. Se alguém quiser sopa, já está no ponto.'),
  L('Avó da ponte','Subi no telhado e esperei. Demorou. Vocês não têm relógio?')];

export const TAE_ANTES=[
  T('A Vila Alagada tinha um mercado às terças. Hoje tem peixe o mês inteiro.'),
  T('Shizuku anotava até quem pegava vassoura emprestada. Devo três.'),
  T('Leve sandália que não se importe. A sua vai se importar.'),
  T('Se ela ler o seu nome, não diga “presente”. É educação que se paga caro.'),
  T('Ela e eu tomávamos chá. Ela dizia que o meu era ruim. Sempre foi muito exata.')];
export const TAE_DEPOIS=[
  T('Ontem vi uma estrela nova. Força de expressão. Ouvi alguém dizer que viu.'),
  T('Shizuku voltou a si e ainda corrigiu a minha contagem de lareiras. Era mesmo ela.'),
  T('A maré continua subindo e descendo. Agora sem pedir documento a ninguém.'),
  T('Ela apagou uma linha. Quem escreve tudo só apaga por amor ou por medo.'),
  T('Se quiser perguntar de quem é a linha, pergunte depois do arroz. De estômago vazio, não.')];

// falas de alunos (sem marcar gênero)
export const ALUNOS_ALAGADA=[
  'Na Vila Alagada, o chão é o telhado. Meu joelho ainda não aceitou.',
  'Aquele canto dá vontade de sentar. Não sentei. Quase sentei.',
  'Treinei com água até a canela. O boneco não reclamou. Eu, bastante.',
  'Vi uma lanterna com um nome parecido com o meu. Prefiro achar que era parecido.',
  'O barqueiro joga a rede. Para quem cresceu pescando, é até ofensivo.',
  'Quando a maré baixa aparece um baú. Quando sobe, aparece o arrependimento.'];

// need usa estatísticas novas: alagadaRuns, shizukuSeen, shizukuWins, alagadaSaved (ESTRUTURA cria e conta)
const C=(id,title,text,hint,need)=>({id,title,text,hint,need});
export const CRONICAS_ALAGADA=[
  C('al_lanternas','As lanternas','Cada lanterna traz um nome em letra firme. Nenhuma se apaga com a chuva. Uma boia sozinha, sem nada escrito, e sempre volta para o mesmo cais.','Chegue à Vila Alagada.',{alagadaRuns:1}),
  C('al_oficio','Pedido ao pé do portão','“A água do vale sobe e as famílias também. Quem estiver com a chave, responda.” A resposta veio no mesmo papel, em letra apressada. Está borrada.','Enfrente a Dama Shizuku.',{shizukuSeen:1}),
  C('al_dama','Caderno da dama','“Hoje Tae serviu chá. Hoje a chave do portão passou por três mãos da casa. Devolvida duas vezes. Nada mais a registrar.” A data é a da noite.','Salve 3 moradores afogados.',{alagadaSaved:3}),
  C('al_raspa','A raspagem','A ordem de abrir está no registro, com hora e testemunha. No lugar da assinatura, o papel foi raspado até ficar fino. Contra a luz, sobra o primeiro traço.','Liberte a Dama Shizuku.',{shizukuWins:1}),
  C('al_bilhete','Bilhete dentro do pergaminho','“Se um dia eu esquecer por que apaguei: porque essa pessoa não se perdoaria. Se ela voltar a perguntar, ainda não está pronta.”','Liberte a Dama Shizuku duas vezes.',{shizukuWins:2})];

export const DICAS_ALAGADA=[
  'A maré avisa: quando as lanternas mudam de cor, procure passarela ou telhado.',
  'Na água funda, a esquiva é curta e o fôlego vai embora. Lute no seco.',
  'Maré baixa abre caminho, baú e jaula. Volte onde antes havia água.',
  'A Afogada é frágil de perto. O difícil é chegar. Não fique parado.',
  'O remo do Barqueiro varre longe. Espere o arco passar e entre.',
  'Só a Dama verdadeira aparece refletida na água.'];

// pedidos novos (kind/need sugeridos; ESTRUTURA decide)
export const PEDIDOS_ALAGADA=[
  {id:'r_afogada',kind:'abater',type:'afogada',need:[3,5,8],title:'O canto na janela',text:'Liberte {n} Afogadas Que Chamam.',
    falas:['Meu vizinho ouve cantar à noite e levanta dormindo. Já amarramos o pé dele. Duas vezes.','Dormiu até o meio-dia. Agora ronca, o que também não se aguenta.']},
  {id:'r_barqueiro',kind:'abater',type:'barqueiro',need:[1,2,3],title:'Pedágio do fundo',text:'Liberte {n} Barqueiros do Fundo.',
    falas:['Tem um barqueiro cobrando travessia de quem nem quer atravessar.','Atravessamos de graça, ida e volta, só pelo gosto.']},
  {id:'r_afogados',kind:'missao',type:'resgate',need:[1,1,2],title:'Luz no telhado',text:'Conclua {n} resgate(s) na Vila Alagada.',
    falas:['Há um pano branco num telhado. Todo dia ele muda de lugar. Pano não faz isso.','O pano era um lençol. O dono já está secando, junto com ele.']}];

// a pista do registro (tela do registro, depois da libertação): a linha da assinatura fica vazia
export const REGISTRO={titulo:'Registro daquela noite',linhas:['Hora do porco. Famílias do vale ao portão. Choro de criança.','Ordem em vigor: fechado até o amanhecer.','Ordem nova: “Abra. São nossos.”','Cumprida por Gorō, porteiro.','Mandada por:'],
  emBranco:'',nota:T('Passe o dedo. Raspado, não é? Ela nunca errou a ponto de raspar.')};
