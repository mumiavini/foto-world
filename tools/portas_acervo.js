// Tira o retrato que aparece em cada porta do museu do Acervo e grava em
// experimentos/acervo/portas.js. Rode depois de mudar a cara de um dos lugares.
//
//   python3 -m http.server 8000          (na raiz do projeto, em outro terminal)
//   node tools/portas_acervo.js          (precisa do playwright)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const CASOS = [ // lugar, já fotografado?, câmera, o que ajustar antes
  ['za', 0, [.55, 1.55, 7.9, .02], j => { j.Z.barcoX = 34; }], ['za', 1, [.55, 1.55, 7.9, .02], () => { }],
  ['mc', 0, [-.9, 1.55, 6.2, .10], j => { j.M.fase = 1; }], ['mc', 1, [-.9, 1.55, 6.2, .06], () => { }],
  ['go', 0, [-1.5, 1.7, -2.5, -.10], () => { }], ['go', 1, [-1.2, 1.55, 6.4, -.02], j => { j.TB.acordou = true; j.TB.coisas[0].u.uPertoV.value = 1; }],
  ['pe', 0, [15.6, 1.6, -52, .10, 3.35], () => { }], ['pe', 1, [15.2, 1.6, -60, .02, 3.1], () => { }],
  ['ba', 0, [19.2, 1.5, 14, .06, .30], () => { }], ['ba', 1, [19.2, 1.5, 14, -.10, .30], () => { }],
  ['ne', 0, [1.4, 1.5, -5, .42, .06], () => { }], ['ne', 1, [1.4, 1.5, -5, .42, .06], () => { }],
  ['tu', 0, [.2, 1.5, 13.2, -.12, .03], () => { }], ['tu', 1, [.2, 1.5, 13.2, -.12, .03], () => { }]];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), out = {};
  for (const [id, foto, c, f] of CASOS) {
    const p = await b.newPage({ viewport: { width: 480, height: 450 } }); await p.goto('http://localhost:8000/experimentos/acervo/?teste&px=1&graf=alta'); await p.waitForFunction(() => document.title === 'pronto', null, { timeout: 120000 });
    const u = await p.evaluate(async ([id, foto, c, f]) => {
      const j = __j, m = j.MUNDOS.find(q => q.l.id === id); j.S.fotos = ['rd1', 'za', 'mc', 'go', 'pe', 'ba', 'ne'].filter(q => q !== id).concat(foto ? [id] : []); j.J.deitado = 0; j.modo = 'mundo'; await j.proMundo(m); (0, eval)('(' + f + ')')(j); j.passo(.001);
      const y = Math.max(m.cais(c[0], c[2]), 0); j.J.p.set(0, 0, 40); m.porta.g.visible = false; j.cam.position.set(c[0], y + c[1], c[2]); j.cam.rotation.set(c[3], c[4] || 0, 0, 'YXZ'); j.cam.fov = 50; j.cam.updateProjectionMatrix(); j.cam.updateMatrixWorld(); if (m.MU) m.MU.uLant.value.w = 0; j.quadro(); return j.renderer.domElement.toDataURL('image/jpeg', .84);
    }, [id, foto, c, f.toString()]);
    (out[id] = out[id] || [])[foto] = u; console.log(id, foto, Math.round(u.length / 1024) + ' KB'); await p.close();
  }
  fs.writeFileSync(path.join(__dirname, '../experimentos/acervo/portas.js'), '// gerado por tools/portas_acervo.js: o que se vê por cada porta do museu, antes e depois da foto\nwindow.PORTAS = ' + JSON.stringify(out) + ';\n'); await b.close();
})();
