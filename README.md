# Foto World

Um joguinho 3D em que um boneco palito (mal feito, de propósito) passeia por um
museu todo branco, desenhado com traço de rabisco, vendo minhas fotos penduradas
nas paredes.

Funciona no navegador do computador e do celular, sem instalar nada.

## Como jogar

**No computador**

| | |
|---|---|
| clique na tela | prende o mouse pra mexer a câmera (Esc solta) |
| mouse | gira a câmera |
| W A S D | anda (pra onde a câmera aponta) |
| ← → | gira a câmera pelo teclado |
| shift | corre |
| espaço | pula |
| E ou clique na foto | vê a foto em tela cheia |
| rodinha do mouse | aproxima / afasta a câmera |

O botão **câmera** ajusta a sensibilidade do mouse, a distância e inverte o eixo
vertical (fica salvo no navegador).

**No celular**

- joystick (canto de baixo, à esquerda): anda
- arrastar o dedo na tela: gira a câmera
- ⤒ pula, **ver** (ou tocar numa foto) abre a foto
- **tela cheia** (Android) ou, no iPhone, Compartilhar → **Adicionar à Tela de
  Início**: o jogo abre como um app, em tela cheia, com ícone próprio

## Rabiscar nas fotos

Com uma foto aberta, toque em **rabiscar** e desenhe por cima dela com o mouse
ou o dedo. Dá pra escolher entre 8 cores prontas ou **outra cor** (qualquer
uma), ajustar a **espessura**, usar a **borracha**, **desfazer** (ou Ctrl+Z) e
**limpar**. O rabisco fica salvo no navegador e aparece também no quadro
pendurado na parede. A foto original nunca é alterada.

## Fotos

As fotos do acervo ficam em `fotos/`:

- `fotos/*.jpg` são as fotos;
- `fotos/lista.json` diz a ordem, o título e o lugar de cada uma;
- `fotos/fotos.js` é gerado a partir dos dois (as fotos vão embutidas nele, pra
  funcionar até abrindo o `index.html` direto do disco).

Pra adicionar ou trocar fotos: coloque o `.jpg` em `fotos/` (até ~1100 px no
lado maior fica leve), adicione uma linha em `fotos/lista.json` e rode

```bash
python3 tools/gerar_fotos.py
```

O museu cresce sozinho conforme o número de fotos.

Fotos pesadas da câmera: `tools/encolher_fotos.py` reduz uma pasta inteira (3000
px, sem localização) sem mexer nos originais. Roda no computador ou colado numa
célula do Google Colab, direto no Drive.

No experimento **achados**, cada foto esconde um item que o boneco acha
lá dentro e pode usar. Qual item cada foto dá fica no campo `"achado"` de
`fotos/lista.json`, por exemplo:

```json
{"arquivo": "alpsee.jpg", "titulo": "barco", "lugar": "Alpsee", "achado": "barco"}
```

No experimento **mundo à mão**, cada foto foi montada à mão: os elementos
(cervos, árvores, barcos, golfinhos, pedras) foram contornados um por um e
viram recortes de papel de pé no chão, na frente de um fundo sem eles. O
roteiro de cada mundo fica em `fotos/mundos-a-mao.json` (contornos,
horizonte, campo de visão, distância do fundo, tipo de chão, cópias pra
espalhar). Depois de mexer nele, rode:

```bash
pip install opencv-python-headless pillow numpy
python3 tools/gerar_mundos.py            # gera fotos/mundos.js
python3 tools/gerar_mundos.py --previa D  # e salva prévias dos recortes na pasta D
```

No experimento **mundo da foto**, o campo `"chao": "agua"` faz o chão de
dentro da foto virar água (com ondinhas, e o boneco entra com água pela
cintura); sem ele, o chão é terra.

Itens que já existem: `chifres`, `folhas` (coroa de folhas), `rabinho`,
`coroaReal`, `flor`, `lanterna`, `barco` (barquinho com remo), `capitao`
(chapéu de capitão), `luneta` e `barbatana`. Foto sem `"achado"` não
esconde nada; um item novo precisa ser desenhado no código. Depois de
mexer na lista, rode `python3 tools/gerar_fotos.py`. Só dá pra entrar (e
achar) nas fotos que têm mapa de profundidade (veja abaixo).

Pro experimento **entrar na foto**, cada foto também tem um mapa de
profundidade (o quão longe está cada ponto), calculado por um modelo de IA
(Depth Anything V2, versão small, licença Apache-2.0) e guardado em
`fotos/profundidade.js`. Depois de adicionar fotos, rode também:

```bash
pip install onnxruntime pillow numpy
python3 tools/gerar_profundidade.py   # na primeira vez baixa o modelo (~100 MB)
```

Dentro do jogo também dá pra pendurar fotos pelo botão **+ suas fotos** (ou
arrastando arquivos pra janela). Essas ficam guardadas só naquele navegador.

## Revelação (o RPG)

O experimento **revelação** (`experimentos/revelacao/`) transforma o Foto
World num RPG com história, inspirado nos jogos de turno com reflexo:

> O fotógrafo parou de olhar as próprias fotos, e o museu começou a desbotar.
> Um clarão branco e sem rosto vai apagando cada memória por dentro. Só um
> rabisco de caderno ainda tem tinta: o **Traço**, com o seu lápis-espada.

- **A história**: um prólogo, quatro atos e um ato final, um por grupo de
  fotos (a floresta dos cervos, o morro e o lago, o mar, o castelo e, por
  último, *tú y yo*). Dentro de cada foto tudo está sem cor; vencendo o
  guardião ou o chefe dela, a cor volta numa onda e escorre pela parede do
  museu. No caminho entram no grupo a **Galhada** (um cervo) e a **Lume** (a
  lanterna que caiu no Morro Camapuã), e a **Plaquinha** (uma legenda de
  museu que fala) guia tudo. Cada foto esconde um **negativo**: uma página
  do diário do fotógrafo. São dois finais.
- **Explorar**: os Desbotados andam pelo mapa. Encostou, é batalha; golpeie
  primeiro (F ou clique) pra começar com vantagem, ou deixe chegarem por
  trás e é emboscada. A **luz de segurança** (a lâmpada vermelha) cura,
  repõe os itens, salva e traz os inimigos de volta.
- **Batalha**: por turnos, com a ordem na esquerda. Atacar dá PA; as
  habilidades gastam PA e ficam mais fortes se você apertar **no tempo
  certo** quando o anel dourado fechar. Na vez dos inimigos é reflexo:
  **Q esquiva** (janela larga), **E apara** (janela curta, devolve PA; aparar
  todos os golpes de um ataque dá **contra-ataque**), **espaço pula** as
  ondas amarelas, e golpe vermelho só dá pra esquivar. **Mirar** atira nos
  pontos fracos (quebra escudos e enche a **ruptura**, que atordoa).
  Quando a barra **REVELAR** enche, o grupo todo ataca junto.
- **Cada um tem o seu jeito**: o Traço junta gotas de Tinta pra
  Arte-Final; a Galhada muda de estação a cada turno (primavera cura, verão
  bate, outono quebra, inverno protege); a Lume esquenta, fica
  incandescente acima de 70 e se queima em 100.
- **Evoluir**: nível do grupo, habilidades novas por nível, **filtros**
  (Sépia, Polarizador, Contraluz...) que se equipam em 3 espaços por
  personagem, e frascos extras de itens escondidos nas fotos.
- **Opções**: dificuldade (história, expedição, pesadelo), anel de tempo
  ligado ou não, volume da música e dos efeitos, gráficos alta/média/baixa.

A música e os sons são sintetizados na hora pelo navegador (não há arquivos
de áudio). O jogo salva sozinho no navegador (`foto-world-revelacao`), e o
Traço usa o boneco que você montou no experimento **boneco**, se tiver um.
Os mundos de dentro das fotos são os do **mundo à mão** (`fotos/mundos.js`).

## Abismo (ação em fractais e ilusões de ótica)

O experimento **abismo** (`experimentos/abismo/`) é um jogo de ação em tempo
real, com combate livre:

> Um fotógrafo segurou uma foto na frente de um espelho e apertou o botão. O
> obturador abriu e nunca mais fechou: o mundo dele virou uma foto dentro de
> uma foto dentro de uma foto. Do lado de dentro do espelho, um reflexo — o
> **Eco** — resolveu se mexer sozinho e descer até o **Ponto de Fuga**, onde
> todas as linhas se encontram. Quem guia é a **Moiré**, uma mariposa feita de
> listras que quase se cruzam.

- **Cinco camadas**, cada uma uma ilusão de verdade:
  - *a Galeria que se Repete*: os quadros mostram a própria galeria, que
    mostra os quadros... (efeito Droste);
  - *a Escadaria Impossível*: uma escada de Penrose em que você sobe pra
    sempre e chega sempre no mesmo canto (e a música é um tom de Shepard, a
    escala que sobe sem parar);
  - *a Catedral de Menger*: o chão é uma esponja de Menger; os buracos não têm
    fundo, nem pra você nem pros inimigos;
  - *o Mar Caleidoscópio*: seis espelhos, ilhas que só dão pra alcançar por
    pontes que existem de um ângulo;
  - *o Ponto de Fuga*: um corredor de perspectiva forçada e uma arena onde
    tudo é puxado pro centro.
  O céu de cada camada é um fractal desenhado na hora (Sierpinski, Menger,
  caleidoscópio IFS e um Mandelbulb gigante).
- **Combate**: combo de três golpes com a lâmina-prisma, golpe carregado que
  gira, golpe aéreo, esquiva com um instante de invencibilidade (e esquiva
  perfeita em câmera lenta), **aparar** no tempo certo (devolve projéteis e
  atordoa), travar alvo e o **Mergulho**, o golpe final.
- **Ângulo (anamorfose)**: algumas coisas são só cacos espalhados, que de um
  único lugar se juntam numa figura. Segure **Q** perto do losango amarelo e
  a câmera vai até esse lugar: o inimigo fica sólido (e dá pra bater) e a
  ponte passa a existir.
- **Distorções**: cubos de Necker (só dá dano pela face que está de frente,
  e ela troca de lado), triângulos impossíveis que aparecem nas suas costas,
  máscaras côncavas que correm quando você não olha, espirais que atiram
  balas, pontos e anamorfos. Cinco chefes com fases.
- **Espelhos** curam, salvam e vendem melhorias com os prismas que as
  Distorções deixam. Cada camada esconde dois fragmentos do diário do
  fotógrafo.
- Há um **modo calmo** (menos clarões e padrões piscando), dificuldade,
  volumes e qualidade gráfica (a resolução também se ajusta sozinha se o
  jogo ficar lento).

Controles no computador: WASD anda, o mouse gira a câmera, clique (ou J) bate
(segure pra carregar), espaço pula, shift esquiva, F ou botão direito apara,
Q segura o Ângulo, R faz o Mergulho, Tab trava num alvo, E usa espelhos e
quadros. No celular tem joystick e botões. O jogo salva no navegador
(`foto-world-abismo`).

## Acervo (a história da mata)

`experimentos/acervo/` é o começo da terceira história de
`historia/tres-historias.md`: a abertura, o primeiro ato e o ciclo do segundo.
O jogo não tem falas, só umas dicas curtas até a primeira foto; o resto desta
seção estraga a surpresa.

A mata junta as três fotos *Red Deers* num lugar só. Cada corça toca um
instrumento e tem um jeito de deixar chegar perto:

- a que pasta: ande quando ela come, pare quando ela ergue a cabeça;
- a deitada: chegue só pela sombra;
- a que olha: ande devagar e sem parar. Correr espanta as três.

Perto de cada uma há uma câmera num tripé. Com a corça calma, o foco e o
enquadramento certos, clique: a foto de verdade surge na câmera. Ela leva a corça
(e a música dela) pro museu e deixa um **Recorte** no lugar: um buraco branco
que caça quem voltar. Pra fechar o buraco, desenhe a corça por cima dele. Ela
volta feita com os seus riscos.

Depois da primeira foto abre, perto de um prego vazio do museu, a porta de
**Zadar**: o cais no fim da tarde, com o órgão do mar tocando sozinho. Lá não se
persegue ninguém. O veleiro cruza devagar e sempre volta: foque nele no visor e
espere ele chegar no lugar certo do quadro. A foto leva o barco, as vozes e as
ondas, e deixa nove vazios parados na beira. Desenhe um por um, de longe, porque
pisar no vazio apaga o boneco; a cada pessoa, um pedaço do veleiro se desenha
sozinho no mar.

Depois da foto de Zadar abre a porta do **Tucum**: o cume antes do sol, com o
Pico Paraná na frente. Ali o sol só sobe quando você para, e volta quando você
anda. A foto é a do céu pegando fogo, um pouco antes de o sol aparecer. Ela leva
a manhã inteira: fica noite, e a montanha vira um vazio. Volte ao tripé e
contorne a montanha num traço só, sem soltar o lápis e sem deixar o vento
empurrar. Quando a linha fecha, o sol nasce.

Depois do Tucum abre, na parede da esquerda, a porta de **Triberg**: um campo de
neve na Floresta Negra. A foto ainda não existe lá: quem desenha as linhas é
você, andando pelos sulcos (a neve abre, e cada passo toca uma nota de uma caixa
de música). Com as três linhas feitas, volte ao tripé. Depois do clique tudo vira
papel branco, com cinco coisas escondidas. Ache pelo tique-taque e desenhe cada
uma. Longe de tudo, o traço do boneco vai sumindo; perto do que já foi desenhado,
ele volta.

Depois de Triberg abre, ao lado, a porta de **Hamburgo**: a estação às sete da
manhã, quase toda no escuro. O boneco é feito de tinta, e na sombra a tinta some:
atravesse a plataforma pelo sol que entra dos vidros (ou perto de uma lâmpada),
suba na passarela e fotografe sem o trem na frente do sol. A foto leva a luz.
Ficam sete pessoas esperando, que ainda brilham um pouco; quem você desenha
acende, e abre caminho pra próxima.

Depois de Hamburgo abre, no canto da direita, a porta do **Eibsee**: um lago
verde embaixo da Zugspitze. Suba no barco, reme até a ilhota e fotografe com sol
(a nuvem tira a cor da água). A foto leva tudo o que está em cima do lago, mas o
reflexo fica. Reme, pare, espere a água acalmar e desenhe no vazio olhando pro
espelho: o seu lápis aparece nele também. Um pato vai junto. Com as cinco coisas
desenhadas, o mundo sobe da água de volta.

Depois do Eibsee abre, no fundo à esquerda, a porta do **castelo** de
Neuschwanstein. Ele não cabe na foto: leve a câmera no ombro, pra trás, até
caber (alguém já parou um tripé no lugar certo, faz tempo). A foto deixa o
castelo em branco, uma folha de 30 metros. Desenhe a escada, suba por ela,
desenhe o próximo pedaço, até a estátua da ponta do telhado. Cada degrau é um
sino.

Depois do castelo destranca, na direita, uma porta de serviço: a **reserva
técnica**. Dois quadros virados pra parede, um chão de desenhos que vão
esquecendo a pessoa, e uma folha com um buraco do tamanho do boneco. Vire os dois
quadros e passe pela folha. Do outro lado é ***tú y yo***: capim alto e dois
cervos deitados, um violão e um assobio que só se encaixam quando os dois olham
juntos. É aí que dá pra fotografar. Ou não: há um espaço entre os dois, e o
boneco cabe deitado.

A foto deixa os dois em branco e leva a cor e o vento. Eles só voltam juntos,
desenhados num traço só: se soltar o lápis, a linha cai.

O jogo termina de três jeitos:

- **deitar** entre os dois, antes da foto (ninguém fotografa) ou depois de
  devolvê-los;
- **completar**: com 10/10 a contagem pisca, 10/11. Aparecem um quadro vazio e um
  banquinho. Quem senta passa a receber, pendurado, quem abrir o jogo de novo (um
  clique e ele sai do quadro);
- **devolver tudo**: com as dez coisas desenhadas de volta, deite entre os dois.
  A contagem some.

| | |
|---|---|
| W A S D, shift | anda, corre |
| mouse | olha; na câmera, enquadra; na briga, é o lápis (segure o botão pra riscar) |
| E | usa a câmera, chega perto do quadro, sobe no barco |
| espaço | esquiva; na câmera, fotografa |
| rodinha ou W/S | foco |

No celular: direcional, arrastar pra olhar (ou riscar), e os botões de mão e
esquiva. O menu tem três níveis de gráficos; o jogo também baixa a resolução
sozinho se o aparelho não aguentar.

O progresso fica no navegador (`foto-world-acervo`). As corças, a casca e as
folhas ficam em `fotos/acervo.js`, gerado a partir das fotos por

```bash
pip install numpy scipy scikit-image pillow
python3 tools/gerar_acervo.py
```

Zadar está em `experimentos/acervo/zadar.js`. A foto (`fotos/zadar-veleiro.jpg`)
e as pessoas do cais vão pra `fotos/acervo-zadar.js`, que só carrega depois da
primeira foto e sai de

```bash
python3 tools/gerar_zadar.py
```

O final está em `tuyyo.js`, sem arquivo próprio de dados: a foto já era uma das
dez do museu, e os cervos são a corça da mata com outro pelo. As duas pessoas da
reserva são só desenho, feito na hora; nenhuma foto de gente entra no jogo.

O castelo é igual: `castelo.js`, `fotos/neuschwanstein-fachada.jpg`,
`fotos/acervo-castelo.js` e `tools/gerar_castelo.py`. A fachada é montada em cima
das medidas tiradas da foto.

O Eibsee também: `eibsee.js`, `fotos/eibsee-lago.jpg`, `fotos/acervo-eibsee.js` e
`tools/gerar_eibsee.py`. O reflexo é o mundo desenhado de novo, visto de baixo da
água, e por isso ele continua lá quando o de cima some.

Hamburgo também: `hamburgo.js`, `fotos/hamburgo-estacao.jpg`,
`fotos/acervo-hamburgo.js` e `tools/gerar_hamburgo.py`. As peças que os lugares
novos dividem (montar malhas, cabos, o vazio que se desenha) ficam em `comum.js`.

Triberg também: `triberg.js`, `fotos/triberg-linhas-na-neve.jpg`,
`fotos/acervo-triberg.js` e `tools/gerar_triberg.py`.

O Tucum também: `experimentos/acervo/tucum.js`, `fotos/tucum-pico-parana.jpg`,
`fotos/acervo-tucum.js` e `tools/gerar_tucum.py`. Cada lugar só é montado quando
se entra nele. O que se vê pela porta, no museu, é um retrato pronto
(`experimentos/acervo/portas.js`), refeito por `node tools/portas_acervo.js`.

## Testar ideias sem estragar a versão principal

O jogo da raiz (`index.html`) é a versão principal. Cada ideia nova pode virar
um **experimento**: uma cópia do jogo numa pasta própria, que o Pages publica
junto, cada um com o seu link. Dentro do jogo, o botão **versões** abre as abas
pra pular de uma versão pra outra (ele só aparece quando existe algum
experimento; dentro de um experimento, o botão mostra o nome dele, tracejado).

```bash
# cria experimentos/salas-tematicas/ a partir da versão principal
python3 tools/experimentos.py novo salas-tematicas "uma sala por país"

# ou a partir de outro experimento
python3 tools/experimentos.py novo salas-com-som "salas + passos" --de salas-tematicas

python3 tools/experimentos.py lista
python3 tools/experimentos.py promover salas-tematicas   # vira a versão principal
python3 tools/experimentos.py remover salas-tematicas
```

- Cada experimento fica em
  `https://mumiavini.github.io/foto-world/experimentos/<pasta>/`.
- Pra mexer num experimento, edite só o `experimentos/<pasta>/index.html`
  dele; a versão principal não muda.
- Os experimentos usam as mesmas `lib/`, `fotos/` e `icons/` da raiz, então
  as fotos não ficam duplicadas.
- A lista do menu fica em `experimentos/experimentos.js`, e o menu em si em
  `lib/versoes.js` (compartilhado: mudar ele muda o menu de todas as versões).
- As fotos que você pendura com **+ suas fotos** e o ajuste da câmera ficam
  guardados no navegador e valem pra todas as versões. Se um experimento mudar
  o jeito de guardar isso, troque o nome usado (`foto-world`,
  `foto-world-cam`) nele, pra não bagunçar a principal.
- Só a versão principal abre como app pela Tela de Início.

## Publicar no GitHub Pages

O site é estático (só `index.html`, `lib/`, `fotos/fotos.js`, `icons/`,
`experimentos/` e `manifest.webmanifest`), então o Pages serve direto da branch, sem build:

1. No GitHub, abra o repositório → **Settings** → **Pages**.
2. Em **Build and deployment**, **Source**: *Deploy from a branch*.
3. **Branch**: `main` e pasta `/ (root)` → **Save**.
4. Em um ou dois minutos o jogo fica em
   `https://mumiavini.github.io/foto-world/`.

Toda vez que algo for enviado pra `main`, o site atualiza sozinho.

O repositório é público, então o site (e as fotos dele) pode ser aberto por
qualquer pessoa que tiver o link.

## Rodar no computador

Abrir o `index.html` direto funciona. Pra testar como no Pages (com o ícone e o
modo app), sirva a pasta:

```bash
python3 -m http.server 8000
```

e abra `http://localhost:8000`.

## Feito com

- [three.js](https://threejs.org) r149 (MIT), incluído em `lib/`
- fonte [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) (Google Fonts)
- fonte [IM Fell English](https://fonts.google.com/specimen/IM+Fell+English) (Google Fonts), nos títulos do experimento revelação
