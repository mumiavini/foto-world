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
- **esconder** tira o título e os botões de cima da tela (o 👁 no canto traz
  de volta); dá pra jogar com o celular em pé ou deitado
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
