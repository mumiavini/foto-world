#!/usr/bin/env python3
"""Gera fotos/acervo-tucum.js: o que o mundo do Tucum (experimento "acervo") usa.

- a foto do Pico Paraná e a profundidade dela, pro quadro do museu;
- o contorno da montanha, seguido na própria foto (é ele que se desenha no jogo);
- quem subiu junto: quatro vultos de mochila e capuz, sem rosto de ninguém.

O céu, as nuvens e o cume são feitos no jogo (experimentos/acervo/tucum.js).

  pip install numpy scipy scikit-image pillow
  python3 tools/gerar_tucum.py
"""
import json
import numpy as np
from PIL import Image, ImageFilter
from gerar_acervo import V, b64, fotos, uri
from gerar_zadar import em_pe, empacota, malha, pessoa, sentado

# a foto: 37 graus de largura; o horizonte de verdade fica a .585 da altura
LARG, FOCO, HOR = 2353, 3500, .585


def equipado(j, *, jaqueta, mochila=(26, 28, 34), capuz=True, bolsa=True, **o):
    j = {k: tuple(v) for k, v in j.items()}
    L, anc = pessoa(j, blusa=jaqueta, manga=1., larg=1.16, **o)
    c, p, q = V(*j['cab']), V(*j['pesc']), V(*j['quad'])
    add = lambda k, cor, a, b, ra, rb, zs=1.: L.append((k, V(*cor), tuple(a), tuple(b), ra, rb, zs, None))
    f = V(*j.get('olha', (0, 0, 1))); f /= np.linalg.norm(f)
    if capuz:
        add(.03, jaqueta, c + V(0, .045, 0) - f * .030, c + V(0, -.03, 0) - f * .045, .118, .112)
        add(.04, jaqueta, c + V(0, -.05, 0) - f * .05, p + V(0, -.01, 0), .100, .096)
    else:
        add(.012, (24, 24, 28), c + V(0, .060, 0) - f * .018, c + V(0, .030, 0) - f * .01, .102, .104)   # gorro
    e = (p - q) / np.linalg.norm(p - q); tras = np.cross(V(1, 0, 0), e); tras = tras if tras[2] < 0 else -tras
    if bolsa:
        add(.05, mochila, q + e * .16 + tras * .19, p - e * .10 + tras * .19, .135, .120, .82)
        add(.03, mochila, q + e * .20 + tras * .30, q + e * .30 + tras * .30, .085, .080, .7)
    return L, anc


GENTE = {
    'mochila': equipado(em_pe(cotE=(.27, 1.13, -.06), maoE=(.19, .95, .07), cotD=(-.27, 1.13, -.06), maoD=(-.19, .95, .07), joeE=(.13, .50, .03), torE=(.17, .085, .02)), jaqueta=(34, 62, 150), calca=(26, 26, 32)),
    'capuz': equipado(em_pe(cotE=(.31, 1.52, .13), maoE=(.115, 1.655, .16), cotD=(-.26, 1.12, -.05), maoD=(-.18, .94, .06), joeD=(-.12, .50, .07), torD=(-.17, .085, .09)), jaqueta=(30, 32, 38), calca=(24, 24, 28), curta=True),
    'bracos': equipado(em_pe(cotE=(.25, 1.13, .07), maoE=(-.03, 1.13, .22), cotD=(-.25, 1.13, .07), maoD=(.03, 1.18, .23)), jaqueta=(86, 128, 116), calca=(26, 26, 32), capuz=False),
    'pedra': equipado(sentado(quad=(0, .11, -.02), pesc=(0, .57, .10), cab=(0, .73, .17), ombE=(.165, .525, .09), ombD=(-.165, .525, .09), joeE=(.10, .40, .38), torE=(.10, .02, .48), joeD=(-.10, .40, .38), torD=(-.10, .02, .48), cotE=(.22, .33, .27), maoE=(.03, .36, .46), cotD=(-.22, .33, .27), maoD=(-.03, .32, .46)), jaqueta=(120, 116, 108), calca=(40, 40, 46), bolsa=False),
}


def contorno(im):
    """a primeira linha escura de cada coluna, do pé esquerdo ao pé direito do maciço, em graus"""
    a = np.asarray(im.resize((LARG, round(LARG * im.height / im.width)), Image.LANCZOS), float).max(2); hz = a.shape[0] * HOR; P = []
    for x in range(770, 1762, 6):
        col = a[:, x]; y = next(y for y in range(700, 1200) if col[y:y + 14].max() < 40)
        P.append([round(float(np.degrees(np.arctan((x - LARG / 2) / FOCO))), 3), round(float(np.degrees(np.arctan((hz - y) / FOCO))), 3)])
    return P


def profundidade(im):
    a = np.asarray(im.convert('L').resize((600, 400), Image.LANCZOS), float); h, w = a.shape; y = np.arange(h)[:, None] / h
    chao = np.clip((y - .60) / .40, 0, 1) ** .9 * .85 * np.ones((1, w)); escuro = (a < 30) & (y > .44)
    m = np.asarray(Image.fromarray((escuro * 255).astype('u1')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(2)), float) / 255
    d = np.maximum(chao, m * (.26 + .5 * np.clip((y - .66) / .3, 0, 1)))
    return Image.fromarray((d * 255).clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(1.4))


if __name__ == '__main__':
    arq = fotos / 'tucum-pico-parana.jpg'; im = Image.open(arq).convert('RGB')
    d = {'foto': 'data:image/jpeg;base64,' + b64(np.frombuffer(arq.read_bytes(), 'u1')), 'prof': uri(profundidade(im), 'JPEG', quality=84), 'contorno': contorno(im), 'gente': {}}
    for n, (L, anc) in GENTE.items():
        alta = malha(L, .021); d['gente'][n] = {'alta': empacota(alta), 'cab': [round(float(v), 3) for v in anc[1]]}; print(n, len(alta[0]))
    (fotos / 'acervo-tucum.js').write_text('// gerado por tools/gerar_tucum.py\nwindow.ACERVO_TUCUM = ' + json.dumps(d, separators=(',', ':')) + ';\n', encoding='utf-8')
    print('fotos/acervo-tucum.js', round((fotos / 'acervo-tucum.js').stat().st_size / 1024), 'KB', len(d['contorno']), 'pontos no contorno', d['contorno'][0], d['contorno'][-1])
