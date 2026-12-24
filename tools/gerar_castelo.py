#!/usr/bin/env python3
"""Gera fotos/acervo-castelo.js: a foto do Neuschwanstein, a profundidade dela,
uma vaca de sino e a estátua que fica na ponta do telhado.
O castelo em si é feito em experimentos/acervo/castelo.js, com as medidas
tiradas das linhas da foto.

  pip install numpy scipy scikit-image pillow
  python3 tools/gerar_castelo.py
"""
import json
import numpy as np
from PIL import Image, ImageFilter
from gerar_acervo import V, b64, fotos, uri
from gerar_zadar import em_pe, empacota, malha, pessoa


def vaca():
    L = []; add = lambda k, cor, a, b, ra, rb, zs=1.: L.append((k, V(*cor), V(*a), V(*b), ra, rb, zs, None))
    pelo, claro, esc, branco = (150, 108, 70), (186, 156, 116), (84, 54, 34), (214, 204, 186)
    add(.10, pelo, (0, 1.02, -.62), (0, .98, .42), .36, .37); add(.10, claro, (0, .78, -.35), (0, .80, .25), .27, .26); add(.10, pelo, (0, 1.12, -.80), (0, 1.02, -.72), .22, .28)
    add(.12, pelo, (0, 1.10, .48), (0, 1.30, .92), .26, .17); add(.05, claro, (0, .82, .55), (0, .98, .86), .13, .09)
    for s in (-1, 1):
        for z, zz in ((.44, .46), (-.70, -.78)): add(.06, pelo, (s * .20, .80, z), (s * .20, .44, zz), .135 if z > 0 else .16, .070); add(.03, claro, (s * .20, .44, zz), (s * .20, .09, zz + .02), .066, .052); add(.012, (40, 32, 28), (s * .20, .055, zz + .02), (s * .20, .045, zz + .07), .062, .058)
        add(.03, esc, (s * .14, 1.42, .98), (s * .36, 1.40, .95), .050, .085, .55); add(.012, (222, 212, 186), (s * .10, 1.53, 1.0), (s * .20, 1.58, 1.0), .036, .030); add(.010, (52, 44, 42), (s * .20, 1.58, 1.0), (s * .30, 1.70, 1.02), .030, .010); add(.004, (12, 10, 10), (s * .115, 1.36, 1.14), (s * .118, 1.36, 1.145), .024, .024)
    add(.07, pelo, (0, 1.42, .98), (0, 1.24, 1.22), .155, .115); add(.03, branco, (0, 1.17, 1.29), (0, 1.15, 1.33), .100, .088); add(.02, (58, 44, 46), (0, 1.19, 1.385), (0, 1.17, 1.40), .058, .054)
    add(.02, esc, (0, 1.20, -.96), (0, .62, -1.02), .034, .022); add(.03, (34, 26, 22), (0, .60, -1.02), (0, .42, -1.02), .040, .052)
    add(.008, (44, 34, 30), (-.17, 1.12, .80), (.17, 1.12, .80), .030, .030); add(.008, (150, 146, 138), (0, .90, .98), (0, .79, .99), .058, .082)
    return L


ESC = .78  # empacota só guarda até 2 m, e a lança passa disso


def estatua():
    b, e = (64, 74, 68), (44, 50, 46); L, anc = pessoa(em_pe(cotE=(.27, 1.12, .05), maoE=(.21, .96, .20), cotD=(-.30, 1.42, .06), maoD=(-.34, 1.62, .14)), blusa=b, calca=b, pele=b, cor_cabelo=e, manga=1., larg=1.15)
    L += [(.05, V(*e), V(0, 1.30, -.10), V(0, .30, -.16), .20, .30, .55, None), (.006, V(*e), V(-.36, .02, .16), V(-.33, 2.25, .13), .020, .016, 1., None), (.006, V(*e), V(-.33, 2.25, .13), V(-.327, 2.48, .128), .045, .006, 1., None), (.02, V(*e), V(.26, .62, .20), V(.27, .92, .18), .19, .21, .35, None), (.02, V(*e), V(0, -.10, 0), V(0, -.02, 0), .30, .30, 1., None)]
    return L, [[round(float(v) * ESC, 3) for v in a] for a in anc[:14]]


def profundidade(im):
    a = np.asarray(im.resize((400, 598), Image.LANCZOS), float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; y, x = np.mgrid[0:598, 0:400] / np.array([598, 400])[:, None, None]
    ceu = (b > r * 1.35) & (b > 85); d = np.where(ceu, 0., .30 + .22 * np.clip((y - .5) / .5, 0, 1)); folha = (x < .34) & (y < .41) & ~ceu | (y < .035) & ~ceu; arb = (y > .86) & (g > b * 1.35) & (x < .72); d = np.where(folha, .92, np.where(arb, .72, d))
    return Image.fromarray((d * 255).astype('u1')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.6))


if __name__ == '__main__':
    arq = fotos / 'neuschwanstein-fachada.jpg'; im = Image.open(arq).convert('RGB'); L, anc = estatua()
    d = {'foto': 'data:image/jpeg;base64,' + b64(np.frombuffer(arq.read_bytes(), 'u1')), 'prof': uri(profundidade(im), 'JPEG', quality=84), 'anc': anc, 'gente': {}}
    for n, l, p in (('vaca', vaca(), .030), ('estatua', L, .024)): m = malha(l, p); m = (m[0] * (ESC if n == 'estatua' else 1), *m[1:]); d['gente'][n] = empacota(m); print(n, len(m[0]), 'alcance', round(float(np.abs(m[0]).max()), 2))
    (fotos / 'acervo-castelo.js').write_text('// gerado por tools/gerar_castelo.py\nwindow.ACERVO_CASTELO = ' + json.dumps(d, separators=(',', ':')) + ';\n', encoding='utf-8')
    print('fotos/acervo-castelo.js', round((fotos / 'acervo-castelo.js').stat().st_size / 1024), 'KB')
