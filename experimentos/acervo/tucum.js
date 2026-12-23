'use strict';
/* =====================================================================
   ACERVO · ato III, a segunda porta: O TUCUM
   O cume antes do sol, com o Pico Paraná na frente. As cores de cada hora
   saem da sequência de fotos daquela manhã, e o contorno da montanha foi
   seguido na foto. Aqui o sol só sobe quando você para. O instrumento é a
   própria luz: um acorde que se abre conforme clareia.
   Este arquivo só declara; quem chama é o index.html.
   ===================================================================== */
const LM = { id: 'mc', foto: 'Pico Paraná', legenda: 'PICO PARANÁ', sub: 'TUCUM', x: 0, z: 0, rot: 0, campo: 25.25, hor: .585, c: 1, s: 0, alvoFoco: .93, dist: 90, asp: 1.5 };
LM.mundo = (x, z, y = 0) => new THREE.Vector3(LM.x + x, y, LM.z + z); LM.tripe = LM.mundo(0, 0);

const M = (() => {
  const T = THREE, V3 = T.Vector3, TAU = Math.PI * 2, G = Math.PI / 180;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }; // este arquivo carrega antes do jogo
  const o = { l: LM, cena: new T.Scene(), parede: -1.9, fase: 0, pronta: false, acordou: false, troncos: [], tapa: [], frente: { p: new V3(), w: 0 }, corPorta: () => S.fotos.includes('mc') && !S.devolvidos.mc ? [.55, .60, 1.05, .30] : [1.35, .52, .28, 1] };
  o.aparece = () => S.fotos.includes('za'); // uma porta nova de cada vez

  /* ---------- o morro ---------- */
  const trilha = z => 1.7 * Math.sin(z * .30) * ss(2.5, 8, z);
  function alt(x, z) {
    const s = Math.max(z - 2.5, 0), n = Math.max(-z - 1.6, 0), q = Math.max(Math.abs(x) - 7.5, 0), fora = ss(.9, 2.6, Math.abs(x - trilha(z)));
    let h = -s * .29 - Math.max(s - 20, 0) * .5 - n * .12 - n * n * .17 - q * q * .05; h += fora * (.20 * Math.sin(x * .9 + 1.) * Math.cos(z * .7) + .12 * Math.sin(x * 1.9 - z * 1.3) + .16 * ss(2, 9, Math.abs(x))); return h + .035 * Math.sin(x * 2.3 + z * 1.7);
  }
  o.cais = alt;

  /* ---------- dados ---------- */
  let vindo = null;
  o.carrega = () => vindo || (vindo = new Promise((ok, no) => { if (window.ACERVO_TUCUM) return ok(); const s = document.createElement('script'); s.src = '../../fotos/acervo-tucum.js'; s.onload = ok; s.onerror = () => { vindo = null; no(new Error('não achei a foto do Tucum')); }; document.head.append(s); }).then(() => { FOTO[LM.foto] = { src: ACERVO_TUCUM.foto }; (window.PROFUNDIDADE = window.PROFUNDIDADE || {})[LM.foto] = ACERVO_TUCUM.prof; }));

  /* ---------- a manhã: noite, antes, fogo (a foto), sol, dia ---------- */
  const ALT = [0, 1, 2, 3, 4.5, 6, 8, 10, 12, 15, 25, 45, 90];
  const CEUS = [
    [[21, 23, 42], [22, 24, 44], [22, 25, 46], [22, 26, 48], [21, 26, 49], [19, 25, 48], [17, 23, 45], [15, 21, 42], [13, 19, 38], [11, 16, 34], [8, 12, 27], [6, 9, 21], [4, 6, 16]],
    [[228, 98, 36], [240, 138, 62], [222, 132, 78], [186, 124, 88], [148, 110, 88], [118, 100, 96], [88, 86, 98], [60, 68, 90], [45, 54, 80], [33, 42, 69], [20, 27, 50], [11, 16, 33], [7, 10, 24]],
    [[253, 128, 50], [255, 176, 66], [255, 202, 82], [255, 188, 92], [250, 196, 130], [238, 215, 172], [220, 212, 193], [198, 200, 197], [170, 181, 190], [142, 152, 168], [97, 111, 140], [62, 76, 108], [42, 54, 84]],
    [[238, 138, 84], [255, 188, 108], [255, 202, 122], [255, 210, 145], [255, 224, 176], [250, 234, 205], [240, 231, 216], [224, 222, 221], [200, 212, 222], [180, 196, 218], [140, 168, 210], [100, 135, 190], [70, 105, 165]],
    [[252, 186, 118], [255, 204, 134], [255, 214, 150], [252, 222, 170], [245, 228, 190], [230, 228, 210], [205, 218, 222], [180, 205, 228], [165, 196, 228], [150, 186, 226], [118, 162, 216], [90, 138, 204], [70, 116, 188]]];
  // nuvem de cima (acesa por baixo, escura), mar de nuvens (crista, corpo), montanha, neblina
  const TONS = { uNA: [[17, 19, 36], [112, 38, 17], [255, 120, 54], [252, 196, 142], [255, 240, 216]], uNB: [[9, 11, 22], [36, 18, 18], [86, 43, 45], [88, 76, 88], [150, 148, 162]], uMA: [[33, 38, 60], [70, 38, 34], [186, 108, 96], [232, 150, 118], [255, 236, 212]], uMB: [[11, 13, 25], [15, 11, 15], [42, 29, 37], [84, 68, 88], [170, 178, 202]], uPed: [[4, 5, 10], [6, 4, 5], [11, 5, 5], [18, 11, 12], [72, 70, 74]], uVeu: [[14, 16, 30], [20, 14, 18], [60, 41, 48], [112, 90, 106], [206, 208, 222]] };
  const lin = v => Math.pow(v / 255, 2.2), N = 256, pal = new Uint16Array(N * 4), tPal = new T.DataTexture(pal, N, 1, T.RGBAFormat, T.HalfFloatType); tPal.minFilter = tPal.magFilter = T.LinearFilter;
  const tab = CEUS.map(c => { let a = []; for (let i = 0; i < N; i++) { const e = 90 * (i / (N - 1)) ** 2; let k = 0; while (k < ALT.length - 2 && e > ALT[k + 1]) k++; const t = clamp((e - ALT[k]) / (ALT[k + 1] - ALT[k])); a.push([0, 1, 2].map(j => lerp(c[k][j], c[k + 1][j], t))); } for (let v = 0; v < 3; v++) a = a.map((q, i) => q.map((_, j) => { let s = 0; for (let d = -5; d <= 5; d++) s += a[clamp(i + d, 0, N - 1)][j]; return s / 11; })); return a; });
  const cor = () => ({ value: new T.Color() });
  const MU = o.MU = { tPal: { value: tPal }, tPerf: { value: null }, uT: { value: 0 }, uF: { value: 0 }, uSolE: { value: new T.Vector3(-6.6, -3, 0) }, uSolD: { value: new V3(0, 0, -1) }, uVaz: { value: 0 }, uVazA: { value: -99 }, uPonto: { value: new T.Vector3(0, 0, 0) }, uRaj: { value: .3 }, uCeu: cor(), uHor: cor(), uTras: cor(), uSolC: cor(), uLant: { value: new T.Vector4(0, 0, 0, 0) }, uLantD: { value: new V3(0, 0, -1) }, uPe: { value: new T.Vector4(0, 0, 0, 0) }, uFoc: { value: 700 }, tAlt: { value: null }, uNA: cor(), uNB: cor(), uMA: cor(), uMB: cor(), uPed: cor(), uVeu: cor() };
  const doCeu = (e, a, t) => { const i = Math.round(Math.sqrt(clamp(e / 90)) * (N - 1)); return [0, 1, 2].map(j => lin(lerp(tab[a][i][j], tab[a + 1][i][j], t))); };
  let feita = -9;
  function pinta() {
    const f = clamp(o.fase, -1, 3) + 1, a = Math.min(3, Math.floor(f)), t = clamp(f - a), F = o.fase; MU.uF.value = F; const e = F < 1 ? -3 : F < 2 ? lerp(-1.5, .45, F - 1) : lerp(.45, 4.6, F - 2), az = F < 2 ? -6.6 : lerp(-6.6, -8.2, F - 2); MU.uSolE.value.set(az, e, ss(1.05, 1.9, F)); MU.uSolD.value.set(Math.sin(az * G) * Math.cos(e * G), Math.sin(e * G), -Math.cos(az * G) * Math.cos(e * G)); const s = ss(1.5, 2.6, F); MU.uSolC.value.setRGB(1.9 * s, 1.12 * s * lerp(.75, 1, ss(2, 3, F)), .55 * s * lerp(.6, 1, ss(2, 3, F)));
    if (Math.abs(f - feita) < .002) return; feita = f; const h = T.DataUtils.toHalfFloat; for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) pal[i * 4 + j] = h(lin(lerp(tab[a][i][j], tab[a + 1][i][j], t))); pal[i * 4 + 3] = 15360; } tPal.needsUpdate = true;
    for (const n in TONS) MU[n].value.setRGB(...[0, 1, 2].map(j => lin(lerp(TONS[n][a][j], TONS[n][a + 1][j], t)))); MU.uCeu.value.setRGB(...doCeu(40, a, t)); MU.uHor.value.setRGB(...doCeu(4, a, t)); MU.uTras.value.setRGB(...doCeu(14, a, t)).multiplyScalar(.45);
  }

  const GL = `
uniform sampler2D tPal,tPerf,tAlt; uniform float uT,uF,uVaz,uVazA,uRaj,uFoc; uniform vec3 uSolE,uSolD,uPonto,uCeu,uHor,uTras,uSolC,uLantD,uNA,uNB,uMA,uMB,uPed,uVeu; uniform vec4 uLant,uPe;
const float G=57.29578;
float fb(vec2 p){ return rr(p)*.5+rr(p*2.03+7.1)*.27+rr(p*4.1+3.7)*.15+rr(p*8.3+1.9)*.08; }
vec3 ceuBase(float a,float e){ vec3 c=texture(tPal,vec2(sqrt(clamp(e,0.,90.)/90.)*(255./256.)+.5/256.,.5)).rgb; float q=abs(a-uSolE.x*.5); vec3 l=texture(tPal,vec2(sqrt(clamp(e+16.,0.,90.)/90.),.5)).rgb; return mix(c,l*.92,smoothstep(22.,120.,q)*.85); }
vec3 luzM(vec3 k,vec3 n,vec3 p,float trans){ float f=smoothstep(-.5,1.,-n.z); vec3 a=uCeu*(.30+.70*max(n.y,0.))*.80+mix(uTras*.4,uHor*.62,f*f); float d=dot(n,uSolD); vec3 v=normalize(p-cameraPosition); a+=uSolC*(max(d,0.)+trans*(max(-d,0.)*.35+.12+pow(max(dot(v,uSolD),0.),6.)*1.6)); a+=uHor*trans*pow(max(dot(v,vec3(0.,0.,-1.)),0.),3.)*.35;
  if(uLant.w>0.){ vec3 l=uLant.xyz-p; float D=length(l); l/=D; float c=dot(-l,uLantD); a+=vec3(1.,.86,.66)*uLant.w*smoothstep(.72,.96,c)*(.35+.65*max(dot(n,l),0.)+trans*.2)*7./(1.+D*D*.42); } return k*a; }
`;
  const mz = e => Object.assign({}, MU, e), matM = c => new T.ShaderMaterial(Object.assign({ glslVersion: T.GLSL3 }, c, { uniforms: mz(c.uniforms || {}), fragmentShader: 'precision highp float; layout(location=0) out highp vec4 cor;\n' + RUIDO + GL + c.fragmentShader }));

  /* ---------- perfis: maciço (da foto), serra da esquerda, serra de trás, serra da frente ---------- */
  const NP = 2048, AMP = 62; // graus pra cada lado
  const px = L => L.map(([x, y]) => [(x - 1176.5) / 61.1, (917.3 - y) / 61.1]);
  const ESQ = [[-62, 3.2], [-52, 4.6], [-44, 4.9], [-37.5, 4.1], [-34, 2.8], [-31, 1.9], [-27, 1.4], [-22.5, .3], ...px([[0, 1046], [90, 1040], [200, 1062], [330, 1100], [420, 1120], [480, 1165], [600, 1185], [740, 1215], [860, 1262], [1000, 1330], [1150, 1420]]), [6, -12]];
  const DIR = [[-8, -12], ...px([[1330, 1230], [1450, 1200], [1560, 1163], [1700, 1157], [1810, 1156], [1900, 1150], [1970, 1121], [2050, 1118], [2120, 1141], [2190, 1151], [2250, 1123], [2290, 1130], [2315, 1158], [2353, 1160]]), [21, -4.3], [25, -3.3], [31, -4.6], [40, -4.0], [50, -5.6], [62, -5]];
  const PERTO = [[-62, -16], ...px([[1240, 1640], [1370, 1570], [1500, 1520], [1560, 1500], [1720, 1490], [1830, 1415], [1900, 1385], [1960, 1355], [2100, 1318], [2230, 1290], [2353, 1262]]), [24, -5.2], [32, -5.9], [46, -9], [62, -12]];
  const noPerfil = (L, a) => { if (a <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (a <= L[i][0]) { const t = (a - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); return lerp(L[i - 1][1], L[i][1], t); } return L[L.length - 1][1]; };
  function texPerfil() {
    const C = ACERVO_TUCUM.contorno, P = [[-9.2, -9], [-7.4, -4.9], ...C, [10.2, -3.9], [12, -6], [14, -9]], d = new Uint16Array(NP * 4), h = T.DataUtils.toHalfFloat, r = rng(4); let j1 = 0; for (let i = 0; i < NP; i++) { const a = (i / (NP - 1) * 2 - 1) * AMP; j1 = j1 * .8 + (r() - .5) * .05; d.set([h(noPerfil(P, a)), h(noPerfil(ESQ, a) + j1), h(noPerfil(DIR, a) + j1 * .8), h(noPerfil(PERTO, a) + j1 * 1.4)], i * 4); }
    const t = new T.DataTexture(d, NP, 1, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
  }
  function fazFundo() {
    const m = new T.Mesh(new T.SphereGeometry(100, 32, 24), matM({
      side: T.BackSide, depthWrite: false, depthTest: false, vertexShader: 'out vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
      fragmentShader: `in vec3 vD; 
      float puf(float x,float s){ float i=floor(x),t=-1.; for(int k=-1;k<=1;k++){ float j=i+float(k), h=hh(vec2(j,s)), c=j+.25+.5*hh(vec2(s,j+3.)), R=.52+.42*h, d=(x-c)/R; t=max(t,sqrt(max(1.-d*d,0.))*R*(.55+.45*h)); } return t; }
      // uma fileira do mar de nuvens: crista acesa, corpo escuro, gomos por dentro
      float cos_; // 1 bem atrás, onde o desenho daria a volta e deixaria emenda
      vec4 fila(float a,float e,float b,float h,float s,float vel){ float x=a/(h*1.75)+uT*vel+s*13.; float w=puf(x,s)*.62+puf(x*2.3+5.,s+1.)*.27+puf(x*5.1,s+2.)*.13; w=mix(w,.45,cos_); float topo=b+h*w*mix(.55+.65*rr(vec2(x*.23,s)),.87,cos_); float q=(topo-e)/h; float al=smoothstep(-.02,.035,q); vec2 g=vec2(x*1.8,(e-b)/h*2.4+s*3.); float in1=puf(g.x+rr(g)*.7,floor(g.y)+s)-fract(g.y); float bri=exp(-max(q,0.)*5.5)*.90+.22*smoothstep(.0,.35,in1)*exp(-max(q,0.)*1.1)+.16*fb(g*1.3); bri=mix(bri,.22+.5*exp(-max(q,0.)*4.),cos_); return vec4(mix(uMB,uMA,clamp(bri,0.,1.)*(.55+.45*smoothstep(70.,4.,abs(a-uSolE.x)))),al); }
      void por(inout vec3 c,vec4 q){ c=mix(c,q.rgb,q.a); }
      float veu(float a,float e,float topo,float mole,float s){ float n=fb(vec2(a*.34+uT*.020+s,e*.75-uT*.012+s))-.5; float n2=fb(vec2(a*1.3-uT*.035,e*2.1+s))-.5; n*=1.-cos_; n2*=1.-cos_; return smoothstep(-mole,mole,topo-e+n*mole*2.6+n2*mole*1.0); }
      vec3 serra(float a,float e,float p,vec3 k){ float d=p-e; vec3 c=k*(.75+.5*rr(vec2(a*3.+e,e*2.)))*(1.+.5*smoothstep(1.2,3.,uF)*(rr(vec2(a*9.,e*5.))-.5)); c+=uHor*.018*exp(-d*9.)*(1.+2.*smoothstep(1.2,2.,uF)); return c; }
      void main(){ vec3 d=normalize(vD); float e=asin(clamp(d.y,-1.,1.))*G,a=atan(d.x,-d.z)*G; vec3 c=ceuBase(a,max(e,0.)); float dia=smoothstep(1.2,2.4,uF), noite=smoothstep(.25,-.9,uF); float as=abs(a+2.); cos_=smoothstep(140.,168.,abs(a));
        // estrelas
        if(e>2.&&uF<.45){ vec2 g=vec2(a*cos(e/G),e)*1.7,k=floor(g); float h=hh(k+31.); vec2 f=fract(g)-vec2(.2+.6*hh(k+7.),.2+.6*hh(k+3.)); c+=vec3(.85,.9,1.)*step(.86,h)*smoothstep(.09,.0,length(f))*(h-.84)*8.*smoothstep(4.,18.,e)*(.75+.25*sin(uT*2.+h*90.))*smoothstep(.45,-.1,uF); }
        if(e>-1.2&&e<60.){ // as duas asas de nuvem que abrem do horizonte, e os riscos baixos
          float lado=step(a,-1.2); float x=as; vec2 p=vec2(a*.105+uT*.0018,e*.40); float w=fb(p*vec2(1.,1.3)+3.); float n=fb(p*vec2(1.5,2.6)+w*1.5), n2=fb(p*vec2(4.2,7.)+w*2.);
          float ce=mix(5.0+x*.235,5.35+x*.150,lado), gr=mix(.25+x*.085,.30+x*.070,lado); float t=(e-ce-(n-.5)*gr*2.2)/gr; float asa=smoothstep(1.15,.55,abs(t)+(n2-.5)*.9)*smoothstep(.2,2.5,x)*smoothstep(75.,40.,x);
          float r1=fb(vec2(a*.085+1.+uT*.001,e*1.55)); float r2=fb(vec2(a*.21+w,e*3.3+4.)); float bx=smoothstep(.45,.62,r1*.7+r2*.3+.07*smoothstep(3.,1.5,abs(e-3.4)))*smoothstep(6.9,4.6,e)*smoothstep(.4,1.4,e)*(1.-cos_);
          float alto=smoothstep(.50,.72,fb(vec2(a*.10+w*.8+5.,e*.30-a*.012)))*smoothstep(7.5,9.5,e)*smoothstep(34.,14.,e)*(.35+.65*smoothstep(9.,-9.,a))*(1.-cos_);
          float sol=smoothstep(60.,6.,as); vec3 aceso=mix(uNA,uNA*vec3(.98,.86,1.35),smoothstep(6.,13.,e)); 
          vec3 kb=mix(aceso,uNB,smoothstep(.35,.62,r2)*.72); c=mix(c,mix(uNB*1.2,kb,.35+.65*sol),bx*.86);
          vec3 kh=mix(aceso*1.02,mix(aceso,uNB,.35),smoothstep(.45,.75,n2)); c=mix(c,mix(uNB*1.5,kh,.25+.75*sol),alto*mix(.72,.5,dia));
          float baixo=smoothstep(.25,-.75,t+(n2-.5)*1.3); vec3 ka=mix(uNB,aceso,clamp(baixo*1.05+(1.-asa)*.55,0.,1.)); c=mix(c,mix(uNB*1.25,ka,.22+.78*sol),asa*.95); }
        // o sol e o véu de luz em volta
        vec2 q=vec2(a-uSolE.x,e-uSolE.y); float r=length(q); vec3 lz=vec3(1.,.50,.15)*uSolE.z*(.85*exp(-r*.42)+.20*exp(-r*.10)); c+=lz*.8; if(e>-1.5) c=mix(c,vec3(5.,3.4,1.8),smoothstep(.62,.50,r)*smoothstep(1.2,1.8,uF));
        // do mais longe pro mais perto: nuvens, o maciço, nuvens, as serras, neblina
        float A=abs(a)<${AMP.toFixed(1)}?1.:0.; vec4 pf=texture(tPerf,vec2((a/${AMP.toFixed(1)}*.5+.5)*(2047./2048.)+.5/2048.,.5)); if(A<.5) pf=vec4(-40.);
        if(e<1.3){ por(c,fila(a,e,-.42,.55,1.,.0008)); if(e<.9){ por(c,fila(a,e,-.85,.80,2.,.0011)); por(c,fila(a,e,-1.45,1.05,3.,.0015)); por(c,fila(a,e,-2.3,1.4,4.,.002)); } c+=lz*.35*smoothstep(0.,-2.,e); }
        if(e<pf.x+.05){ float al=smoothstep(-.012,.022,pf.x-e); float dd=pf.x-e; vec3 k=serra(a,e,pf.x,uPed); k=mix(k,k*1.25+uVeu*.10,smoothstep(.2,5.,dd)*.6); k+=uPed*1.4*dia*(rr(vec2(a*7.,e*1.1))-.35); k+=lz*(.40+.35*smoothstep(1.5,0.,dd)); 
          float vz=uVaz*step(uVazA,a); vec3 br=vec3(1.22,1.20,1.14)*(1.-.05*rr(vec2(a*9.,e*9.+uT))); k=mix(k,br,vz); c=mix(c,k,al); }
        if(e<.4){ float nv=veu(a,e,-3.6+.9*smoothstep(3.,-4.,abs(a+8.))-.5*smoothstep(-7.,4.,a),.75,3.); vec3 kv=mix(uVeu,uMA,.45*smoothstep(-5.2,-2.6,e)*smoothstep(12.,3.,abs(a+7.))); kv+=lz*.5; c=mix(c,kv*(.85+.3*mix(fb(vec2(a*.8,e*1.6)),.5,cos_)),nv*.90*smoothstep(-30.,-14.,a)); }
        if(e<pf.y+.05){ vec3 k=serra(a,e,pf.y,uPed*1.15); k=mix(k,uVeu,.10+.18*smoothstep(.5,6.,pf.y-e)*(1.-dia*.4)); c=mix(c,k+lz*.42,smoothstep(-.015,.03,pf.y-e)); }
        if(e<pf.z+.05){ vec3 k=mix(serra(a,e,pf.z,uPed*1.1),uVeu,.08); c=mix(c,k+lz*.30,smoothstep(-.015,.03,pf.z-e)); }
        if(A<.5||abs(a)>40.){ // atrás: o Camapuã e a serra que desce
          float h=5.2*exp(-pow((abs(a)>40.&&a>0.?a-128.:900.)/21.,2.))+3.2*exp(-pow((a+96.)/26.,2.))-3.2+(.5*sin(a*.21)+.18*sin(a*.83))*(1.-cos_); h=mix(-9.,h,smoothstep(44.,62.,abs(a))); if(e<h){ float dd=h-e; vec3 k=uPed*1.6+vec3(.20,.17,.05)*dia*(.55+.6*mix(fb(vec2(a*1.1,e*1.6)),.5,cos_))*smoothstep(0.,60.,abs(a)); c=mix(c,mix(k,uVeu,.12+.05*dd),smoothstep(-.02,.05,dd)); } }
        if(e<-2.){ float t2=-6.3+1.4*sin(a*.12+1.)*.6+.9*exp(-pow((a+1.)/5.,2.)); float nv=veu(a,e,t2,1.15,11.); float f=mix(fb(vec2(a*.42+uT*.02,e*.9)),.5,cos_); vec3 kv=mix(uMB*.75,uVeu*1.12,smoothstep(.30,.75,f)*.55+.45*exp(-max(t2-e,0.)*.55)); c=mix(c,kv+lz*.22,nv*.96); }
        if(e<pf.w+.05){ vec3 k=mix(serra(a,e,pf.w,uPed*.9),uVeu,.05); c=mix(c,k+lz*.12,smoothstep(-.02,.04,pf.w-e)); }
        if(e<-8.){ float nv=veu(a,e,-11.5,1.6,23.); c=mix(c,mix(uMB,uVeu,.5)*(.7+.5*mix(fb(vec2(a*.3,e*.4)),.5,cos_)),nv); }
        // onde o traço começa
        if(uPonto.z>0.){ float D=length(vec2(a-uPonto.x,e-uPonto.y)); float pu=.5+.5*sin(uT*4.5); c=mix(c,vec3(1.3,.62,.16),uPonto.z*(smoothstep(.17,.13,D)+.75*smoothstep(.05,.02,abs(D-.28-.20*pu))*(1.-pu*.5))); }
        cor=vec4(c,1.); }` })); m.frustumCulled = false; m.renderOrder = -10; return m;
  }

  /* ---------- o cume ---------- */
  const LT = 72; let uAltM = null;
  function texAlt() { const n = 256, d = new Uint16Array(n * n * 4), h = T.DataUtils.toHalfFloat; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / (n - 1) - .5) * LT, z = (j / (n - 1) - .5) * LT; d[(j * n + i) * 4] = h(alt(x, z)); d[(j * n + i) * 4 + 1] = h(Math.abs(x - trilha(z))); d[(j * n + i) * 4 + 3] = 15360; } const t = new T.DataTexture(d, n, n, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; }
  const GLA = `vec2 morro(vec2 p){ return texture(tAlt,(p/${LT}.+.5)*(255./256.)+.5/256.).rg; } vec3 some(vec3 c,vec3 p){ return mix(c,uVeu*.8,smoothstep(-6.5,-13.,p.y)); }`;
  function fazChao() {
    const g = new T.PlaneGeometry(LT, LT, 170, 170); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, alt(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    const m = new T.Mesh(g, matM({ vertexShader: 'out vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `in vec3 vP,vN; ${GLA} void main(){ float tr=morro(vP.xz).g; float a=fb(vP.xz*1.4),b=rr(vP.xz*9.),g=rr(vP.xz*58.),g2=rr(vP.xz*140.); float laje=smoothstep(1.05,.72,tr+(a-.5)*.9); laje=max(laje,smoothstep(.66,.74,fb(vP.xz*.42+4.)+.05*b)); 
      vec3 pe=vec3(.23,.20,.185)*(.55+.55*a)*(.75+.35*g+.25*g2); pe=mix(pe,vec3(.36,.37,.32),smoothstep(.62,.78,rr(vP.xz*4.3)*.7+g*.3)*.45); vec3 te=mix(vec3(.050,.045,.022),vec3(.115,.105,.042),b*.6+g*.4); vec3 k=mix(te,pe,laje); vec3 n=normalize(vN+vec3(a-.5,0.,b-.5)*mix(.8,.45,laje)+vec3(g-.5,0.,g2-.5)*.35*laje); float dj=length(vP.xz-uPe.xy); k*=1.-.55*uPe.w*exp(-dj*dj*9.); vec3 v=normalize(cameraPosition-vP); vec3 c=luzM(k,n,vP,0.); c+=uHor*laje*.16*pow(1.-max(dot(n,v),0.),4.)*smoothstep(.2,-1.,n.z-1.); cor=vec4(some(c,vP),1.); }` })); m.frustumCulled = false; return m;
  }
  function fazCapim(n, lado) {
    const g = new T.InstancedBufferGeometry(), seg = 4, pos = [], idx = []; for (let i = 0; i <= seg; i++) { const v = i / seg; if (i === seg) pos.push(0, 1, 0); else pos.push(-1, v, 0, 1, v, 0); } for (let i = 0; i < seg; i++) { const a = i * 2; if (i === seg - 1) idx.push(a, a + 1, a + 2); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const r = rng(23), A = new Float32Array(n * 4); for (let i = 0; i < n; i++) A.set([r() * lado, r() * lado, r(), r()], i * 4); g.setAttribute('inst', new T.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
    const m = new T.Mesh(g, matM({ side: T.DoubleSide, uniforms: { uLado: { value: lado }, uC: { value: new T.Vector2() } }, vertexShader: `in vec4 inst; uniform float uLado,uT,uRaj; uniform vec2 uC; uniform vec4 uPe; uniform sampler2D tAlt; ${RUIDO} vec2 morro(vec2 p){ return texture(tAlt,(p/${LT}.+.5)*(255./256.)+.5/256.).rg; } out vec3 vP,vN; out float vV,vR;
      void main(){ vec2 w=mod(inst.xy-uC+uLado*.5,uLado)-uLado*.5+uC; vec2 mo=morro(w); float d=length(w-cameraPosition.xz); float tufo=rr(w*.8), den=rr(w*.35+3.); float h=mix(.16,.52,inst.z)*(.45+.9*tufo)*mix(1.,.55,smoothstep(.55,.8,den)); h*=smoothstep(.62,1.35,mo.g+(rr(w*2.)-.5)*.5); h*=1.-smoothstep(uLado*.40,uLado*.5,d); h*=smoothstep(.12,.6,d)*.8+.2; h*=smoothstep(.25,.9,length(w));
        float an=inst.w*39.7+inst.z*17.; vec2 dir=vec2(cos(an),sin(an)); float raj=rr(w*.13-vec2(uT*1.5,uT*.35)); float v=uRaj*(.55+1.5*raj); vec2 cur=dir*(.18+.32*inst.w)+vec2(1.,.22)*v*1.25+sin(uT*(5.+inst.z*4.)+inst.w*30.+w.x)*.07*(.4+uRaj); vec2 q=w-uPe.xy; float l=length(q)+.001; cur+=q/l*smoothstep(.55,.1,l)*1.7*uPe.w;
        float t=position.y,len=length(cur),bx=1./sqrt(1.+len*len*.9); vec2 la=vec2(-dir.y,dir.x); float larg=.0045*(1.+d*.11)*(.7+.6*inst.w); vec3 p=vec3(w.x,mo.r,w.y); p.xz+=cur*h*t*t*bx+la*position.x*larg*(1.-t*t*.85); p.y+=h*t*bx*(1.-.25*t*min(len,1.5))-.02; if(h<.02) p.y-=5.; vP=p; vV=t; vR=fract(inst.z*7.3+inst.w); vN=normalize(vec3(-cur.x*.5+la.x*position.x*.5,1.,-cur.y*.5+la.y*position.x*.5)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `in vec3 vP,vN; in float vV,vR; ${GLA} void main(){ vec3 k=mix(vec3(.030,.030,.012),mix(vec3(.17,.17,.060),vec3(.30,.235,.10),step(.62,vR)),vV*vV*.8+vV*.2); vec3 c=luzM(k,normalize(vN),vP,.9*vV); cor=vec4(some(c,vP),1.); }` })); m.frustumCulled = false; m.onBeforeRender = (_, __, k) => { m.material.uniforms.uC.value.set(k.position.x, k.position.z); }; return m;
  }
  /* as vassouras de espigas, que a foto do meio-dia mostra bem */
  function fazVassouras(c) {
    const W = 128, H = 512, cv2 = document.createElement('canvas'); cv2.width = W * 2; cv2.height = H; const g = cv2.getContext('2d'), r = rng(12); for (const q of [0, 1]) { const cx = W * q + W / 2; g.strokeStyle = '#4c4630'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, H); g.lineTo(cx + (r() - .5) * 8, 40); g.stroke(); for (let i = 0; i < 900; i++) { const t = Math.pow(r(), .85), y = H * .985 - t * (H - 34), larg = 46 * Math.pow(Math.sin(Math.PI * clamp(.10 + t * .86)), .55) * (t < .28 ? .45 + t * 1.9 : 1), s = r() < .5 ? -1 : 1, L = larg * (.55 + r() * .5); g.strokeStyle = q && r() < .6 ? ['#a98a5e', '#c2a274', '#8d7a50'][Math.floor(r() * 3)] : ['#6d7a49', '#8a9660', '#59683d', '#a3ab74'][Math.floor(r() * 4)]; g.lineWidth = 1.6 + r() * 1.6; g.beginPath(); g.moveTo(cx + (r() - .5) * 6, y); g.quadraticCurveTo(cx + s * L * .6, y - L * .35, cx + s * L, y - L * (.9 + r() * .4)); g.stroke(); } }
    const tx = tex(cv2), a = [], b = [], rr2 = rng(31); let mo = 0; for (let i = 0; i < 900 && mo < 170; i++) { const x = (rr2() - .5) * 40, z = -6 + rr2() * 34; if (Math.abs(x - trilha(z)) < 1.5 || (Math.abs(x) < 1.2 - z * .5 && z < .8) || Math.hypot(x, z) < 1.8 || Math.hypot(x - o.porta.p.x, z - o.porta.p.z) < 2.6) continue; if (Math.sin(x * .55 + 2) * Math.cos(z * .5) < -.15) continue; mo++; const n = 12 + Math.floor(rr2() * 26), raio = .25 + rr2() * .55; for (let k = 0; k < n; k++) { const an = rr2() * TAU, d = Math.sqrt(rr2()) * raio, X = x + Math.cos(an) * d, Z_ = z + Math.sin(an) * d; a.push(X, alt(X, Z_) - .04, Z_, (.38 + rr2() * .42) * (z < 0 ? .75 : 1)); b.push(Math.cos(an) * d * .5, Math.sin(an) * d * .5, rr2(), rr2() < .8 ? 0 : 1); } }
    const fg = new T.InstancedBufferGeometry(); const P = [], U_ = [], I = []; for (const ry of [0, 1]) for (let s = 0; s <= 3; s++) for (const l of [-.5, .5]) { P.push(ry ? 0 : l, s / 3, ry ? l : 0); U_.push(l + .5, s / 3); } for (const k of [0, 8]) for (let s = 0; s < 3; s++) { const q = k + s * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } fg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); fg.setAttribute('uv', new T.Float32BufferAttribute(U_, 2)); fg.setIndex(I); fg.setAttribute('ia', new T.InstancedBufferAttribute(new Float32Array(a), 4)); fg.setAttribute('ib', new T.InstancedBufferAttribute(new Float32Array(b), 4)); fg.instanceCount = a.length / 4;
    const m = new T.Mesh(fg, matM({ side: T.DoubleSide, uniforms: { tF: { value: tx } }, vertexShader: `in vec4 ia,ib; uniform float uT,uRaj; ${RUIDO} out vec3 vP,vN; out vec2 vU; out float vR; void main(){ float t=position.y; float an=ib.z*6.28; vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*position.xz; float raj=rr(ia.xz*.13-vec2(uT*1.5,uT*.35)); vec2 cu=ib.xy+vec2(1.,.22)*uRaj*(.12+.42*raj)+sin(uT*(3.+ib.z*3.)+ia.x*2.)*.022*(.4+uRaj*2.); vec3 p=ia.xyz; p.xz+=q*ia.w*.185+cu*t*t*ia.w; p.y+=t*ia.w*(1.-.35*dot(cu,cu)); vP=p; vN=normalize(vec3(q.x*2.+cu.x,.5,q.y*2.+cu.y)); vU=vec2((uv.x+ib.w)*.5,uv.y); vR=ib.z; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `in vec3 vP,vN; in vec2 vU; in float vR; uniform sampler2D tF; ${GLA} void main(){ vec4 t=texture(tF,vU); if(t.a<.35) discard; float borda=1.-smoothstep(.35,.85,t.a); vec3 c=luzM(t.rgb*(.55+.4*vR)*(.35+.75*vU.y),normalize(vN),vP,.75+.8*borda); cor=vec4(some(c,vP),1.); }` })); m.frustumCulled = false; c.add(m);
  }
  function fazPedras(c) {
    const L = [[2.75, -.15, .62, .8], [-4.6, .55, .55, .7], [6.3, 1.8, 1.25, .8], [-7.4, 2.6, 1.0, .7], [3.4, 5.4, .8, .75], [-2.9, 8.2, .95, .7], [5.4, 11, 1.3, .75], [-6.4, 12.6, 1.5, .7], [2.9, 15.4, .7, .8], [-1.9, 4.3, .38, .7], [8.6, -.8, .8, .7], [-9.4, -.4, .9, .65], [1.5, -2.5, .5, .5]], P = [], NN = [], I = [], r = rng(3);
    for (const [x, z, s, ach] of L) { const g = new T.IcosahedronGeometry(1, 4), p = g.attributes.position, f = r() * 9, b = P.length / 3; for (let i = 0; i < p.count; i++) { let X = p.getX(i), Y = p.getY(i), Z_ = p.getZ(i); const k = 1 + .16 * Math.sin(X * 2.3 + f) * Math.cos(Z_ * 2.1 - f) + .10 * Math.sin(Y * 3.7 + X * 2 + f * 2) + .035 * Math.sin(X * 9 + f) * Math.sin(Z_ * 8) ; const c2 = Math.max(-.35, Y); P.push(x + X * k * s * 1.25, alt(x, z) + (c2 * k * ach + .12) * s, z + Z_ * k * s); I.push(b + i); } o.troncos.push({ x, z, r: s * 1.02 }); if (s > .9) o.tapa.push({ x, z, r: s * .8 }); }
    let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const n = new Float32Array(P.length), m = new Map(); g.setIndex(I); g.computeVertexNormals(); const nn = g.attributes.normal, ch = i => Math.round(P[i * 3] * 500) + ',' + Math.round(P[i * 3 + 1] * 500) + ',' + Math.round(P[i * 3 + 2] * 500); for (let i = 0; i < nn.count; i++) { const k = ch(i), q = m.get(k) || [0, 0, 0]; q[0] += nn.getX(i); q[1] += nn.getY(i); q[2] += nn.getZ(i); m.set(k, q); } for (let i = 0; i < nn.count; i++) { const q = m.get(ch(i)), l = Math.hypot(...q) || 1; n.set([q[0] / l, q[1] / l, q[2] / l], i * 3); } g.setAttribute('normal', new T.BufferAttribute(n, 3)); void NN;
    const me = new T.Mesh(g, matM({ vertexShader: 'out vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `in vec3 vP,vN; ${GLA} void main(){ vec3 n=normalize(vN); vec2 q=abs(n.y)>.6?vP.xz:vec2(vP.x+vP.z,vP.y); float a=fb(q*1.7),g=rr(q*42.),g2=rr(q*95.); vec3 k=vec3(.25,.215,.20)*(.6+.55*a)*(.7+.4*g+.3*g2); k=mix(k,vec3(.42,.44,.38),smoothstep(.60,.72,fb(q*3.1+8.))*max(n.y+.2,0.)*.7); n=normalize(n+vec3(g-.5,a-.5,g2-.5)*.4); vec3 c=luzM(k,n,vP,0.); vec3 v=normalize(cameraPosition-vP); c+=uHor*.10*pow(1.-max(dot(n,v),0.),3.)*smoothstep(.1,-.8,n.z); cor=vec4(some(c,vP),1.); }` })); me.frustumCulled = false; c.add(me);
  }
  /* quem subiu junto */
  const GENTE = [['bracos', -2.35, -.35, .10, 0], ['capuz', 4.35, -.30, -.12, 0], ['pedra', 2.72, -.12, .08, .60], ['mochila', -4.05, 1.0, -.25, 0]];
  function fazGente(c) {
    const bin = s => Uint8Array.from(atob(s), q => q.charCodeAt(0)).buffer; o.lampadas = []; o.gente = GENTE.map(([t, x, z, giro, sobe], i) => {
      const G_ = ACERVO_TUCUM.gente[t], d = G_.alta, g = new T.BufferGeometry(), p = new Int16Array(bin(d.pos)), P = new Float32Array(p.length), C = new Float32Array(p.length), co = new Uint8Array(bin(d.cor)); for (let k = 0; k < p.length; k++) { P[k] = p[k] / 32767 * 2; C[k] = Math.pow(co[k] / 255, 2.2); } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bin(d.nor)), 3, true)); g.setAttribute('extra', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin(d.tri)), 1));
      const m = new T.Mesh(g, matM({ uniforms: { uS: { value: i * 2.1 } }, vertexShader: 'in vec3 extra; uniform float uT,uS,uRaj; out vec3 vP,vN,vC; void main(){ vec3 p=position; p.x+=sin(uT*.6+uS)*.010*p.y; p+=normal*sin(uT*9.+uS+p.y*7.)*.0035*uRaj*smoothstep(.4,1.2,p.y); vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vC=extra; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'in vec3 vP,vN,vC; void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vP); vec3 c=luzM(vC*.8,n,vP,0.); float ro=pow(1.-max(dot(n,v),0.),2.6); c+=(uHor*.30+uSolC*.45)*ro*smoothstep(-.1,.9,-n.z); cor=vec4(c,1.); }' }));
      m.position.set(x, alt(x, z) + sobe, z); m.rotation.y = Math.PI + giro; m.frustumCulled = false; c.add(m); o.troncos.push({ x, z, r: t === 'pedra' ? .1 : .26 }); const cab = new V3(...G_.cab).add(new V3(0, .06, .11)).applyAxisAngle(new V3(0, 1, 0), m.rotation.y).add(m.position); o.lampadas.push(cab); return m; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.lampadas.flatMap(v => [v.x, v.y, v.z]), 3)); const pt = new T.Points(g, matM({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'uniform float uFoc,uF; out float vA; void main(){ vec4 v=viewMatrix*vec4(position,1.); gl_PointSize=clamp(uFoc*.20/-v.z,3.,60.); vA=smoothstep(.75,.2,uF); gl_Position=projectionMatrix*v; }', fragmentShader: 'in float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; cor=vec4(vec3(1.,.9,.72)*(smoothstep(.16,.05,d)*3.+.22*pow(max(1.-d,0.),2.5))*vA,1.); }' })); pt.frustumCulled = false; c.add(pt);
  }

  /* ---------- a linha no céu: presa na direção, não no lugar ---------- */
  const MAXL = 1400; const dirDe = (a, e) => new V3(Math.sin(a * G) * Math.cos(e * G), Math.sin(e * G), -Math.cos(a * G) * Math.cos(e * G)), paraAE = d => { const v = d.clone().normalize(); return [Math.atan2(v.x, -v.z) / G, Math.asin(v.y) / G]; };
  function fazLinha(cor_, larg) {
    const g = new T.BufferGeometry(), P = new Float32Array(MAXL * 6), D = new Float32Array(MAXL * 6), L = new Float32Array(MAXL * 2), I = new Uint16Array(MAXL * 6); for (let i = 0; i < MAXL; i++) { L[i * 2] = -1; L[i * 2 + 1] = 1; } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('dir', new T.BufferAttribute(D, 3)); g.setAttribute('lado', new T.BufferAttribute(L, 1)); g.setIndex(new T.BufferAttribute(I, 1)); g.setDrawRange(0, 0);
    const m = new T.Mesh(g, matM({ side: T.DoubleSide, uniforms: { uK: { value: new T.Color(...cor_) }, uL: { value: larg } }, vertexShader: 'in vec3 dir; in float lado; uniform float uFoc,uL,uT; void main(){ float q=floor(uT*6.)*1.7,id=float(gl_VertexID/2); vec3 p=position+vec3(sin(id*.61+q),sin(id*.47+q*2.3),0.)*.035; vec3 s=normalize(cross(dir,normalize(p))); float l=max(uL,1.7*90./uFoc)*(.8+.35*sin(id*.23)); gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p+s*lado*l*.5,1.); }', fragmentShader: 'uniform vec3 uK; void main(){ cor=vec4(uK,1.); }' })); m.frustumCulled = false; m.renderOrder = 4;
    m.poe = tr => { let n = 0, k = 0; for (const t of tr) { const n0 = n; for (let i = 0; i < t.length && n < MAXL; i++, n++) { const d = dirDe(...t[i]).multiplyScalar(90), q = dirDe(...t[Math.min(i + 1, t.length - 1)]).sub(dirDe(...t[Math.max(i - 1, 0)])).normalize(); P.set([d.x, d.y, d.z, d.x, d.y, d.z], n * 6); D.set([q.x, q.y, q.z, q.x, q.y, q.z], n * 6); if (n > n0) { const z = (n - 1) * 2; I.set([z, z + 1, z + 2, z + 1, z + 3, z + 2], k); k += 6; } } } g.setDrawRange(0, k); g.attributes.position.needsUpdate = g.attributes.dir.needsUpdate = g.index.needsUpdate = true; }; return m;
  }
  const solRabisco = () => { const [a, e] = [MU.uSolE.value.x, MU.uSolE.value.y], r = rng(9), t = [[]]; for (let i = 0; i <= 80; i++) { const q = i * .26, R = .95 + .10 * Math.sin(i * .9) + .05 * Math.sin(i * .37); t[0].push([a + Math.cos(q) * R, e + Math.sin(q) * R]); } for (let i = 0; i < 13; i++) { const q = i / 13 * TAU + (r() - .5) * .2, R = 1.45 + r() * .2, F = 2.3 + r() * 1.1; t.push([0, .5, 1].map(k => [a + Math.cos(q + k * .05) * lerp(R, F, k), e + Math.sin(q + k * .05) * lerp(R, F, k)])); } return t; };

  /* ---------- montar ---------- */
  o.porta = { g: new T.Group(), p: new V3(trilha(19.5), 0, 19.5), rot: 0, on: true, k: 1 }; o.porta.p.y = alt(o.porta.p.x, o.porta.p.z); let montando = null;
  o.monta = () => montando || (montando = (async () => {
    await o.carrega(); const c = o.cena; MU.tPerf.value = texPerfil(); MU.tAlt.value = texAlt(); c.add(fazFundo(), fazChao(), fazCapim(Math.round(Q.grama * .62), 24)); fazPedras(c); fazVassouras(c); fazGente(c); o.linha = fazLinha([1.25, 1.18, 1.02], .16); o.rabisco = fazLinha([1.5, .95, .35], .13); c.add(o.linha, o.rabisco);
    const pg = o.porta.g; pg.add(portaBranca()); pg.position.copy(o.porta.p); c.add(pg); fazTripe(LM); c.add(LM.gt); if (S.fotos.includes('mc')) { if (S.devolvidos.mc) { o.fase = 3; o.linha.poe([S.mc.t]); } else o.viraNoite(); } pinta(); o.pronta = true;
  })().catch(e => { montando = null; throw e; }));
  const ANTES = {}; o.luzLa = la => { if (la) { if (!ANTES.m) { ANTES.m = U.tManchas.value; const t = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; ANTES.preto = t; } U.tManchas.value = ANTES.preto; U.uNebl.value = 0; } else { if (ANTES.m) U.tManchas.value = ANTES.m; U.uNebl.value = .026; U.uCeuC.value.setRGB(.088, .142, .126); U.uChaoC.value.setRGB(.020, .034, .024); } };
  o.viraNoite = () => { o.fase = -1; MU.uVaz.value = 1; MU.uVazA.value = -99; o.linha.poe([]); pinta(); };
  o.aoClicar = () => { o.fase = 1; }; o.entra = () => { ori.pit = .13; if (!S.fotos.includes('mc')) o.fase = 0; };

  /* ---------- o sol espera você parar ---------- */
  o.naFoto = () => o.fase >= .8 && o.fase <= 1.32; o.falta = () => o.fase < .8 ? 'escuro' : 'passou';
  o.avisos = { escuro: 'Ainda está escuro. Espere o céu pegar fogo.', passou: 'O vermelho passou. Saia da câmera e ande um pouco, que o sol volta atrás.' };
  let raj = { t: 0, prox: 5, v: 0, avisou: false }; o.passo = dt => {
    const t = U.uT.value; MU.uT.value = t; const foto = S.fotos.includes('mc'), dev = !!S.devolvidos.mc;
    if (!foto && !visor.bateu) { if (visor.on) o.fase = Math.min(2, o.fase + dt / (o.naFoto() ? 24 : 12)); else if (modo === 'mundo') { if (J.vel > .5) o.fase = Math.max(0, o.fase - dt / 7); else o.fase = Math.min(2, o.fase + dt / 20); } }
    if (dev && o.fase < 3) o.fase = Math.min(3, o.fase + dt * (o.fase < .7 ? .30 : o.fase < 1.5 ? .15 : .32)); if (dev) { MU.uVaz.value = 0; o.linha.visible = true; if (o.fase > 1.7) o.rabisco.poe(solRabisco()); } o.rabisco.visible = dev && o.fase > 1.7; pinta();
    // rajadas: um assobio antes, e depois empurra
    raj.t += dt; const p = raj.t - raj.prox; if (p > -.7 && !raj.avisou) { raj.avisou = true; assobio(); } raj.v = p > 0 ? Math.sin(clamp(p / 1.7) * Math.PI) : 0; if (p > 1.7) { raj = { t: 0, prox: 3.4 + Math.random() * 3.2, v: 0, avisou: false }; } MU.uRaj.value = lerp(MU.uRaj.value, (foto && !dev ? .30 : .42) + raj.v * 1.05, dampK(5, dt)); o.rajada = raj.v;
    const esc = clamp(1 - ss(.25, .85, o.fase)); MU.uLant.value.set(J.p.x, J.y + 1.25, J.p.z, modo === 'traco' ? 0 : esc * (J.deitado > 0 ? 0 : 1)); MU.uLantD.value.set(Math.cos(J.giro), -.42, -Math.sin(J.giro)).normalize(); MU.uPe.value.set(J.p.x, J.p.z, 0, boneco.raiz.visible ? 1 : 0); U.uCeuC.value.copy(MU.uCeu.value); U.uChaoC.value.copy(MU.uHor.value).multiplyScalar(.08);
    o.porta.g.visible = !(cam.position.z > o.porta.p.z - .3 && J.p.z < o.porta.p.z && Math.abs(cam.position.x - o.porta.p.x) < 1.8);
    if (modo === 'traco') passoTraco(dt);
  };
  o.limita = () => { J.p.x = clamp(J.p.x, -10.5, 10.5); J.p.z = clamp(J.p.z, -2.3, 20.6); const tr = [...o.troncos, { x: 0, z: 0, r: .12 }]; for (const t of tr) { const a = J.p.x - t.x, b = J.p.z - t.z, q = Math.hypot(a, b), r = t.r + .18; if (q < r && q > 0) { J.p.x = t.x + a / q * r; J.p.z = t.z + b / q * r; } } };
  o.camZ = 24; o.chaoCam = alt; o.caca = () => null; o.mira = () => null; o.prepara = c => { MU.uFoc.value = dim.h / (2 * Math.tan(c.fov * G / 2)); }; o.luzBoneco = () => .50 + .22 * ss(.5, 3, o.fase);

  /* ---------- a montanha num traço só ---------- */
  const CHECK = [0, 57, 75, 120], tr = { i: 0, c: 0, pts: [], marca: [0], corre: false, off: [0, 0] };
  const tela = (a, e) => { const v = dirDe(a, e).multiplyScalar(50).add(cam.position).project(cam); return [(v.x * .5 + .5) * innerWidth, (-v.y * .5 + .5) * innerHeight]; };
  function camTraco(e) { const h = 22.5 * G / 2, asp = innerWidth / innerHeight, fv = 2 * Math.atan(Math.max(Math.tan(h) / asp, Math.tan(8.2 * G))); const olho = new V3(0, alt(0, 0) + 1.42, -.2), q = new T.Quaternion().setFromEuler(new T.Euler(-.25 * G, -1.4 * G, 0, 'YXZ')); cam.position.lerpVectors(tr.de, olho, e); cam.quaternion.slerpQuaternions(tr.deQ, q, e); cam.fov = lerp(52, fv / G, e); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  o.abreTraco = () => { if (modo !== 'mundo') return; modo = 'traco'; tr.de = cam.position.clone(); tr.deQ = cam.quaternion.clone(); tr.k = 0; tr.fim = 0; boneco.raiz.visible = false; LM.gt.visible = false; $('sinal').classList.remove('on'); $('pad').classList.remove('on'); $('visor').classList.add('traco', 'on'); lap.x = innerWidth * .3; lap.y = innerHeight * .6; lap.baixo = false; volta(0); if (!S.visto.traco) { S.visto.traco = 1; salvar(); dica(TOUCH ? 'Contorne a montanha com o dedo, sem levantar. Quando ventar, segure.' : 'Segure o clique e contorne a montanha, sem soltar. Quando ventar, segure firme.', 8); } };
  o.fechaTraco = () => { if (modo !== 'traco') return; modo = 'mundo'; $('visor').classList.remove('on'); setTimeout(() => { if (modo !== 'traco') $('visor').classList.remove('traco'); }, 500); boneco.raiz.visible = true; LM.gt.visible = true; cam.fov = 52; cam.updateProjectionMatrix(); $('lapis').classList.remove('on'); lap.ativo = false; lap.baixo = false; MU.uPonto.value.z = 0; som.lapis(0); teremim(0, 0); if (TOUCH) $('pad').classList.add('on'); };
  function volta(c) { tr.c = c; tr.i = CHECK[c]; tr.pts.length = tr.marca[c] || 0; tr.marca.length = c + 1; tr.corre = false; o.linha.poe([tr.pts]); MU.uVazA.value = tr.i ? ACERVO_TUCUM.contorno[tr.i][0] : -99; }
  function passoTraco(dt) {
    const C = ACERVO_TUCUM.contorno; tr.k = Math.min(1, tr.k + dt / 1.1); const e = tr.k * tr.k * (3 - 2 * tr.k); camTraco(e);
    if (tr.fim) { tr.fim += dt; lap.ativo = false; $('lapis').classList.remove('on'); MU.uPonto.value.z = 0; if (tr.fim > 15.8) o.fechaTraco(); return; }
    lap.ativo = tr.k >= 1; const esc = innerWidth / (2 * Math.tan(cam.fov * G / 2) * cam.aspect / G), R = Math.max(TOUCH ? 38 : 26, esc * .42); // raio de tolerância, em pontos da tela
    const f = o.rajada || 0; tr.off[0] = lerp(tr.off[0], f * R * 1.25, dampK(9, dt)); tr.off[1] = lerp(tr.off[1], -f * R * .35 + (Math.random() - .5) * f * 6, dampK(9, dt)); const x = lap.x + tr.off[0], y = lap.y + tr.off[1]; $('lapis').classList.toggle('on', lap.ativo && (!TOUCH || lap.baixo)); $('lapis').style.transform = `translate(${x}px,${y}px)`; let fez = false;
    if (lap.baixo && lap.ativo) {
      if (!tr.corre) { const p = tela(...C[tr.i]); if (Math.hypot(p[0] - x, p[1] - y) < R * 1.5) { tr.corre = true; som.clique(); } }
      if (tr.corre) { const n0 = tr.i; for (let v = 0; v < 6; v++) { let m = tr.i, md = 1e9; for (let i = tr.i; i <= Math.min(C.length - 1, tr.i + 7); i++) { const p = tela(...C[i]), d = Math.hypot(p[0] - x, p[1] - y); if (d < md) { md = d; m = i; } } tr.d = md; if (md < R && m > tr.i) tr.i = m; else break; }
        if (tr.d > R * 2.3) { som.lapis(0); sopro_(); volta(tr.c); tremor = .25; }
        else { const v = new V3(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1, .5).unproject(cam).sub(cam.position), q = paraAE(v), u = tr.pts[tr.pts.length - 1]; if (!u || Math.hypot(u[0] - q[0], u[1] - q[1]) > .045) { tr.pts.push([+q[0].toFixed(3), +q[1].toFixed(3)]); fez = true; o.linha.poe([tr.pts]); } MU.uVazA.value = C[tr.i][0]; if (tr.i > n0) teremim(.16, C[tr.i][1]); 
          if (tr.c + 1 < CHECK.length && tr.i >= CHECK[tr.c + 1]) { tr.c++; tr.marca[tr.c] = tr.pts.length; sino(tr.c); } if (tr.i >= C.length - 2) return termina(); } }
    } else if (tr.corre) { volta(tr.c); teremim(0, 0); } // levantou o lápis: volta pro último vale
    som.lapis(fez ? .09 : 0); if (!tr.corre) teremim(0, 0); const pa = C[tr.i]; MU.uPonto.value.set(pa[0], pa[1], tr.corre ? .35 : 1);
  }
  o.vento = () => tr.off; o.tela = tela;
  function termina() { tr.fim = .01; tr.corre = false; MU.uVazA.value = 99; S.mc = { t: tr.pts.slice() }; S.devolvidos.mc = 1; salvar(); som.fecha(); som.lapis(0); teremim(0, 0); museuPinta(); }

  /* ---------- som: vento, e um acorde que se abre com a luz ---------- */
  let sm = null; const PARC = [[73.4, .30, -.2], [110, .24, 0], [146.8, .22, .25], [220, .17, .45], [277.2, .13, .62], [329.6, .11, .78], [440, .085, .92], [554.4, .06, 1.15], [659.3, .045, 1.5], [880, .03, 2.1]];
  function liga() { const X = som.ctx; if (!X) return null; if (sm) return sm; const g = v => { const q = X.createGain(); q.gain.value = v; return q; }; sm = { ac: g(0), vento: g(0), pan: X.createStereoPanner ? X.createStereoPanner() : g(1), v: [] }; const eco = g(.9); for (const [f, , l] of PARC) { const e = g(0), tm = X.createOscillator(), tg = g(.0); tm.frequency.value = .07 + Math.random() * .13; tg.gain.value = .22; for (const [d, tp, a] of [[-4, 'triangle', .5], [5, 'sine', .7], [0, 'sawtooth', .07]]) { const s = X.createOscillator(), q = g(a); s.type = tp; s.frequency.value = f; s.detune.value = d + Math.random() * 3; s.connect(q).connect(e); s.start(); } const tr_ = g(1); tm.connect(tg).connect(tr_.gain); tm.start(); e.connect(tr_).connect(sm.ac); sm.v.push([e, l]); }
    const lp = X.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; sm.ac.connect(lp).connect(sm.pan).connect(som.saida); sm.pan.connect(eco).connect(som.eco); const n = X.createBufferSource(), bf = X.createBiquadFilter(); n.buffer = som.ruido; n.loop = true; bf.type = 'bandpass'; bf.frequency.value = 480; bf.Q.value = .7; n.connect(bf).connect(sm.vento).connect(som.saida); n.start(); sm.bf = bf; sm.t = X.createOscillator(); sm.t.type = 'triangle'; const vb = X.createOscillator(), vg = g(7); vb.frequency.value = 5.3; vb.connect(vg).connect(sm.t.detune); vb.start(); sm.tg = g(0); sm.t.connect(sm.tg); sm.tg.connect(som.saida); const e3 = g(1.2); sm.tg.connect(e3).connect(som.eco); sm.t.start(); return sm; }
  function teremim(v, e) { if (!sm && !v) return; const s = liga(); if (!s) return; const t = som.ctx.currentTime; s.tg.gain.setTargetAtTime(v, t, v ? .05 : .18); if (v) s.t.frequency.setTargetAtTime(220 * Math.pow(2, (e + 3) / 5.8 * 1.6), t, .06); } // a altura da montanha é a altura da nota
  const assobio = () => { if (cena === o.cena) som.sopro?.(500, 1500, 1.6, .05, 'bandpass', 5); }, sopro_ = () => som.sopro?.(2400, 200, .8, .22), sino = k => { const f = [0, 293.7, 370, 440][k] || 440; som.tom?.(f, f, 2.2, .07, 'triangle'); };
  /* acorde e vento de 0 a 1; f: até onde a luz abriu */
  o.toca = ({ acorde = 0, vento = 0, f = 0, pan = 0, torto = false }) => { if (!som.ctx || (!sm && acorde + vento === 0)) return; const s = liga(), t = som.ctx.currentTime; s.ac.gain.setTargetAtTime(acorde, t, .6); s.vento.gain.setTargetAtTime(vento * (.35 + MU.uRaj.value * .9), t, .25); s.bf.frequency.setTargetAtTime(300 + MU.uRaj.value * 620, t, .2); s.pan.pan?.setTargetAtTime(clamp(pan, -1, 1) * .7, t, .2); s.v.forEach(([e, l], i) => e.gain.setTargetAtTime(PARC[i][1] * ss(l - .25, l + .15, f) * (torto && i % 3 === 1 ? .6 : 1), t, .5)); };
  o.som = () => { const foto = S.fotos.includes('mc'), dev = !!S.devolvidos.mc; if (!foto || dev) o.toca({ acorde: .34, vento: .16, f: Math.max(o.fase, .05), torto: dev }); else o.toca({ acorde: visor.bateu ? 0 : .10, vento: .20, f: -.05 }); if (o.fase > .7 && o.fase < 3 && !(foto && !dev) && Math.random() < .004) som.passaro(); };
  o.somMuseu = (d, df, pp_, pq) => { const foto = S.fotos.includes('mc') && !S.devolvidos.mc; o.toca(foto ? { acorde: .05 + .32 * ss(14, 2, df), f: 1, pan: pq } : { acorde: .20 * ss(10, 1, d), vento: .20 * ss(11, 1, d), f: S.devolvidos.mc ? 3 : .55, pan: pp_ }); }; o.cala = () => o.toca({});

  /* ---------- usar, e dicas pra quem travou ---------- */
  o.usar = () => { if (Math.hypot(J.p.x, J.p.z) > 1.7) return null; const p = new V3(0, alt(0, 0) + 1.78, 0); if (!S.fotos.includes('mc')) return { p, f: () => abreVisor(LM) }; if (o.acordou && !S.devolvidos.mc) return { p, f: o.abreTraco }; return null; };
  o.dicas = (dt, diz, conta_) => { const v = S.visto; if (!S.fotos.includes('mc')) { if (!v.sol && J.p.z < 5 && conta_() > 16) diz('sol', 'Aqui o sol só sobe quando você para. A câmera está no cume.', 7); } else if (o.acordou && !S.devolvidos.mc && !v.pico && conta_() > 22) diz('pico', 'A montanha virou um vazio. Vá até o tripé.', 6); };
  o.dicaPorta = 'Tem outra luz no chão do museu. Abriu mais uma porta.';
  return o;
})();
