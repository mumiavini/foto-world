/* Menu "versões": abas pra pular entre o jogo principal e os experimentos.
 *
 * Compartilhado por todas as versões (raiz e experimentos/*), então mexer
 * aqui muda o menu de todas de uma vez. A lista vem de
 * experimentos/experimentos.js (window.EXPERIMENTOS), que o
 * tools/experimentos.py mantém.
 */
(() => {
  const lista = window.EXPERIMENTOS || [];
  if (!lista.length) return; // sem experimentos, nada de menu

  // a raiz do site é a pasta acima de lib/, onde este arquivo está
  const raiz = new URL('../', document.currentScript.src);
  // links com index.html explícito: assim funciona também abrindo do disco
  const versoes = [
    { nome: 'principal', sobre: 'a versão publicada', url: new URL('index.html', raiz) },
    ...lista.map(e => ({ nome: e.nome || e.pasta, sobre: e.sobre || '', url: new URL(`experimentos/${e.pasta}/index.html`, raiz) })),
  ];
  const aqui = location.href.split(/[?#]/)[0].replace(/index\.html$/, '');
  const pasta = u => u.href.replace(/index\.html$/, '');
  const atual = versoes.slice(1).find(v => aqui.startsWith(pasta(v.url))) || versoes[0];

  const css = document.createElement('style');
  css.textContent = `
#verBtn.exp{border-style:dashed}
#verPanel{position:fixed;top:66px;right:12px;width:min(300px,calc(100vw - 24px));max-height:calc(100vh - 90px);overflow:auto;background:#fff;border:2.5px solid var(--ink,#111);border-radius:225px 15px 255px 15px/15px 255px 15px 225px;padding:12px 14px;display:grid;gap:8px;z-index:5}
#verPanel p{margin:0 0 2px;font-size:15px;opacity:.6}
#verPanel a{text-decoration:none;justify-content:space-between;gap:10px;width:100%}
#verPanel a small{font-size:14px;opacity:.6;text-align:right}
#verPanel a[aria-current]{background:#111;color:#fff}
#verPanel a[aria-current] small{opacity:.8}`;
  document.head.appendChild(css);

  const btn = document.createElement('button');
  btn.id = 'verBtn'; btn.className = 'btn';
  btn.textContent = atual === versoes[0] ? 'versões' : '🧪 ' + atual.nome;
  btn.title = 'trocar de versão do jogo';
  btn.setAttribute('aria-expanded', 'false');
  if (atual !== versoes[0]) btn.classList.add('exp');

  const panel = document.createElement('nav');
  panel.id = 'verPanel'; panel.hidden = true; panel.setAttribute('aria-label', 'versões do jogo');
  const dica = document.createElement('p');
  dica.textContent = 'versões do jogo';
  panel.appendChild(dica);
  for (const v of versoes) {
    const a = document.createElement('a');
    a.className = 'btn'; a.href = v.url.href;
    a.textContent = v.nome;
    if (v.sobre) { const s = document.createElement('small'); s.textContent = v.sobre; a.appendChild(s); }
    if (v === atual) a.setAttribute('aria-current', 'page');
    panel.appendChild(a);
  }

  const tools = document.getElementById('tools') || document.body;
  tools.insertBefore(btn, tools.firstChild);
  document.body.appendChild(panel);

  const camPanel = document.getElementById('camPanel');
  // com o botão a mais, no celular os botões quebram em duas linhas:
  // os painéis abrem logo abaixo deles, pra não cobrir nenhum
  const encaixar = el => { if (el && tools !== document.body) el.style.top = Math.round(tools.getBoundingClientRect().bottom + 8) + 'px'; };
  const abrir = on => {
    panel.hidden = !on; btn.setAttribute('aria-expanded', String(on));
    if (on) { encaixar(panel); if (camPanel) camPanel.hidden = true; }
  };
  btn.addEventListener('click', () => abrir(panel.hidden));
  const camBtn = document.getElementById('camBtn');
  if (camBtn) camBtn.addEventListener('click', () => { abrir(false); encaixar(camPanel); });
  addEventListener('resize', () => { encaixar(panel); encaixar(camPanel); });
  encaixar(camPanel);
  document.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn) abrir(false); });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) abrir(false); });
  // o jogo usa Enter/espaço/setas; dentro do menu o teclado é do menu
  addEventListener('keydown', e => {
    if (panel.hidden) return;
    if (e.key === 'Escape') { abrir(false); btn.focus(); e.stopPropagation(); return; }
    if (panel.contains(e.target) || e.target === btn) e.stopPropagation();
  }, true);
})();
