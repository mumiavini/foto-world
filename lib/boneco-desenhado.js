/* Boneco desenhado: transforma os riscos guardados pelo editor do experimento
 * "boneco" (localStorage foto-world-boneco) num boneco de papel com juntas.
 * Mesmo código do editor, separado aqui pra outros experimentos usarem.
 *   const r = BonecoDesenhado.criar(strokes) -> { root, flip, body, legs, arms, ... } ou null
 */
window.BonecoDesenhado = (() => {
const T = THREE, V3 = T.Vector3;
function canvasTex(c) { const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
const DK = .0019, DGY = 880; // 1 px do molde = 1,9 mm; o chão fica em y = 880
const JOINTS = { hip: [300, 520], neck: [300, 240], sL: [250, 280], eL: [205, 400], hL: [185, 520], sR: [350, 280], eR: [395, 400], hR: [415, 520], lL: [272, 530], kL: [262, 700], fL: [256, 868], lR: [328, 530], kR: [338, 700], fR: [344, 868] };
const BONES = { torso: ['neck', 'hip'], upL: ['sL', 'eL'], loL: ['eL', 'hL'], upR: ['sR', 'eR'], loR: ['eR', 'hR'], thL: ['lL', 'kL'], shL: ['kL', 'fL'], thR: ['lR', 'kR'], shR: ['kR', 'fR'] };
const HEAD_C = [300, 150];
/* ----- esqueleto do desenho: acha cabeça, braços e pernas sozinho -----
   1) o desenho vira uma silhueta numa grade (formas fechadas são preenchidas)
   2) a silhueta é afinada até virar uma linha de 1 célula (Zhang-Suen)
   3) nessa linha: as pontas mais baixas são os pés; o ponto mais alto do
      caminho entre os pés é o quadril; as pontas mais pros lados acima do
      quadril são as mãos (o ombro é onde o braço encontra o corpo); a cabeça
      é o que fica acima do pescoço (a parte mais fina entre cabeça e ombros)
   4) cada ponto do desenho vai pra peça do esqueleto mais perto dele */
const AG = 4, AW = 600 / AG, AH = 900 / AG; // grade de análise: 1 célula = 4 px da folha
const LBL = [null, 'head', 'torso', 'upL', 'loL', 'upR', 'loR', 'thL', 'shL', 'thR', 'shR'];
const N8 = [-AW - 1, -AW, -AW + 1, -1, 1, AW - 1, AW, AW + 1];
function thin(M) {
  const I = M.slice(), del = []; let changed = true;
  while (changed) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      del.length = 0;
      for (let y = 1; y < AH - 1; y++) for (let x = 1; x < AW - 1; x++) {
        const i = y * AW + x; if (!I[i]) continue;
        const p2 = I[i - AW], p3 = I[i - AW + 1], p4 = I[i + 1], p5 = I[i + AW + 1], p6 = I[i + AW], p7 = I[i + AW - 1], p8 = I[i - 1], p9 = I[i - AW - 1];
        const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9; if (B < 2 || B > 6) continue;
        const A = (!p2 && p3 ? 1 : 0) + (!p3 && p4 ? 1 : 0) + (!p4 && p5 ? 1 : 0) + (!p5 && p6 ? 1 : 0) + (!p6 && p7 ? 1 : 0) + (!p7 && p8 ? 1 : 0) + (!p8 && p9 ? 1 : 0) + (!p9 && p2 ? 1 : 0);
        if (A !== 1) continue;
        if (pass === 0 ? (p2 * p4 * p6 === 0 && p4 * p6 * p8 === 0) : (p2 * p4 * p8 === 0 && p2 * p6 * p8 === 0)) del.push(i);
      }
      if (del.length) { changed = true; for (const i of del) I[i] = 0; }
    }
  }
  return I;
}
function analyze(strokes) {
  if (!strokes || !strokes.length) return null;
  const N = AW * AH, c = document.createElement('canvas'); c.width = AW; c.height = AH;
  const g = c.getContext('2d');
  for (const s of strokes) drawStroke(g, { ...s, c: '#000', w: Math.max(s.w, 12) }, 0, 0, 1 / AG);
  const px = g.getImageData(0, 0, AW, AH).data, M = new Uint8Array(N);
  for (let i = 0; i < N; i++) M[i] = px[i * 4 + 3] > 50 ? 1 : 0;
  // preenche o que está fechado (fora = alcançável a partir da borda)
  const out = new Uint8Array(N), st = [];
  for (let x = 0; x < AW; x++) st.push(x, (AH - 1) * AW + x); for (let y = 0; y < AH; y++) st.push(y * AW, y * AW + AW - 1);
  while (st.length) { const i = st.pop(); if (out[i] || M[i]) continue; out[i] = 1; const x = i % AW; if (x > 0) st.push(i - 1); if (x < AW - 1) st.push(i + 1); if (i >= AW) st.push(i - AW); if (i < N - AW) st.push(i + AW); }
  for (let i = 0; i < N; i++) if (!out[i]) M[i] = 1;
  // maior pedaço (o corpo); pedaços soltos (um chapéu flutuando) entram depois, pela peça mais perto
  const comp = new Int32Array(N).fill(-1); let best = -1, bestN = 0;
  for (let i = 0; i < N; i++) if (M[i] && comp[i] < 0) {
    const id = i, q = [i]; comp[i] = id; let n = 0;
    while (q.length) { const j = q.pop(); n++; for (const o of N8) { const k = j + o; if (k >= 0 && k < N && M[k] && comp[k] < 0 && Math.abs((k % AW) - (j % AW)) <= 1) { comp[k] = id; q.push(k); } } }
    if (n > bestN) { bestN = n; best = id; }
  }
  if (best < 0) return null;
  const B = new Uint8Array(N); let y0 = AH, y1 = 0, sx = 0;
  for (let i = 0; i < N; i++) if (comp[i] === best) { B[i] = 1; const y = (i / AW) | 0; if (y < y0) y0 = y; if (y > y1) y1 = y; sx += i % AW; }
  const Hc = Math.max(4, y1 - y0), cxB = sx / bestN;
  const S = thin(B);
  const D = new Uint16Array(N); // distância (em células) até fora da silhueta
  for (let i = 0; i < N; i++) D[i] = B[i] ? 999 : 0;
  for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) { const i = y * AW + x; if (!D[i]) continue; let m = 999; if (x > 0) m = Math.min(m, D[i - 1], y > 0 ? D[i - AW - 1] : 0); else m = 0; if (y > 0) m = Math.min(m, D[i - AW], x < AW - 1 ? D[i - AW + 1] : 0); else m = 0; D[i] = Math.min(D[i], m + 1); }
  for (let y = AH - 1; y >= 0; y--) for (let x = AW - 1; x >= 0; x--) { const i = y * AW + x; if (!D[i]) continue; let m = 999; if (x < AW - 1) m = Math.min(m, D[i + 1], y < AH - 1 ? D[i + AW + 1] : 0); else m = 0; if (y < AH - 1) m = Math.min(m, D[i + AW], x > 0 ? D[i + AW - 1] : 0); else m = 0; D[i] = Math.min(D[i], m + 1); }
  // número de cruzamentos em volta do ponto: 1 = ponta, 2 = meio de linha, 3+ = bifurcação
  // (contar só vizinhos confunde os degraus da linha afinada com bifurcações)
  const RING = [-AW, -AW + 1, 1, AW + 1, AW, AW - 1, -1, -AW - 1];
  const cn = i => { const x = i % AW; if (x === 0 || x === AW - 1 || i < AW || i >= N - AW) return 0; let c = 0; for (let k = 0; k < 8; k++) if (!S[i + RING[k]] && S[i + RING[(k + 1) % 8]]) c++; return c; };
  const ends = () => { const e = []; for (let i = 0; i < N; i++) if (S[i] && cn(i) === 1) e.push(i); return e; };
  const X = i => i % AW, Y = i => (i / AW) | 0;
  const bfs = src => { const par = new Int32Array(N).fill(-2); par[src] = -1; const q = [src]; for (let h2 = 0; h2 < q.length; h2++) { const j = q[h2]; for (const o of N8) { const k = j + o; if (k >= 0 && k < N && S[k] && par[k] === -2 && Math.abs(X(k) - X(j)) <= 1) { par[k] = j; q.push(k); } } } return par; };
  const pathTo = (par, t) => { const pth = []; if (par[t] === -2) return pth; for (let k = t; k !== -1; k = par[k]) pth.push(k); return pth; };
  const E = ends(), lab = new Uint8Array(N), J = {};
  // pés: as duas pontas mais baixas, separadas
  const low = E.filter(i => Y(i) > y0 + Hc * .62).sort((a, b) => Y(b) - Y(a));
  let feet = null;
  for (let i = 0; i < low.length && !feet; i++) for (let j = i + 1; j < low.length; j++) if (Math.abs(X(low[i]) - X(low[j])) > Hc * .06) { feet = [low[i], low[j]].sort((a, b) => X(a) - X(b)); break; }
  let hip = null, legs = [];
  if (feet) {
    const leg = pathTo(bfs(feet[0]), feet[1]); // do pé direito até o esquerdo pelo esqueleto
    if (leg.length) {
      let hi = 0; for (let k = 1; k < leg.length; k++) if (Y(leg[k]) < Y(leg[hi])) hi = k;
      if (Y(feet[0]) - Y(leg[hi]) > Hc * .12) {
        hip = leg[hi];
        legs = [leg.slice(hi), leg.slice(0, hi + 1).reverse()]; // cada uma do quadril até o pé (esquerda, direita)
        if (X(legs[0][legs[0].length - 1]) > X(legs[1][legs[1].length - 1])) legs.reverse();
      }
    }
  }
  let hipPivot = null;
  if (legs.length === 2) {
    const rowPt = (leg, y) => { let b2 = leg[0]; for (const k of leg) if (Math.abs(Y(k) - y) < Math.abs(Y(b2) - y)) b2 = k; return b2; };
    const yEnd = Math.min(Y(legs[0][legs[0].length - 1]), Y(legs[1][legs[1].length - 1]));
    let crotch = -1;
    for (let y = Y(hip); y <= yEnd && crotch < 0; y++) {
      const xa = X(rowPt(legs[0], y)), xb = X(rowPt(legs[1], y));
      for (let x = Math.min(xa, xb) + 1; x < Math.max(xa, xb); x++) if (!B[y * AW + x]) { crotch = y; break; }
    }
    if (crotch < 0 || yEnd - crotch < Hc * .15) { legs = []; feet = null; }
    else {
      legs = legs.map(l => l.filter(k => Y(k) >= crotch - 1));
      hipPivot = [(X(legs[0][0]) + X(legs[1][0])) / 2, crotch];
    }
  }
  if (!legs.length) hip = null;
  if (!hip) { // sem duas pernas: o corpo gira pela base
    let bi = -1, bd = 1e9; for (let i = 0; i < N; i++) if (S[i]) { const d = (y1 - Y(i)) * 2 + Math.abs(X(i) - cxB); if (d < bd) { bd = d; bi = i; } }
    hip = bi;
  }
  const hipPar = bfs(hip);
  // mãos: pontas acima do quadril, as mais pro lado de cada lado
  const feetSet = new Set(feet || []), hx = X(hip);
  const topEnd = E.filter(i => !feetSet.has(i)).sort((a, b) => Y(a) - Y(b))[0];
  const handMaxY = feet ? Math.min(...feet.map(Y)) - Hc * .18 : y0 + Hc * .7; // mão pode estar na altura do quadril, só não lá embaixo
  const cand = E.filter(i => !feetSet.has(i) && Y(i) < handMaxY && hipPar[i] !== -2 && !(i === topEnd && Math.abs(X(i) - hx) < Hc * .15));
  const armSide = s => { let bi = null, bd = Math.max(4, Hc * .045); for (const i of cand) { const d = (X(i) - hx) * s; if (d > bd) { bd = d; bi = i; } } return bi; };
  const hands = [armSide(-1), armSide(1)];
  // coluna: do quadril até a ponta de cima (cabeça); o braço termina onde encosta nela
  const spineNear = new Uint8Array(N);
  if (topEnd != null && !hands.includes(topEnd)) for (const k of pathTo(hipPar, topEnd)) for (const o of [0, ...N8]) { const q2 = k + o; if (q2 >= 0 && q2 < N) spineNear[q2] = 1; }
  const arms = hands.map(hd => {
    if (hd == null) return null;
    const pth = pathTo(hipPar, hd); // da mão até o quadril
    const th = pth.slice(0, Math.max(2, Math.round(pth.length * .4))).map(k => D[k]).sort((a, b) => a - b), armT = th[th.length >> 1] || 1;
    let sh = -1; for (let k = 2; k < pth.length - 1; k++) if (spineNear[pth[k]] || cn(pth[k]) >= 3 || D[pth[k]] > Math.max(armT * 1.8, armT + 2)) { sh = k; break; }
    if (sh < 0) sh = Math.round(pth.length * .55);
    return pth.slice(0, sh + 1); // da mão até o ombro
  });
  const armSet = new Set(); arms.forEach(a => a && a.forEach(k => armSet.add(k)));
  // cabeça: ponta mais alta que não é mão; pescoço = linha mais fina entre ela e os ombros
  const headEnd = E.filter(i => !armSet.has(i) && !feetSet.has(i)).sort((a, b) => Y(a) - Y(b))[0];
  let topS = headEnd; if (topS == null) for (let i = 0; i < N && topS == null; i++) if (S[i] && !armSet.has(i)) topS = i;
  const shY = Math.min(...arms.filter(Boolean).map(a => Y(a[a.length - 1])), Y(hip) - Hc * .1);
  const width = y => { let a2 = -1, b2 = -1; for (let x = 0; x < AW; x++) if (B[y * AW + x]) { if (a2 < 0) a2 = x; b2 = x; } return a2 < 0 ? 0 : b2 - a2 + 1; };
  let neckY = -1, nw = 1e9, headW = 0;
  for (let y = y0; y < y0 + Hc * .2; y++) headW = Math.max(headW, width(y));
  for (let y = Math.round(y0 + Hc * .1); y <= Math.min(shY, y0 + Hc * .55); y++) { const w = width(y); if (w > 0 && w < nw) { nw = w; neckY = y; } }
  let above = 0; for (let y = y0; y < neckY; y++) above = Math.max(above, width(y));
  const hasNeck = !(neckY < 0 || nw > Math.min(headW, above) * .7 || neckY - y0 < Hc * .08);
  if (!hasNeck) neckY = Math.round(Math.min(y0 + Hc * .28, shY - 1));
  const spine = topS != null ? pathTo(hipPar, topS) : [hip];
  let neck = spine[0]; for (const k of spine) if (Math.abs(Y(k) - neckY) < Math.abs(Y(neck) - neckY)) neck = k;
  // rótulos no esqueleto
  for (let i = 0; i < N; i++) if (S[i]) lab[i] = hasNeck && Y(i) < neckY && !armSet.has(i) ? 1 : 2;
  const sideIdx = [0, 1];
  sideIdx.forEach(sd => { const a = arms[sd]; if (!a) return; const m = Math.floor(a.length / 2); a.forEach((k, j) => { lab[k] = j < m ? (sd ? 6 : 4) : (sd ? 5 : 3); }); J[sd ? 'hR' : 'hL'] = a[0]; J[sd ? 'eR' : 'eL'] = a[m]; J[sd ? 'sR' : 'sL'] = a[a.length - 1]; });
  legs.forEach((l, sd) => { const m = Math.floor(l.length / 2); l.forEach((k, j) => { if (j > 0) lab[k] = j < m ? (sd ? 9 : 7) : (sd ? 10 : 8); }); J[sd ? 'kR' : 'kL'] = l[m]; J[sd ? 'fR' : 'fL'] = l[l.length - 1]; });
  J.hip = hip; J.neck = neck;
  // cada célula da folha ganha a peça do esqueleto mais perto
  const grid = new Uint8Array(N), q = []; for (let i = 0; i < N; i++) if (lab[i]) { grid[i] = lab[i]; q.push(i); }
  for (let h2 = 0; h2 < q.length; h2++) { const j = q[h2]; for (const o of N8) { const k = j + o; if (k >= 0 && k < N && !grid[k] && Math.abs(X(k) - X(j)) <= 1) { grid[k] = grid[j]; q.push(k); } } }
  const toPx = i => [X(i) * AG + AG / 2, Y(i) * AG + AG / 2], Jp = {};
  for (const [k, v] of Object.entries(J)) Jp[k] = toPx(v);
  if (hipPivot) Jp.hip = [hipPivot[0] * AG + AG / 2, hipPivot[1] * AG];
  let top = 1e9, ground = -1e9; for (const s of strokes) for (let i = 1; i < s.p.length; i += 2) { top = Math.min(top, s.p[i] - s.w / 2); ground = Math.max(ground, s.p[i] + s.w / 2); }
  if (feet) ground = Math.max(...feet.map(f => Y(f) * AG + AG)) + 2;
  return {
    J: Jp, top, ground, skel: S, lab, hasNeck, nArms: arms.filter(Boolean).length, nLegs: legs.length,
    boneOf: (x, y) => { const gx = Math.max(0, Math.min(AW - 1, Math.floor(x / AG))), gy = Math.max(0, Math.min(AH - 1, Math.floor(y / AG))); return LBL[grid[gy * AW + gx]] || 'torso'; },
  };
}
// divide os traços nas peças (um traço que passa pelo cotovelo vira dois pedaços)
function splitStrokes(strokes, boneOf) {
  const parts = {};
  for (const s of strokes) {
    const n = s.p.length / 2, labs = [];
    for (let i = 0; i < s.p.length; i += 2) labs.push(boneOf(s.p[i], s.p[i + 1]));
    const count = {}; for (const l of labs) count[l] = (count[l] || 0) + 1;
    const major = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    let len = 0; for (let i = 2; i < s.p.length; i += 2) len += Math.hypot(s.p[i] - s.p[i - 2], s.p[i + 1] - s.p[i - 1]);
    const closed = n > 8 && len > 90 && Math.hypot(s.p[0] - s.p[s.p.length - 2], s.p[1] - s.p[s.p.length - 1]) < Math.max(30, len * .12);
    if (closed) labs.fill(major); // contorno fechado (corpo, cabeça, vestido): uma peça só
    else { // trechos curtos no meio do traço ficam com a peça vizinha
      const minRun = Math.max(3, n * .12);
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n;) { let j = i; while (j < n && labs[j] === labs[i]) j++; if (j - i < minRun && (i > 0 || j < n)) { const fill = i > 0 ? labs[i - 1] : labs[j]; for (let k = i; k < j; k++) labs[k] = fill; } i = j; }
    }
    // cada pedaço avança um ponto sobre o vizinho: a emenda não abre quando a junta dobra
    for (let a = 0; a < n;) {
      let b = a; while (b < n && labs[b] === labs[a]) b++;
      const i0 = Math.max(0, a - 1), i1 = Math.min(n, b + 1);
      (parts[labs[a]] = parts[labs[a]] || []).push({ c: s.c, w: s.w, p: s.p.slice(i0 * 2, i1 * 2) });
      a = b;
    }
  }
  return parts;
}
function drawStroke(g, s, ox = 0, oy = 0, k = 1) {
  g.strokeStyle = g.fillStyle = s.c; g.lineWidth = s.w * k; g.lineCap = g.lineJoin = 'round';
  if (s.p.length <= 2) { g.beginPath(); g.arc((s.p[0] - ox) * k, (s.p[1] - oy) * k, s.w * k / 2, 0, 7); g.fill(); return; }
  g.beginPath(); g.moveTo((s.p[0] - ox) * k, (s.p[1] - oy) * k);
  for (let i = 2; i < s.p.length - 2; i += 2) { const mx = (s.p[i] + s.p[i + 2]) / 2, my = (s.p[i + 1] + s.p[i + 3]) / 2; g.quadraticCurveTo((s.p[i] - ox) * k, (s.p[i + 1] - oy) * k, (mx - ox) * k, (my - oy) * k); }
  g.lineTo((s.p[s.p.length - 2] - ox) * k, (s.p[s.p.length - 1] - oy) * k); g.stroke();
}
function makePaperPlayer(strokes) {
  const A = analyze(strokes);
  if (!A) return null;
  const J = A.J, GY = A.ground, K = Math.min(.004, Math.max(.0012, 1.5 / Math.max(60, GY - A.top))); // ~1,5 m de altura
  const parts = splitStrokes(strokes, A.boneOf), Z = { thL: 0, shL: 0, thR: 0, shR: 0, torso: .004, upL: .008, loL: .008, upR: .008, loR: .008, head: .012 };
  const plane = (bone, pivot) => { // recorte da peça, posicionado em relação à junta onde ela gira
    const ps = parts[bone]; if (!ps) return null;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const s of ps) for (let i = 0; i < s.p.length; i += 2) { const r = s.w / 2 + 2; x0 = Math.min(x0, s.p[i] - r); y0 = Math.min(y0, s.p[i + 1] - r); x1 = Math.max(x1, s.p[i] + r); y1 = Math.max(y1, s.p[i + 1] + r); }
    const k = 1.5, c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil((x1 - x0) * k)); c.height = Math.max(2, Math.ceil((y1 - y0) * k));
    const g = c.getContext('2d'); for (const s of ps) drawStroke(g, s, x0, y0, k);
    const m = new T.Mesh(new T.PlaneGeometry((x1 - x0) * K, (y1 - y0) * K), new T.MeshBasicMaterial({ map: canvasTex(c), alphaTest: .4, side: T.DoubleSide }));
    m.position.set(((x0 + x1) / 2 - pivot[0]) * K, (pivot[1] - (y0 + y1) / 2) * K, Z[bone]);
    return m;
  };
  const at = (pa, pb) => new V3((pa[0] - pb[0]) * K, (pb[1] - pa[1]) * K, 0); // junta pa em relação à pb
  const root = new T.Group(), flip = new T.Group(), body = new T.Group(); root.add(flip); flip.add(body);
  const hip = new T.Group(); hip.position.y = (GY - J.hip[1]) * K; body.add(hip);
  const torso = new T.Group(); hip.add(torso); const tp = plane('torso', J.hip); if (tp) torso.add(tp);
  const chest = new T.Group(); chest.position.copy(at(J.neck, J.hip)); torso.add(chest);
  const head = new T.Group(); chest.add(head); const hp = plane('head', J.neck); if (hp) head.add(hp);
  const arms = [['sL', 'eL', 'upL', 'loL', -1], ['sR', 'eR', 'upR', 'loR', 1]].filter(([sj]) => J[sj]).map(([sj, ej, up, lo, s]) => {
    const S = new T.Group(); S.position.copy(at(J[sj], J.neck)); chest.add(S); const a = plane(up, J[sj]); if (a) S.add(a);
    const E = new T.Group(); E.position.copy(at(J[ej], J[sj])); S.add(E); const b2 = plane(lo, J[ej]); if (b2) E.add(b2);
    const rest = Math.atan2(J[sj.replace('s', 'h')][0] - J[sj][0], J[sj.replace('s', 'h')][1] - J[sj][1]); // 0 = pendurado
    return { S, E, s, rest };
  });
  const legs = [['kL', 'thL', 'shL', -1], ['kR', 'thR', 'shR', 1]].filter(([kj]) => J[kj]).map(([kj, th, sh, s]) => {
    const L = new T.Group(); hip.add(L); const a = plane(th, J.hip); if (a) L.add(a);
    const knee = new T.Group(); knee.position.copy(at(J[kj], J.hip)); L.add(knee); const b2 = plane(sh, J[kj]); if (b2) knee.add(b2);
    return { L, knee, s };
  });
  const shadow = new T.Mesh(new T.CircleGeometry(.32, 20), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: .1, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .012;
  const headTop = new T.Group(); head.add(headTop);
  if (hp) headTop.position.set(hp.position.x, hp.position.y + hp.geometry.parameters.height / 2 - .03, .02);
  else headTop.position.set(0, .15, 0);
  const handA = new T.Group(), rArm = arms.find(a => a.s > 0);
  if (rArm) { handA.position.copy(at(J.hR, J.eR)); rArm.E.add(handA); } else { handA.position.set(.2, -.3, .02); chest.add(handA); }
  const backA = new T.Group(); backA.position.set(0, -.12, -.02); chest.add(backA);
  const hipA = new T.Group(); hipA.position.set(0, 0, -.02); hip.add(hipA);
  const groundA = new T.Group(); body.add(groundA);
  const anchors = { headTop, hand: handA, back: backA, hipBack: hipA, ground: groundA };
  return { anchors, paper: true, root, flip, body, hip, torso, head, arms, legs, shadow, height: Math.max(.6, (GY - A.top) * K), side: 1, noLegs: !legs.length };
}
return { criar: makePaperPlayer };
})();
