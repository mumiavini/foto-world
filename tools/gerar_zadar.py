#!/usr/bin/env python3
"""Gera fotos/acervo-zadar.js: o que o mundo de Zadar (experimento "acervo") usa.

- a foto do veleiro e a profundidade dela, pro quadro do museu;
- as pessoas da beira do mar: volumes somados, como a corça, uma malha por pose.

O cais, o mar, o céu e o veleiro são feitos no próprio jogo (experimentos/acervo/zadar.js).

Rode depois de mexer aqui ou na foto:
  pip install numpy scipy scikit-image pillow
  python3 tools/gerar_zadar.py
"""
import io, json
import numpy as np
from PIL import Image, ImageFilter
from skimage.measure import marching_cubes
from gerar_acervo import V, b64, cone, fotos, smin, uri

# ------------------------------------------------------------------ as pessoas
# x = direita de quem olha de trás, y = cima, z = pra onde a pessoa olha; em metros.
# Quem está sentado tem o assento em y = 0 e os pés no degrau de baixo.
PELE, PELE2, CAB, CAB2 = (196, 142, 110), (150, 100, 74), (38, 28, 24), (96, 66, 40)


def pessoa(j, *, blusa=(90, 96, 110), calca=(44, 46, 58), pele=PELE, cabelo='curto', cor_cabelo=CAB, saia=None, manga=.55, bone=None, larg=1., curta=False):
    j = {k: V(*v) for k, v in j.items()}
    L = []
    add = lambda k, cor, a, b, ra, rb, zs=1., barra=None: L.append((k, V(*cor), tuple(a), tuple(b), ra, rb, zs, barra))
    c, p, q = j['cab'], j['pesc'], j['quad']
    f = j.get('olha', V(0, 0, 1)); f = f / np.linalg.norm(f)     # pra onde o rosto aponta
    # cabeça
    add(.03, pele, c + V(0, .030, 0) - f * .012, c + V(0, .005, 0) + f * .012, .094, .086)
    add(.03, pele, c + V(0, -.030, 0) + f * .028, c + V(0, -.078, 0) + f * .045, .066, .038)
    add(.012, pele, c + V(0, .012, 0) + f * .094, c + V(0, -.018, 0) + f * .108, .009, .014)
    add(.03, pele, p + V(0, -.02, 0), c + V(0, -.05, 0) - f * .012, .056, .050)
    # cabelo
    add(.015, cor_cabelo, c + V(0, .050, 0) - f * .030, c + V(0, .038, 0) + f * .022, .092, .088)
    if cabelo == 'longo':
        costas = p + V(0, -.16, 0) - f * .10
        add(.03, cor_cabelo, c + V(0, .02, 0) - f * .045, c + V(0, -.10, 0) - f * .062, .092, .078)
        add(.04, cor_cabelo, c + V(0, -.08, 0) - f * .062, costas, .080, .050)
    elif cabelo == 'coque':
        add(.02, cor_cabelo, c + V(0, .125, 0) - f * .070, c + V(0, .13, 0) - f * .072, .050, .048)
        add(.02, cor_cabelo, c + V(0, .02, 0) - f * .045, c + V(0, -.02, 0) - f * .05, .085, .07)
    else:
        add(.02, cor_cabelo, c + V(0, .02, 0) - f * .040, c + V(0, -.045, 0) - f * .048, .082, .056)
    if bone:
        add(.008, bone, c + V(0, .062, 0) - f * .018, c + V(0, .066, 0) + f * .010, .097, .095)
        add(.008, bone, c + V(0, .056, 0) + f * .08, c + V(0, .040, 0) + f * .165, .040, .034)
    # tronco
    eixo = (p - q) / np.linalg.norm(p - q)
    oe, od = j['ombE'], j['ombD']
    add(.06, blusa, q + eixo * .10, q + eixo * .26, .130 * larg, .128 * larg, .72)
    add(.07, blusa, q + eixo * .24, p - eixo * .15, .132 * larg, .152 * larg, .66)
    add(.06, blusa, oe, od, .062, .062)
    add(.05, blusa, (oe + p) / 2 + V(0, .0, 0), (od + p) / 2, .058, .058)
    add(.05, calca if saia is None else blusa, q + eixo * .02, q + eixo * .10, .142 * larg, .136 * larg, .78)
    # braços
    for s in 'ED':
        o, k, m = j['omb' + s], j['cot' + s], j['mao' + s]
        add(.05, pele, o, k, .050 * larg, .039)
        add(.03, pele, k, m, .039, .027)
        mm = m + (m - k) / np.linalg.norm(m - k) * .06
        add(.02, pele, m, mm, .030, .026, .8)
        add(.03, blusa, o, o + (k - o) * min(1, manga * 1.3), .060 * larg, .053)
        if manga > .8: add(.02, blusa, k, k + (m - k) * .85, .048, .038)
    # pernas
    for s, sx in (('E', 1), ('D', -1)):
        h, k, t = q + V(.085 * sx, -.02, 0), j['joe' + s], j['tor' + s]
        nu = saia is not None or curta
        add(.05, pele if nu else calca, h, k, .092 * larg if nu else .100 * larg, .057 if nu else .068)
        add(.03, pele if nu else calca, k, t, .056 if nu else .066, .036 if nu else .055)
        if curta: add(.03, calca, h, h + (k - h) * .85, .105, .082)
        pe = j.get('pe' + s)
        pe = t + V(.02 * sx, -.045, .15) if pe is None else pe
        add(.02, (52, 48, 46), t + V(0, -.035, -.01), pe, .042, .034)
    if saia is not None:
        a, b, r0, r1 = saia
        add(.02, blusa, a, b, r0, r1, .86, b[1])     # a barra é cortada reta
    anc = [j['cab'] + V(0, .13, 0), j['cab'], p, oe, j['cotE'], j['maoE'], od, j['cotD'], j['maoD'], q, j['joeE'], j['torE'], j['joeD'], j['torD']]
    return L, anc


def em_pe(**o):
    j = dict(cab=(0, 1.625, .02), pesc=(0, 1.455, 0), ombE=(.175, 1.40, 0), ombD=(-.175, 1.40, 0), quad=(0, .94, 0),
             cotE=(.235, 1.12, -.02), maoE=(.225, .88, .05), cotD=(-.235, 1.12, -.02), maoD=(-.225, .88, .05),
             joeE=(.10, .50, .015), torE=(.11, .085, -.01), joeD=(-.10, .50, .015), torD=(-.12, .085, -.01))
    j.update(o); return j


def sentado(**o):
    j = dict(quad=(0, .11, -.02), pesc=(0, .60, .03), cab=(0, .77, .07), ombE=(.170, .555, .02), ombD=(-.170, .555, .02),
             cotE=(.23, .30, .10), maoE=(.12, .24, .32), cotD=(-.23, .30, .10), maoD=(-.12, .24, .32),
             joeE=(.13, .20, .40), torE=(.13, -.255, .44), joeD=(-.13, .20, .40), torD=(-.13, -.255, .44))
    j.update(o); return j


def move(par, dx, dz, esc=1., giro=0.):
    """desloca (e gira, e encolhe) uma pessoa pronta, pra juntar duas na mesma malha"""
    L, anc = par; c, s = np.cos(giro), np.sin(giro)
    f = lambda v: (lambda w: V(w[0] * c + w[2] * s + dx, w[1], -w[0] * s + w[2] * c + dz))(V(*v) * esc)
    return [(k, cor, tuple(f(a)), tuple(f(b)), ra * esc, rb * esc, zs, barra) for k, cor, a, b, ra, rb, zs, barra in L], [f(a) for a in anc]


def junta(*ps): return sum((p[0] for p in ps), []), sum((p[1] for p in ps), [])


GENTE = {
    # de pé, mãos nos bolsos, o peso numa perna
    'bolso': pessoa(em_pe(cotE=(.265, 1.13, -.09), maoE=(.175, .93, .03), cotD=(-.265, 1.13, -.09), maoD=(-.175, .93, .03), quad=(.025, .94, 0), joeD=(-.13, .50, .06), torD=(-.19, .085, .07)),
                    blusa=(150, 156, 168), calca=(58, 60, 74), larg=1.06),
    # cabelo comprido, vestido, os braços cruzados na frente
    'vestido': pessoa(em_pe(cab=(0, 1.555, .02), pesc=(0, 1.39, 0), ombE=(.150, 1.335, 0), ombD=(-.150, 1.335, 0), quad=(-.015, .90, 0), cotE=(.205, 1.09, .06), maoE=(-.04, 1.07, .19), cotD=(-.205, 1.09, .06), maoD=(.04, 1.12, .20), torE=(.06, .085, .02)),
                      blusa=(120, 60, 58), cabelo='longo', cor_cabelo=CAB2, saia=((0, .96, 0), (0, .55, .01), .135, .205), manga=.2, larg=.88),
    # quem fotografa: o telefone na altura dos olhos
    'telefone': pessoa(em_pe(cotE=(.215, 1.22, .22), maoE=(.075, 1.50, .36), cotD=(-.215, 1.22, .22), maoD=(-.075, 1.50, .36), joeE=(.13, .50, .05), torE=(.16, .085, .04)),
                       blusa=(66, 74, 70), calca=(92, 84, 70), bone=(48, 50, 58), curta=True),
    # sentado, inclinado pra trás, apoiado nas mãos
    'apoiado': pessoa(sentado(quad=(0, .11, 0), pesc=(0, .575, -.17), cab=(0, .75, -.16), ombE=(.175, .53, -.17), ombD=(-.175, .53, -.17), cotE=(.27, .30, -.30), maoE=(.27, .045, -.36), cotD=(-.27, .30, -.30), maoD=(-.27, .045, -.36), joeE=(.15, .16, .44), torE=(.12, -.255, .60), joeD=(-.12, .21, .42), torD=(-.14, -.255, .44)),
                      blusa=(172, 160, 140), calca=(50, 56, 78), curta=True),
    # sentada, abraçando os joelhos
    'joelhos': pessoa(sentado(quad=(0, .11, -.02), pesc=(0, .56, .11), cab=(0, .715, .17), ombE=(.150, .515, .10), ombD=(-.150, .515, .10), joeE=(.09, .46, .37), torE=(.09, .065, .43), joeD=(-.09, .46, .37), torD=(-.09, .065, .43), cotE=(.205, .34, .28), maoE=(.03, .33, .47), cotD=(-.205, .34, .28), maoD=(-.03, .29, .47)),
                      blusa=(88, 92, 122), calca=(62, 50, 52), cabelo='coque', manga=.95, larg=.88),
    # cotovelos nos joelhos, de boné
    'cotovelos': pessoa(sentado(pesc=(0, .555, .17), cab=(0, .70, .25), ombE=(.185, .51, .15), ombD=(-.185, .51, .15), cotE=(.19, .27, .40), maoE=(.04, .20, .57), cotD=(-.19, .27, .40), maoD=(-.04, .20, .57), joeE=(.17, .19, .42), joeD=(-.17, .19, .42), torE=(.15, -.255, .42), torD=(-.15, -.255, .42)),
                        blusa=(54, 70, 66), calca=(72, 70, 66), bone=(140, 50, 44), larg=1.08),
    # sentados juntos, a cabeça dela no ombro dele
    'casal': junta(
        move(pessoa(sentado(cotD=(-.25, .30, .06), maoD=(-.30, .28, .10), cotE=(.36, .40, -.06), maoE=(.52, .36, .02)), blusa=(130, 134, 142), calca=(56, 58, 70), larg=1.05), -.235, 0),
        move(pessoa(sentado(pesc=(-.035, .555, .04), cab=(-.115, .70, .09), ombE=(.135, .505, .03), ombD=(-.175, .515, .03), cotE=(.19, .28, .14), maoE=(.03, .23, .34), cotD=(-.18, .28, .14), maoD=(-.03, .23, .34), joeE=(.08, .19, .40), joeD=(-.06, .20, .40), torE=(.03, -.255, .47), torD=(-.09, -.255, .42)), blusa=(176, 122, 96), calca=(50, 44, 52), cabelo='longo', larg=.87), .235, 0)),
    # um adulto e uma criança de mão dada
    'mao': junta(
        move(pessoa(em_pe(cab=(.01, 1.58, .03), pesc=(0, 1.42, 0), ombE=(.155, 1.36, 0), ombD=(-.155, 1.36, 0), quad=(0, .92, 0), cotE=(.235, 1.10, 0), maoE=(.30, .90, .06), olha=(.25, -.05, 1)), blusa=(100, 88, 76), calca=(60, 62, 82), cabelo='coque', cor_cabelo=CAB2, larg=.92), -.28, 0),
        move(pessoa(em_pe(cab=(0, 1.66, .02), pesc=(0, 1.45, 0), cotD=(-.29, 1.42, .02), maoD=(-.36, 1.50, .05)), blusa=(196, 150, 60), calca=(70, 84, 110), cabelo='curto', cor_cabelo=CAB2, curta=True, larg=1.12), .27, .02, .60)),
    # encostada em ninguém: peso numa perna, a mão no cabelo
    'cabelo': pessoa(em_pe(cab=(.01, 1.575, .02), pesc=(0, 1.41, 0), ombE=(.150, 1.375, 0), ombD=(-.155, 1.34, 0), quad=(.035, .91, 0), cotE=(.305, 1.50, .06), maoE=(.125, 1.645, .00), cotD=(-.225, 1.08, -.05), maoD=(-.145, .93, .03), joeE=(.12, .50, 0), joeD=(-.09, .49, .08), torD=(-.15, .085, .10)),
                     blusa=(214, 206, 196), calca=(60, 74, 104), cabelo='longo', cor_cabelo=(62, 40, 28), larg=.88),
}


def sdf(p, L, cores=False):
    d = None; ds = []
    for k, _, *c, barra in L:
        e = cone(p, *c)
        if barra: e = np.maximum(e, barra - p[..., 1])
        d = e if d is None else smin(d, e, k)
        if cores: ds.append(e)
    return (d, np.stack(ds, -1)) if cores else d


def malha(L, h):
    pts = np.array([q for l in L for q in (l[2], l[3])]); r = max(max(l[4], l[5]) for l in L)
    r = max(.13, r + .02); lo, hi = pts.min(0) - r, pts.max(0) + r
    ax = [np.arange(lo[i], hi[i] + h, h) for i in range(3)]
    vol = np.empty([len(a) for a in ax], np.float32)
    for i, x in enumerate(ax[0]):
        Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij'); vol[i] = sdf(np.stack([np.full_like(Y, x), Y, Z], -1), L)
    v, f, _, _ = marching_cubes(vol, 0., spacing=(h, h, h)); v = v + lo
    e = .003; E = np.eye(3) * e
    n = np.stack([sdf(v + E[i], L) - sdf(v - E[i], L) for i in range(3)], -1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    _, D = sdf(v, L, True); w = np.exp(-(D - D.min(1, keepdims=True)) / .004); w /= w.sum(1, keepdims=True)
    return v, n, w @ np.array([l[1] for l in L]), f


def empacota(m):
    v, n, cor, f = m; assert len(v) < 65536
    return {'n': len(v), 'pos': b64(np.round(v / 2. * 32767).astype('<i2')), 'nor': b64(np.round(n * 127).astype('i1')), 'cor': b64(cor.clip(0, 255).round().astype('u1')), 'tri': b64(f.astype('<u2').ravel())}


def profundidade(im):
    """perto = claro. O mar vem vindo; o barco fica em pé no lugar dele."""
    a = np.asarray(im.convert('L').resize((600, 400), Image.LANCZOS), float); h, w = a.shape
    y = np.arange(h)[:, None] / h; hz = .669
    d = (np.clip(y - hz, 0, 1) / (1 - hz)) ** .8 * .95 * np.ones((1, w))
    barco = np.zeros_like(a); x0, x1 = int(.115 * w), int(.525 * w)
    barco[int(.2 * h):int(.737 * h), x0:x1] = a[int(.2 * h):int(.737 * h), x0:x1] < 62
    m = Image.fromarray((barco * 255).astype('u1')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.6))
    m = np.asarray(m, float) / 255; d = d * (1 - m) + .30 * m
    return Image.fromarray((d * 255).clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(1))


if __name__ == '__main__':
    im = Image.open(fotos / 'zadar-veleiro.jpg').convert('RGB'); b = io.BytesIO((fotos / 'zadar-veleiro.jpg').read_bytes())
    d = {'foto': 'data:image/jpeg;base64,' + b64(np.frombuffer(b.getvalue(), 'u1')), 'prof': uri(profundidade(im), 'JPEG', quality=84), 'gente': {}}
    for n, (L, anc) in GENTE.items():
        alta, baixa = malha(L, .0195), malha(L, .046)
        d['gente'][n] = {'alta': empacota(alta), 'baixa': empacota(baixa), 'anc': [[round(float(x), 3) for x in a] for a in anc]}
        print(n, len(alta[0]), len(baixa[0]))
    (fotos / 'acervo-zadar.js').write_text('// gerado por tools/gerar_zadar.py\nwindow.ACERVO_ZADAR = ' + json.dumps(d, separators=(',', ':')) + ';\n', encoding='utf-8')
    print('fotos/acervo-zadar.js', round((fotos / 'acervo-zadar.js').stat().st_size / 1024), 'KB')
