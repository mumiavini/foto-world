#!/usr/bin/env python3
"""Gera fotos/acervo-hamburgo.js: a foto da estação, a profundidade dela e quem
espera o trem (sete poses inventadas, sem rosto de ninguém).
A foto em fotos/ já tem os rostos dos passageiros levemente desfocados.
A estação e os trens são feitos em experimentos/acervo/hamburgo.js.

  pip install numpy scipy scikit-image pillow
  python3 tools/gerar_hamburgo.py
"""
import json
import numpy as np
from PIL import Image, ImageFilter
from gerar_acervo import V, b64, fotos, uri
from gerar_tucum import equipado
from gerar_zadar import CAB2, em_pe, empacota, malha, pessoa, sentado


def mais(par, *pecas):
    """objetos na mão: (k, cor, a, b, ra, rb, achata, corte)"""
    L, anc = par; return L + [(k, V(*cor), a, b, ra, rb, zs, corte) for k, cor, a, b, ra, rb, zs, corte in pecas], anc


mulher = dict(cab=(0, 1.555, .05), pesc=(0, 1.39, 0), ombE=(.150, 1.335, 0), ombD=(-.150, 1.335, 0), quad=(0, .90, 0))
GENTE = {
    # a da foto: saia comprida e escura, jaqueta jeans, lendo o telefone no sol
    'saia': mais(pessoa(em_pe(**{**mulher, 'cab': (0, 1.535, .075)}, olha=(0, -.35, 1), cotE=(.205, 1.10, .05), maoE=(.045, 1.16, .24), cotD=(-.205, 1.10, .05), maoD=(-.055, 1.10, .23), torE=(.13, .085, .06), torD=(-.08, .085, -.04)),
                        blusa=(104, 136, 160), calca=(20, 20, 24), cabelo='longo', manga=.95, larg=.92),
                 (.03, (17, 17, 21), (0, .98, 0), (.02, .30, .01), .140, .215, .84, .27), (.03, (24, 22, 24), (-.23, 1.02, -.02), (-.25, .86, -.02), .085, .10, .7, None)),
    'mochila': equipado(em_pe(cotE=(.25, 1.13, .04), maoE=(.19, .98, .18), cotD=(-.25, 1.13, .04), maoD=(-.19, .98, .18), joeE=(.12, .50, .05), torE=(.15, .085, .06)), jaqueta=(40, 40, 46), mochila=(22, 74, 66), calca=(30, 32, 40), capuz=False),
    # casaco comprido, cabelo solto
    'casaco': mais(pessoa(em_pe(**mulher, cotE=(.225, 1.08, -.03), maoE=(.195, .88, .05), cotD=(-.225, 1.08, -.03), maoD=(-.16, .95, .12), joeE=(.09, .48, .06), torE=(.12, .085, .08)), blusa=(176, 142, 96), calca=(30, 30, 36), cabelo='longo', cor_cabelo=CAB2, manga=.95, larg=.95),
                   (.03, (176, 142, 96), (0, 1.0, -.01), (0, .55, -.02), .155, .20, .80, .52)),
    # mala de rodinha do lado
    'mala': mais(pessoa(em_pe(cotE=(.27, 1.12, -.03), maoE=(.33, .93, .02), cotD=(-.25, 1.11, .03), maoD=(-.10, 1.06, .22)), blusa=(52, 60, 78), calca=(44, 44, 52), manga=.95, larg=1.08),
                 (.02, (120, 30, 32), (.44, .14, .02), (.44, .56, .02), .135, .135, .62, None), (.005, (60, 60, 64), (.385, .66, .02), (.36, .96, .02), .012, .012, 1., None), (.005, (60, 60, 64), (.44, .60, .02), (.385, .66, .02), .02, .012, 1., None)),
    # sentado na própria mala, cotovelos nos joelhos
    'espera': mais(pessoa(sentado(pesc=(0, .555, .15), cab=(0, .705, .22), ombE=(.180, .51, .13), ombD=(-.180, .51, .13), cotE=(.19, .27, .38), maoE=(.03, .24, .55), cotD=(-.19, .27, .38), maoD=(-.03, .20, .56), joeE=(.16, .20, .41), joeD=(-.16, .20, .41), torE=(.15, -.33, .44), torD=(-.17, -.33, .40)), blusa=(122, 116, 100), calca=(46, 52, 74), manga=.95, bone=(38, 40, 46)),
                   (.03, (74, 60, 46), (-.16, -.19, -.03), (.16, -.19, -.03), .185, .185, .85, None)),
    'cafe': mais(pessoa(em_pe(cab=(.01, 1.60, .02), cotE=(.235, 1.13, .10), maoE=(.09, 1.30, .25), cotD=(-.26, 1.13, -.08), maoD=(-.17, .94, .04), joeD=(-.12, .50, .05), torD=(-.17, .085, .06)), blusa=(150, 60, 48), calca=(36, 38, 46), manga=.95),
                 (.006, (226, 222, 212), (.075, 1.30, .31), (.075, 1.40, .31), .035, .042, 1., None)),
    'livro': mais(pessoa(em_pe(**{**mulher, 'cab': (0, 1.535, .07)}, olha=(0, -.35, 1), cotE=(.21, 1.09, .06), maoE=(.09, 1.13, .26), cotD=(-.21, 1.09, .06), maoD=(-.09, 1.13, .26)), blusa=(70, 88, 66), calca=(52, 46, 44), cabelo='coque', manga=.95, larg=.9),
                  (.006, (214, 204, 184), (-.075, 1.15, .335), (.075, 1.15, .335), .060, .060, .35, None)),
}


def profundidade(im):
    """o perto fica embaixo; os trens e a plataforma vão indo embora pra esquerda"""
    w, h = 400, 600; y, x = np.mgrid[0:h, 0:w] / np.array([h, w])[:, None, None]
    piso = np.clip((y - .50) / .5, 0, 1); d = .10 + .85 * piso ** 1.05 + .10 * (x - .5) * piso
    teto = np.clip((.42 - y) / .42, 0, 1); d = np.where(y < .46, .05 + .35 * teto * np.clip(x + .15, 0, 1), d)
    return Image.fromarray((d * 255).clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(6))


if __name__ == '__main__':
    arq = fotos / 'hamburgo-estacao.jpg'; im = Image.open(arq).convert('RGB')
    d = {'foto': 'data:image/jpeg;base64,' + b64(np.frombuffer(arq.read_bytes(), 'u1')), 'prof': uri(profundidade(im), 'JPEG', quality=84), 'gente': {}}
    for n, (L, anc) in GENTE.items():
        alta, baixa = malha(L, .0205), malha(L, .05); d['gente'][n] = {'alta': empacota(alta), 'baixa': empacota(baixa), 'anc': [[round(float(v), 3) for v in a] for a in anc[:14]]}; print(n, len(alta[0]), len(baixa[0]))
    (fotos / 'acervo-hamburgo.js').write_text('// gerado por tools/gerar_hamburgo.py\nwindow.ACERVO_HAMBURGO = ' + json.dumps(d, separators=(',', ':')) + ';\n', encoding='utf-8')
    print('fotos/acervo-hamburgo.js', round((fotos / 'acervo-hamburgo.js').stat().st_size / 1024), 'KB')
