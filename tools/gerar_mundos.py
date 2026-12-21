#!/usr/bin/env python3
"""Gera os mundos "à mão" das fotos (experimento mundo à mão).

Lê fotos/mundos-a-mao.json (o roteiro de cada foto: horizonte, distância do
fundo, tipo de chão e os elementos contornados à mão) e, pra cada foto:
  - recorta cada elemento (contorno à mão; 'grabcut' refina a borda pela cor,
    'escuro' pega o que é escuro dentro do contorno, 'poligono' usa o contorno)
  - tapa o buraco que os elementos deixam no fundo (inpainting)
  - tira um pedaço de chão pra repetir onde a foto não mostra
e junta tudo em fotos/mundos.js (imagens embutidas, funciona até do disco).

  pip install opencv-python-headless pillow numpy
  python3 tools/gerar_mundos.py            # gera fotos/mundos.js
  python3 tools/gerar_mundos.py --previa D  # e salva prévias dos recortes na pasta D
"""
import base64, io, json, pathlib, sys

try:
    import cv2
    import numpy as np
    from PIL import Image
except ImportError:
    sys.exit('faltam bibliotecas: pip install opencv-python-headless pillow numpy')

raiz = pathlib.Path(__file__).resolve().parent.parent
pasta = raiz / 'fotos'
roteiro = json.loads((pasta / 'mundos-a-mao.json').read_text(encoding='utf-8'))
lista = json.loads((pasta / 'lista.json').read_text(encoding='utf-8'))
previa = pathlib.Path(sys.argv[sys.argv.index('--previa') + 1]) if '--previa' in sys.argv else None
if previa: previa.mkdir(parents=True, exist_ok=True)


def data_uri(img, fmt, **kw):
    buf = io.BytesIO(); img.save(buf, fmt, **kw)
    return f'data:image/{fmt.lower()};base64,' + base64.b64encode(buf.getvalue()).decode()


def modo_de(el): return el.get('recorte', 'grabcut')


def mascara(rgb, el, W, H):
    poly = np.array([[x / 100 * W, y / 100 * H] for x, y in el['poligono']], np.int32)
    dentro = np.zeros((H, W), np.uint8); cv2.fillPoly(dentro, [poly], 255)
    modo = el.get('recorte', 'grabcut')
    if modo == 'poligono':
        m = dentro
    elif modo == 'escuro':
        lum = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        m = ((lum < el.get('limiar', .3) * 255) & (cv2.dilate(dentro, np.ones((5, 5), np.uint8)) > 0)).astype(np.uint8) * 255
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
        # buracos fechados por dentro (janelas e velas iluminadas) também são do elemento
        fora = np.zeros((H + 2, W + 2), np.uint8); inv = (255 - m).copy()
        cv2.floodFill(inv, fora, (0, 0), 0)
        n, lab, st, _ = cv2.connectedComponentsWithStats(inv)
        for i in range(1, n):  # só os buracos pequenos (janelas, luzes); o céu entre as cordas continua vazado
            if st[i, cv2.CC_STAT_AREA] < W * H * .0012: m[lab == i] = 255
    else:  # grabcut: dentro do contorno é provável; o miolo é certo; longe dele, fundo
        x, y, w, h = cv2.boundingRect(poly)
        er = max(3, int(min(w, h) * .12))
        gc = np.full((H, W), cv2.GC_BGD, np.uint8)
        gc[cv2.dilate(dentro, np.ones((31, 31), np.uint8)) > 0] = cv2.GC_PR_BGD
        gc[dentro > 0] = cv2.GC_PR_FGD
        gc[cv2.erode(dentro, np.ones((er, er), np.uint8)) > 0] = cv2.GC_FGD
        bg, fg = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
        cv2.grabCut(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), gc, None, bg, fg, 6, cv2.GC_INIT_WITH_MASK)
        m = np.where((gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
        m &= cv2.dilate(dentro, np.ones((9, 9), np.uint8))
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        # fica só com os pedaços grandes (tira farelos)
        n, lab, st, _ = cv2.connectedComponentsWithStats(m)
        if n > 1:
            big = st[1:, cv2.CC_STAT_AREA].max()
            for i in range(1, n):
                if st[i, cv2.CC_STAT_AREA] < big * .04: m[lab == i] = 0
    return m


def borda_suave(rgb, m, modo):
    """Borda macia pro recorte: contorno alisado, um pixel pra dentro (tira o
    halo do fundo que o grabcut deixa) e esfumado; e a cor de dentro escorre
    pra fora da borda, pra que o filtro da textura não puxe a cor do fundo."""
    H, W = m.shape
    lado = max(W, H)
    s = max(1.0, lado / 900)                     # ~1 px na foto reduzida
    if modo != 'escuro':                         # o 'escuro' tem cordas finas: não pode alisar
        k = max(3, int(round(s * 3)) | 1)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
        m = cv2.GaussianBlur(m, (0, 0), s * 1.6)
        m = np.where(m > 127, 255, 0).astype(np.uint8)  # contorno alisado, sem serrilhado
        m = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
        alpha = cv2.GaussianBlur(m, (0, 0), s * (1.6 if modo == 'poligono' else 1.1))
    else:
        alpha = cv2.GaussianBlur(m, (0, 0), s * .7)
    # cor escorrendo pra fora: média ponderada pela máscara em escalas crescentes
    a = (m > 0).astype(np.float32)
    cor = rgb.copy()
    falta = a == 0
    for sig in (2, 5, 12, 30):
        pa = cv2.GaussianBlur(a, (0, 0), sig * s)
        pc = cv2.GaussianBlur(rgb.astype(np.float32) * a[..., None], (0, 0), sig * s)
        ok = falta & (pa > 1e-3)
        cor[ok] = np.clip(pc[ok] / pa[ok][:, None], 0, 255).astype(np.uint8)
        falta &= ~ok
    return alpha, cor


saida = {}
for f in lista:
    t = f['titulo']; r = roteiro.get(t)
    if not r: continue
    rgb = np.asarray(Image.open(pasta / f['arquivo']).convert('RGB')).copy()
    H, W = rgb.shape[:2]
    buraco = np.zeros((H, W), np.uint8)
    elems = []
    for el in r['elementos']:
        m = mascara(rgb, el, W, H)
        if m.max() == 0: print(f'  {t}: "{el["nome"]}" ficou vazio'); continue
        buraco |= cv2.dilate(m, np.ones((9, 9), np.uint8)) if modo_de(el) == 'escuro' else m
        alpha, cor = borda_suave(rgb, m, modo_de(el))
        ys, xs = np.where(alpha > 8)
        x0, x1, y0, y1 = max(0, xs.min() - 3), min(W, xs.max() + 4), max(0, ys.min() - 3), min(H, ys.max() + 4)
        rgba = np.dstack([cor, alpha])[y0:y1, x0:x1]
        img = Image.fromarray(rgba, 'RGBA')
        k = min(1, 720 / max(img.size)); img = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
        e = {k2: v for k2, v in el.items() if k2 not in ('poligono', 'recorte', 'limiar')}
        e['caixa'] = [x0 / W, y0 / H, x1 / W, y1 / H]
        e['src'] = data_uri(img, 'WEBP', quality=84, method=6)
        elems.append(e)
        if previa: img.save(previa / f'{t}-{el["nome"]}.png')
    # fundo sem os elementos (o buraco é preenchido a partir da vizinhança)
    fundo = cv2.inpaint(rgb, cv2.dilate(buraco, np.ones((11, 11), np.uint8)), 9, cv2.INPAINT_TELEA)
    fimg = Image.fromarray(fundo); k = min(1, 900 / max(fimg.size)); fimg = fimg.resize((round(fimg.width * k), round(fimg.height * k)), Image.LANCZOS)
    cx0, cy0, cx1, cy1 = r.get('chao_recorte', [25, 86, 75, 99])
    chao = Image.fromarray(fundo).crop((int(cx0 / 100 * W), int(cy0 / 100 * H), int(cx1 / 100 * W), int(cy1 / 100 * H))).resize((384, 384), Image.LANCZOS)
    saida[t] = {
        'w': W, 'h': H, 'horizonte': r['horizonte'] / 100, 'fundo': r['fundo'], 'chao': r.get('chao', 'terra'),
        'noite': r.get('noite', False), 'projetado': r.get('chao_projetado', True), 'altura_camera': r.get('altura_camera', 1.6), 'campo': r.get('campo', 60), 'lados': r.get('lados', 'fundo' if r.get('chao') == 'agua' else 'original'), 'ceu': r.get('ceu'),
        'vista': r.get('vista', 'frente'), 'tamanho': r.get('tamanho', 40),
        'fundoSrc': data_uri(fimg, 'JPEG', quality=82), 'chaoSrc': data_uri(chao, 'JPEG', quality=80), 'elementos': elems,
    }
    if previa:
        fimg.save(previa / f'{t}-fundo.jpg')
        ov = rgb.copy(); ov[buraco > 0] = (ov[buraco > 0] * .35 + np.array([255, 60, 60]) * .65).astype(np.uint8)
        Image.fromarray(ov).save(previa / f'{t}-mascara.jpg')
    print(f'{t}: {len(elems)} elementos')

js = ('// gerado por tools/gerar_mundos.py a partir de fotos/mundos-a-mao.json\n'
      'window.MUNDOS = ' + json.dumps(saida, ensure_ascii=False) + ';\n')
(pasta / 'mundos.js').write_text(js, encoding='utf-8')
print(f'{len(saida)} mundos -> fotos/mundos.js ({len(js) // 1024} KB)')
