/* Ícones e tema claro/escuro. Carrega no topo da página, para a tela já abrir na cor certa.
   Ícones: desenhos do conjunto livre Lucide (licença ISC), embutidos para funcionar sem internet. */
const Icone = (() => {
  const D = {
    painel: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    pedidos: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
    medidor: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    calculo: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M16 14v4M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01"/>',
    calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/>',
    producao: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    cadastros: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/>',
    usuarios: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
    marca: '<path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.83-.44-1.12-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2zM13.5 6.5h.01M17.5 10.5h.01M8.5 7.5h.01M6.5 12.5h.01"/>',
    historico: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2"/>',
    ajuda: '<path d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    recolher: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M16 15l-3-3 3-3"/>',
    abrir: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M14 9l3 3-3 3"/>',
    claro: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    escuro: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
    auto: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    pessoa: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    busca: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    torno: '<rect x="2" y="5" width="5" height="12" rx="1"/><path d="M7 8h8v6H7M15 9.5h6v3h-6M11 21l1.5-4 1.5 4z"/>',
    fresa: '<rect x="8" y="2" width="8" height="6" rx="1"/><path d="M10 8h4l-1 6h-2zM7 18v-2h10v2M3 22v-4h18v4"/>',
    talher: '<path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3zm0 0v7"/>',
    caixa: '<path d="m21 8-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
    chave: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    folha: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7zM14 2v6h6M8 13h8M8 17h8"/>',
    alerta: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3zM12 9v4M12 17h.01"/>',
    raio: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    pontos: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    pausa: '<circle cx="12" cy="12" r="10"/><path d="M10 15V9M14 15V9"/>',
    tablet: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M12 18h.01"/>',
    ideia: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4"/>',
    imprimir: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    ordem: '<path d="m3 16 4 4 4-4M7 20V4M21 8l-4-4-4 4M17 4v16"/>',
    feito: '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
    maquina: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    planilha: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 9v12M15 9v12"/>',
    semnet: '<path d="M2 2l20 20M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5.2-2.7M19 12.9a10 10 0 0 0-2-1.5M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8A15 15 0 0 0 10.7 5M12 20h.01"/>',
    dados: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4"/>',
    instalar: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    seta: '<path d="M5 12h14M12 5l7 7-7 7"/>', volta: '<path d="M19 12H5M12 19l-7-7 7-7"/>'
  };
  return n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${D[n] || ''}</svg>`;
})();
const Tema = (() => {
  const K = 'mep_tema', L = ['claro', 'escuro', 'auto'], N = { claro: 'claro', escuro: 'escuro', auto: 'igual ao aparelho' }, mq = matchMedia('(prefers-color-scheme: dark)');
  let t = 'claro'; try { const g = localStorage.getItem(K); if (L.includes(g)) t = g; } catch (e) {}
  const prox = () => L[(L.indexOf(t) + 1) % 3], rot = () => `Tema ${N[t]}. Mudar para ${N[prox()]}`;
  const dentro = txt => Icone(t) + (txt ? `<span>Tema: ${N[t]}</span>` : '');
  function aplicar() {
    document.documentElement.dataset.tema = t === 'escuro' || (t === 'auto' && mq.matches) ? 'escuro' : 'claro';
    document.querySelectorAll('[data-tm]').forEach(b => { b.innerHTML = dentro(b.dataset.tm); b.title = rot(); b.setAttribute('aria-label', rot()); });
  }
  aplicar(); mq.addEventListener('change', aplicar); document.addEventListener('DOMContentLoaded', aplicar);
  addEventListener('storage', e => { if (e.key === K && L.includes(e.newValue)) { t = e.newValue; aplicar(); } });
  document.addEventListener('click', e => { if (!e.target.closest('[data-tm]')) return; t = prox(); try { localStorage.setItem(K, t); } catch (x) {} aplicar(); });
  // Botão com nome (dentro de janelas); na barra do topo ele é só o ícone.
  const botao = () => `<button type="button" class="bt cic" data-tm="1" title="${rot()}" aria-label="${rot()}">${dentro(1)}</button>`;
  return { botao };
})();
