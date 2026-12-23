'use strict';
/* =====================================================================
   ACERVO · ato III, a primeira porta: ZADAR
   O cais no fim da tarde. As cores do céu e do mar saem da foto do
   veleiro; as medidas do barco também (cada mastro e cada cabo está onde
   está na foto). O instrumento daqui é o órgão do mar, que existe mesmo
   em Zadar: são as ondas que tocam.
   Este arquivo só declara; quem chama é o index.html.
   ===================================================================== */
const LZ = { id: 'za', foto: 'Zadar veleiro', legenda: 'VELEIRO', sub: 'ZADAR', x: 0, z: .35, rot: 0, campo: 26, hor: .669, c: 1, s: 0, alvoFoco: .93, dist: 82 };
LZ.mundo = (x, z, y = 0) => new THREE.Vector3(LZ.x + x, y, LZ.z + z); LZ.tripe = LZ.mundo(0, 0);

const Z = (() => {
  const T = THREE, V3 = T.Vector3, MAR = -1.2, ESC = .01893, TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }; // este arquivo carrega antes do jogo
  const cais = (x, z) => z >= -1 ? 0 : z >= -2.2 ? -.35 : z >= -3.4 ? -.7 : -1.05;
  const o = { l: LZ, parede: 2.7, camZ: 13.4, pronta: false, cena: new T.Scene(), fase: 0, alvo: 0, marV: 1, prog: 0, gente: [], barcoX: 62, cais, MAR, desenhado: false, acordou: false, frente: { p: new V3(), w: 0 } };

  o.aparece = () => S.fotos.length > 0; o.corPorta = () => S.fotos.includes('za') ? [.62, .66, 1.05, .35] : [1.25, .62, .38, 1];

  /* ---------- dados, carregados só quando a porta aparece ---------- */
  let vindo = null;
  o.carrega = () => vindo || (vindo = new Promise((ok, no) => { if (window.ACERVO_ZADAR) return ok(); const s = document.createElement('script'); s.src = '../../fotos/acervo-zadar.js'; s.onload = ok; s.onerror = () => { vindo = null; no(new Error('não achei a foto de Zadar')); }; document.head.append(s); }).then(() => { FOTO[LZ.foto] = { src: ACERVO_ZADAR.foto }; (window.PROFUNDIDADE = window.PROFUNDIDADE || {})[LZ.foto] = ACERVO_ZADAR.prof; }));

  /* ---------- a luz: três céus tirados das fotos, por altura (graus) ---------- */
  const ALT = [0, 1.5, 3, 5, 8, 12, 18, 40, 90];
  const CEUS = [ // o sol encostando (foto do farol), a foto do veleiro, a noite
    [[112, 62, 80], [176, 92, 90], [190, 122, 114], [187, 134, 142], [168, 131, 160], [142, 120, 158], [112, 104, 146], [66, 70, 114], [44, 50, 92]],
    [[92, 58, 62], [158, 84, 62], [207, 120, 66], [217, 152, 97], [209, 164, 141], [180, 150, 155], [141, 123, 144], [76, 76, 114], [48, 52, 92]],
    [[34, 27, 44], [46, 33, 50], [47, 36, 58], [41, 37, 64], [34, 36, 64], [27, 32, 60], [20, 26, 52], [10, 15, 35], [6, 9, 24]]];
  const N = 256, pal = new Uint16Array(N * 4), tPal = new T.DataTexture(pal, N, 1, T.RGBAFormat, T.HalfFloatType); tPal.minFilter = tPal.magFilter = T.LinearFilter;
  const tab = CEUS.map(c => { let a = []; for (let i = 0; i < N; i++) { const e = 90 * (i / (N - 1)) ** 2; let k = 0; while (k < ALT.length - 2 && e > ALT[k + 1]) k++; const t = clamp((e - ALT[k]) / (ALT[k + 1] - ALT[k])); a.push([0, 1, 2].map(j => lerp(c[k][j], c[k + 1][j], t))); } for (let v = 0; v < 3; v++) a = a.map((q, i) => q.map((_, j) => { let s = 0; for (let d = -5; d <= 5; d++) s += a[clamp(i + d, 0, N - 1)][j]; return s / 11; })); return a; }); // alisado, pra não ficar em faixas
  const lin = v => Math.pow(v / 255, 2.2), corCeu = (e, f) => { const i = Math.round(Math.sqrt(clamp(e / 90)) * (N - 1)), a = Math.min(1, Math.floor(f)), t = clamp(f - a); return [0, 1, 2].map(j => lin(lerp(tab[a][i][j], tab[a + 1][i][j], t))); };
  const ZU = {
    tPal: { value: tPal }, tOnda: { value: null }, tRef: { value: null }, uPxR: { value: new T.Vector2(1, 1) }, uT: { value: 0 }, uMarT: { value: 0 }, uMarV: { value: 1 }, uFase: { value: 0 }, uSolE: { value: new T.Vector3(-3, .3, 1) },
    uAmbC: { value: new T.Color() }, uAmbH: { value: new T.Color() }, uAmbB: { value: new T.Color() }, uLamp: { value: 0 }, uPes: { value: Array.from({ length: 14 }, () => new T.Vector4(0, 0, 0, 0)) }, uVira: { value: 0 }, uFoc: { value: 700 },
  };
  let faseFeita = -1;
  function pinta() { // refaz a tabela de cor quando o céu anda
    const f = o.fase; ZU.uFase.value = f; ZU.uSolE.value.set(-3, lerp(.34, -1.6, clamp(f / .45)), (1 - ss(.1, 1.15, f)) * 1); ZU.uLamp.value = ss(.9, 1.7, f); if (Math.abs(f - faseFeita) < .002) return; faseFeita = f;
    const a = Math.min(1, Math.floor(f)), t = clamp(f - a), h = T.DataUtils.toHalfFloat; for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) pal[i * 4 + j] = h(lin(lerp(tab[a][i][j], tab[a + 1][i][j], t))); pal[i * 4 + 3] = 15360; } tPal.needsUpdate = true;
    ZU.uAmbC.value.setRGB(...corCeu(45, f)); ZU.uAmbH.value.setRGB(...corCeu(5, f)); ZU.uAmbB.value.setRGB(...corCeu(16, f)).multiplyScalar(.55);
  }
  const GL_CEU = `
uniform sampler2D tPal,tOnda,tRef; uniform float uT,uMarT,uMarV,uFase,uLamp,uVira,uFoc; uniform vec3 uSolE,uAmbC,uAmbH,uAmbB; uniform vec2 uPxR; uniform vec4 uPes[14];
const float G=57.29578;
vec3 ceuBase(vec3 d){ float e=max(asin(clamp(d.y,-1.,1.))*G,0.), a=atan(d.x,-d.z)*G; vec3 c=texture(tPal,vec2(sqrt(e/90.)*(255./256.)+.5/256.,.5)).rgb;
  float q=abs(a-uSolE.x); c*=mix(1.05,.80,smoothstep(10.,75.,q)); vec3 op=mix(vec3(.105,.085,.155),vec3(.006,.008,.022),clamp(uFase-.4,0.,1.)); c=mix(c,op*(1.+.9*exp(-e*.05)),smoothstep(55.,150.,q)*.75);
  c+=vec3(.95,.16,.075)*uSolE.z*exp(-pow(q/11.,2.)-pow(e/3.2,2.))*.75; return c; }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,r=b-a; float h=clamp(dot(q,r)/dot(r,r),0.,1.); return length(q-r*h)/(.35+.65*h); }
vec3 ceu(vec3 d){ vec3 c=ceuBase(d); float e=asin(clamp(d.y,-1.,1.))*G, a=atan(d.x,-d.z)*G; float dia=1.-smoothstep(.9,1.7,uFase);
  // nuvens rasgadas, poucas, e os riscos de avião da foto
  vec2 p=vec2(a*.10+3.,e*.62-a*.018); float w=rr(p*1.3+4.)*2.; float n=rr(p*vec2(1.,1.)+w*.4)*.5+rr(p*vec2(2.3,2.7)+w)*.3+rr(p*vec2(6.,5.5)+w*2.)*.2;
  float onde=rr(vec2(a*.045+9.,e*.11+2.)); onde+=.35*(exp(-dot(vec2(a+10.,(e-9.3)*2.2),vec2(a+10.,(e-9.3)*2.2))*.06)+exp(-dot(vec2(a+15.,(e-4.)*1.6),vec2(a+15.,(e-4.)*1.6))*.05)+exp(-dot(vec2(a+15.,(e-16.6)*2.),vec2(a+15.,(e-16.6)*2.))*.06)); float s=smoothstep(.50,.78,n)*smoothstep(.62,.95,onde)*smoothstep(1.2,3.,e)*smoothstep(34.,14.,e);
  s=max(s,.85*smoothstep(.13,.03,seg(vec2(a,e),vec2(-14.2,4.1),vec2(-9.2,3.45))))+.5*smoothstep(.10,.02,seg(vec2(a,e),vec2(-7.3,9.6),vec2(-9.2,10.7)));
  vec3 nc=mix(vec3(1.02,.36,.035),vec3(.86,.30,.24),smoothstep(3.,11.,e)); c=mix(c,mix(c*.8,nc,dia),s*mix(.35,.72,dia));
  // o sol, já metade dentro do mar
  vec2 q=vec2(a-uSolE.x,e-uSolE.y); float r=length(q); if(uSolE.y>-1.) c=mix(c,vec3(3.1,1.35,.42),smoothstep(.74,.68,r));
  if(uFase>1.2){ vec2 g=vec2(a*cos(e/G),e)*1.9; vec2 k=floor(g); float h=hh(k+31.); vec2 f=fract(g)-vec2(.2+.6*hh(k+7.),.2+.6*hh(k+3.)); c+=vec3(.85,.9,1.)*step(.90,h)*smoothstep(.085,.0,length(f))*(uFase-1.2)*(h-.88)*9.*smoothstep(3.,16.,e)*(.75+.25*sin(uT*2.+h*90.)); }
  // ilhas: baixas na esquerda, como na foto; terra firme atrás
  float m=.62*smoothstep(-12.2,-15.5,a)*(.62+.38*sin(a*.42+1.1)+.22*sin(a*1.1))+.30*smoothstep(-24.,-40.,a)*(1.+sin(a*.17)) +.20*smoothstep(-7.5,-13.,a) + 1.4*smoothstep(-66.,-96.,a)*(1.+.4*sin(a*.2)) + .34*smoothstep(33.,41.,a)*(1.+.5*sin(a*.33))+1.5*smoothstep(72.,96.,a)*(1.+.3*sin(a*.23)); m+=.05*rr(vec2(a*1.7,2.));
  c=mix(c,mix(ceuBase(vec3(d.x,.005,d.z))*vec3(.42,.36,.52),vec3(.010,.009,.018),smoothstep(60.,95.,abs(a))*.7),smoothstep(.03,-.03,e-m)); return c; }
vec3 lamp(vec3 p,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec3 l=vec3(-19.5+13.*float(i),3.9,8.6)-p; float d2=dot(l,l); s+=vec3(1.,.55,.24)*max(dot(n,l)*inversesqrt(d2)*.75+.25,0.)/(1.+d2*.16); } return s*uLamp*1.25; }
vec3 luzZ(vec3 k,vec3 n,vec3 p){ float f=smoothstep(-.35,1.,-n.z); vec3 a=uAmbC*(.35+.65*max(n.y,0.))*.85+mix(uAmbB*.35,uAmbH*.80,f*f)*(.45+.55*smoothstep(-.8,.5,n.y)); return k*(a+lamp(p,n)); }
`;
  const uz = e => Object.assign({}, ZU, e), matZ = c => new T.ShaderMaterial(Object.assign({ glslVersion: T.GLSL3 }, c, { uniforms: uz(c.uniforms || {}), fragmentShader: 'precision highp float; layout(location=0) out highp vec4 cor;\n' + RUIDO + GL_CEU + c.fragmentShader }));
  o.ZU = ZU;

  /* ---------- as ondas: soma de senos que emenda nas bordas ---------- */
  function texOnda() {
    const n = 256, r = rng(17), W = []; for (let i = 0; i < 74; i++) { const k = 1.6 + Math.pow(r(), 1.7) * 30, a = Math.PI / 2 + (r() - .5) * (r() < .75 ? 1.5 : 3.4), kx = Math.round(Math.cos(a) * k), kz = Math.round(Math.sin(a) * k); if (!kx && !kz) continue; const K = Math.hypot(kx, kz); W.push([kx, kz, r() * TAU, Math.pow(K, -1.42) * (.6 + r() * .8)]); }
    const H = new Float32Array(n * n), d = new Uint16Array(n * n * 4), s = new Float32Array(n * n * 2); let m = 0;
    for (const [kx, kz, f, a] of W) { const cx = [], sx = []; for (let i = 0; i < n; i++) { const q = TAU * kx * i / n + f; cx.push(Math.cos(q)); sx.push(Math.sin(q)); } for (let j = 0; j < n; j++) { const q = TAU * kz * j / n, c = Math.cos(q), z = Math.sin(q); for (let i = 0; i < n; i++) { const t = j * n + i, S = sx[i] * c + cx[i] * z, C = cx[i] * c - sx[i] * z; H[t] += S * a; s[t * 2] += C * a * kx; s[t * 2 + 1] += C * a * kz; } } }
    let rm = 0; for (let i = 0; i < n * n; i++) { m = Math.max(m, Math.abs(H[i])); rm += s[i * 2] ** 2 + s[i * 2 + 1] ** 2; } rm = Math.sqrt(rm / n / n); const h = T.DataUtils.toHalfFloat; for (let i = 0; i < n * n; i++) { d[i * 4] = h(s[i * 2] / rm); d[i * 4 + 1] = h(s[i * 2 + 1] / rm); d[i * 4 + 2] = h(H[i] / m); d[i * 4 + 3] = 15360; }
    const t = new T.DataTexture(d, n, n, T.RGBAFormat, T.HalfFloatType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
  }
  /* céu e mar num desenho só: o horizonte é o de verdade, sem borda nenhuma */
  function fazFundo() {
    const m = new T.Mesh(new T.SphereGeometry(100, 32, 24), matZ({
      side: T.BackSide, depthWrite: false, depthTest: false, vertexShader: 'out vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
      fragmentShader: `in vec3 vD;
      vec4 onda(vec2 p){ float t=uMarT; vec4 a=texture(tOnda,p/vec2(23.,17.)+vec2(.006,.021)*t), b=texture(tOnda,p.yx/vec2(7.1,8.9)*vec2(1.,-1.)+vec2(.043,-.012)*t), c=texture(tOnda,p/vec2(2.7,2.1)+vec2(-.05,.085)*t);
        return vec4(a.xy*.17+vec2(-b.y,b.x)*.13+c.xy*.10, a.z*.15+b.z*.05, 0.); }
      void main(){ vec3 d=normalize(vD); if(d.y>-.0004){ cor=vec4(ceu(d),1.); return; }
        float t=(cameraPosition.y-(${MAR.toFixed(2)}))/-d.y; vec2 p=cameraPosition.xz+d.xz*t; vec4 o=onda(p); 
#ifdef FUNDO
        for(int i=0;i<3;i++){ float q=t-o.z*uMarV/max(-d.y,.05); p=cameraPosition.xz+d.xz*q; o=onda(p); }
#endif
        vec2 s=o.xy*mix(.10,1.,uMarV); float longe=smoothstep(6.,160.,t); vec3 n=normalize(vec3(-s.x,1.,-s.y)); vec3 v=-d; if(dot(n,v)<.02) n=normalize(n+v*(.02-dot(n,v)+.02));
        vec3 r=reflect(d,n); r.y=abs(r.y)+(.06+longe*.20)*uMarV+.02; r=normalize(r); float F=.02+.98*pow(1.-max(dot(n,v),0.),5.); F=min(F,mix(.55,.36-longe*.08,uMarV)); F*=mix(1.,.80,uMarV);
        vec3 k=ceuBase(r); vec3 sd=vec3(sin(uSolE.x/G),.012,-cos(uSolE.x/G)); k+=vec3(3.2,.85,.22)*uSolE.z*pow(max(dot(normalize(r*vec3(1.,.35,1.)),sd),0.),900.);
        vec2 uv=gl_FragCoord.xy*uPxR; vec4 rf=texture(tRef,uv+vec2(n.x*.05,n.z*.16+abs(n.x)*.03)*smoothstep(400.,30.,t)); k=mix(k,rf.rgb,rf.a*.92);
        vec3 fundo=uAmbC*vec3(.10,.095,.13)+uAmbH*.012; vec3 c=mix(fundo,k*.92,F); c+=uAmbH*.030*smoothstep(.02,.16,o.z)*(1.-longe);
        // postes no calçadão, espelhados perto
        c+=vec3(1.,.5,.2)*uLamp*.020*smoothstep(26.,2.,length(p-vec2(0.,-4.)))*(.4+n.x*2.);
        c=mix(c,ceuBase(vec3(d.x,.004,d.z))*.62,smoothstep(150.,900.,t)*.55); cor=vec4(c,1.); }` })); m.frustumCulled = false; m.renderOrder = -10; if (Q.espelho) { m.material.defines = { FUNDO: 1 }; } return m;
  }

  /* ---------- pedaços ---------- */
  function junta(L) { // [geometria, cor] -> uma malha só
    const P = [], NN = [], C = [], I = []; for (const [g, c, e = 0] of L) { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); NN.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c[0], c[1], c[2], e); } if (g.index) for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(b + i); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(NN, 3)); g.setAttribute('extra', new T.Float32BufferAttribute(C, 4)); g.setIndex(I); return g;
  }
  const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new V3(sx, sy, sz));
  const caixa = (w, h, d, x, y, z, ry = 0, rz = 0) => new T.BoxGeometry(w, h, d).applyMatrix4(M4(x, y, z, 0, ry, rz));
  function pau(a, b, r0, r1 = r0, lados = 8) { const d = b.clone().sub(a), L = d.length(), g = new T.CylinderGeometry(r1, r0, L, lados); g.applyMatrix4(new T.Matrix4().compose(a.clone().addScaledVector(d, .5), new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1))); return g; }
  const VS_OBJ = `in vec4 extra; out vec3 vP,vN; out vec4 vC; void main(){ vec4 w=vec4(position,1.); vec3 n=normal;
#ifdef USE_INSTANCING
    w=instanceMatrix*w; n=mat3(instanceMatrix)*n;
#endif
    w=modelMatrix*w; vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); vC=extra; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const VAZ = `uniform float uVazio,uSome; `;
  const matObj = (u = {}, esc = '1.') => matZ({ side: T.DoubleSide, uniforms: Object.assign({ uVazio: { value: 0 }, uSome: { value: 0 } }, u), vertexShader: VS_OBJ, fragmentShader: `in vec3 vP,vN; in vec4 vC; ${VAZ} void main(){ if(uVira<.5&&vP.y<${(MAR - .02).toFixed(2)}+.05*sin(vP.x*2.+uMarT*1.4)*uMarV) discard; if(uSome>0.&&hh(floor(vP.xy*9.))<uSome) discard; vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; if(uVira>.5) n.y=-n.y; vec3 c=luzZ(vC.rgb*${esc},n,vP)+vC.rgb*vC.a; c=mix(c,vec3(1.25,1.22,1.16)*(uVira>.5?.7:1.),uVazio); cor=vec4(c,1.); }` });

  /* cabos: fitas finas que nunca somem de longe */
  function fita(L, mat) { // L: [[pontos], largura, ordem]
    const P = [], D = [], A = [], I = []; for (const [pts, larg, ord = 0] of L) { const b = P.length / 3; pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); for (const s of [-1, 1]) { P.push(p.x, p.y, p.z); D.push(q.x, q.y, q.z); A.push(s, larg, ord + (L.passo || 0) * i / pts.length); } if (i < pts.length - 1) { const k = b + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('dir', new T.Float32BufferAttribute(D, 3)); g.setAttribute('ex', new T.Float32BufferAttribute(A, 3)); g.setIndex(I); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 3; return m;
  }
  const matCabo = () => matZ({
    side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { uVazio: { value: 0 }, uSome: { value: 0 }, uProg: { value: 1 }, uLinha: { value: 0 } },
    vertexShader: `in vec3 dir,ex; uniform float uFoc,uLinha,uT; out float vA,vO; out vec3 vP; void main(){ vec3 q=position; if(uLinha>.5){ float k=floor(uT*6.)*1.7,id=float(gl_VertexID/2); q+=vec3(sin(id*.61+k),sin(id*.47+k*2.3),0.)*.045; } vec4 w=modelMatrix*vec4(q,1.); vec3 v=cameraPosition-w.xyz; float d=length(v); vec3 t=normalize(mat3(modelMatrix)*dir),s=normalize(cross(t,v/d)); float px=ex.y*uFoc/d, l=max(px,1.25); vA=px/l; vO=ex.z; w.xyz+=s*ex.x*.5*l*d/uFoc; vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `in float vA,vO; in vec3 vP; ${VAZ} uniform float uProg,uLinha; void main(){ if(vO>uProg) discard; if(uSome>0.&&hh(floor(vP.xy*9.))<uSome) discard; vec3 c=uLinha>.5?vec3(1.05,.98,.86):mix(vec3(.010,.007,.009)+uAmbH*.02,vec3(1.25,1.22,1.16),uVazio); cor=vec4(c,uLinha>.5?1.:pow(vA,.55)); }` });

  /* ---------- o veleiro: medido na foto (X e Y em pontos da imagem) ---------- */
  const X = p => (p - 775) * ESC, Y = p => (1095 - p) * ESC, P = (x, y, z = 0) => new V3(X(x), Y(y), z);
  function fazBarco() {
    const g = new T.Group(), cor = [.020, .012, .010], mad = [.030, .017, .011], pano = [.030, .024, .026], L = [], C = [], D = []; const vg = o.barcoU = { uVazio: { value: 0 }, uSome: { value: 0 } };
    // casco
    const borda = [[318, 926], [360, 930], [470, 952], [600, 978], [760, 988], [930, 984], [1080, 968], [1180, 948], [1232, 936]], sy = x => { let i = 0; while (i < borda.length - 2 && x > borda[i + 1][0]) i++; const t = (x - borda[i][0]) / (borda[i + 1][0] - borda[i][0]); return lerp(borda[i][1], borda[i + 1][1], t); }, boca = u => .10 + 2.35 * Math.pow(Math.sin(Math.PI * clamp(u * .80 + .001)), .62) * (1 - .30 * ss(.75, 1, u));
    const ns = 34, nk = 10, pos = [], nor = [], ex = [], idx = []; for (const s of [1, -1]) { const b0 = pos.length / 3; for (let i = 0; i <= ns; i++) for (let k = 0; k <= nk; k++) { const u = i / ns, v = k / nk, x = lerp(318, 1232, u) + 6 * v * (1 - u), y0 = Y(sy(x)), y = lerp(y0, -1.1, v), b = boca(u) * Math.pow(1 - Math.pow(v, 3.2), .55); pos.push(X(x), y, s * b); ex.push(...(Math.abs(v - .30) < .05 ? [.075, .060, .062] : v < .12 ? [.030, .019, .015] : cor), 0); nor.push(0, 0, s); } for (let i = 0; i < ns; i++) for (let k = 0; k < nk; k++) { const a = b0 + i * (nk + 1) + k, c = a + nk + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); } }
    const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); cg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); cg.setAttribute('extra', new T.Float32BufferAttribute(ex, 4)); cg.setIndex(idx); cg.computeVertexNormals(); g.add(new T.Mesh(cg, matObj(vg)));
    const A = (q, c = mad, e = 0) => L.push([q, c, e]); for (let i = 0; i < 12; i++) { const x = lerp(345, 1215, (i + .5) / 12); A(caixa(75 * ESC, .06, boca((x - 318) / 914) * 1.85, X(x), Y(sy(x)) - .55, 0), cor); }
    A(caixa(14 * ESC, 1.2, .3, X(1224), Y(948), 0)); A(caixa(70 * ESC, .5, 1.0, X(352), Y(920), 0)); // cadaste e castelo de proa
    // mastros, gurupés, retrancas, toldo
    A(pau(P(552, 985), P(571, 400), .20, .15)); A(pau(P(569, 420), P(594, 42), .125, .05)); A(pau(P(905, 990), P(921, 385), .20, .15)); A(pau(P(919, 405), P(936, 48), .125, .05));
    A(caixa(300 * ESC, 34 * ESC, 1.7, X(745), Y(972), -.2), cor); A(caixa(230 * ESC, 30 * ESC, 1.6, X(1050), Y(966), -.2), cor); A(caixa(40 * ESC, 60 * ESC, 1.4, X(655), Y(945), -.4), cor); // bancos e a gaiuta for (const [x, y] of [[571, 340], [570, 398], [560, 432], [922, 325], [921, 380]]) A(caixa(.42, .16, .42, X(x), Y(y), 0)); A(caixa(.2, .3, .2, X(588), Y(270), 0));
    A(pau(P(22, 826), P(388, 922), .06, .15)); A(pau(P(545, 838), P(880, 849), .07, .05)); A(pau(P(905, 850), P(1182, 839), .07, .05)); A(pau(P(536, 878, .3), P(1212, 857, .3), .05, .04));
    for (const [x0, x1, y0, y1] of [[545, 900, 864, 868], [905, 1200, 862, 857]]) { const q = new T.PlaneGeometry(1, 1, 16, 4), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) + .5; p.setXYZ(i, X(lerp(x0, x1, u)), Y(lerp(y0, y1, u)) - .30 - .34 * Math.sin(u * Math.PI) ** .6 * (1 - v) - .05 * Math.sin(u * 19) * (1 - v), lerp(1.5, -.3, v)); } q.computeVertexNormals(); A(q, pano); }
    for (const [x, y, r, c, z] of [[492, 872, 21, mad, 2.3], [630, 868, 20, mad, -2.0], [1077, 895, 23, [.13, .07, .16], 2.2], [1098, 948, 22, [.13, .07, .16], 2.25]]) { A(new T.TorusGeometry(r * ESC, .075, 8, 22).applyMatrix4(M4(X(x), Y(y), z)), c); if (r === 21) for (const a of [0, 2.5, -2.5]) A(pau(P(x, y, z), P(x + Math.sin(a) * r, y - Math.cos(a) * r, z), .03)); }
    A(pau(P(1172, 960, 1.6), P(1172, 880, 1.6), .03)); A(pau(P(1205, 940, 1.2), P(1206, 905, 1.2), .03));
    for (let i = 0; i <= 9; i++) { const x = lerp(1085, 1222, i / 9); A(pau(P(x, sy(x), 1.7 - i * .05), P(x, sy(x) - 26, 1.7 - i * .05), .02)); }
    const corpo = new T.Mesh(junta(L), matObj(vg)); g.add(corpo);
    const luzes = junta([[new T.SphereGeometry(.075, 8, 6).applyMatrix4(M4(X(998), Y(867), 1.7)), [5, .25, .3], 1], [new T.SphereGeometry(.085, 8, 6).applyMatrix4(M4(X(1203), Y(904), 1.3)), [5, 2.6, .8], 1], [new T.SphereGeometry(.07, 8, 6).applyMatrix4(M4(X(557), Y(422), .3)), [4, 2, .6], 1]]); o.luzes = new T.Mesh(luzes, matObj()); g.add(o.luzes);
    // cabos
    const c = (a, b, w = .035, cai = 0, z0 = 0, z1 = 0, n = cai ? 10 : 2) => { const q = []; for (let i = 0; i < n; i++) { const t = i / (n - 1); q.push(new V3(X(lerp(a[0], b[0], t)), Y(lerp(a[1], b[1], t) + cai * 4 * t * (1 - t)), lerp(z0, z1, t))); } C.push([q, w]); };
    c([589, 88], [58, 800], .035); c([572, 230], [40, 824], .045); c([570, 236], [78, 800], .035); c([556, 352], [200, 836], .035); c([552, 386], [182, 856], .035); c([549, 402], [342, 855], .035); c([342, 855], [350, 905], .05); c([200, 836], [182, 870], .05);
    c([598, 90], [924, 71], .035, 9); c([600, 227], [920, 215], .045, 8); c([606, 236], [904, 321], .04, 8); c([597, 95], [690, 545], .03, -4); c([690, 545], [752, 842], .03);
    for (const [x, y, L0, R0] of [[561, 432, [474, 500, 526], [603, 622, 642]], [912, 428, [826, 850, 874], [950, 970, 991]]]) for (const [B, z, x0] of [[L0, 2.1, x], [R0, -2.1, x + 24]]) { B.forEach(b => c([x0, y], [b, sy(b) + 6], .035, 0, .1 * Math.sign(z), z)); for (let i = 1; i < 17; i++) { const t = .20 + i * .043, y1 = y + (sy(B[0]) - y) * t; c([lerp(x0, B[0], t), y1], [lerp(x0, B[2], t), y1 + 2], .028, .8, z * t, z * t, 4); } }
    for (const [a, b, w] of [[[596, 392], [730, 860], .05], [[602, 392], [716, 800], .035], [[606, 390], [880, 850], .035], [[604, 372], [835, 780], .035], [[835, 780], [884, 862], .035], [[600, 352], [752, 700], .03], [[590, 440], [650, 838], .028], [[592, 470], [676, 838], .028], [[676, 560], [682, 838], .026], [[745, 640], [748, 838], .026], [[728, 610], [732, 838], .026], [[803, 740], [804, 846], .026], [[572, 450], [582, 835], .03], [[578, 450], [574, 838], .03], [[938, 366], [1066, 842], .05], [[944, 345], [1196, 850], .035], [[946, 380], [1184, 838], .035], [[942, 90], [1052, 800], .03], [[944, 82], [1120, 590], .022], [[1120, 590], [1206, 852], .022], [[948, 400], [1018, 838], .028], [[950, 420], [1000, 838], .026], [[1048, 620], [1054, 838], .026], [[1100, 690], [1118, 838], .026], [[938, 440], [938, 838], .028], [[930, 450], [926, 838], .028], [[1200, 850], [1210, 905], .03], [[1172, 880], [1110, 950], .022], [[1172, 880], [1225, 930], .022]]) c(a, b, w);
    c([24, 830], [320, 1072], .035, 6); c([30, 838], [300, 985], .03, 22); c([44, 842], [320, 940], .028, 14); for (const [x, y] of [[648, 492], [636, 506], [712, 808], [722, 832], [588, 268], [976, 478], [972, 462], [1055, 796], [582, 806], [938, 806]]) D.push([caixa(.17, .24, .17, X(x), Y(y), 0), mad]);
    // a rede debaixo do gurupés
    const R = (u, v) => { const a = [lerp(44, 372, u), lerp(836, 918, u)], b = [lerp(60, 318, u), lerp(850, 985, u) + 62 * Math.sin(u * Math.PI) ** .8 * (1 - u * .3)]; return new V3(X(lerp(a[0], b[0], v)), Y(lerp(a[1], b[1], v)), .7 * Math.sin(v * 3.1) * u); }; for (let i = 0; i <= 22; i++) for (const s of [1, -1]) { const q = []; for (let k = 0; k <= 7; k++) q.push(R(clamp(i / 22 + s * (k / 7 - .5) * .22), k / 7)); C.push([q, .026]); } C.push([Array.from({ length: 12 }, (_, i) => R(i / 11, 1)), .04]);
    A(new T.IcosahedronGeometry(.42, 0).applyMatrix4(M4(X(296), Y(968), .2)), mad); corpo.geometry = junta([...L, ...D]);
    o.cabos = fita(C, matCabo()); o.cabos.material.uniforms.uVazio = vg.uVazio; o.cabos.material.uniforms.uSome = vg.uSome; g.add(o.cabos);
    // quem está no convés: cada um onde está na foto
    const r = rng(5), quem = [[338, 858, 'bolso', 1], [400, 871, 'cabelo', -1], [438, 867, 'bolso', 1], [516, 879, 'telefone', 1.6], [578, 901, 'vestido', .3], [607, 917, 'cotovelos', 0], [630, 893, 'bolso', 2.6], [670, 889, 'cabelo', 2.2], [708, 897, 'vestido', 1.3], [731, 921, 'joelhos', 0], [750, 924, 'casal', 0], [772, 907, 'vestido', -1.2], [795, 923, 'cotovelos', 0], [814, 907, 'bolso', 1.4], [838, 897, 'telefone', -1.5], [880, 885, 'telefone', -1.3], [950, 894, 'vestido', -.6], [985, 904, 'cabelo', 2.7], [1021, 896, 'bolso', 1.2], [1041, 882, 'bolso', -1.3], [1190, 924, 'vestido', 1.5]], alt = { bolso: 1.76, cabelo: 1.70, telefone: 1.75, vestido: 1.68, joelhos: .92, cotovelos: .86, casal: .90 };
    instancia(quem.map(([x, y, t, ry]) => [t, M4(X(x), Y(y) - alt[t], (r() - .5) * 1.6, 0, ry, 0)]), matObj(vg, '.10')).forEach(m => g.add(m));
    // a versão desenhada: contorno em linha clara, que vai aparecendo
    const E = []; E.passo = .04; let k = 0; const ln = (pts, w = .10) => E.push([pts.map(q => q.isVector3 ? q : P(q[0], q[1], 2.6)), w, 0]); const curvaP = (pts, n = 26) => new T.CatmullRomCurve3(pts.map(q => P(q[0], q[1], 2.6))).getPoints(n);
    ln(curvaP(borda)); ln(curvaP([[318, 926], [321, 1010], [328, 1092]])); ln(curvaP([[328, 1092], [600, 1096], [900, 1092], [1234, 1062]])); ln(curvaP([[1232, 922], [1222, 1000], [1236, 1062]])); ln(curvaP(borda.map(([x, y]) => [x, y + 42]))); ln([[552, 985], [571, 400], [594, 42]]); ln([[905, 990], [921, 385], [936, 48]]); ln([[22, 826], [388, 922]]); ln([[545, 838], [880, 849]]); ln([[905, 850], [1182, 839]]); ln(curvaP([[545, 866], [720, 892], [900, 868]])); ln(curvaP([[905, 864], [1060, 888], [1206, 857]]));
    for (const [q, w] of C.slice(0, 12)) E.push([q, .06, 0]); for (const [x, y, t] of quem) { const ci = []; for (let i = 0; i <= 10; i++) ci.push([x + Math.sin(i * .628) * 7, y + 8 - Math.cos(i * .628) * 7]); ln(ci, .06); ln([[x - 9, y + 60], [x - 11, y + 24], [x, y + 17], [x + 11, y + 24], [x + 9, y + 60]], .06); void t; } for (const q of C.slice(12)) E.push([q[0], .035, 0]); E.forEach(e => { e[2] = k++ / E.length * .96; });
    o.linhas = fita(E, matCabo()); const lu = o.linhas.material.uniforms; lu.uLinha.value = 1; lu.uProg.value = 0; o.linhas.renderOrder = 4; g.add(o.linhas); g.userData.corpo = corpo; return g;
  }

  /* ---------- gente ---------- */
  const GEO = {};
  function geo(t, q) { const k = t + q; if (GEO[k]) return GEO[k]; const d = ACERVO_ZADAR.gente[t][q], bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer, g = new T.BufferGeometry(), p = new Int16Array(bin(d.pos)), c = new Uint8Array(bin(d.cor)), e = new Float32Array(d.n * 4), P_ = new Float32Array(p.length); for (let i = 0; i < p.length; i++) P_[i] = p[i] / 32767 * 2; for (let i = 0; i < d.n; i++) for (let j = 0; j < 3; j++) e[i * 4 + j] = Math.pow(c[i * 3 + j] / 255, 2.2); g.setAttribute('position', new T.BufferAttribute(P_, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin(d.nor)), 3, true)); g.setAttribute('extra', new T.BufferAttribute(e, 4)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin(d.tri)), 1)); return GEO[k] = g; }
  function instancia(L, mat) { const por = {}; for (const [t, m] of L) (por[t] = por[t] || []).push(m); return Object.entries(por).map(([t, ms]) => { const q = new T.InstancedMesh(geo(t, 'baixa'), mat, ms.length); ms.forEach((m, i) => q.setMatrixAt(i, m)); q.frustumCulled = false; return q; }); }
  const matGente = pesc => matZ({
    uniforms: { uVazio: { value: 0 }, uSome: { value: 0 }, uFs: { value: 0 }, uPesc: { value: pesc }, uVira2: { value: 0 }, uPulso: { value: 0 } },
    vertexShader: `in vec4 extra; uniform float uT,uFs,uVira2,uVazio; uniform vec3 uPesc; out vec3 vP,vN,vL; out vec4 vC; void main(){ vec3 p=position,n=normal; float viva=1.-uVazio; float w=smoothstep(uPesc.y-.02,uPesc.y+.07,p.y)*smoothstep(.30,.20,length(p.xz-uPesc.xz))*viva; float a=uVira2*w,c=cos(a),s=sin(a); p.xz=uPesc.xz+mat2(c,-s,s,c)*(p.xz-uPesc.xz); n.xz=mat2(c,-s,s,c)*n.xz;
      p.x+=sin(uT*.7+uFs)*.010*max(p.y,0.)*viva; p+=n*sin(uT*1.6+uFs*3.)*.0028*viva*smoothstep(.2,.5,p.y); vL=p; vec4 q=modelMatrix*vec4(p,1.); vP=q.xyz; vN=normalize(mat3(modelMatrix)*n); vC=extra; gl_Position=projectionMatrix*viewMatrix*q; }`,
    fragmentShader: `in vec3 vP,vN,vL; in vec4 vC; ${VAZ} uniform float uPulso; void main(){ if(uSome>0.&&rr(vL.xy*14.)*.7+hh(floor(vL.xy*60.))*.3<uSome) discard; vec3 n=normalize(vN),v=normalize(cameraPosition-vP); vec3 k=vC.rgb; vec3 c=luzZ(k*.62,n,vP); float ro=pow(1.-max(dot(n,v),0.),3.); c+=ceuBase(normalize(reflect(-v,n)+vec3(0.,.12,0.)))*ro*.30*smoothstep(-.25,.9,-n.z); 
      vec3 b=vec3(1.30,1.27,1.20)*(1.-.10*step(.82,ro))-uPulso*.25; c=mix(c,b,uVazio); cor=vec4(c,1.); }` });
  // onde cada um está: [pose, x, z, giro, escala]; sentado, z é a beira do degrau
  const LUGAR = [['casal', -3.3, -.80, .12, 1], ['bolso', -5.6, -.35, -.18, 1.02], ['joelhos', -8.6, -.45, .30, 1], ['vestido', -11.6, -1.65, .25, 1], ['apoiado', 3.0, -.62, -.10, 1], ['telefone', 5.4, -1.62, -.22, 1], ['cabelo', 7.3, -.25, -.30, 1], ['cotovelos', 10.2, -.80, -.24, 1], ['mao', 13.6, -.30, -.35, 1]];
  const OSSO = [[2, 9], [2, 3, 4, 5], [2, 6, 7, 8], [9, 10, 11], [9, 12, 13]];
  class Pessoa {
    constructor([t, x, z, giro, esc], i) {
      this.i = i; this.t = t; this.p = new V3(x, cais(x, z), z); const g = this.g = new T.Group(); g.position.copy(this.p); g.rotation.y = Math.PI + giro; g.scale.setScalar(esc); this.anc = ACERVO_ZADAR.gente[t].anc.map(a => new V3(...a)); const pesc = this.anc[2].clone(); if (t === 'casal') pesc.x = 99; if (t === 'mao') pesc.copy(this.anc[2]);
      this.m = new T.Mesh(geo(t, 'alta'), matGente(pesc)); this.u = this.m.material.uniforms; this.u.uFs.value = i * 2.3; g.add(this.m); this.e = 'vivo'; this.feitas = new Set(); this.prog = 0; this.sorte = (i * .377) % 1; this.vira = 0; this.b = { p: this.p, ossos: [g], l: LZ }; this.senta = /casal|joelhos|apoiado|cotovelos/.test(t); this.meio = this.senta ? .35 : .95; g.updateMatrixWorld(true);
      const an = this.anel = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), matZ({ transparent: true, depthWrite: false, uniforms: { uR: { value: 0 } }, vertexShader: 'out vec2 vU; out vec3 vP; void main(){ vU=uv*2.-1.; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'in vec2 vU; in vec3 vP; uniform float uR; void main(){ float l=length(vU)*3., q=l+.16*(rr(vP.xz*3.+uT*.3)-.5); float a=smoothstep(uR,uR-.05,q); float y=vP.z>=-1.?0.:vP.z>=-2.2?-.35:vP.z>=-3.4?-.7:-1.05; if(a<=0.||y<vP.y-.1) discard; cor=vec4(vec3(1.2,1.17,1.1),a*(.30+.55*smoothstep(uR-.16,uR-.02,q))); }' })); an.scale.setScalar(3); an.position.copy(this.p); an.position.y += .012; an.visible = false; an.renderOrder = 2;
    }
    dist() { return Math.hypot(J.p.x - this.p.x, J.p.z - this.p.z); }
    raio() { return this.e !== 'vazio' ? 0 : .95 + 1.25 * Math.pow(.5 + .5 * Math.sin(U.uT.value * .95 + this.sorte * 9), 2) * (1 - this.prog * .6); }
    poeRiscos() { if (!this.riscos) { this.riscos = new Riscos(this.b, 900); this.riscos.fundo.material.uniforms.uK.value.multiplyScalar(2.2); this.riscos.por(o.cena); } this.riscos.porCima(this.e === 'vazio'); }
    esvazia() { this.e = 'vazio'; this.u.uVazio.value = 1; this.anel.visible = true; this.feitas.clear(); this.prog = 0; }
    telaAnc() { const v = new V3(); return this.anc.map((a, i) => { v.copy(a).applyMatrix4(this.g.matrixWorld); const w = v.clone(); v.project(cam); return { i, w, k: 0, x: (v.x * .5 + .5) * innerWidth, y: (-v.y * .5 + .5) * innerHeight, z: v.z }; }); }
    risca(x, y, novo) {
      if (this.e !== 'vazio') return false; this.poeRiscos(); const A = this.an || (this.an = this.telaAnc()); let m = null, md = 1e9; for (const a of A) { if (a.z > 1) continue; const d = Math.hypot(a.x - x, a.y - y); if (d < md) { md = d; m = a; } } if (!m) return false; const R_ = this.riscos;
      const esc = innerHeight / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(m.w)), R = Math.max(TOUCH ? 28 : 19, esc * .11); if (md > Math.max(46, esc * .34)) { this.solto = true; return false; }
      if (novo || this.solto || !R_.t.length) { R_.novo(.8); this.solto = false; } const dir = new V3(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1, .5).unproject(cam).sub(cam.position).normalize(), f = new V3(); cam.getWorldDirection(f); const w = cam.position.clone().addScaledVector(dir, m.w.clone().sub(cam.position).dot(f) / dir.dot(f)); w.applyMatrix4(this.g.matrixWorld.clone().invert()); const ul = R_.t[R_.t.length - 1].p, un = ul.length; if (!(un && Math.hypot(ul[un - 3] - w.x, ul[un - 2] - w.y, ul[un - 1] - w.z) < .022) && R_.total() < 620) R_.ponto(0, +w.x.toFixed(3), +w.y.toFixed(3), +w.z.toFixed(3));
      for (const a of A) if (Math.hypot(a.x - x, a.y - y) < R && !this.feitas.has(a.i)) { this.feitas.add(a.i); som.clique(); } this.prog = this.feitas.size / A.length; if (this.prog >= .78) this.fecha(); return true;
    }
    guia() { const L = []; for (let b = 0; b < this.anc.length; b += 14) { const a = this.anc.slice(b, b + 14), r = Math.max(.07, a[0].y - a[1].y - .01); L.push(Array.from({ length: 13 }, (_, i) => new V3(a[1].x + Math.sin(i * .5236) * r * .82, a[1].y + Math.cos(i * .5236) * r, a[1].z))); for (const l of OSSO) L.push(l.flatMap((q, i) => i < l.length - 1 ? [0, .33, .66].map(t => a[q].clone().lerp(a[l[i + 1]], t)) : [a[q]])); } for (const l of L) { this.riscos.novo(.55); for (const p of l) this.riscos.ponto(0, p.x, p.y, p.z); } }
    fecha() { this.e = 'fecha'; this.t0 = U.uT.value; som.fecha(); som.lapis(0); const meus = this.riscos.t; this.riscos.alisa(meus); this.riscos.t = []; this.guia(); this.riscos.t.push(...meus); S.za[this.i] = meus.map(s => ({ w: s.w, p: s.p.slice() })); salvar(); if (o.gente.every(q => q.e !== 'vazio')) o.devolve(); }
    desenhada(t) { this.e = 'desenho'; this.poeRiscos(); this.riscos.t = []; this.guia(); this.riscos.t.push(...t.map(s => ({ w: s.w, p: s.p.slice() }))); this.m.visible = false; this.anel.visible = false; }
    passo(dt) {
      if (this.e === 'vivo') { const alvo = Math.sin(U.uT.value * (.21 + this.sorte * .1) + this.i * 2.1) > .35 ? (this.i % 2 ? 1 : -1) * (.5 + this.sorte * .4) : Math.sin(U.uT.value * .3 + this.i) * .15; this.vira = lerp(this.vira, alvo, dampK(1.8, dt)); this.u.uVira2.value = this.vira; }
      if (this.e === 'fecha') { const k = clamp((U.uT.value - this.t0) / 1.6); this.u.uSome.value = k * 1.05; if (k >= 1) { this.m.visible = false; this.anel.visible = false; this.e = 'desenho'; this.riscos.porCima(false); } }
      if (this.e === 'vazio') { const r = this.raio(); this.anel.material.uniforms.uR.value = r; if (this.dist() < r && !J.caido && modo === 'mundo' && o.acordou && !(J.imune > 0)) { J.tinta = Math.max(0, J.tinta - dt * .55); J.noVazio = U.uT.value; if (J.tinta < .03) apagado(); } }
      if (this.riscos && this.e !== 'vivo') this.riscos.atualiza();
    }
  }

  /* ---------- o cais, a cidade, as árvores ---------- */
  function fazCais() {
    const L = [], pedra = [.42, .39, .35], W = 130; const degrau = (z0, z1, y) => { L.push([new T.PlaneGeometry(W, z1 - z0).rotateX(-Math.PI / 2).translate(0, y, (z0 + z1) / 2), pedra]); }; degrau(-1, 14, 0); degrau(-2.2, -1, -.35); degrau(-3.4, -2.2, -.7); degrau(-4.6, -3.4, -1.05); for (const [z, y0, y1] of [[-1, -.35, 0], [-2.2, -.7, -.35], [-3.4, -1.05, -.7], [-4.6, MAR, -1.05]]) L.push([new T.PlaneGeometry(W, y1 - y0).rotateY(Math.PI).translate(0, (y0 + y1) / 2, z), pedra]);
    const m = new T.Mesh(junta(L), matZ({
      side: T.DoubleSide, vertexShader: VS_OBJ, fragmentShader: `in vec3 vP,vN; in vec4 vC; void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; if(uVira>.5) n.y=-n.y; float alto=step(.5,n.y); vec2 q=alto>.5?vP.xz:vec2(vP.x,vP.y); vec2 t=alto>.5?vec2(1.62,.80):vec2(1.62,9.); vec2 c=q/t; c.x+=mod(floor(c.y),2.)*.5; vec2 id=floor(c),f=fract(c); vec2 e=min(f,1.-f)*t; float junta=smoothstep(.004,.016,min(e.x,alto>.5?e.y:1.)); float h=hh(id*1.7+3.); float a=rr(q*1.3+h*9.),b=rr(q*13.),g=rr(q*70.);
        vec3 k=vC.rgb*(.72+.30*h)*(.82+.24*a+.16*b)*(.9+.2*g); k*=mix(.32,1.,junta); float quina=alto>.5?smoothstep(.10,.0,min(min(abs(vP.z+1.),abs(vP.z+2.2)),abs(vP.z+3.4))):0.; k*=1.+quina*.5;
        // as bocas do órgão do mar, na testa do primeiro degrau
        if(alto<.5&&vP.y>-.35&&vP.z>-1.1){ vec2 o=vec2(mod(vP.x+.65,1.3)-.65,vP.y+.17); if(abs(o.x)<.15&&abs(o.y)<.035) k*=.05; }
        float agua=${MAR.toFixed(2)}+.16+.09*sin(uMarT*.9+vP.x*.35)*uMarV+.05*rr(vP.xz*2.+uMarT*.2); float molha=smoothstep(agua+.10,agua-.02,vP.y+(alto>.5?.04*b:0.)); molha=max(molha,smoothstep(-2.9,-4.2,vP.z+a*.8)*.7); k*=mix(1.,.42,molha);
        float ao=1.; for(int i=0;i<14;i++){ vec3 d=vP-vec3(uPes[i].x,uPes[i].z,uPes[i].y); ao*=1.-.72*uPes[i].w*exp(-dot(d,d)*7.); } if(alto>.5) ao*=.55+.45*smoothstep(0.,.35,vP.z<-1.?(vP.z<-2.2?(vP.z<-3.4?-3.4-vP.z:-2.2-vP.z):-1.-vP.z):1.);
        n=normalize(n+vec3(a-.5,0.,b-.5)*.05*alto+vec3(rr(q*4.)-.5,0.,rr(q*4.+9.)-.5)*.05); vec3 v=normalize(cameraPosition-vP); vec3 col=luzZ(k,n,vP)*ao; float F=.035+.55*pow(1.-max(dot(n,v),0.),4.); vec3 r=reflect(-v,n); r.y=abs(r.y)+.03; float liso=mix(.30+.45*smoothstep(.35,.8,a)*junta,1.,molha); col+=ceuBase(normalize(r))*F*liso*alto*ao; cor=vec4(col,1.); }` }));
    m.frustumCulled = false; return m;
  }
  function fazResto(cena) {
    const L = [], r = rng(8), pedra = [.34, .32, .29], ferro = [.012, .012, .014]; const A = (g, c, e) => L.push([g, c, e]);
    for (const x of [-15, -7.2, 8.8, 16.5]) { A(new T.CylinderGeometry(.13, .19, .46, 14).translate(x, .23, .05), pedra); A(new T.SphereGeometry(.155, 14, 8).scale(1, .55, 1).translate(x, .47, .05), pedra); }
    A(caixa(130, .85, .5, 0, .42, 14.2), pedra); for (const x of [-12.5, 9.5]) { A(caixa(2.2, .10, .55, x, .46, 5.2), [.10, .06, .035]); for (const s of [-.8, .8]) A(caixa(.14, .44, .5, x + s, .22, 5.2), pedra); }
    const luzes = []; for (let i = 0; i < 4; i++) { const x = -19.5 + 13 * i; A(pau(new V3(x, 0, 8.6), new V3(x, 3.7, 8.6), .06, .035), ferro); A(new T.CylinderGeometry(.14, .17, .25, 10).translate(x, .12, 8.6), ferro); A(new T.CylinderGeometry(.02, .19, .12, 10).translate(x, 4.13, 8.6), ferro); luzes.push([new T.SphereGeometry(.13, 12, 8).translate(x, 3.93, 8.6), [1, .62, .30], 1]); }
    // molhe e farolete, à direita
    const F = new T.Vector2(21.5, -41), dx = .985, dz = .17, mp = []; A(caixa(70, 1.1, 4.2, F.x + dx * 33, MAR + .38, F.y + dz * 33, -Math.atan2(dz, dx)), [.11, .10, .10]); const fx = F.x + dx * 1.4, fz = F.y + dz * 1.4, fy = MAR + .9, br = [.55, .52, .50];
    A(new T.CylinderGeometry(1.25, 1.35, .5, 20).translate(fx, fy + .25, fz), br); A(new T.CylinderGeometry(.98, 1.08, 3.5, 20).translate(fx, fy + 2.2, fz), br); A(new T.CylinderGeometry(1.22, 1.05, .22, 20).translate(fx, fy + 4.0, fz), br); A(new T.CylinderGeometry(.92, .92, .45, 20).translate(fx, fy + 4.3, fz), br); A(new T.SphereGeometry(.98, 20, 10, 0, TAU, 0, Math.PI / 2).translate(fx, fy + 4.5, fz), br); A(new T.CylinderGeometry(.05, .09, .7, 8).translate(fx, fy + 5.7, fz), ferro); luzes.push([new T.SphereGeometry(.17, 10, 8).translate(fx, fy + 6.1, fz), [.25, 1.6, .7], 1]);
    const tipos = ['bolso', 'vestido', 'cabelo', 'telefone', 'mao', 'bolso', 'apoiado']; for (let i = 0; i < 74; i++) { const s = 4.4 + Math.pow(r(), 1.1) * 52, q = (r() - .5) * 3.2; mp.push([tipos[Math.floor(r() * 7)], M4(F.x + dx * s - dz * q, MAR + .93, F.y + dz * s + dx * q, 0, r() * TAU, 0, .92 + r() * .16)]); }
    o.fora.add(...instancia(mp, matObj(o.moleU = { uVazio: { value: 0 }, uSome: { value: 0 } }, '.45')));
    // barquinhos no horizonte: o da foto e mais dois
    for (const [x, z, e, ry] of [[32.8, -196, 1, 0], [-104, -160, .8, .4], [72, -190, 1.2, 2.9]]) { const m = M4(x, MAR, z, 0, ry, 0, e); for (const g of [caixa(4.4, .9, 1.5, 0, .35, 0), caixa(1.9, .75, 1.3, .4, 1.1, 0), caixa(1.3, .18, 1.3, .3, 1.65, 0), caixa(.05, 1.1, .05, -.6, 1.7, 0), caixa(.5, .3, .1, -2.3, .85, 0, 0, .6)]) A(g.applyMatrix4(m), [.03, .02, .025]); }
    const fixo = new T.Mesh(junta(L), matObj()); fixo.frustumCulled = false; o.fora.add(fixo); const lz = new T.Mesh(junta(luzes), matZ({ vertexShader: VS_OBJ, fragmentShader: 'in vec4 vC; in vec3 vP,vN; void main(){ cor=vec4(vC.rgb*mix(.10,2.6,uLamp),1.); }' })); lz.frustumCulled = false; o.fora.add(lz);
    // a cidade, atrás
    const H = [], casa = (x, z, w, h, d, c) => { H.push([caixa(w, h, d, x, h / 2, z), c]); const t = new T.CylinderGeometry(.001, d * .78, h * .16 + 1.1, 4, 1).rotateY(Math.PI / 4).scale(w / d * .92, 1, .92); H.push([t.translate(x, h + (h * .16 + 1.1) / 2, z), [.16, .06, .04], -1]); }; let x = -78; while (x < 78) { const w = 7 + r() * 8; casa(x + w / 2, 27 + r() * 5, w * .97, 6.5 + r() * 6.5, 9, [[.30, .24, .18], [.32, .28, .24], [.26, .19, .15], [.33, .30, .22]][Math.floor(r() * 4)]); x += w; } H.push([caixa(5.4, 27, 5.4, -16, 13.5, 48), [.34, .30, .26]], [caixa(6, .5, 6, -16, 20, 48), [.3, .27, .23], -1], [new T.CylinderGeometry(.01, 3.9, 8, 4).rotateY(Math.PI / 4).translate(-16, 31, 48), [.12, .08, .07], -1], [new T.CylinderGeometry(7, 7, 13, 24).translate(9, 6.5, 47), [.30, .27, .23]], [new T.CylinderGeometry(.3, 7.4, 2.6, 24).translate(9, 14.3, 47), [.16, .06, .04], -1]);
    const cid = new T.Mesh(junta(H), matZ({ side: T.DoubleSide, vertexShader: VS_OBJ, fragmentShader: `in vec3 vP,vN; in vec4 vC; void main(){ vec3 n=normalize(vN); vec3 k=vC.rgb; float a=rr(vP.xy*.7+vP.zz)*.5+rr(vP.xy*5.+vP.zz)*.5; k*=.75+.45*a; vec3 e=vec3(0.); if(vC.a>-.5&&abs(n.y)<.4){ float u=abs(n.z)>.5?vP.x:vP.z; vec2 g=vec2(u/2.1,(vP.y-.6)/2.9),i=floor(g),f=fract(g); float w=step(.30,f.x)*step(f.x,.68)*step(.24,f.y)*step(f.y,.76); float h=hh(i+floor(vP.z*.1)); float ven=step(.24,f.x)*step(f.x,.74)*step(.20,f.y)*step(f.y,.80); k=mix(k,vec3(.05,.07,.06),(ven-w)*.8); k=mix(k,vec3(.010,.012,.016),w); e=vec3(1.,.52,.20)*w*step(.62,h)*(.35+h*.6)*smoothstep(.3,1.5,uFase+h*.4)*1.1; } vec3 c=luzZ(k*.9,n,vP); cor=vec4(mix(c+e,uAmbB,.10),1.); }` })); cid.frustumCulled = false; cena.add(cid);
    oliveiras(cena, r);
  }
  function oliveiras(cena, r) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); g.translate(128, 505); const folha = (x, y, a, L, w, k) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = k; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -L * .3, w * .9, -L * .75, 0, -L); g.bezierCurveTo(-w * .9, -L * .75, -w, -L * .3, 0, 0); g.fill(); g.restore(); };
    g.strokeStyle = '#5b5346'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(20, -250, -6, -440); g.stroke(); for (let i = 0; i < 9; i++) { const t = .06 + i / 9 * .90, x = 20 * 2 * t * (1 - t) * 1.1 - 6 * t * t, y = -440 * t; for (const s of [-1, 1]) if (r() < .82) folha(x, y + (r() - .5) * 26, s * (.35 + r() * .75), 96 + r() * 60 - t * 24, 11 + r() * 5, ['#7d8a6e', '#8f9a80', '#68765c', '#9aa38c'][Math.floor(r() * 4)]); } folha(-6, -440, -.05, 60, 9, '#8f9a80');
    const tx = tex(c, { mip: true }), a = [], b = [], tr = [], Tn = []; const ram = (p, d, t) => { a.push(p.x, p.y, p.z, t); b.push(d.x, d.y, d.z, r()); };
    for (const [x, z, h, R, pend] of [[-4.6, 6.6, 3.5, 2.5, 1], [6.2, 6.0, 3.8, 2.7, 1], [-15.5, 7.4, 3.6, 2.5, .6], [17.2, 7.2, 3.5, 2.4, .6], [-27, 7, 3.8, 2.6, .4], [29, 7, 3.6, 2.6, .4]]) {
      const topo = new V3(x + (r() - .5) * .8, h * .52, z + (r() - .5) * .6), pe = new V3(x, -.05, z), mk = (p, q, r0, r1, tt = .3) => { const cr = new T.CatmullRomCurve3([p, p.clone().lerp(q, .4).add(new V3((r() - .5) * tt, 0, (r() - .5) * tt)), p.clone().lerp(q, .75).add(new V3((r() - .5) * tt, 0, (r() - .5) * tt)), q]).getPoints(8); for (let i = 0; i < 8; i++) Tn.push([pau(cr[i], cr[i + 1], lerp(r0, r1, i / 8), lerp(r0, r1, (i + 1) / 8), 9), [.045, .038, .034]]); return cr; }; mk(pe, topo, .24, .15, .35);
      for (let i = 0; i < 9; i++) { const an = i / 9 * TAU + r() * .5, q = new V3(x + Math.cos(an) * R * (.55 + r() * .4), h * (.78 + r() * .42), z + Math.sin(an) * R * (.55 + r() * .4)), cr = mk(topo, q, .075, .022, .5); for (let k = 0; k < 44; k++) { const p = cr[3 + Math.floor(r() * 6)].clone().add(new V3((r() - .5) * 1.5, (r() - .5) * 1.1, (r() - .5) * 1.5)); ram(p, new V3(p.x - x, .4 + (r() - .5) * 1.8, p.z - z).normalize(), .42 + r() * .34); } 
        if (r() < pend) { let p = q.clone(), d = new V3(Math.cos(an) * .5, -.35, Math.sin(an) * .5); const n = 4 + Math.floor(r() * 4), de = p.clone(); for (let k = 0; k < n; k++) { p = p.clone().addScaledVector(d, .24); d.y -= .16; d.normalize(); for (let s = 0; s < 3; s++) ram(p, d.clone().add(new V3((r() - .5) * 1.3, (r() - .5) * .5, (r() - .5) * 1.3)).normalize(), .36 + r() * .22); } Tn.push([pau(de, p, .014, .006, 5), [.03, .026, .022]]); } }
      tr.push([x, z]); }
    o.troncos = tr.map(([x, z]) => ({ x, z, r: .30 })); const tm = new T.Mesh(junta(Tn), matObj()); tm.frustumCulled = false; cena.add(tm); const fg = new T.InstancedBufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.5, .5, .06, .5, .5, .06, -.5, 1, -.05, .5, 1, -.05], 3)); fg.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]); fg.setAttribute('ia', new T.InstancedBufferAttribute(new Float32Array(a), 4)); fg.setAttribute('ib', new T.InstancedBufferAttribute(new Float32Array(b), 4)); fg.instanceCount = a.length / 4;
    const fo = new T.Mesh(fg, matZ({ side: T.DoubleSide, uniforms: { tF: { value: tx } }, vertexShader: `in vec4 ia,ib; uniform float uT,uMarV; out vec3 vP,vN; out vec2 vU; out float vR; void main(){ vec3 d=normalize(ib.xyz+vec3(.001,.002,.001)); float an=ib.w*61.; vec3 q=normalize(cross(d,abs(d.y)>.9?vec3(1,0,0):vec3(0,1,0))),s=q*cos(an)+cross(d,q)*sin(an),n=cross(s,d); vec3 p=ia.xyz+s*position.x*ia.w*.52+d*position.y*ia.w+n*position.z*ia.w; float v=(sin(uT*1.1+ia.x*1.7+ia.z)*.6+sin(uT*2.7+ib.w*20.)*.4)*.045*mix(.12,1.,uMarV); p+=vec3(v,v*.3,-v*.6)*(position.y+.4); vP=p; vN=n; vU=vec2(position.x+.5,position.y); vR=ib.w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `in vec3 vP,vN; in vec2 vU; in float vR; uniform sampler2D tF; void main(){ vec4 t=texture(tF,vU); if(t.a<.38) discard; vec3 n=normalize(vN); if(n.z>0.) n=-n; vec3 v=normalize(cameraPosition-vP); cor=vec4(luzZ(t.rgb*(.09+.14*vR),normalize(n+vec3(0.,.4,0.)),vP)+uAmbH*t.rgb*.05*max(v.z,0.),1.); }` })); fo.frustumCulled = false; cena.add(fo);
  }

  /* ---------- montar ---------- */
  const portaG = new T.Group(); o.porta = { g: portaG, p: new V3(.55, 0, 9.4), rot: 0, on: true, k: 1 }; let RR = null, montando = null;
  o.monta = () => montando || (montando = (async () => {
    await o.carrega(); const c = o.cena; o.fora = new T.Group(); ZU.tOnda.value = texOnda(); c.add(fazFundo(), fazCais(), o.fora); o.barco = fazBarco(); o.barcoG = new T.Group(); o.barcoG.add(o.barco); o.fora.add(o.barcoG); fazResto(c); o.gente = LUGAR.map((l, i) => new Pessoa(l, i)); for (const p of o.gente) c.add(p.g, p.anel);
    portaG.add(portaBranca()); portaG.position.copy(o.porta.p); c.add(portaG);
    LZ.asp = 1.5; fazTripe(LZ); c.add(LZ.gt); RR = new T.WebGLRenderTarget(512, 288, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); ZU.tRef.value = RR.texture;
    if (S.fotos.includes('za')) { o.viraNoite(true); if (S.devolvidos.za) { o.desenhado = true; o.prog = 1; o.marV = 1; } for (const p of o.gente) if (S.za[p.i]) p.desenhada(S.za[p.i]); } o.poeProg(); pinta(); o.pronta = true;
  })().catch(e => { montando = null; throw e; }));
  const ANTES = {}; o.luzLa = la => { // o tripé, os riscos e o boneco usam a luz da mata: aqui ela vira outra
    if (la) { if (!ANTES.m) { ANTES.m = U.tManchas.value; const d = new Uint8Array([0, 0, 0, 255]), t = new T.DataTexture(d, 1, 1); t.needsUpdate = true; ANTES.preto = t; } U.tManchas.value = ANTES.preto; U.uNebl.value = 0; U.uCeuC.value.copy(ZU.uAmbC.value); U.uChaoC.value.copy(ZU.uAmbH.value).multiplyScalar(.10); }
    else { if (ANTES.m) U.tManchas.value = ANTES.m; U.uNebl.value = .026; U.uCeuC.value.setRGB(.088, .142, .126); U.uChaoC.value.setRGB(.020, .034, .024); }
  };
  o.viraNoite = ja => { o.fase = o.alvo = 2; o.marV = ja ? 0 : o.marV; o.barcoX = 0; o.barcoU.uVazio.value = 1; o.moleU.uVazio.value = 1; o.luzes.visible = false; for (const p of o.gente) if (p.e === 'vivo') p.esvazia(); pinta(); };
  o.poeProg = () => { const u = o.linhas.material.uniforms; u.uProg.value = o.prog; o.linhas.visible = o.prog > 0; };
  o.devolve = () => { S.devolvidos.za = 1; salvar(); o.desenhado = true; som.porta(); museuPinta(); J.tinta = 1; };

  /* ---------- o veleiro passa, e volta ---------- */
  o.naFoto = () => Math.abs(o.barcoX) < 3.6; o.falta = () => 'espera'; o.avisos = { espera: 'Ainda não. Espere o veleiro chegar no lado esquerdo do quadro.' };
  o.aoClicar = () => { o.barcoX = 0; }; o.entra = () => { }; o.chaoCam = (x, z) => Math.max(cais(x, z), -.7); o.luzBoneco = () => lerp(.80, .55, o.fase / 2);
  o.limita = () => { J.p.x = clamp(J.p.x, -20.5, 20.5); J.p.z = clamp(J.p.z, -4.35, 12.6); for (const t of [...o.troncos, ...o.gente.map(p => ({ x: p.p.x, z: p.p.z, r: p.e === 'vazio' ? .12 : p.t === 'casal' || p.t === 'mao' ? .5 : .28 })), { x: LZ.tripe.x, z: LZ.tripe.z, r: .12 }]) { const a = J.p.x - t.x, b = J.p.z - t.z, q = Math.hypot(a, b), r = t.r + .18; if (q < r && q > 0) { J.p.x = t.x + a / q * r; J.p.z = t.z + b / q * r; } } };
  o.usar = () => !S.fotos.includes('za') && Math.hypot(J.p.x - LZ.tripe.x, J.p.z - LZ.tripe.z) < 1.7 ? { p: new V3(LZ.tripe.x, cais(LZ.tripe.x, LZ.tripe.z) + 1.78, LZ.tripe.z), f: () => abreVisor(LZ) } : null;
  o.dicaPorta = 'Dá pra ouvir o mar. Tem uma porta nova na parede.';
  o.dicas = (dt, diz, conta_) => { const v = S.visto; if (!S.fotos.includes('za')) { if (!v.barco && conta_() > 30) diz('barco', 'O veleiro sempre volta. A câmera está no tripé, na beira.', 7); } else if (o.acordou && !S.devolvidos.za && !v.vazio) { const r = o.caca(); if (r && !r.prog && conta_() > 6) diz('vazio', TOUCH ? 'Desenhe com o dedo por cima do vazio. Não pise nele.' : 'Segure o clique e desenhe por cima do vazio. Não pise nele.', 8); } };
  o.passo = dt => {
    const viva = !S.fotos.includes('za'), t = U.uT.value; ZU.uT.value = t; if (viva) { o.alvo = visor.on ? 1 : Math.min(.55, o.alvo + dt / 260); if (visor.on) o.fase = Math.min(1, o.fase + dt / 7); else if (o.fase < o.alvo) o.fase = Math.min(o.alvo, o.fase + dt / 60); }
    o.marV = lerp(o.marV, viva || o.desenhado ? 1 : 0, dampK(viva ? 4 : .5, dt)); ZU.uMarV.value = o.marV; ZU.uMarT.value += dt * o.marV; pinta(); U.uCeuC.value.copy(ZU.uAmbC.value);
    if (viva && !visor.bateu) { if (visor.on && visor.k >= 1 && o.barcoX > 52) o.barcoX = 52; const d = Math.abs(o.barcoX), v = lerp(1.05, 3.5, ss(3, 13, d)); o.barcoX -= v * dt; if (o.barcoX < (visor.on ? -36 : -78)) o.barcoX = visor.on ? 52 : 78; }
    portaG.visible = !(cam.position.z > o.porta.p.z - .3 && J.p.z < o.porta.p.z && Math.abs(cam.position.x - o.porta.p.x) < 1.6); // a câmera acabou de passar por ela
    const m = ZU.uMarT.value; o.barcoG.position.set(-7.48 + o.barcoX, MAR + Math.sin(m * .7) * .05 * o.marV, LZ.z - 82); o.barco.rotation.set(Math.sin(m * .55) * .012, 0, Math.sin(m * .42 + 1) * .008);
    if (!viva) { const n = o.gente.filter(p => p.e !== 'vazio' && p.e !== 'vivo').length / o.gente.length; o.prog = lerp(o.prog, n, dampK(1.1, dt)); if (n === 1 && o.prog > .995) o.prog = 1; const u = o.barcoU; if (o.desenhado) { u.uSome.value = o.moleU.uSome.value = clamp(u.uSome.value + dt / 3, 0, 1.05); o.fase = lerp(o.fase, 1.72, dampK(.4, dt)); } o.poeProg(); }
    for (const p of o.gente) p.passo(dt); const J_ = ZU.uPes.value; J_.forEach(p => { p.w = 0; }); let n = 0; J_[n++].set(J.p.x, J.p.z, J.y, boneco.raiz.visible ? .9 : 0); J_[n++].set(LZ.tripe.x, LZ.tripe.z, 0, .5); for (const p of o.gente) if (p.e !== 'desenho') J_[n++].set(p.p.x, p.p.z, p.p.y, 1); for (const q of o.troncos.slice(0, 3)) if (n < 14) J_[n++].set(q.x, q.z, 0, 1);
    if (!(J.noVazio > t - .1) && modo === 'mundo') J.tinta = Math.min(1, J.tinta + dt * .12);
  };
  let perto = null; o.caca = () => { if (!o.acordou || S.devolvidos.za) return null; if (perto && (perto.e !== 'vazio' || perto.dist() > 7)) perto = null; let md = perto ? Math.min(perto.dist() - 1.4, 6) : 6; for (const p of o.gente) if (p !== perto && p.e === 'vazio') { const d = p.dist(); if (d < md) { md = d; perto = p; } } return perto; };

  o.mira = (x, y) => { // o lápis escolhe: começa um risco em cima de alguém e é esse que vale
    let m = null, md = 70; for (const p of o.gente) if (p.e === 'vazio' && p.dist() < 7) for (const a of p.telaAnc()) if (a.z < 1) { const d = Math.hypot(a.x - x, a.y - y); if (d < md) { md = d; m = p; } } if (m) perto = m; return m; };

  /* ---------- o reflexo do que está no mar ---------- */
  o.prepara = c => { const w = Q.espelho ? Math.round(dim.w * .5) : 384, h = Math.max(2, Math.round(w * dim.h / dim.w)); if (RR.width !== w || RR.height !== h) RR.setSize(w, h); ZU.uPxR.value.set(1 / dim.w, 1 / dim.h); ZU.uFoc.value = dim.h / (2 * Math.tan(c.fov * Math.PI / 360)); const esc = [], F = o.fora; for (const q of o.cena.children) if (q !== F && q.visible) { q.visible = false; esc.push(q); } F.scale.y = -1; F.position.y = 2 * MAR; ZU.uVira.value = 1; const tr = ZU.tRef.value; ZU.tRef.value = null; renderer.setRenderTarget(RR); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(o.cena, c); ZU.tRef.value = tr; F.scale.y = 1; F.position.y = 0; ZU.uVira.value = 0; esc.forEach(q => { q.visible = true; }); };

  /* ---------- som: ondas, órgão do mar, conversa ---------- */
  let sm = null; const FREQ = { a: [98, 146.8, 196, 246.9, 293.7, 329.6], b: [130.8, 196, 261.6, 329.6, 392, 440] };
  function ligaSom() { const X_ = som.ctx; if (!X_) return null; if (sm) return sm; const g = v => { const q = X_.createGain(); q.gain.value = v; return q; }; sm = { mar: g(0), org: g(0), voz: g(0), pan: X_.createStereoPanner ? X_.createStereoPanner() : g(1), prox: 0, vozes: [], ac: 0 };
    for (const [fr, tp, vl, lf, q] of [[380, 'lowpass', .55, .085, .5], [1500, 'bandpass', .16, .13, .6]]) { const s = X_.createBufferSource(), f = X_.createBiquadFilter(), a = g(.6), l = X_.createOscillator(), lg = g(.38); s.buffer = som.ruido; s.loop = true; s.playbackRate.value = .8; f.type = tp; f.frequency.value = fr; f.Q.value = q; l.frequency.value = lf; l.connect(lg).connect(a.gain); s.connect(f).connect(a).connect(g(vl)).connect(sm.mar); s.start(0, Math.random() * 2); l.start(); }
    sm.mar.connect(som.saida); sm.org.connect(sm.pan).connect(som.saida); const e = g(.8); sm.pan.connect(e).connect(som.eco); const lp = X_.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; sm.voz.connect(lp); lp.connect(som.saida); const e2 = g(.25); lp.connect(e2).connect(som.eco); for (let i = 0; i < 5; i++) sm.vozes.push({ f: [118, 205, 142, 232, 176][i], pan: (i - 2) * .35, prox: 0, resta: 0 }); return sm; }
  function sopra(f, t, d, v) { const X_ = som.ctx, a = X_.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + d * .38); a.gain.linearRampToValueAtTime(0, t + d); a.connect(sm.org); for (const [k, g, tp] of [[1, .7, 'sine'], [2, .16, 'sine'], [3, .10, 'triangle'], [1.003, .25, 'triangle']]) { const s = X_.createOscillator(), q = X_.createGain(); s.type = tp; s.frequency.setValueAtTime(f * k * .985, t); s.frequency.linearRampToValueAtTime(f * k, t + d * .3); q.gain.value = g; s.connect(q).connect(a); s.start(t); s.stop(t + d + .05); } const r = X_.createBufferSource(), b = X_.createBiquadFilter(), q = X_.createGain(); r.buffer = som.ruido; r.loop = true; b.type = 'bandpass'; b.frequency.value = f * 2; b.Q.value = 6; q.gain.value = .5; r.connect(b).connect(q).connect(a); r.start(t); r.stop(t + d); }
  function silaba(v, t, mudo) { const X_ = som.ctx, d = .09 + Math.random() * .13, a = X_.createGain(), p = X_.createStereoPanner ? X_.createStereoPanner() : X_.createGain(); if (p.pan) p.pan.value = v.pan; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(mudo ? .5 : .30, t + .025); a.gain.linearRampToValueAtTime(0, t + d); let s; if (mudo) { s = X_.createBufferSource(); s.buffer = som.ruido; } else { s = X_.createOscillator(); s.type = 'sawtooth'; const f = v.f * (.88 + Math.random() * .3); s.frequency.setValueAtTime(f, t); s.frequency.linearRampToValueAtTime(f * (.9 + Math.random() * .15), t + d); } for (const [fr, Q_] of [[[300, 430, 600, 720][Math.floor(Math.random() * 4)], 7], [[900, 1200, 1700, 2200][Math.floor(Math.random() * 4)], 9]]) { const b = X_.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = Q_; s.connect(b).connect(a); } a.connect(p).connect(sm.voz); s.start(t, ...(mudo ? [Math.random() * 2] : [])); s.stop(t + d + .02); return d; }
  /* mar, orgao, voz: volumes de 0 a 1; torto: a versão desenhada; mudo: só o ar da conversa */
  o.toca = ({ mar = 0, orgao = 0, voz = 0, pan = 0, torto = false, mudo = false }) => {
    if (!som.ctx || (!sm && mar + orgao + voz === 0)) return; const s = ligaSom(), X_ = som.ctx, t = X_.currentTime; s.mar.gain.setTargetAtTime(mar, t, .5); s.org.gain.setTargetAtTime(orgao, t, .5); s.voz.gain.setTargetAtTime(voz, t, .4); s.pan.pan?.setTargetAtTime(clamp(pan, -1, 1) * .7, t, .2);
    if (orgao > .01 && t > s.prox - .1) { const F = FREQ[s.ac++ % 4 < 2 ? 'a' : 'b'], n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) sopra(F[Math.floor(Math.random() * 6)] * (torto ? Math.pow(2, (Math.random() - .5) * 110 / 1200) : 1), t + .05 + i * (.25 + Math.random() * .5), 2.4 + Math.random() * 2.6, .15); s.prox = t + 2.2 + Math.random() * 2; }
    if (voz > .01) for (const v of s.vozes) if (t > v.prox - .06) { if (v.resta <= 0) { v.resta = 3 + Math.floor(Math.random() * 9); v.prox = t + .3 + Math.random() * 2.2; } else { v.resta--; const q = Math.max(t, v.prox); v.prox = q + silaba(v, q, mudo) + (Math.random() < .2 ? .09 : .015); } }
  };
  o.som = () => { const b = ss(14, -3, J.p.z), levada = S.fotos.includes('za'); if (!levada) o.toca({ mar: .20 + .22 * b, orgao: .34 + .30 * b, voz: .11 * ss(9, 0, J.p.z) * (visor.on ? .5 : 1) }); else if (!S.devolvidos.za) o.toca({ mar: .015, voz: visor.bateu ? 0 : .10, mudo: true }); else o.toca({ mar: .20 + .2 * b, orgao: .30 + .25 * b, voz: .10, torto: true }); };
  o.somMuseu = (d, df, pp, pq) => { const l = S.fotos.includes('za') && !S.devolvidos.za; o.toca({ mar: l ? 0 : .22 * ss(13, 1, d), orgao: l ? .10 + .42 * ss(14, 2, df) : .26 * ss(11, 1, d), pan: l ? pq : pp, torto: !!S.devolvidos.za }); }; o.cala = () => o.toca({});
  return o;
})();
