/* Instalar como aplicativo. Carrega no topo da página, para não perder o convite do navegador.
   Botões: qualquer elemento com data-in. Só aparece onde dá para instalar e some depois de instalado. */
const Instalar = (() => {
  // O app do painel começa em index.html e não inclui a tela do operador, que é outro app.
  if (/\/$/.test(location.pathname)) history.replaceState(null, '', 'index.html' + location.search + location.hash);
  const op = /operador/.test(location.pathname), nome = op ? 'MEP Máquinas' : 'MEP Painel';
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const janelaApp = matchMedia('(display-mode: standalone)'), dentro = () => janelaApp.matches || navigator.standalone === true || window.top !== window;
  let convite = null;
  const pode = () => !dentro() && (!!convite || apple), direto = () => !dentro() && !!convite;
  const conteudo = () => Icone('instalar') + '<span>Instalar app</span>';
  // data-in="direto": só onde um toque já instala (no iPhone e no iPad o botão não teria como sumir).
  const ver = b => { b.hidden = !(b.dataset.in === 'direto' ? direto() : pode()); };
  const aplicar = () => document.querySelectorAll('[data-in]').forEach(b => { if (!b.firstChild) b.innerHTML = conteudo(); ver(b); });
  const botao = (classe = 'bt cic', tipo = '') => `<button type="button" class="${classe}" data-in="${tipo}" data-n="Instalar app"${(tipo === 'direto' ? direto() : pode()) ? '' : ' hidden'}>${conteudo()}</button>`;
  function passos() {
    const d = document.createElement('dialog'); let ligado = false; try { ligado = op && !!localStorage.getItem('mep_tablet'); } catch (e) {}
    d.innerHTML = `<form method="dialog"><h2>Instalar o ${nome}</h2><ol class="ins"><li>Toque em <b>Compartilhar</b>, o quadrado com a seta para cima. Se ele não aparecer, toque antes em <b>•••</b>.</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li><li>Toque em <b>Adicionar</b> e abra pelo ícone novo.</li></ol><p class="sub">${op ? `No iPhone e no iPad, o app guarda os dados separado do navegador. ${ligado ? 'Antes, confira no alto da tela se não há apontamento esperando envio. ' : ''}Um gestor precisa ligar o aparelho dentro do app.` : 'Na primeira vez, entre de novo com seu usuário e sua senha.'}</p><div class="fim"><button class="bt p">Entendi</button></div></form>`;
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; aplicar(); });
  addEventListener('appinstalled', () => { convite = null; aplicar(); });
  janelaApp.addEventListener('change', aplicar); document.addEventListener('DOMContentLoaded', aplicar);
  document.addEventListener('click', async e => {
    if (!e.target.closest('[data-in]')) return;
    if (!convite) return apple && passos();
    const c = convite; convite = null; try { await c.prompt(); await c.userChoice; } catch (x) {} aplicar(); // cada convite só vale uma vez; o navegador manda outro
  });
  return { botao, aplicar };
})();
