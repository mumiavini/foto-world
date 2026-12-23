#!/usr/bin/env python3
"""Gera fotos/acervo-eibsee.js: o que o lago (experimento "acervo") usa.

- a foto do Eibsee e a profundidade dela, pro quadro do museu;
- um mapa em graus com o que foi medido na foto: claro e escuro da pedra, onde
  tem neve, onde a mata é clara, e onde ficam as nuvens (nada disso é a foto:
  as cores e os detalhes são refeitos no jogo);
- o contorno da serra;
- um pato, uma pata e duas pessoas de pedalinho, sem rosto.

  pip install numpy scipy scikit-image pillow
  python3 tools/gerar_eibsee.py
"""
import json
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
from gerar_acervo import V, b64, fotos, uri
from gerar_zadar import empacota, malha, pessoa, sentado

W, H, HOR, CAMPO = 2351, 1568, .728, 51.
F = H / 2 / np.tan(np.radians(CAMPO / 2)); PIT = np.arctan((HOR - .5) * 2 * np.tan(np.radians(CAMPO / 2)))
AZ, EL, MW, MH = 36., 38., 1200, 640
SERRA = [(0, 205), (100, 268), (240, 282), (262, 262), (330, 295), (440, 340), (570, 412), (640, 390), (720, 403), (745, 425), (790, 398), (850, 375), (920, 400), (940, 418), (1020, 360), (1060, 375), (1100, 395), (1180, 385), (1230, 362), (1320, 365), (1365, 400), (1410, 455), (1520, 462), (1600, 480), (1650, 530), (1720, 600), (1780, 592), (1850, 630), (1890, 645), (1950, 680), (1975, 700), (2050, 697), (2100, 703), (2351, 692)]


def pixel(az, el):
    """direção (graus) -> ponto da foto"""
    a, e = np.radians(az), np.radians(el); x, y, z = np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)
    yy, zz = y * np.cos(PIT) - z * np.sin(PIT), y * np.sin(PIT) + z * np.cos(PIT); return W / 2 + F * x / zz, H / 2 - F * yy / zz


def mapa(im):
    a = np.asarray(im.resize((W, H), Image.LANCZOS), float); l = a @ [.3, .59, .11]; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # a serra: a borda mais forte perto dos pontos marcados à mão
    xs = np.arange(W); y0 = np.interp(xs, *zip(*SERRA)); s = gaussian_filter(l, 1.2); topo = np.array([max(range(int(y) - 13, int(y) + 14), key=lambda q: s[max(q - 5, 0), x] - s[min(q + 6, H - 1), x] - abs(q - y) * 1.1) for x, y in zip(xs, y0)], float)
    med = np.array([np.median(topo[max(0, x - 5):x + 6]) for x in xs]); topo = gaussian_filter(med, 1.3)
    neve = np.clip((l - 122) / 45, 0, 1) * np.clip((r - b + 45) / 40, 0, 1); clara = np.clip((g - b - 3) / 26, 0, 1) * np.clip((l - 42) / 25, 0, 1); nuvem = np.clip((r - 118) / 45, 0, 1); clara *= (1 - np.clip(neve * 3, 0, 1)) * np.clip((150 - l) / 20, 0, 1)
    # o que está perto (árvores da ponta, hotel, margem) sai daqui: no jogo é 3D
    rng = np.random.default_rng(3); ru = gaussian_filter(rng.normal(size=(H, W)), 2.2); ru = ru / ru.std() * 7 + 52; X, Yy = np.meshgrid(xs, np.arange(H)); perto = ((X < 385) & (Yy > 775)) | ((X < 580) & (Yy > 985)) | (Yy > 1075); m = gaussian_filter(perto.astype(float), 6)
    lum = np.where(neve > .5, 0, l); l2 = l * (1 - m) + ru * m; neve *= 1 - m; clara *= 1 - m; del lum
    ceu = Yy < topo[None, :]; R = np.where(ceu, 0, l2); G = np.where(ceu, gaussian_filter(l, 3), neve * 255); B = np.where(ceu, gaussian_filter(nuvem, 5) * 255, clara * 255)
    # preenche a borda dos dois lados pra não vazar céu na pedra
    for x in range(W): t = int(topo[x]); R[:t, x] = R[min(t + 7, H - 1), x]
    az, el = np.meshgrid(np.linspace(-AZ, AZ, MW), np.linspace(EL, 0, MH)); px, py = pixel(az, el); C = [np.clip(px, 0, W - 1)]; q = [np.clip(py, 0, H - 1), C[0]]
    out = np.stack([map_coordinates(gaussian_filter(c, .9), q, order=1) for c in (R * 1.05, G, B)], -1).clip(0, 255).astype('u1')
    P = []
    for x in range(0, W, 5): d = np.array([(x - W / 2) / F, (H / 2 - topo[x]) / F, 1.]); y, z = d[1] * np.cos(PIT) + np.sin(PIT), np.cos(PIT) - d[1] * np.sin(PIT); P.append([round(float(np.degrees(np.arctan2(d[0], z))), 3), round(float(np.degrees(np.arctan2(y, np.hypot(d[0], z)))), 3)])
    return Image.fromarray(out), P


def pato(macho):
    L = []; add = lambda k, cor, a, b, ra, rb, zs=1., corte=None: L.append((k, V(*cor), V(*a), V(*b), ra, rb, zs, corte))
    dorso, lado, peito, cab, bico = ((74, 64, 58), (150, 146, 142), (74, 34, 26), (8, 62, 48), (196, 170, 40)) if macho else ((104, 80, 54), (140, 112, 78), (128, 98, 66), (120, 94, 64), (170, 110, 44))
    add(.03, lado, (0, .050, -.10), (0, .055, .06), .088, .094); add(.03, peito, (0, .070, .085), (0, .085, .115), .084, .066); add(.03, dorso, (0, .105, -.13), (0, .112, .03), .060, .066)
    for s in (-1, 1): add(.02, dorso if macho else (112, 88, 60), (s * .045, .088, -.15), (s * .058, .085, .02), .034, .046)
    add(.02, (24, 22, 24) if macho else dorso, (0, .095, -.19), (0, .125, -.245), .042, .014)
    add(.02, (230, 226, 216) if macho else peito, (0, .135, .105), (0, .152, .112), .043, .041); add(.02, cab, (0, .165, .115), (0, .235, .118), .040, .043); add(.02, cab, (0, .262, .122), (0, .262, .142), .049, .041)
    add(.008, bico, (0, .250, .178), (0, .240, .222), .021, .014)
    for s in (-1, 1): add(.002, (8, 8, 10), (s * .040, .272, .152), (s * .041, .272, .153), .007, .007)
    return L


def profundidade(im):
    a = np.asarray(im.convert('L').resize((600, 400), Image.LANCZOS), float); y, x = np.mgrid[0:400, 0:600] / np.array([400, 600])[:, None, None]
    d = np.clip((y - .735) / .265, 0, 1) ** .8 * .9 + .04 * (y > .45); d = np.maximum(d, .20 * ((x < .15) & (y > .52) & (y < .74)))
    return Image.fromarray((d * 255).clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(5))


if __name__ == '__main__':
    arq = fotos / 'eibsee-lago.jpg'; im = Image.open(arq).convert('RGB'); mp, serra = mapa(im)
    d = {'foto': 'data:image/jpeg;base64,' + b64(np.frombuffer(arq.read_bytes(), 'u1')), 'prof': uri(profundidade(im), 'JPEG', quality=84), 'mapa': uri(mp, 'JPEG', quality=86, subsampling=0), 'serra': serra, 'gente': {}}
    par = {'rema1': pessoa(sentado(), blusa=(214, 206, 190), calca=(60, 74, 110)), 'rema2': pessoa(sentado(), blusa=(176, 60, 66), calca=(40, 44, 56), cabelo='longo')}
    for n, L, p in (('pato', pato(True), .0085), ('pata', pato(False), .0085), ('rema1', par['rema1'][0], .034), ('rema2', par['rema2'][0], .034)): m = malha(L, p); d['gente'][n] = empacota(m); print(n, len(m[0]))
    (fotos / 'acervo-eibsee.js').write_text('// gerado por tools/gerar_eibsee.py\nwindow.ACERVO_EIBSEE = ' + json.dumps(d, separators=(',', ':')) + ';\n', encoding='utf-8')
    print('fotos/acervo-eibsee.js', round((fotos / 'acervo-eibsee.js').stat().st_size / 1024), 'KB, mapa', round(len(d['mapa']) / 1024), 'KB')
