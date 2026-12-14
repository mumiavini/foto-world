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

Dentro do jogo também dá pra pendurar fotos pelo botão **+ suas fotos** (ou
arrastando arquivos pra janela). Essas ficam guardadas só naquele navegador.

## Publicar no GitHub Pages

O site é estático (só `index.html`, `lib/`, `fotos/fotos.js`, `icons/` e
`manifest.webmanifest`), então o Pages serve direto da branch, sem build:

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
