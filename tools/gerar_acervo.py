#!/usr/bin/env python3
"""Gera fotos/acervo.js: o que o experimento "acervo" precisa além das fotos.

- a corça: esculpida aqui mesmo (volumes somados), com ossos pra animar, cor
  tirada das fotos dos cervos e o comprimento do pelo em cada ponto;
- a casca das árvores e as folhas: pedaços das fotos dos cervos.

Rode depois de mexer aqui ou nas fotos dos cervos:
  pip install numpy scipy scikit-image pillow
  python3 tools/gerar_acervo.py
"""
import base64, io, json, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from skimage.measure import marching_cubes

raiz = pathlib.Path(__file__).resolve().parent.parent
fotos = raiz / 'fotos'
rnd = np.random.default_rng(7)
V = lambda *a: np.array(a, float)

# ------------------------------------------------------------------ a corça
# x = frente, y = cima, z = lado; em metros; de pé, com o pescoço erguido
OSSOS = [  # nome, pai, posição da junta
    ('quadril', None, (-.52, 1.00, 0)), ('meio', 'quadril', (-.12, 1.02, 0)), ('peito', 'meio', (.28, 1.00, 0)),
    ('pesc1', 'peito', (.46, 1.10, 0)), ('pesc2', 'pesc1', (.60, 1.28, 0)), ('cabeca', 'pesc2', (.735, 1.50, 0)),
    ('orelhaE', 'cabeca', (.735, 1.585, .055)), ('orelhaD', 'cabeca', (.735, 1.585, -.055)), ('rabo', 'quadril', (-.77, 1.07, 0)),
]
for s, n in ((1, 'E'), (-1, 'D')):
    OSSOS += [(f'f1{n}', 'peito', (.38, .92, .10 * s)), (f'f2{n}', f'f1{n}', (.31, .70, .105 * s)), (f'f3{n}', f'f2{n}', (.345, .41, .095 * s)), (f'f4{n}', f'f3{n}', (.335, .115, .09 * s))]
    OSSOS += [(f't1{n}', 'quadril', (-.55, .96, .09 * s)), (f't2{n}', f't1{n}', (-.43, .70, .115 * s)), (f't3{n}', f't2{n}', (-.70, .47, .10 * s)), (f't4{n}', f't3{n}', (-.655, .115, .095 * s))]
IDX = {o[0]: i for i, o in enumerate(OSSOS)}


def cone(p, a, b, ra, rb, zs=1.):
    """distância a um cone arredondado; zs < 1 achata de lado"""
    a, b = V(*a), V(*b)
    q = p.copy()
    zc = a[2]
    q[..., 2] = (q[..., 2] - zc) / zs
    a2, b2 = a.copy(), b.copy(); a2[2] = 0; b2[2] = (b[2] - zc) / zs
    ab = b2 - a2
    t = np.clip(((q - a2) @ ab) / (ab @ ab + 1e-9), 0, 1)
    return (np.linalg.norm(q - a2 - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)) * min(1., zs * .5 + .5)


def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k): return -smin(-a, -b, k)


def pecas():
    L = []  # (osso, k, função)
    add = lambda o, k, *c: L.append((IDX[o], k, c))
    # tronco
    add('quadril', .10, (-.56, 1.005, 0), (-.34, .99, 0), .195, .225, .80)
    add('quadril', .07, (-.66, .985, 0), (-.54, 1.0, 0), .135, .18, .85)
    add('meio', .10, (-.30, .945, 0), (.04, .925, 0), .245, .250, .84)
    add('peito', .10, (.08, .945, 0), (.34, .965, 0), .240, .205, .76)
    add('peito', .08, (-.10, 1.105, 0), (.32, 1.125, 0), .10, .09, .6)      # cernelha
    add('peito', .08, (.40, .93, 0), (.50, 1.00, 0), .125, .115, .72)     # peitoral
    # pescoço
    add('pesc1', .10, (.42, 1.06, 0), (.58, 1.25, 0), .145, .088, .68)
    add('pesc2', .06, (.57, 1.24, 0), (.715, 1.475, 0), .088, .062, .80)
    # cabeça
    add('cabeca', .035, (.745, 1.525, 0), (.83, 1.50, 0), .070, .060, .82)
    add('cabeca', .030, (.83, 1.500, 0), (.960, 1.436, 0), .055, .040, .76)
    add('cabeca', .022, (.960, 1.436, 0), (.995, 1.418, 0), .040, .034, .92)
    add('cabeca', .025, (.79, 1.462, 0), (.955, 1.400, 0), .041, .028, .78)  # mandíbula
    add('cabeca', .030, (.745, 1.505, 0), (.79, 1.462, 0), .052, .042, .85)
    # rabo
    add('rabo', .03, (-.765, 1.075, 0), (-.815, .97, 0), .036, .020, .7)
    for s, n in ((1, 'E'), (-1, 'D')):
        # sobrancelha
        add('cabeca', .02, (.80, 1.535, .036 * s), (.845, 1.518, .035 * s), .020, .015, 1)
        # orelhas (grandes, em folha)
        o = f'orelha{n}'
        add(o, .018, (.735, 1.575, .048 * s), (.72, 1.60, .075 * s), .018, .024, 1)
        # pernas da frente
        add(f'f1{n}', .07, (.36, .96, .085 * s), (.325, .72, .10 * s), .105, .062, .62)
        add(f'f2{n}', .03, (.315, .72, .105 * s), (.343, .43, .095 * s), .052, .029, .85)
        add(f'f3{n}', .014, (.345, .415, .095 * s), (.345, .385, .095 * s), .031, .027, .95)
        add(f'f3{n}', .016, (.343, .39, .095 * s), (.336, .13, .09 * s), .0225, .0195, .95)
        add(f'f4{n}', .012, (.335, .118, .09 * s), (.355, .06, .09 * s), .0245, .0225, .95)
        add(f'f4{n}', .008, (.36, .05, .09 * s), (.375, .018, .09 * s), .026, .029, .95)
        # pernas de trás
        add(f't1{n}', .09, (-.58, .95, .075 * s), (-.45, .73, .11 * s), .150, .088, .62)
        add(f't2{n}', .05, (-.45, .73, .112 * s), (-.68, .50, .10 * s), .080, .031, .72)
        add(f't2{n}', .02, (-.66, .56, .10 * s), (-.715, .485, .10 * s), .026, .022, .7)
        add(f't3{n}', .016, (-.70, .475, .10 * s), (-.692, .43, .10 * s), .031, .026, .85)
        add(f't3{n}', .016, (-.695, .45, .10 * s), (-.657, .13, .095 * s), .0255, .021, .9)
        add(f't4{n}', .012, (-.655, .118, .095 * s), (-.632, .06, .095 * s), .0255, .0235, .95)
        add(f't4{n}', .008, (-.627, .05, .095 * s), (-.61, .018, .095 * s), .027, .030, .95)
    return L


PECAS = pecas()


def orelha(p, s):
    """uma folha côncava: elipse achatada menos outra"""
    base, ponta = V(.722, 1.592, .066 * s), V(.690, 1.700, .190 * s)
    e = ponta - base; L = np.linalg.norm(e); e /= L
    frente = V(.88, .12, .46 * s); frente -= e * (frente @ e); frente /= np.linalg.norm(frente)
    lado = np.cross(e, frente)
    q = p - (base + ponta) / 2
    u, v, w = q @ e / (L * .56), q @ lado, q @ frente
    larg = .043 * np.clip(1 - .28 * u, .5, 1.4)
    curva = w + (v / .05) ** 2 * -.018 + .010
    d = np.sqrt(u ** 2 + (v / larg) ** 2 + (curva / .0135) ** 2)
    return (d - 1) * .0135


def sdf(p, por_osso=False):
    d = None; W = np.full(p.shape[:-1] + (len(OSSOS),), 9.) if por_osso else None
    for o, k, c in PECAS:
        e = cone(p, *c)
        if por_osso: W[..., o] = np.minimum(W[..., o], e)
        d = e if d is None else smin(d, e, k)
    # órbitas dos olhos, narinas e a linha da boca
    for s in (1, -1):
        olho = np.linalg.norm(p - V(.838, 1.505, .056 * s), axis=-1) - .019
        d = smax(d, -olho, .012)
        nar = np.linalg.norm((p - V(1.020, 1.424, .018 * s)) * V(1, 1.3, 1), axis=-1) - .0065
        d = smax(d, -nar, .005)
        e = orelha(p, s); o = IDX['orelhaE' if s > 0 else 'orelhaD']
        if por_osso: W[..., o] = np.minimum(W[..., o], e)
        d = smin(d, e, .012)
        d = smin(d, np.maximum(p[..., 1] - .10, d), .001)
    # casco fendido
    d = np.where(p[..., 1] < .06, smax(d, .003 - np.abs(np.abs(p[..., 2]) - .092), .004), d)
    return (d, W) if por_osso else d


def malha(lo, hi, h):
    ax = [np.arange(lo[i], hi[i] + h, h) for i in range(3)]
    vol = np.empty([len(a) for a in ax], np.float32)
    for i, x in enumerate(ax[0]):
        Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij')
        vol[i] = sdf(np.stack([np.full_like(Y, x), Y, Z], -1))
    v, f, _, _ = marching_cubes(vol, 0., spacing=(h, h, h))
    return v + V(*lo), f


def corte(p): return (p - V(.60, 1.29, 0)) @ V(.52, .85, 0)  # > 0: cabeça


def pele(p, n):
    """cor (sRGB 0-255) e comprimento do pelo (m) em cada ponto"""
    x, y, z = p.T; az = np.abs(z)
    ruivo, dorso, creme = V(176, 98, 46), V(128, 66, 30), V(226, 198, 158)
    cinza, preto, rosa = V(122, 88, 62), V(20, 17, 17), V(196, 158, 132)
    mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[:, None]
    ss = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(np.clip((t - a) / (b - a), 0, 1))
    ruido = sum(np.sin(p @ rnd.normal(size=3) * f + rnd.random() * 6) * a for f, a in ((9, .5), (21, .3), (43, .2)))
    c = np.repeat(ruivo[None], len(p), 0)
    y = y + ruido * .012; x = x + ruido * .010
    c = mix(c, dorso, ss(.98, 1.2, y) * ss(.62, .30, x) * ss(.17, .02, az) * .75)
    c = mix(c, creme, ss(-.35, -.85, n[:, 1]) * ss(.60, .74, y) * ss(-.62, -.38, x) * ss(.56, .38, x) * .9)    # barriga
    c = mix(c, creme, ss(.25, .8, n[:, 0]) * ss(.86, 1.06, y) * ss(.38, .50, x) * ss(.80, .70, x) * .85)      # frente do pescoço
    c = mix(c, creme, ss(-.60, -.73, x) * ss(.74, .92, y) * ss(1.14, 1.02, y) * .85)               # o espelho da anca
    c = mix(c, dorso, (np.abs(x + .8) < .06) * ss(1.0, 1.07, y) * .6)                              # rabo por cima
    perna = ss(.68, .5, y)
    c = mix(c, cinza, perna * .75)
    dentro = np.sign(z) * n[:, 2]
    c = mix(c, creme, ss(-.2, -.8, dentro) * ss(.95, .7, y) * .75)                                 # por dentro das pernas
    cab = corte(p) > .12
    c = mix(c, cinza, cab * ss(.86, 1.0, x) * .55)
    for s in (1, -1):
        r = np.linalg.norm(p - V(.84, 1.505, .055 * s), axis=1)
        c = mix(c, creme, cab * ss(.050, .026, r) * .32)
        c = mix(c, preto, cab * ss(.0225, .0165, r))
    c = mix(c, creme, cab * ss(1.43, 1.39, y) * ss(.80, .86, x) * .75)                             # queixo
    foc = np.linalg.norm((p - V(1.020, 1.426, 0)) * V(1, 1, .8), axis=1)
    nariz = cab * ss(.032, .024, foc)
    c = mix(c, preto, nariz)
    c = mix(c, preto, cab * ss(.0085, .001, np.abs(y - (1.404 - (x - .975) * .42))) * ss(.90, .95, x) * .75)
    orl = np.zeros(len(p))
    for s in (1, -1):
        e = orelha(p, s); orl = np.maximum(orl, ss(.012, .002, e) * (y > 1.60))
        fr = n @ V(.88, .12, .46 * s)
        c = mix(c, rosa, ss(.012, .002, e) * (y > 1.60) * ss(.1, .6, fr) * .85)
        c = mix(c, dorso * .5, ss(.012, .002, e) * ss(1.675, 1.70, y) * .8)
    casco = ss(.066, .056, y)
    c = mix(c, preto, casco)
    x, y, z = p.T
    c = c * (1 + ruido * .07)[:, None]
    pelo = np.full(len(p), .020)
    pelo += .010 * ss(.95, 1.05, y) * (x > .40) * (x < .70) * ss(.0, .7, n[:, 0])
    pelo = pelo * (1 - .68 * perna)
    pelo = np.where(cab, .0075, pelo) * (1 - .45 * orl)
    pelo = pelo * (1 - nariz) * (1 - casco)
    for s in (1, -1): pelo *= ss(.018, .034, np.linalg.norm(p - V(.84, 1.505, .055 * s), axis=1))
    pelo[(x < -.75) & (y > .93)] = .026
    return np.clip(c, 0, 255), pelo


def corca(h_corpo, h_cabeca):
    va, fa = malha((-.92, -.02, -.27), (.80, 1.42, .27), h_corpo)
    vb, fb = malha((.50, 1.12, -.23), (1.09, 1.74, .23), h_cabeca)
    ka = corte(va)[fa].min(1) < .004; kb = corte(vb)[fb].max(1) > -.010
    v = np.concatenate([va, vb]); f = np.concatenate([fa[ka], fb[kb] + len(va)])
    usados, inv = np.unique(f, return_inverse=True)
    v, f = v[usados], inv.reshape(-1, 3)
    e = .002; n = np.stack([sdf(v + V(*(e if i == j else 0 for j in range(3)))) - sdf(v - V(*(e if i == j else 0 for j in range(3)))) for i in range(3)], -1)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    _, W = sdf(v, True)
    tau = np.where(v[:, 1] < .62, .012, .034)[:, None]
    # uma perna não puxa a pele da outra
    for i, o in enumerate(OSSOS):
        if o[0][:2] in ('f1', 'f2', 'f3', 'f4', 't1', 't2', 't3', 't4') or o[0][:6] == 'orelha':
            s = 1 if o[0].endswith('E') else -1
            W[:, i] += np.clip(-v[:, 2] * s, 0, 1) * 1.2
    w = np.exp(-(W - W.min(1, keepdims=True)) / tau)
    ord_ = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, ord_, 1); ww /= ww.sum(1, keepdims=True)
    cor, pelo = pele(v, n)
    print(f'corça: {len(v)} pontos, {len(f)} triângulos')
    return v, n, cor, pelo, ord_, ww, f


def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()


def empacota(m):
    v, n, cor, pelo, si, sw, f = m
    q = np.round(v / 2. * 32767).astype('<i2')
    w = np.round(sw * 255).astype(int); w[:, 0] += 255 - w.sum(1)
    ca = np.concatenate([cor, np.clip(pelo / .04 * 255, 0, 255)[:, None]], 1).round().astype('u1')
    return {'n': len(v), 'pos': b64(q), 'nor': b64(np.round(n * 127).astype('i1')), 'cor': b64(ca),
            'osso': b64(si.astype('u1')), 'peso': b64(w.astype('u1')), 'tri': b64(f.astype('<u4' if len(v) > 65535 else '<u2').ravel())}


# ------------------------------------------------- casca e folhas, das fotos
def repetivel(im, m=.25):
    """emenda as bordas pra textura poder se repetir"""
    a = np.asarray(im, float); h, w = a.shape[:2]; mh, mw = int(h * m), int(w * m)
    t = np.linspace(0, 1, mw)[None, :, None]; b = a[:, :w - mw].copy(); b[:, :mw] = a[:, w - mw:] * (1 - t) + a[:, :mw] * t
    t = np.linspace(0, 1, mh)[:, None, None]; c = b[:h - mh].copy(); c[:mh] = b[h - mh:] * (1 - t) + b[:mh] * t
    return c


def achata_luz(a, r=40):
    im = Image.fromarray(np.clip(a, 0, 255).astype('u1'))
    base = np.asarray(im.filter(ImageFilter.GaussianBlur(r)), float)
    return a / (base + 6) * base.mean((0, 1))


def casca():
    """dois troncos lado a lado: o liso e o descascado"""
    f = Image.open(fotos / 'red-deers-3.jpg').convert('RGB')
    a = f.crop((573, 520, 620, 690)).resize((320, 1100), Image.LANCZOS)
    b = f.rotate(-30, resample=Image.BICUBIC, center=(393, 560)).crop((377, 400, 411, 640)).resize((320, 1200), Image.LANCZOS)
    saida = []
    for im in (a, b):
        t = repetivel(achata_luz(np.asarray(im, float), 45))
        t = (t - t.mean((0, 1))) * 1.15 + V(128, 118, 100)
        h, w = t.shape[:2]
        for esc, amp in ((1.0, 11), (2.5, 9)):   # fibras verticais finas, que a foto não tem resolução pra mostrar
            r = Image.fromarray(rnd.integers(0, 255, (max(2, int(h / esc / 7)), int(w / esc)), dtype='u1')).resize((w, h), Image.BICUBIC)
            t += (np.asarray(r, float) - 128)[..., None] / 74 * amp
        saida.append(Image.fromarray(t.clip(0, 255).astype('u1')).resize((256, 512), Image.LANCZOS))
    out = Image.new('RGB', (512, 512)); out.paste(saida[0], (0, 0)); out.paste(saida[1], (256, 0))
    return out


def folhas(N=1024):
    """quatro ramos; cada folha é recortada de um pedaço da copa das fotos"""
    copa = [Image.open(fotos / n).convert('RGB').crop(c) for n, c in (('red-deers-3.jpg', (430, 60, 960, 420)), ('red-deers-1.jpg', (20, 60, 540, 380)))]
    copa = [np.asarray(c, float) for c in copa]
    S = 2; im = Image.new('RGB', (N * S, N * S), (34, 58, 44)); al = Image.new('L', (N * S, N * S), 0); H = N * S // 2
    dc, da = ImageDraw.Draw(im), ImageDraw.Draw(al)
    def forma(bordo):
        if bordo: raio = [(0, 1.), (14, .62), (30, .50), (44, .92), (58, .52), (78, .46), (96, .70), (118, .36), (150, .30), (180, .16)]
        else: raio = [(0, 1.), (12, .84), (28, .62), (50, .46), (80, .38), (120, .40), (150, .42), (180, .40)]
        pts = [(np.radians(a), r) for a, r in raio]; pts += [(-a, r) for a, r in reversed(pts[1:-1])]
        return [(np.cos(a) * r, np.sin(a) * r) for a, r in pts]
    for q in range(4):
        ox, oy = (q % 2) * H, (q // 2) * H; bordo = q % 2 == 0
        ramos = [((.5, .98), (.5 + rnd.normal() * .04, .12))]
        for i in range(7):
            t = .12 + i * .115; s = 1 if i % 2 else -1
            bx, by = .5, .98 - t * .86
            ramos.append(((bx, by), (bx + s * (.36 - .22 * t) * (1 + rnd.random() * .25), by - .16 - rnd.random() * .07)))
        for (a, b), lw in zip(ramos, [9] + [5] * 9):
            p = [(ox + a[0] * H, oy + a[1] * H), (ox + b[0] * H, oy + b[1] * H)]
            dc.line(p, fill=(62, 52, 38), width=lw * S // 2); da.line(p, fill=255, width=lw * S // 2)
        nf = []
        for (a, b) in ramos:
            m = 11 if (a, b) == ramos[0] else 9
            for j in range(m):
                t = .22 + .8 * j / (m - 1) if m > 1 else 1; x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t
                ang = np.arctan2(b[1] - a[1], b[0] - a[0]) + (1 if j % 2 else -1) * (.5 + rnd.random() * .6) * (t < .98)
                nf.append((x, y, ang, (.074 if bordo else .066) * (.75 + rnd.random() * .5)))
        for x, y, ang, r in nf:
            c = copa[rnd.integers(2)]; k = 46; cy, cx = rnd.integers(c.shape[0] - k), rnd.integers(c.shape[1] - k); pd = c[cy:cy + k, cx:cx + k]
            R = r * H; cxp, cyp = ox + x * H + np.cos(ang) * R * .4, oy + y * H + np.sin(ang) * R * .4
            fo = [(cxp + (u * np.cos(ang) - v * np.sin(ang)) * R, cyp + (u * np.sin(ang) + v * np.cos(ang)) * R) for u, v in forma(bordo)]
            fo = [(min(max(u, ox + 6), ox + H - 6), min(max(v, oy + 6), oy + H - 6)) for u, v in fo]
            m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon(fo, fill=255)
            bx = m.getbbox()
            if not bx: continue
            w, h = bx[2] - bx[0], bx[3] - bx[1]
            t = np.asarray(Image.fromarray(pd.astype('u1')).resize((w, h), Image.BICUBIC), float)
            t = (t - t.mean((0, 1))) * .9 + V(74, 104, 78) * (.72 + rnd.random() * .55) * (V(1.18, 1.06, .72) if rnd.random() < .10 else 1)
            im.paste(Image.fromarray(t.clip(0, 255).astype('u1')), bx[:2], m.crop(bx)); al.paste(255, bx[:2], m.crop(bx))
            tip = (cxp + np.cos(ang) * R * .9, cyp + np.sin(ang) * R * .9); bs = (cxp - np.cos(ang) * R * .3, cyp - np.sin(ang) * R * .3)
            dc.line([bs, tip], fill=tuple(int(v) for v in np.clip(t.mean((0, 1)) * 1.35, 0, 255)), width=S)
    im = im.resize((N, N), Image.LANCZOS); al = al.resize((N, N), Image.LANCZOS)
    # a cor vaza pra fora do recorte, pra borda não ficar escura de longe
    a = np.asarray(im, float); m = (np.asarray(al, float) / 255)[..., None]
    for r in (2, 5, 12, 30):
        g = lambda z: np.stack([np.asarray(Image.fromarray(z[..., i].clip(0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(r)), float) for i in range(z.shape[-1])], -1)
        num, den = g(a * m), g(m * 255) / 255; a = np.where(m > .5, a, np.where(den > .02, num / (den + 1e-3), a)); m = np.maximum(m, (den > .02) * .6)
    return Image.merge('RGBA', (*Image.fromarray(a.clip(0, 255).astype('u1')).split(), al))


def uri(im, fmt, **k):
    b = io.BytesIO(); im.save(b, fmt, **k)
    return f'data:image/{fmt.lower()};base64,' + base64.b64encode(b.getvalue()).decode()


if __name__ == '__main__':
    alta, baixa = corca(.0145, .0075), corca(.027, .015)
    d = {'ossos': [[o[0], IDX[o[1]] if o[1] else -1, list(o[2])] for o in OSSOS],
         'alta': empacota(alta), 'baixa': empacota(baixa),
         'casca': uri(casca(), 'JPEG', quality=86), 'folhas': uri(folhas(), 'WEBP', quality=86)}
    (fotos / 'acervo.js').write_text('// gerado por tools/gerar_acervo.py\nwindow.ACERVO = ' + json.dumps(d, separators=(',', ':')) + ';\n', encoding='utf-8')
    print('fotos/acervo.js', round((fotos / 'acervo.js').stat().st_size / 1024), 'KB')
