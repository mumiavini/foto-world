#!/usr/bin/env python3
"""Gera os mapas de profundidade das fotos (pro experimento "entrar na foto").

Para cada foto de fotos/lista.json, um modelo de IA (Depth Anything V2,
versão small, licença Apache-2.0) estima o quão longe está cada ponto da
imagem. O resultado vai pra fotos/profundidade.js, que o jogo usa pra
transformar a foto num cenário 3D onde dá pra andar.

Roda uma vez no computador (não no celular de quem joga):

  pip install onnxruntime pillow numpy
  python3 tools/gerar_profundidade.py

Na primeira vez baixa o modelo (~100 MB) pra tools/.modelo/ (fica fora do git).
Depois de adicionar fotos novas, rode de novo.
"""
import base64, io, json, pathlib, sys, urllib.request

try:
    import numpy as np
    import onnxruntime as ort
    from PIL import Image
except ImportError:
    sys.exit('faltam bibliotecas: pip install onnxruntime pillow numpy')

raiz = pathlib.Path(__file__).resolve().parent.parent
pasta = raiz / 'fotos'
MODELO_URL = 'https://github.com/fabio-sim/Depth-Anything-ONNX/releases/download/v2.0.0/depth_anything_v2_vits.onnx'
modelo = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else raiz / 'tools' / '.modelo' / 'depth_anything_v2_vits.onnx'
LADO = 518      # entrada do modelo
SAIDA = 320     # lado maior do mapa guardado

if not modelo.exists():
    modelo.parent.mkdir(parents=True, exist_ok=True)
    print('baixando o modelo de profundidade (~100 MB)...')
    urllib.request.urlretrieve(MODELO_URL, modelo)

sessao = ort.InferenceSession(str(modelo), providers=['CPUExecutionProvider'])
entrada = sessao.get_inputs()[0].name
MEDIA = np.array([0.485, 0.456, 0.406], np.float32)
DESVIO = np.array([0.229, 0.224, 0.225], np.float32)


def png16(arr):
    """PNG RGB onde R e G guardam os 16 bits (R alto, G baixo): o navegador
    lê PNG em 8 bits por canal, assim a profundidade não fica em degraus."""
    h, w = arr.shape
    v = np.clip(arr, 0, 65535).astype(np.uint16)
    rgb = np.zeros((h, w, 3), np.uint8)
    rgb[..., 0] = v >> 8
    rgb[..., 1] = v & 255
    buf = io.BytesIO()
    Image.fromarray(rgb, 'RGB').save(buf, 'PNG', optimize=True)
    return buf.getvalue()


lista = json.loads((pasta / 'lista.json').read_text(encoding='utf-8'))
mapas = {}
for f in lista:
    img = Image.open(pasta / f['arquivo']).convert('RGB')
    w, h = img.size
    x = np.asarray(img.resize((LADO, LADO), Image.BICUBIC), np.float32) / 255
    x = ((x - MEDIA) / DESVIO).transpose(2, 0, 1)[None]
    disp = sessao.run(None, {entrada: x})[0][0]          # maior = mais perto
    k = SAIDA / max(w, h)
    ow, oh = max(2, round(w * k)), max(2, round(h * k))
    disp = np.asarray(Image.fromarray(disp.astype(np.float32), 'F').resize((ow, oh), Image.BICUBIC))
    lo, hi = np.percentile(disp, 0.5), np.percentile(disp, 99.5)
    norm = np.clip((disp - lo) / max(hi - lo, 1e-6), 0, 1)
    mapas[f['titulo']] = 'data:image/png;base64,' + base64.b64encode(png16(np.round(norm * 4095) * 16)).decode()
    print(f"{f['arquivo']}: {ow}x{oh}")

js = ('// gerado por tools/gerar_profundidade.py: profundidade de cada foto\n'
      '// (PNG em que R*256+G é a "proximidade", 0 = longe, 65535 = perto)\n'
      'window.PROFUNDIDADE = ' + json.dumps(mapas, ensure_ascii=False, indent=0) + ';\n')
(pasta / 'profundidade.js').write_text(js, encoding='utf-8')
print(f'{len(mapas)} mapas -> fotos/profundidade.js ({len(js) // 1024} KB)')
