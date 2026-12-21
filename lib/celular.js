/* Celular: esconder o HUD e jogar com o celular deitado.
 *
 * Compartilhado por todas as versões (raiz e experimentos/*), como o
 * lib/versoes.js: mexer aqui muda todas de uma vez.
 *
 * - botão "esconder" (só em tela de toque): some com o título e os
 *   botões de cima; o joystick e os botões de pular/ver continuam, mais
 *   transparentes. Um botãozinho 👁 no canto traz tudo de volta. Fica salvo.
 * - celular na horizontal (tela baixa): joystick, botões e topo menores,
 *   pra sobrar espaço pro jogo; no celular em pé, os botões de cima ficam
 *   mais compactos pra não ocuparem três linhas.
 */
(() => {
  if (!matchMedia('(pointer:coarse)').matches) return; // só no celular/tablet
  const CHAVE = 'foto-world-semhud';

  const css = document.createElement('style');
  css.textContent = `
body.semhud #hud,body.semhud #tools,body.semhud #camPanel,body.semhud #verPanel,body.semhud #lockhint,body.semhud #hint{display:none!important}
body.semhud #pad{opacity:.55}
#hudBack{position:fixed;top:calc(8px + env(safe-area-inset-top));right:calc(8px + env(safe-area-inset-right));z-index:6;width:44px;height:44px;padding:0;justify-content:center;font-size:20px;opacity:.6;background:rgba(255,255,255,.85)}
#hudBack[hidden]{display:none}
body.viewing #hudBack{display:none}
/* celular em pé: botões de cima mais compactos */
@media (max-width:520px){
  #tools{gap:6px}
  #tools .btn{font-size:16px;padding:4px 10px;min-height:40px}
  #hud{font-size:20px}
}
/* celular deitado (tela baixa): tudo menor, mais espaço pro jogo */
@media (orientation:landscape) and (max-height:520px){
  #hud{top:8px;left:calc(8px + env(safe-area-inset-left));font-size:18px}
  #tools{top:8px;right:calc(8px + env(safe-area-inset-right));gap:6px;flex-wrap:nowrap}
  #tools .btn{font-size:15px;padding:2px 10px;min-height:38px;white-space:nowrap}
  #pad{padding:0 calc(14px + env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left))}
  #joy{width:104px;height:104px}
  #knob{width:44px;height:44px;margin:-22px 0 0 -22px}
  #btns button{width:54px;height:54px;font-size:20px}
}`;
  document.head.appendChild(css);

  const tools = document.getElementById('tools');
  if (!tools) return;
  const esconder = document.createElement('button');
  esconder.className = 'btn'; esconder.id = 'hudBtn'; esconder.textContent = 'esconder';
  esconder.title = 'esconder os botões de cima e jogar com a tela limpa';
  tools.appendChild(esconder);

  const voltar = document.createElement('button');
  voltar.className = 'btn'; voltar.id = 'hudBack'; voltar.textContent = '👁';
  voltar.title = 'mostrar os botões de novo'; voltar.setAttribute('aria-label', 'mostrar os botões de novo');
  document.body.appendChild(voltar);

  const aplicar = sem => {
    document.body.classList.toggle('semhud', sem);
    voltar.hidden = !sem;
    try { localStorage.setItem(CHAVE, sem ? '1' : ''); } catch { }
  };
  esconder.addEventListener('click', () => aplicar(true));
  voltar.addEventListener('click', () => aplicar(false));
  let salvo = false; try { salvo = localStorage.getItem(CHAVE) === '1'; } catch { }
  aplicar(salvo);
})();
