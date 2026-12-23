#!/usr/bin/env python3
"""Gera fotos/acervo-triberg.js: a foto das linhas na neve e a profundidade dela,
pro quadro do museu. Todo o resto do lugar é feito em experimentos/acervo/triberg.js.

  pip install numpy pillow
  python3 tools/gerar_triberg.py
"""
import base64, io, json, pathlib
import numpy as np
from PIL import Image, ImageFilter

fotos = pathlib.Path(__file__).resolve().parent.parent / 'fotos'
arq = fotos / 'triberg-linhas-na-neve.jpg'
im = Image.open(arq).convert('RGB')
a = np.asarray(im.convert('L').resize((600, 400), Image.LANCZOS), float); h, w = a.shape
y, x = np.arange(h)[:, None] / h, np.arange(w)[None, :] / w
d = np.where(y < .41, 0., .12 + .80 * np.clip((y - .56) / .44, 0, 1) ** .8) * np.ones((1, w))
arvore = (a < 96) & (x > .82) & (y > .17) & (y < .71)                  # a árvore nua, mais perto
m = np.asarray(Image.fromarray((arvore * 255).astype('u1')).filter(ImageFilter.GaussianBlur(3)), float) / 255
d = np.maximum(d, m * .42)
b = io.BytesIO(); Image.fromarray((d * 255).clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(2)).save(b, 'JPEG', quality=84)
u = lambda q: 'data:image/jpeg;base64,' + base64.b64encode(q).decode()
s = '// gerado por tools/gerar_triberg.py\nwindow.ACERVO_TRIBERG = ' + json.dumps({'foto': u(arq.read_bytes()), 'prof': u(b.getvalue())}, separators=(',', ':')) + ';\n'
(fotos / 'acervo-triberg.js').write_text(s, encoding='utf-8'); print('fotos/acervo-triberg.js', len(s) // 1024, 'KB')
