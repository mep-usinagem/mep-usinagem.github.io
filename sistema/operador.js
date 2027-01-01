/* Tela do operador no tablet de uso comum.
   O toque vale na hora: fica guardado no aparelho e segue para o servidor quando houver internet.
   O PIN não é guardado. Ele abre o "passe" da pessoa, que fica cifrado e assina cada apontamento. */
(() => {
  const $ = (s, e = document) => e.querySelector(s), h = Entrada.h, up = s => String(s ?? '').trim().toUpperCase(), cp = crypto.subtle, te = new TextEncoder();
  const L = { get: (k, p) => { try { return JSON.parse(localStorage.getItem(k)) ?? p; } catch (e) { return p; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del: k => localStorage.removeItem(k) };
  const nf = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), deHex = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16));
  // ?ver=1: aberto pelo painel, só para olhar. Usa a sessão do painel, não guarda nada e não registra nada.
  const PQ = new URLSearchParams(location.search), VER = PQ.get('ver') === '1';
  if (VER) { const M = {}; L.get = (k, p) => k in M ? structuredClone(M[k]) : p; L.set = (k, v) => { M[k] = structuredClone(v); return true; }; L.del = k => delete M[k]; M.mep_tablet = { nome: 'Visualização' }; }
  let tab = L.get('mep_tablet', null), base = L.get('mep_tab_base', null), desvio = L.get('mep_tab_relogio', 0), fixa = L.get('mep_tab_fixa', ''), maq = VER ? PQ.get('maq') : fixa || null, quem = null, toque = Date.now(), tent = 0, relogio = 0, enviando = false, denovo = false, sit = 'ok', ocupado = false, recarregar = false, buscou = false; // buscou: ao abrir a página traz tudo, mesmo sem mudança, porque o servidor pode ter sido atualizado
  const fila = () => L.get('mep_tab_fila', []), agora = () => Date.now() + desvio, OP = () => ({ ordem: false, refugo: true, parcial: true, obs: true, prazo: true, desfazer: true, ocioso: 90, alerta: 12, ...base?.op });
  const br = s => new Date((s - 25569) * 864e5).toISOString().slice(5, 10).split('-').reverse().join('/');

  /* ===== situação: o que o servidor disse + o que ainda está na fila deste tablet ===== */
  // Horas de cada pedido numa lista de toques, com a mesma conta do servidor (somar_): do iniciar/retomar até o próximo toque.
  const RODA = ['iniciar', 'retomar', 'preparar'];
  function soma(l, tipos = RODA) { const u = {}, r = {}; l.forEach(e => { const a = u[e.maq]; if (a && a.ped && tipos.includes(a.tipo)) r[a.ped] = (r[a.ped] || 0) + (Date.parse(e.quando) - Date.parse(a.quando)) / 36e5; u[e.maq] = e; }); return r; }
  const porHora = (a, b) => a.quando < b.quando ? -1 : a.quando > b.quando ? 1 : 0;
  function quadro() {
    const ja = new Set(base.eventos.map(e => e.id)), q = fila().map(x => JSON.parse(x.txt)), an = new Set(q.filter(e => e.tipo === 'anular').map(e => e.ref)), ult = {}, fora = new Set(), mais = {};
    const todos = [...base.eventos, ...q.filter(e => !ja.has(e.id))].filter(e => e.tipo !== 'anular' && !an.has(e.id)).sort(porHora); const pp = {}; todos.forEach(e => { const a = ult[e.maq]; pp[e.id] = e.tipo === 'parar' && (!!e.prep || (!!a && !!e.ped && a.ped === e.ped && (a.tipo === 'preparar' || pp[a.id]))); ult[e.maq] = e; }); // pp: parada feita durante a preparação
    q.forEach(e => { if (e.tipo === 'finalizar' && !an.has(e.id) && !ja.has(e.id)) e.parcial ? mais[e.ped] = (mais[e.ped] || 0) + e.qtd : fora.add(e.ped); });
    const ms = base.maquinas.map(m => { const e = ult[m.id], est = !e || e.tipo === 'finalizar' || (e.tipo === 'retomar' && !e.ped) ? 'livre' : e.tipo === 'parar' ? 'parada' : e.tipo === 'preparar' ? 'preparando' : 'produzindo'; return { ...m, e, est, pp: est === 'parada' && pp[e.id], ped: est === 'livre' ? '' : e.ped }; }), usados = new Set(ms.map(m => m.ped).filter(Boolean));
    // Horas do servidor + o que os toques ainda não enviados mudam + o que está rodando agora. Servidor antigo não manda horas: fica sem a barra.
    const s0 = soma([...base.eventos].sort(porHora)), s1 = soma(todos), p0 = soma([...base.eventos].sort(porHora), ['preparar']), p1 = soma(todos, ['preparar']), roda = {}, rp = {}; ms.forEach(m => { if (m.est !== 'produzindo' && m.est !== 'preparando') return; const x = Math.max(0, agora() - Date.parse(m.e.quando)) / 36e5; roda[m.ped] = (roda[m.ped] || 0) + x; if (m.est === 'preparando') rp[m.ped] = (rp[m.ped] || 0) + x; });
    const peds = base.pedidos.filter(p => !fora.has(p.id)).map(p => ({ ...p, feitas: p.feitas + (mais[p.id] || 0), horas: typeof p.horas === 'number' ? Math.max(0, p.horas + (s1[p.id] || 0) - (s0[p.id] || 0) + (roda[p.id] || 0)) : null, prep: typeof p.prep === 'number' ? Math.max(0, p.prep + (p1[p.id] || 0) - (p0[p.id] || 0) + (rp[p.id] || 0)) : 0 }));
    ms.forEach(m => m.fila = peds.filter(p => up(p.maq) === up(m.sigla) && !usados.has(p.id)));
    return { ms, peds };
  }

  // Tela de partida: a lista ou, se o tablet estiver preso a uma máquina, a própria máquina.
  const inicio = () => fixa && base?.maquinas.some(m => m.id === fixa) ? fixa : null;
  /* ===== telas ===== */
  const ES = { livre: '○ Livre', preparando: '◐ Preparando', produzindo: '▶ Produzindo', parada: '■ Parada' }, nomePed = x => `${x.op ? `OP ${h(x.op)}` : ''}${x.op && x.peca ? ' · ' : ''}${h(x.peca)}`;
  const longa = m => (m.est === 'produzindo' || m.est === 'preparando') && agora() - Date.parse(m.e.quando) > OP().alerta * 36e5;
  function pintar() {
    if (!tab) return; $('#hora').textContent = new Date(agora()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const n = fila().length, r = L.get('mep_tab_recusados', []).length; $('#sit').textContent = sit === 'sessao' ? '! Tablet desligado' : r ? `! ${r} para conferir` : sit === 'ok' && !n ? '✓ Tudo enviado' : sit === 'fora' ? `▲ Sem conexão${n ? ` · ${n} guardado${n > 1 ? 's' : ''}` : ''}` : 'Enviando…';
    if (!base) { $('main').innerHTML = `<div class="cx"><h1>Buscando as máquinas…</h1><p class="sub">O primeiro uso precisa de internet.</p></div>`; return; }
    const Q = quadro(), m = maq && Q.ms.find(x => x.id === maq); if (maq && !m) maq = null;
    if (VER) $('#sit').textContent = sit === 'sessao' || sit === 'fora' ? '▲ Sem dados novos' : 'Visualização';
    const av = VER ? '' : sit === 'sessao' ? `<div class="aviso"><span>Este tablet foi desligado do sistema. Os apontamentos continuam guardados aqui. Chame o gestor.</span><button class="bt" data-a="religar">Ligar de novo</button></div>` : '';
    $('main').innerHTML = av + (m ? vMaquina(m, Q) : `<div class="cab"><div><h1>Toque na sua máquina</h1></div>${Instalar.botao('bt cic', 'direto')}</div><div class="gq">${Q.ms.map(m => cartao(m, Q)).join('') || '<p class="cx">Nenhuma máquina ativa. O gestor cadastra em Cadastros.</p>'}</div>`);
  }
  // Peças do cartão: cor da situação, tempo e andamento
  const MOT = [[/turno/i, 'escuro'], [/refei|almo|janta|lanche|café/i, 'talher'], [/material|matéria/i, 'caixa'], [/ferramenta/i, 'chave'], [/programa\b|desenho/i, 'folha'], [/ajuste|setup|prepara/i, 'maquina'], [/prevent|programada/i, 'calendario'], [/manuten|quebr|conserto/i, 'alerta'], [/qualidade|medi|inspe/i, 'dados'], [/energia|luz/i, 'raio'], [/operador|falta de gente/i, 'pessoa']];
  const icMot = t => Icone((MOT.find(x => x[0].test(t)) || [0, 'pontos'])[1]), icMaq = t => Icone(/torno/i.test(t) ? 'torno' : /centro|fresa|fura/i.test(t) ? 'fresa' : 'maquina');
  const tempo = de => { const m = Math.max(0, Math.floor((agora() - Date.parse(de)) / 6e4)); return m < 60 ? `${m} min` : m < 2880 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${Math.floor(m / 1440)} dias`; }, durH = x => { const m = Math.floor(x * 60 + .01); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`; }; // um formato só de hora na tela toda, 6 h 40, arredondando para baixo como em tempo()
  // Na preparação a barra compara só com o tempo previsto dela; na produção, com o serviço todo.
  function andamento(p, pre) {
    if (!p) return ''; const tr = pre ? p.prep : p.horas, pv = pre ? p.hp : p.h, de = pre ? ' de preparação' : ''; let r = '';
    if (pre && !(pv > 0)) r += `<div class="bl"><span>${durH(tr)} de preparação, sem tempo previsto</span></div>`;
    if (Number.isFinite(tr) && pv > 0) { const t = Math.max(pv, tr), ex = tr - pv, pas = ex > 1 / 60; r += `<div class="an"><div class="bb" role="img" aria-label="${durH(tr)} trabalhadas de ${durH(pv)} previstas${de}"><i style="width:${Math.min(tr, pv) / t * 100}%"></i>${pas ? `<i class="ps" style="width:${ex / t * 100}%"></i>` : ''}</div><div class="bl"><span>${durH(tr)} de ${durH(pv)} ${de ? 'de preparação' : 'previstas'}</span>${pas ? `<b>▲ passou ${durH(ex)}</b>` : `<b>${Math.round(tr / pv * 100)}%</b>`}</div></div>`; }
    if (!pre && p.prep > 1 / 60) r += `<div class="bl"><span>Inclui ${durH(p.prep)} de preparação</span></div>`;
    if (p.qtd && p.feitas) r += `<div class="bl"><span>${nf(p.feitas)} de ${nf(p.qtd)} peças prontas</span></div>`; return r;
  }
  function cartao(m, Q) {
    const p = Q.peds.find(x => x.id === m.ped), px = m.fila[0];
    return `<button class="mq ${m.est}" data-a="maq" data-v="${h(m.id)}"><span class="to"><span class="qi">${icMaq(m.tipo)}</span><span><b class="sg">${h(m.sigla)}</b><span class="nm">${h(m.nome)}</span></span><span class="es">${ES[m.est]}</span></span>${m.est === 'livre' ? `<span class="mm"><small>${px ? 'Próximo' : 'Fila'}</small><b>${px ? nomePed(px) : 'Sem pedidos'}</b>${px ? `<span>${[px.h ? durH(px.h) : '', m.fila.length > 1 ? `mais ${m.fila.length - 1} na fila` : ''].filter(Boolean).join(' · ')}</span>` : ''}</span>` : `<span class="gt"><small>${{ produzindo: 'Produzindo', preparando: 'Preparando', parada: 'Parada' }[m.est]} há</small> ${tempo(m.e.quando)}</span><span class="mm">${m.est === 'parada' ? `<b>${h(m.e.motivo)}</b>` : ''}${m.ped ? `<span>${nomePed(m.e)}</span>` : ''}</span><span class="qm"><i aria-hidden="true">${h(inic(m.e.nome || '?'))}</i>${h((m.e.nome || '').split(' ')[0])}${longa(m) ? '<b>▲ confira</b>' : ''}</span><span class="pe">${andamento(p, m.est === 'preparando' || m.pp)}</span>`}</button>`;
  }
  function vMaquina(m, Q) {
    const p = Q.peds.find(x => x.id === m.ped), o = OP(), px = m.fila[0], bt = (a, ic, t, c = '', s = '', v = '') => `<button class="bt bg ${c}" data-a="${a}" data-v="${h(v)}">${ic}<span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></button>`;
    const dados = p => [p.qtd ? `${p.feitas ? `faltam ${nf(Math.max(0, p.qtd - p.feitas))} de ${nf(p.qtd)}` : nf(p.qtd)} peças` : '', p.h ? `${durH(p.h)} previstas` : '', o.prazo && p.prazo ? `entrega ${br(p.prazo)}` : ''].filter(Boolean).join(' · ');
    const heroi = `<section class="est ${m.est}"><div class="to"><span class="qi">${icMaq(m.tipo)}</span><div><h1>${h(m.sigla)}</h1><div class="nm">${h(m.nome)}</div></div><span class="es">${ES[m.est]}</span></div>${m.est === 'livre' ? (px ? `<div class="pc"><small>Próximo serviço</small><b>${nomePed(px)}</b></div><div>${dados(px)}</div>` : '<div class="pc"><b>Nenhum pedido na fila</b></div><div>Fale com o gestor.</div>') : `<div class="gt">${tempo(m.e.quando)}<small>${m.est === 'parada' ? h(m.e.motivo) : 'desde o último toque'}</small></div>${m.ped ? `<div class="pc"><b>${nomePed(m.e)}</b></div>` : ''}<div>${h(m.e.nome)}</div>${andamento(p, m.est === 'preparando' || m.pp)}`}${longa(m) ? `<p class="lo">▲ ${m.est === 'preparando' ? 'Preparando' : 'Produzindo'} há mais de ${nf(o.alerta)} horas. Se a máquina parou nesse meio-tempo, avise o gestor.</p>` : ''}</section>`;
    const acoes = m.est === 'produzindo' ? bt('parar', '■', 'Parar', 'vm', 'e dizer o motivo') + bt('finalizar', '✓', 'Finalizar', 'p', 'e contar as peças') : m.est === 'preparando' ? bt('iniciar', '▶', 'Começar a produzir', 'vd un') + bt('parar', '■', 'Parar', 'md') + bt('devolver', '↩', 'Devolver à fila', 'md') : m.pp ? bt('preparar', '◐', 'Voltar a preparar', 'am un') + bt('devolver', '↩', 'Devolver à fila', 'md') + bt('parar', '■', 'Mudar o motivo', 'md') : m.est === 'parada' ? bt('retomar', '▶', m.ped ? 'Voltar a produzir' : 'Liberar máquina', 'vd un') + (m.ped ? bt('finalizar', '✓', 'Finalizar', 'md') : '') + bt('parar', '■', 'Mudar o motivo', 'md') : (px ? m.prep ? bt('preparar', '◐', 'Preparar', 'am un', nomePed(px), px.id) + bt('iniciar', '▶', 'Iniciar direto', 'md', '', px.id) : bt('iniciar', '▶', 'Iniciar', 'vd un', nomePed(px), px.id) : '') + bt('parar', '■', 'Registrar parada', 'md');
    const resto = m.est === 'livre' ? m.fila.slice(1) : m.fila;
    return `<div class="cab"><button class="bt cic" data-a="voltar">${Icone('volta')} Todas as máquinas</button>${quem ? `<span class="sub">${h(quem.nome)}</span>` : ''}</div>${heroi}<div class="gb">${acoes}</div>
    ${resto.length ? `<h2>${m.est === 'livre' ? 'Também na fila' : 'Depois deste'}</h2>${resto.map((p, i) => `<div class="fl"><span class="po">${i + (m.est === 'livre' ? 2 : 1)}º</span><div><b>${nomePed(p)}</b><br><span class="sub">${dados(p)}</span></div>${o.ordem || m.est !== 'livre' ? '' : `<button class="bt" data-a="${m.prep ? 'preparar' : 'iniciar'}" data-v="${h(p.id)}">${m.prep ? '◐ Preparar' : '▶ Iniciar'}</button>`}</div>`).join('')}` : ''}`;
  }
  // Confirmação grande, na cor do que foi feito. Some sozinha ou com um toque; o Desfazer continua no aviso de baixo.
  let tf; function feito(cor, nome, msg, det, fn) {
    $('.ft')?.remove(); clearTimeout(tf); const e = document.createElement('div'); e.className = `ft ${cor}`; e.setAttribute('role', 'status');
    e.innerHTML = `<div>${Icone(cor === 'parada' ? 'pausa' : 'feito')}<h1>${h(nome)}</h1><p>${h(msg)}</p>${det ? `<p class="de">${h(det)}</p>` : ''}<div class="gb">${fn ? '<button class="bt" data-d>Desfazer</button>' : ''}<button class="bt">Pronto</button></div></div>`;
    const sai = () => { clearTimeout(tf); e.remove(); if (fn) toast(`${nome}: ${msg}`, fn); }; e.onclick = z => { if (z.target.closest('[data-d]')) { clearTimeout(tf); e.remove(); fn(); } else sai(); }; document.body.append(e); tf = setTimeout(sai, 5000);
  }
  let tt; function toast(m, fn) { $('.ts')?.remove(); const e = document.createElement('div'); e.className = 'ts'; e.setAttribute('role', 'status'); e.innerHTML = `<span>${h(m)}</span>${fn ? '<button>Desfazer</button>' : ''}`; if (fn) $('button', e).onclick = () => { e.remove(); fn(); }; document.body.append(e); clearTimeout(tt); tt = setTimeout(() => e.remove(), fn ? 12000 : 6000); }

  /* ===== janelas: cada uma devolve a resposta, ou null se cancelar ===== */
  const dl = $('dialog'); let fecha = null;
  function janela(html, liga) { return new Promise(ok => { if (dl.open) dl.close(); fecha?.(null); fecha = v => { fecha = null; if (dl.open) dl.close(); ok(v); }; dl.innerHTML = `<form method="dialog" novalidate>${html}</form>`; const f = $('form', dl), fim = fecha; f.onsubmit = e => e.preventDefault(); f.querySelectorAll('[data-x]').forEach(b => b.onclick = () => fim(null)); liga(f, fim); dl.showModal(); }); }
  dl.addEventListener('cancel', e => { e.preventDefault(); fecha?.(null); });
  const canc = '<button type="button" class="bt" data-x>Cancelar</button>';
  const inic = n => n.trim().split(/\s+/).filter((x, i, a) => !i || i === a.length - 1).map(x => x[0]).join('').toUpperCase();
  const escolher = (t, l) => janela(`<h2>${t}</h2><div class="esc">${l.map((x, i) => `<button type="button" class="bt gt2" data-i="${i}"><i>${h(inic(x))}</i>${h(x)}</button>`).join('')}</div><div class="fim">${canc}</div>`, (f, ok) => f.querySelectorAll('[data-i]').forEach(b => b.onclick = () => ok(+b.dataset.i)));
  // Teclado grande de PIN. Quem usa senha recebe um campo de texto.
  const pedirSegredo = (t, sub, pin, conferir) => janela(`<h2 style="text-align:center">${h(t)}</h2><p class="sub" style="text-align:center">${sub}</p>${pin ? `<div class="pt"></div><p id="erro" role="alert"></p><div class="tc">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'Apagar', 0, 'OK'].map(k => `<button type="button" class="bt ${k === 'OK' ? 'p' : ''}" data-k="${k}" ${isNaN(k) ? 'style="font-size:20px"' : ''}>${k}</button>`).join('')}</div>` : '<label class="cp"><span>Senha</span><input type="password" name="s" autocomplete="off"></label><p id="erro" role="alert"></p>'}<div class="fim">${canc}${pin ? '' : '<button type="button" class="bt p" data-k="OK">Entrar</button>'}</div>`, (f, ok) => {
    let v = '', indo = false; const er = $('#erro', f), pt = $('.pt', f), mostra = () => { if (pt) pt.innerHTML = Array.from({ length: Math.max(4, v.length) }, (_, i) => `<i class="${i < v.length ? 'on' : ''}"></i>`).join(''); };
    const tecla = async k => {
      if (indo) return; toque = Date.now();
      if (k === 'Apagar') v = v.slice(0, -1); else if (k === 'OK') { const s = pin ? v : f.elements.s.value; if (!s) return; indo = true; er.style.color = 'var(--t2)'; er.textContent = 'Conferindo…'; try { ok(await conferir(s)); } catch (e) { er.style.color = ''; er.textContent = e.message; v = ''; if (!pin) f.elements.s.value = ''; } indo = false; } else if (v.length < 6) { v += k; er.textContent = ''; } mostra();
    };
    f.querySelectorAll('[data-k]').forEach(b => b.onclick = () => tecla(b.dataset.k)); f.onsubmit = e => { e.preventDefault(); tecla('OK'); };
    f.onkeydown = e => { if (pin && /^\d$/.test(e.key)) tecla(e.key); else if (pin && e.key === 'Backspace') tecla('Apagar'); else if (e.key === 'Enter') { e.preventDefault(); tecla('OK'); } }; mostra();
  });

  /* ===== quem está apontando ===== */
  function chaveAparelho() { // fica presa ao navegador deste tablet: não dá para copiar
    return new Promise((ok, no) => { const a = indexedDB.open('mep_tablet', 1); a.onupgradeneeded = () => a.result.createObjectStore('k'); a.onerror = () => no(a.error); a.onsuccess = async () => { try { const d = a.result, le = () => new Promise((o, n) => { const r = d.transaction('k').objectStore('k').get('c'); r.onsuccess = () => o(r.result); r.onerror = () => n(r.error); }); let k = await le(); if (!k) { const nova = await cp.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); await new Promise((o, n) => { const t = d.transaction('k', 'readwrite'); t.objectStore('k').add(nova, 'c'); t.oncomplete = o; t.onerror = t.onabort = () => n(t.error); }).catch(() => {}); k = await le(); } d.close(); ok(k); } catch (e) { no(e); } }; });
  }
  async function chave(seg, sal) { const b = await cp.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: deHex(sal), iterations: 200000 }, await cp.importKey('raw', te.encode(seg), 'PBKDF2', false, ['deriveBits']), 256); return cp.importKey('raw', await cp.sign('HMAC', await chaveAparelho(), b), 'AES-GCM', false, ['encrypt', 'decrypt']); }
  async function guardarPasse(id, seg, token, v) { const sal = hex(crypto.getRandomValues(new Uint8Array(16))), iv = hex(crypto.getRandomValues(new Uint8Array(12))), c = hex(await cp.encrypt({ name: 'AES-GCM', iv: deHex(iv) }, await chave(seg, sal), te.encode(token))), t = L.get('mep_tab_passes', {}); t[id] = { sal, iv, c, v, em: Date.now() }; L.set('mep_tab_passes', t); }
  async function abrirPasse(g, seg) { try { return new TextDecoder().decode(await cp.decrypt({ name: 'AES-GCM', iv: deHex(g.iv) }, await chave(seg, g.sal), deHex(g.c))); } catch (e) { return null; } }
  const api = (acao, d = {}, seg = 60) => { let t; return Promise.race([VER ? Nuvem.api('verTablet', d) : Nuvem.api(acao, { token: tab.token, ...d }), new Promise((_, n) => t = setTimeout(() => n(Object.assign(Error('Sem conexão com o servidor.'), { rede: true })), seg * 1000))]).finally(() => clearTimeout(t)); };
  async function noServidor(o, seg) {
    const r = await api('identificar', { uid: o.id, pin: seg }, 20); if (r.usuario.trocar) return { trocar: r.token };
    await guardarPasse(o.id, seg, r.token, r.usuario.v); return { token: r.token };
  }
  async function conferir(o, seg) {
    const er = L.get('mep_tab_erros', {}), x = er[o.id] || { n: 0, ate: 0 }; if (x.ate > Date.now()) throw Error(`Muitas tentativas. Espere ${Math.ceil((x.ate - Date.now()) / 6e4)} min.`);
    const g = L.get('mep_tab_passes', {})[o.id], vale = g && g.v === o.v, certo = () => { delete er[o.id]; L.set('mep_tab_erros', er); }, errou = () => { x.n++; if (x.n >= 5) { x.n = 0; x.ate = Date.now() + 3e5; } er[o.id] = x; L.set('mep_tab_erros', er); };
    if (vale) { const t = await abrirPasse(g, seg); if (t) { certo(); if (Date.now() - g.em > 10 * 864e5) noServidor(o, seg).catch(() => {}); return { token: t }; } }
    try { const r = await noServidor(o, seg); certo(); return r; } catch (e) {
      if (!e.rede) { if (!e.sessao) errou(); throw e.sessao ? Error('Este tablet foi desligado do sistema. Chame o gestor.') : e; }
      if (vale) { errou(); throw Error('PIN ou senha incorretos.'); }
      throw Error(g ? 'Seu PIN mudou. Conecte o tablet à internet para entrar.' : 'Sem internet. Seu primeiro acesso neste tablet precisa de conexão.');
    }
  }
  async function identificar() {
    if (VER) return quem = { id: '', nome: 'Operador', token: '' }; if (quem) return quem; const l = base.operadores; if (!l.length) { toast('Nenhum operador cadastrado. Chame o gestor.'); return null; }
    let o = l[0]; if (l.length > 1) { const i = await escolher('Quem é você?', l.map(x => x.nome)); if (i === null) return null; o = l[i]; }
    let r = await pedirSegredo(o.nome, o.pin ? 'Digite seu PIN' : 'Digite sua senha', o.pin, s => conferir(o, s)); if (!r) return null;
    if (r.trocar) {
      const a = await pedirSegredo('Crie ' + (o.pin ? 'seu PIN' : 'sua senha'), o.pin ? 'De 4 a 6 números, sem sequência nem repetição.' : 'Pelo menos 8 caracteres.', o.pin, async s => s); if (!a) return null;
      r = await pedirSegredo('Repita', o.pin ? 'Digite o mesmo PIN outra vez' : 'Digite a mesma senha outra vez', o.pin, async s => { if (s !== a) throw Error('Não é igual ao primeiro. Cancele para recomeçar.'); const n = await api('trocarSegredo', { token: r.trocar, novo: s, manter: true }); o = { ...o, v: n.usuario.v }; await guardarPasse(o.id, s, n.token, n.usuario.v); const b = base.operadores.find(y => y.id === o.id); if (b) b.v = o.v; return { token: n.token }; }); if (!r) return null;
    }
    return quem = { id: o.id, nome: o.nome, token: r.token };
  }
  async function assinar(token, txt) { const k = hex(await cp.digest('SHA-256', te.encode(token))); return hex(await cp.sign('HMAC', await cp.importKey('raw', te.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), te.encode(txt))); }

  /* ===== apontar ===== */
  async function lancar(q, m, tipo, x = {}) {
    const ult = quadro().ms.find(y => y.id === m.id)?.e, id = crypto.randomUUID();
    const e = { id, quando: new Date(Math.max(agora(), ult ? Date.parse(ult.quando) + 1 : 0)).toISOString(), tipo, maq: m.id, ped: m.ped || '', op: m.ped ? m.e.op : '', peca: m.ped ? m.e.peca : '', uid: q.id, nome: q.nome, ...x }, txt = JSON.stringify(e), ass = await assinar(q.token, txt);
    if (!L.set('mep_tab_fila', [...fila(), { id, txt, ass }])) throw Error('O tablet está sem espaço para guardar. Chame o gestor.');
    enviar(); return e;
  }
  async function acao(tipo, v) {
    if (ocupado) return; ocupado = true;
    try {
      const id = maq, ver = () => quadro().ms.find(x => x.id === id), antes = ver().e?.id; const q = await identificar(); if (!q) return pintar();
      const m = ver(); if (!m || m.e?.id !== antes) { pintar(); return toast('A situação da máquina mudou. Confira e toque de novo.'); }
      let x = {}, msg = '', volta = false;
      if (tipo === 'preparar') msg = v ? 'Preparação iniciada.' : 'Preparação retomada.'; if (tipo === 'iniciar') msg = 'Produção iniciada.';
      if (tipo === 'devolver') { tipo = 'finalizar'; volta = true; x = { qtd: 0, refugo: 0, parcial: true }; msg = 'Pedido devolvido à fila.'; }
      else if ((tipo === 'iniciar' || tipo === 'preparar') && v) { const p = m.fila.find(y => y.id === v); if (!p) { pintar(); return toast('Este pedido saiu da fila desta máquina.'); } x = { ped: p.id, op: p.op, peca: p.peca }; }
      if (tipo === 'parar') { const r = await jParar(); if (!r) return pintar(); x = r; msg = 'Parada registrada.'; }
      if (tipo === 'retomar') msg = m.ped ? 'Produção retomada.' : 'Máquina liberada.';
      if (tipo === 'finalizar' && !volta) { const r = await jFinalizar(m); if (!r) return pintar(); x = r; msg = r.parcial ? 'Quantidade registrada. O pedido continua na fila.' : 'Pedido finalizado.'; }
      if (ver()?.e?.id !== antes) { pintar(); return toast('A situação da máquina mudou. Confira e toque de novo.'); }
      if (VER) { maq = quem = null; pintar(); scrollTo(0, 0); return feito('', m.sigla, msg, 'Visualização: nada foi registrado.', null); }
      const e = await lancar(q, m, tipo, x), nome = m.sigla; maq = inicio(); quem = null; pintar(); scrollTo(0, 0);
      feito({ iniciar: 'produzindo', preparar: 'preparando', retomar: m.ped ? 'produzindo' : 'livre', parar: 'parada' }[tipo] || 'livre', nome, msg, tipo === 'parar' ? x.motivo : tipo === 'finalizar' && !volta ? `${nf(x.qtd)} ${x.qtd === 1 ? 'peça boa' : 'peças boas'}${x.refugo ? `, ${nf(x.refugo)} perdida${x.refugo > 1 ? 's' : ''}` : ''}` : e.ped ? `${e.op ? `OP ${e.op} · ` : ''}${e.peca}` : '', OP().desfazer ? async () => { try { const a = quadro().ms.find(y => y.id === m.id); if (a?.e?.id !== e.id) return toast('Já houve outro apontamento nesta máquina.'); await lancar(q, a, 'anular', { ref: e.id, ped: e.ped, op: e.op, peca: e.peca }); pintar(); toast('Desfeito.'); } catch (z) { toast(z.message); } } : null);
    } catch (e) { toast(e.message); } finally { ocupado = false; }
  }
  async function jParar() {
    const l = base.motivos, o = OP(); return janela(`<h2>Por que parou?</h2><div class="esc mo">${l.map((x, i) => `<button type="button" class="bt" data-i="${i}">${icMot(x)}<span>${h(x)}</span></button>`).join('')}</div>${o.obs ? '<label class="cp" hidden><span>Observação. Escreva e depois toque no motivo.</span><input name="obs" maxlength="200" autocomplete="off"></label>' : ''}<div class="fim">${o.obs ? '<button type="button" class="bt" id="ob">+ Observação</button>' : ''}${canc}</div>`, (f, ok) => { const b = $('#ob', f); if (b) b.onclick = () => { b.hidden = true; f.elements.obs.closest('label').hidden = false; f.elements.obs.focus(); }; f.querySelectorAll('[data-i]').forEach(b => b.onclick = () => ok({ motivo: l[+b.dataset.i], obs: f.elements.obs?.value.trim() || '' })); });
  }
  // Teclado grande de números: toque no campo e digite. O primeiro número troca o que estava escrito.
  function jFinalizar(m) {
    const p = quadro().peds.find(x => x.id === m.ped), falta = p?.qtd ? Math.max(0, p.qtd - p.feitas) : null, o = OP(), campo = (k, t) => `<button type="button" class="nu" data-c="${k}"><span>${t}</span><b></b></button>`;
    return janela(`<h2>Quantas peças?</h2><p class="sub">${nomePed(m.e)}${p?.qtd ? ` · pedido de ${nf(p.qtd)}${p.feitas ? `, ${nf(p.feitas)} já prontas` : ''}` : ''}</p><div class="fz"><div>${campo('qtd', 'Boas, feitas agora')}${o.refugo ? campo('refugo', 'Perdidas (refugo)') : ''}<p id="erro" role="status"></p></div><div class="tc">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '−1', 0, 'Apagar'].map(k => `<button type="button" class="bt" data-k="${k}" ${k === 'Apagar' ? 'style="font-size:18px"' : ''}>${k}</button>`).join('')}</div></div><div class="fim">${canc}<button type="button" class="bt" data-p="1">Ainda faltam peças</button><button type="button" class="bt p" data-p="">✓ Pedido concluído</button></div>`, (f, ok) => {
      const v = { qtd: falta === null ? '' : String(falta), refugo: '0' }; let c = 'qtd', novo = true; const er = $('#erro', f);
      const ve = () => { f.querySelectorAll('[data-c]').forEach(b => { const s = b.dataset.c; $('b', b).textContent = v[s] === '' ? '–' : nf(+v[s]); b.classList.toggle('on', s === c); b.setAttribute('aria-pressed', s === c); }); const q = +v.qtd; $('[data-p="1"]', f).hidden = !o.parcial || (falta !== null && q >= falta); er.style.color = 'var(--t2)'; er.textContent = falta !== null && v.qtd !== '' && q < falta ? `Faltam ${nf(falta - q)} para completar.` : falta !== null && q > falta ? `São ${nf(q - falta)} a mais que o pedido.` : ''; };
      const tecla = k => { toque = Date.now(); if (k === 'Apagar') v[c] = novo ? '' : v[c].slice(0, -1); else if (k === '−1') v[c] = String(Math.max(0, +v[c] - 1)); else if (novo || v[c] === '0') v[c] = k; else if (v[c].length < 7) v[c] += k; novo = false; ve(); };
      f.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { c = b.dataset.c; novo = true; ve(); }); f.querySelectorAll('[data-k]').forEach(b => b.onclick = () => tecla(b.dataset.k)); f.onkeydown = e => { if (/^\d$/.test(e.key)) tecla(e.key); else if (e.key === 'Backspace') tecla('Apagar'); };
      f.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { if (v.qtd === '') { er.style.color = ''; er.textContent = 'Digite quantas peças boas foram feitas.'; return; } ok({ qtd: +v.qtd, refugo: +v.refugo || 0, parcial: !!b.dataset.p }); }); ve();
    });
  }

  /* ===== conversa com o servidor ===== */
  function receber(r, t0) {
    const d = r.agora - (t0 + Date.now()) / 2; if (Math.abs(d - desvio) > 1500) { desvio = Math.round(d); L.set('mep_tab_relogio', desvio); } if (r.igual) return;
    base = { rev: r.rev, op: r.op, motivos: r.motivos, marca: r.marca, eventos: r.eventos, maquinas: r.maquinas, operadores: r.operadores, pedidos: r.pedidos }; L.set('mep_tab_base', base); Entrada.vestir(r.marca);
    const p = L.get('mep_tab_passes', {}), v = new Set(r.operadores.map(o => o.id)); for (const k in p) if (!v.has(k)) delete p[k]; L.set('mep_tab_passes', p);
  }
  async function enviar() {
    if (!tab) return; if (enviando) { denovo = true; return; } enviando = true; denovo = false; clearTimeout(relogio);
    const vez = async () => {
      try {
        do {
          const q = fila().slice(0, 50), t0 = Date.now(); if (q.length && sit === 'ok') { sit = 'enviando'; pintarSeDer(); }
          const r = q.length ? await api('apontar', { itens: q }) : await api('tablet', { rev: buscou ? base?.rev ?? -1 : -1 }); receber(r, t0); buscou = true;
          if (q.length) { const f = new Set([...r.aceitos, ...r.recusados.map(x => x.id)]); if (r.recusados.length) L.set('mep_tab_recusados', [...L.get('mep_tab_recusados', []), ...r.recusados.map(x => ({ ...x, txt: q.find(y => y.id === x.id)?.txt }))]); L.set('mep_tab_fila', fila().filter(x => !f.has(x.id))); if (!f.size) throw Error('Resposta inesperada.'); }
        } while (fila().length); tent = 0; sit = 'ok';
      } catch (e) { tent++; sit = e.sessao ? 'sessao' : 'fora'; }
    };
    await (navigator.locks ? navigator.locks.request('mep-tablet', vez) : vez()); enviando = false; pintarSeDer();
    relogio = setTimeout(enviar, denovo && sit === 'ok' ? 50 : sit === 'ok' ? (base?.marca?.intervalo || 60) * 1000 : Math.min(60000, 3000 * 2 ** Math.min(tent, 5)));
  }
  const pintarSeDer = () => { if (!dl.open) pintar(); };

  /* ===== ligar o tablet (uma vez, por quem tem permissão) ===== */
  const LIGAR = { titulo: 'Ligar este aparelho', texto: 'Um gestor ou administrador entra aqui uma única vez, com a senha dele. O PIN do operador vem depois, ao tocar na máquina.' };
  function ligar() {
    document.body.classList.add('fora');
    Entrada.iniciar(async u => {
      document.body.classList.remove('fora'); $('main').innerHTML = '';
      if (!(u.perms || []).includes('tablets')) { await Nuvem.sair(); Entrada.entrar('Este acesso é de operador e está certo, mas ainda não vale aqui: primeiro um gestor ou administrador precisa ligar o aparelho.', LIGAR); return; }
      // Nome pronto e sem repetição, para ligar com um toque só.
      const d = new Date(), z = x => String(x).padStart(2, '0'), nome = `${Math.min(screen.width, screen.height) < 600 ? 'Celular' : 'Tablet'} ${z(d.getDate())}/${z(d.getMonth() + 1)} ${z(d.getHours())}h${z(d.getMinutes())}`;
      const r = await janela(`<h2>Dê um nome a este aparelho</h2><p class="sub">Depois disso, seu acesso sai deste aparelho e ele passa a servir só para apontar.</p><br><label class="cp"><span>Nome do aparelho</span><input name="n" maxlength="40" value="${h(nome)}"><small>É o nome do aparelho, não da pessoa. Pode deixar assim ou trocar por “Tablet do torno”.</small></label><p id="erro" role="alert"></p><div class="fim">${canc}<button type="button" class="bt p" id="lg">Ligar</button></div>`, (f, ok) => { $('#lg', f).onclick = async () => { const b = $('#lg', f); if (b.disabled) return; b.disabled = true; try { ok(await Nuvem.api('ligarTablet', { nome: f.elements.n.value })); } catch (e) { $('#erro', f).textContent = e.message; b.disabled = false; } }; });
      await Nuvem.sair(); if (!r) return ligar();
      tab = { token: r.token, id: r.usuario.id, nome: r.usuario.nome }; L.set('mep_tablet', tab); navigator.storage?.persist?.(); comecar();
    });
    if (!Nuvem.usuario) Entrada.entrar(undefined, LIGAR);
  }
  function sobre() { if (VER) return toast('Visualização do painel. Nada é registrado.'); const n = fila().length, r = L.get('mep_tab_recusados', []); janela(`<h2>${h(tab.nome)}</h2><p>${n ? `${n} apontamento${n > 1 ? 's' : ''} guardado${n > 1 ? 's' : ''} neste tablet, esperando a internet. Pode continuar usando.` : 'Todos os apontamentos já foram enviados.'}</p>${r.length ? `<br><div class="aviso"><span>O sistema não aceitou ${r.length}. Mostre ao gestor:<br>${r.map(x => { let e = {}; try { e = JSON.parse(x.txt); } catch (z) {} return `${h(e.nome)} · ${h(e.tipo)} · ${nomePed(e)} · ${e.quando ? new Date(e.quando).toLocaleString('pt-BR') : ''}: ${h(x.erro)}`; }).join('<br>')}</span></div><button type="button" class="bt" id="vi">O gestor já viu</button>` : ''}${base ? `<br><label class="cp"><span>Este tablet mostra</span><select id="fx"><option value="">Todas as máquinas</option>${base.maquinas.map(m => `<option value="${h(m.id)}" ${m.id === fixa ? 'selected' : ''}>Só a ${h(m.sigla)} · ${h(m.nome)}</option>`).join('')}</select></label>` : ''}<div class="fim">${Instalar.botao()}<button type="button" class="bt" data-x>Fechar</button><button type="button" class="bt p" id="ag">Atualizar agora</button></div>`, (f, ok) => { $('#ag', f).onclick = () => { ok(1); enviar(); }; if ($('#fx', f)) $('#fx', f).onchange = e => { fixa = e.target.value; L.set('mep_tab_fixa', fixa); maq = inicio(); quem = null; ok(1); pintar(); toast(fixa ? 'Este tablet agora abre direto na máquina.' : 'Este tablet mostra todas as máquinas.'); }; if ($('#vi', f)) $('#vi', f).onclick = () => { L.del('mep_tab_recusados'); ok(1); pintar(); }; }); }

  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const { a, v } = b.dataset; ({ maq: () => { maq = v; quem = null; pintar(); scrollTo(0, 0); }, voltar: () => { maq = quem = null; pintar(); }, sobre, religar: () => { maq = quem = null; tab = null; ligar(); } }[a] || (() => acao(a, v)))(); });
  document.addEventListener('pointerdown', () => toque = Date.now()); document.addEventListener('keydown', () => toque = Date.now());
  addEventListener('online', () => { tent = 0; enviar(); }); addEventListener('offline', () => { sit = 'fora'; pintarSeDer(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { acordado(); if (tab) enviar(); } });
  // Parado por um tempo: volta para o começo e esquece quem estava usando.
  setInterval(() => { if (!tab) return; if ((maq !== inicio() || quem || dl.open) && Date.now() - toque > OP().ocioso * 1000) { fecha?.(null); maq = inicio(); quem = null; pintar(); } if (recarregar && maq === inicio() && !dl.open) location.reload(); }, 5000);
  setInterval(() => { if (tab) pintarSeDer(); }, 20000);
  const acordado = () => VER || navigator.wakeLock?.request('screen').catch(() => {});
  function comecar() { $('#entrada').hidden = true; $('#entrada').innerHTML = ''; document.body.classList.remove('fora'); if (base) Entrada.vestir(base.marca); else Entrada.vestir(); sit = 'ok'; tent = 0; pintar(); acordado(); enviar(); }
  if (!VER && 'serviceWorker' in navigator) { const tinha = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', { scope: 'operador.html' }).then(r => setInterval(() => r.update().catch(() => {}), 36e5)).catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha) recarregar = true; }); }
  tab ? comecar() : ligar();
})();
