/* Entrar, recuperar senha/PIN, trocar o provisório e aplicar a marca da empresa. Usado por todas as telas. */
const Entrada = (() => {
  const h = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), $ = s => document.querySelector(s);
  let marca = { empresa: 'MEP Usinagem', subtitulo: 'Carga Máquina', corTopo: '#12233b', corAcao: '#1f5fbf', logo: '', logoAlt: 48, logoNome: true }, pronto = null, login = '', ligar = null;
  try { marca = { ...marca, ...JSON.parse(localStorage.getItem('mep_marca') || '{}') }; } catch (e) {}
  // Texto claro ou escuro conforme a cor escolhida, para nunca ficar ilegível.
  const sobre = c => { const v = [1, 3, 5].map(i => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }), l = .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; return l > .3 ? '#17202e' : '#ffffff'; };
  function vestir(m) {
    if (m) { marca = { ...marca, ...m }; try { localStorage.setItem('mep_marca', JSON.stringify(marca)); } catch (e) {} }
    const r = document.documentElement.style; r.setProperty('--nav', marca.corTopo); r.setProperty('--navt', sobre(marca.corTopo)); r.setProperty('--ac', marca.corAcao); r.setProperty('--act', sobre(marca.corAcao));
    r.setProperty('--la', (marca.logoAlt || 48) + 'px'); document.title = marca.empresa + ' – ' + marca.subtitulo; document.querySelectorAll('.top .logo, .lado .logo, .ent .logo').forEach(l => l.innerHTML = logo()); document.querySelectorAll('.lado').forEach(l => { l.dataset.ini = marca.empresa.trim().slice(0, 1).toUpperCase(); l.classList.toggle('comlogo', !!marca.logo); });
  }
  // Sem logo, o nome aparece sempre.
  const logo = () => marca.logo && marca.logoNome === false ? `<img src="${h(marca.logo)}" alt="${h(marca.empresa)}">` : `${marca.logo ? `<img src="${h(marca.logo)}" alt="">` : ''}<span>${h(marca.empresa)}<small>${h(marca.subtitulo)}</small></span>`;
  function tela(corpo, fn) {
    const e = $('#entrada'); document.body.classList.add('fora'); e.hidden = false;
    e.innerHTML = `<form class="cx ent" novalidate><div class="logo">${logo()}</div>${window.MEP.LOCAL ? '<p class="tg wa">Simulador: dados fictícios</p>' : ''}${corpo}<p id="eErro" role="alert"></p>${Instalar.botao('bt cic insta')}</form>`;
    const f = e.querySelector('form'), bt = f.querySelector('.p');
    f.onsubmit = async ev => { ev.preventDefault(); if (bt.disabled) return; const t = bt.textContent; bt.disabled = true; bt.textContent = 'Aguarde…'; $('#eErro').textContent = ''; try { await fn(Object.fromEntries(new FormData(f))); } catch (x) { const p = $('#eErro'); if (p) p.textContent = x.message; } bt.disabled = false; bt.textContent = t; };
    f.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { login = f.elements.login?.value || login; ({ entrar, esqueci })[b.dataset.v](); });
    (f.querySelector('input:not([value]),input[value=""]') || f.querySelector('input'))?.focus();
  }
  const cp = (n, t, a = '', s = '') => `<label class="cp"><span>${t}</span><input name="${n}" ${a}>${s ? `<small>${s}</small>` : ''}</label>`;
  const seg = (n, t, ac, s) => cp(n, t, `type="password" autocomplete="${ac}" required`, s);
  const dica = 'Senha: pelo menos 8 caracteres. PIN de operador: de 4 a 6 números.';
  const foi = (r, manter) => { const u = Nuvem.abrirSessao(r, manter); if (u.trocar) return trocar(true); $('#entrada').hidden = true; $('#entrada').innerHTML = ''; document.body.classList.remove('fora'); pronto(u); };
  const dois = d => { if (d.novo !== d.novo2) throw Error('As duas digitações estão diferentes.'); };
  // l: { titulo, texto } na tela que liga o tablet. Fica guardado, para continuar igual ao voltar de "Esqueci".
  function entrar(msg, l) {
    if (l) ligar = l; const nota = [ligar?.texto, msg].filter(x => typeof x === 'string');
    tela(`<h1>${h(ligar?.titulo || 'Entrar')}</h1>${nota.map((x, i) => `<p class="sub"${i || !ligar ? ' role="status"' : ''}>${ligar && i ? `<b>${h(x)}</b>` : h(x)}</p>`).join('')}${cp('login', 'Usuário ou e-mail', `autocomplete="username" autocapitalize="none" value="${h(login)}" required`)}${seg('segredo', ligar ? 'Senha' : 'Senha ou PIN', 'current-password')}${ligar ? '' : '<label class="lin sub"><input type="checkbox" name="manter"> Manter conectado neste aparelho</label>'}<button class="bt p">${ligar ? 'Continuar' : 'Entrar'}</button><button type="button" class="lk" data-v="esqueci">${ligar ? 'Esqueci minha senha' : 'Esqueci minha senha ou PIN'}</button>`,
      async d => { if (!d.login.trim() || !d.segredo) throw Error('Preencha usuário e senha.'); login = d.login; foi(await Nuvem.api('entrar', { login: d.login, segredo: d.segredo, manter: !!d.manter }), !!d.manter); });
  }
  function esqueci() {
    tela(`<h1>Recuperar acesso</h1><p class="sub">Enviamos um código para o e-mail cadastrado.</p>${cp('login', 'Usuário ou e-mail', `autocomplete="username" autocapitalize="none" value="${h(login)}" required`)}<button class="bt p">Enviar código</button><button type="button" class="lk" data-v="entrar">Voltar</button>`,
      async d => { if (!d.login.trim()) throw Error('Informe o usuário ou e-mail.'); login = d.login; const r = await Nuvem.api('pedirCodigo', { login }); codigo(r.mensagem); });
  }
  function codigo(msg) {
    tela(`<h1>Digite o código</h1><p class="sub">${h(msg)}</p>${cp('codigo', 'Código de 6 números', 'inputmode="numeric" autocomplete="one-time-code" maxlength="6" required')}${seg('novo', 'Nova senha ou PIN', 'new-password', dica)}${seg('novo2', 'Repita', 'new-password')}<button class="bt p">Salvar e entrar</button><button type="button" class="lk" data-v="esqueci">Pedir outro código</button>`,
      async d => { dois(d); foi(await Nuvem.api('usarCodigo', { login, codigo: d.codigo, novo: d.novo })); });
  }
  function trocar(obrigada) {
    const op = Nuvem.usuario?.pin ?? Nuvem.usuario?.perfil === 'operador', n = op ? 'PIN' : 'senha';
    tela(`<h1>${obrigada ? `Crie ${op ? 'seu PIN' : 'sua senha'}` : `Trocar ${n}`}</h1>${obrigada ? '<p class="sub">A provisória só serve para este primeiro acesso.</p>' : seg('atual', op ? 'PIN atual' : 'Senha atual', 'current-password')}${seg('novo', op ? 'Novo PIN' : 'Nova senha', 'new-password', op ? 'De 4 a 6 números, sem sequência nem repetição.' : 'Pelo menos 8 caracteres.')}${seg('novo2', 'Repita', 'new-password')}<button class="bt p">Salvar</button><button type="button" class="lk" id="eSair">${obrigada ? 'Sair' : 'Cancelar'}</button>`,
      async d => { dois(d); foi(await Nuvem.api('trocarSegredo', { atual: d.atual, novo: d.novo })); });
    $('#eSair').onclick = async () => { if (obrigada) { await Nuvem.sair(); entrar(); } else { $('#entrada').hidden = true; document.body.classList.remove('fora'); } };
  }
  async function iniciar(fn) { pronto = fn; vestir(); Nuvem.api('publico').then(r => vestir(r.marca)).catch(() => {}); const u = Nuvem.usuario; if (!u) entrar(); else if (u.trocar) trocar(true); else { document.body.classList.remove('fora'); fn(u); } }
  return { iniciar, entrar, trocar, vestir, h };
})();
