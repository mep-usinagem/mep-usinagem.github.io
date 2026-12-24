/* Tela do operador no tablet de uso comum.
   O toque vale na hora: fica guardado no aparelho e segue para o servidor quando houver internet.
   O PIN não é guardado. Ele abre o "passe" da pessoa, que fica cifrado e assina cada apontamento. */
(() => {
  const $ = (s, e = document) => e.querySelector(s), h = Entrada.h, up = s => String(s ?? '').trim().toUpperCase(), cp = crypto.subtle, te = new TextEncoder();
  const L = { get: (k, p) => { try { return JSON.parse(localStorage.getItem(k)) ?? p; } catch (e) { return p; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del: k => localStorage.removeItem(k) };
  const nf = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), deHex = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16));
  let tab = L.get('mep_tablet', null), base = L.get('mep_tab_base', null), desvio = L.get('mep_tab_relogio', 0), maq = null, quem = null, toque = Date.now(), tent = 0, relogio = 0, enviando = false, denovo = false, sit = 'ok', ocupado = false, recarregar = false;
  const fila = () => L.get('mep_tab_fila', []), agora = () => Date.now() + desvio, OP = () => ({ ordem: false, refugo: true, parcial: true, obs: true, prazo: true, desfazer: true, ocioso: 90, alerta: 12, ...base?.op });
  const dura = de => { const m = Math.max(0, Math.floor((agora() - Date.parse(de)) / 6e4)); return m < 1 ? 'agora mesmo' : m < 60 ? `há ${m} min` : `há ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
  const br = s => new Date((s - 25569) * 864e5).toISOString().slice(5, 10).split('-').reverse().join('/');

  /* ===== situação: o que o servidor disse + o que ainda está na fila deste tablet ===== */
  function quadro() {
    const ja = new Set(base.eventos.map(e => e.id)), q = fila().map(x => JSON.parse(x.txt)), an = new Set(q.filter(e => e.tipo === 'anular').map(e => e.ref)), ult = {}, fora = new Set(), mais = {};
    [...base.eventos, ...q.filter(e => !ja.has(e.id))].filter(e => e.tipo !== 'anular' && !an.has(e.id)).sort((a, b) => a.quando < b.quando ? -1 : a.quando > b.quando ? 1 : 0).forEach(e => ult[e.maq] = e);
    q.forEach(e => { if (e.tipo === 'finalizar' && !an.has(e.id) && !ja.has(e.id)) e.parcial ? mais[e.ped] = (mais[e.ped] || 0) + e.qtd : fora.add(e.ped); });
    const ms = base.maquinas.map(m => { const e = ult[m.id], est = !e || e.tipo === 'finalizar' || (e.tipo === 'retomar' && !e.ped) ? 'livre' : e.tipo === 'parar' ? 'parada' : 'produzindo'; return { ...m, e, est, ped: est === 'livre' ? '' : e.ped }; }), usados = new Set(ms.map(m => m.ped).filter(Boolean));
    const peds = base.pedidos.filter(p => !fora.has(p.id)).map(p => ({ ...p, feitas: p.feitas + (mais[p.id] || 0) }));
    ms.forEach(m => m.fila = peds.filter(p => up(p.maq) === up(m.sigla) && !usados.has(p.id)));
    return { ms, peds };
  }

  /* ===== telas ===== */
  const ES = { livre: '○ Livre', produzindo: '▶ Produzindo', parada: '■ Parada' }, nomePed = x => `${x.op ? `OP ${h(x.op)}` : ''}${x.op && x.peca ? ' · ' : ''}${h(x.peca)}`;
  const longa = m => m.est === 'produzindo' && agora() - Date.parse(m.e.quando) > OP().alerta * 36e5;
  function pintar() {
    if (!tab) return; $('#hora').textContent = new Date(agora()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const n = fila().length, r = L.get('mep_tab_recusados', []).length; $('#sit').textContent = sit === 'sessao' ? '! Tablet desligado' : r ? `! ${r} para conferir` : sit === 'ok' && !n ? '✓ Tudo enviado' : sit === 'fora' ? `▲ Sem conexão${n ? ` · ${n} guardado${n > 1 ? 's' : ''}` : ''}` : 'Enviando…';
    if (!base) { $('main').innerHTML = `<div class="cx"><h1>Buscando as máquinas…</h1><p class="sub">O primeiro uso precisa de internet.</p></div>`; return; }
    const Q = quadro(), m = maq && Q.ms.find(x => x.id === maq); if (maq && !m) maq = null;
    const av = sit === 'sessao' ? `<div class="aviso"><span>Este tablet foi desligado do sistema. Os apontamentos continuam guardados aqui. Chame o gestor.</span><button class="bt" data-a="religar">Ligar de novo</button></div>` : '';
    $('main').innerHTML = av + (m ? vMaquina(m, Q) : `<div class="cab"><div><h1>Toque na sua máquina</h1></div></div><div class="gq">${Q.ms.map(m => `<button class="mq ${m.est}" data-a="maq" data-v="${h(m.id)}"><span class="sg">${h(m.sigla)}</span><span class="nm">${h(m.nome)}</span><span class="es">${ES[m.est]}</span>${m.est === 'parada' ? `<span>${h(m.e.motivo)}</span>` : ''}${m.ped ? `<span>${nomePed(m.e)}</span>` : ''}<span class="tp">${m.est === 'livre' ? (m.fila.length ? `${m.fila.length} na fila` : 'Sem pedidos na fila') : `${h((m.e.nome || '').split(' ')[0])} · ${dura(m.e.quando)}${longa(m) ? ' <b>· confira</b>' : ''}`}</span></button>`).join('') || '<p class="cx">Nenhuma máquina ativa. O gestor cadastra em Cadastros.</p>'}</div>`);
  }
  function vMaquina(m, Q) {
    const p = Q.peds.find(x => x.id === m.ped), o = OP(), bt = (a, t, c = '') => `<button class="bt ${c}" data-a="${a}">${t}</button>`;
    return `<div class="cab"><div><h1>${h(m.sigla)}</h1><p class="sub">${h(m.nome)}${quem ? ` · ${h(quem.nome)}` : ''}</p></div>${bt('voltar', '← Todas as máquinas')}</div>
    <section class="est ${m.est}"><div class="es">${ES[m.est]}${m.est === 'parada' ? `: ${h(m.e.motivo)}` : ''}</div>${m.ped ? `<div class="pc">${nomePed(m.e)}</div>` : ''}${p && p.qtd ? `<div>${nf(p.feitas)} de ${nf(p.qtd)} peças apontadas</div>` : ''}${m.est !== 'livre' ? `<div>${h(m.e.nome)} · ${dura(m.e.quando)}</div>` : ''}${longa(m) ? `<p><b>Produzindo há mais de ${nf(o.alerta)} horas.</b> Se a máquina parou nesse meio-tempo, avise o gestor.</p>` : ''}</section>
    <div class="gb">${m.est === 'produzindo' ? bt('parar', '■ Parar', 'vm') + bt('finalizar', '✓ Finalizar', 'p') : m.est === 'parada' ? bt('retomar', m.ped ? '▶ Voltar a produzir' : '▶ Liberar máquina', 'vd') + (m.ped ? bt('finalizar', '✓ Finalizar', 'p') : '') + bt('parar', 'Mudar o motivo') : bt('parar', '■ Registrar parada')}</div>
    ${m.est === 'livre' ? `<h2>Fila desta máquina</h2>${m.fila.map((p, i) => `<div class="fl"><div>${i ? '' : '<span class="prx">Próximo</span><br>'}<b>${nomePed(p)}</b><br>${[p.qtd ? `${p.feitas ? `faltam ${nf(Math.max(0, p.qtd - p.feitas))} de ${nf(p.qtd)}` : nf(p.qtd)} peças` : '', p.h ? `${nf(p.h)} h previstas` : '', o.prazo && p.prazo ? `entrega ${br(p.prazo)}` : ''].filter(Boolean).join(' · ')}</div>${o.ordem && i ? '' : `<button class="bt vd" data-a="iniciar" data-v="${h(p.id)}">▶ Iniciar</button>`}</div>`).join('') || '<p class="cx">Nenhum pedido na fila. Fale com o gestor.</p>'}` : ''}`;
  }
  let tt; function toast(m, fn) { $('.ts')?.remove(); const e = document.createElement('div'); e.className = 'ts'; e.setAttribute('role', 'status'); e.innerHTML = `<span>${h(m)}</span>${fn ? '<button>Desfazer</button>' : ''}`; if (fn) $('button', e).onclick = () => { e.remove(); fn(); }; document.body.append(e); clearTimeout(tt); tt = setTimeout(() => e.remove(), fn ? 12000 : 6000); }

  /* ===== janelas: cada uma devolve a resposta, ou null se cancelar ===== */
  const dl = $('dialog'); let fecha = null;
  function janela(html, liga) { return new Promise(ok => { if (dl.open) dl.close(); fecha?.(null); fecha = v => { fecha = null; if (dl.open) dl.close(); ok(v); }; dl.innerHTML = `<form method="dialog" novalidate>${html}</form>`; const f = $('form', dl), fim = fecha; f.onsubmit = e => e.preventDefault(); f.querySelectorAll('[data-x]').forEach(b => b.onclick = () => fim(null)); liga(f, fim); dl.showModal(); }); }
  dl.addEventListener('cancel', e => { e.preventDefault(); fecha?.(null); });
  const canc = '<button type="button" class="bt" data-x>Cancelar</button>';
  const escolher = (t, l) => janela(`<h2>${t}</h2><div class="esc">${l.map((x, i) => `<button type="button" class="bt" data-i="${i}">${h(x)}</button>`).join('')}</div><div class="fim">${canc}</div>`, (f, ok) => f.querySelectorAll('[data-i]').forEach(b => b.onclick = () => ok(+b.dataset.i)));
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
  const api = (acao, d = {}, seg = 60) => { let t; return Promise.race([Nuvem.api(acao, { token: tab.token, ...d }), new Promise((_, n) => t = setTimeout(() => n(Object.assign(Error('Sem conexão com o servidor.'), { rede: true })), seg * 1000))]).finally(() => clearTimeout(t)); };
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
    if (quem) return quem; const l = base.operadores; if (!l.length) { toast('Nenhum operador cadastrado. Chame o gestor.'); return null; }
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
      let x = {}, msg = '';
      if (tipo === 'iniciar') { const p = m.fila.find(y => y.id === v); if (!p) { pintar(); return toast('Este pedido saiu da fila desta máquina.'); } x = { ped: p.id, op: p.op, peca: p.peca }; msg = 'Produção iniciada.'; }
      if (tipo === 'parar') { const r = await jParar(); if (!r) return pintar(); x = r; msg = 'Parada registrada.'; }
      if (tipo === 'retomar') msg = m.ped ? 'Produção retomada.' : 'Máquina liberada.';
      if (tipo === 'finalizar') { const r = await jFinalizar(m); if (!r) return pintar(); x = r; msg = r.parcial ? 'Quantidade registrada. O pedido continua na fila.' : 'Pedido finalizado.'; }
      if (ver()?.e?.id !== antes) { pintar(); return toast('A situação da máquina mudou. Confira e toque de novo.'); }
      const e = await lancar(q, m, tipo, x), nome = m.sigla; maq = quem = null; pintar(); scrollTo(0, 0);
      toast(`${nome}: ${msg}`, OP().desfazer ? async () => { try { const a = quadro().ms.find(y => y.id === m.id); if (a?.e?.id !== e.id) return toast('Já houve outro apontamento nesta máquina.'); await lancar(q, a, 'anular', { ref: e.id, ped: e.ped, op: e.op, peca: e.peca }); pintar(); toast('Desfeito.'); } catch (z) { toast(z.message); } } : null);
    } catch (e) { toast(e.message); } finally { ocupado = false; }
  }
  async function jParar() {
    const l = base.motivos, o = OP(); return janela(`<h2>Por que parou?</h2>${o.obs ? '<label class="cp"><span>Observação (opcional)</span><input name="obs" maxlength="200" autocomplete="off"></label>' : ''}<div class="esc">${l.map((x, i) => `<button type="button" class="bt" data-i="${i}">${h(x)}</button>`).join('')}</div><div class="fim">${canc}</div>`, (f, ok) => f.querySelectorAll('[data-i]').forEach(b => b.onclick = () => ok({ motivo: l[+b.dataset.i], obs: f.elements.obs?.value.trim() || '' })));
  }
  function jFinalizar(m) {
    const p = quadro().peds.find(x => x.id === m.ped), falta = p?.qtd ? Math.max(0, p.qtd - p.feitas) : null, o = OP(), n = (k, t, v) => `<label class="cp"><span>${t}</span><div class="qt"><button type="button" class="bt" data-m="${k}" data-d="-1" aria-label="Menos uma">−</button><input name="${k}" inputmode="numeric" maxlength="7" autocomplete="off" value="${v}"><button type="button" class="bt" data-m="${k}" data-d="1" aria-label="Mais uma">+</button></div></label>`;
    return janela(`<h2>Finalizar ${nomePed(m.e)}</h2>${p?.qtd ? `<p class="sub">Pedido de ${nf(p.qtd)} peças${p.feitas ? `, ${nf(p.feitas)} já apontadas` : ''}.</p><br>` : ''}${n('qtd', 'Peças boas feitas agora', falta ?? '')}${o.refugo ? n('refugo', 'Peças perdidas (refugo)', 0) : ''}<p id="erro" role="alert"></p><div class="fim">${canc}<button type="button" class="bt" data-p="1">Ainda faltam peças</button><button type="button" class="bt p" data-p="">Pedido concluído</button></div>`, (f, ok) => {
      const ve = () => { const v = +f.elements.qtd.value; $('[data-p="1"]', f).hidden = !o.parcial || (falta !== null && v >= falta); $('#erro', f).textContent = falta !== null && f.elements.qtd.value !== '' && v < falta ? `Faltam ${nf(falta - v)} peças para completar.` : falta !== null && v > falta ? `São ${nf(v - falta)} peças a mais que o pedido.` : ''; };
      f.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const i = f.elements[b.dataset.m]; i.value = Math.max(0, (parseInt(i.value) || 0) + +b.dataset.d); ve(); }); f.oninput = ve;
      f.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const q = f.elements.qtd.value.trim(), r = f.elements.refugo?.value.trim() || '0'; if (!/^\d+$/.test(q) || !/^\d+$/.test(r)) return $('#erro', f).textContent = 'Digite a quantidade em números inteiros.'; ok({ qtd: +q, refugo: +r, parcial: !!b.dataset.p }); }); ve();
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
          const r = q.length ? await api('apontar', { itens: q }) : await api('tablet', { rev: base?.rev ?? -1 }); receber(r, t0);
          if (q.length) { const f = new Set([...r.aceitos, ...r.recusados.map(x => x.id)]); if (r.recusados.length) L.set('mep_tab_recusados', [...L.get('mep_tab_recusados', []), ...r.recusados.map(x => ({ ...x, txt: q.find(y => y.id === x.id)?.txt }))]); L.set('mep_tab_fila', fila().filter(x => !f.has(x.id))); if (!f.size) throw Error('Resposta inesperada.'); }
        } while (fila().length); tent = 0; sit = 'ok';
      } catch (e) { tent++; sit = e.sessao ? 'sessao' : 'fora'; }
    };
    await (navigator.locks ? navigator.locks.request('mep-tablet', vez) : vez()); enviando = false; pintarSeDer();
    relogio = setTimeout(enviar, denovo && sit === 'ok' ? 50 : sit === 'ok' ? (base?.marca?.intervalo || 60) * 1000 : Math.min(60000, 3000 * 2 ** Math.min(tent, 5)));
  }
  const pintarSeDer = () => { if (!dl.open) pintar(); };

  /* ===== ligar o tablet (uma vez, por quem tem permissão) ===== */
  function ligar() {
    document.body.classList.add('fora');
    Entrada.iniciar(async u => {
      document.body.classList.remove('fora'); $('main').innerHTML = '';
      if (!(u.perms || []).includes('tablets')) { await Nuvem.sair(); Entrada.entrar('Este acesso não pode ligar um tablet. Entre com um gestor ou administrador.'); return; }
      const r = await janela(`<h2>Ligar este tablet</h2><p class="sub">Depois disso, seu acesso sai deste aparelho e ele passa a servir só para apontar.</p><br><label class="cp"><span>Nome do tablet</span><input name="n" maxlength="40" value="Tablet da produção"></label><p id="erro" role="alert"></p><div class="fim">${canc}<button type="button" class="bt p" id="lg">Ligar</button></div>`, (f, ok) => { $('#lg', f).onclick = async () => { const b = $('#lg', f); if (b.disabled) return; b.disabled = true; try { ok(await Nuvem.api('ligarTablet', { nome: f.elements.n.value })); } catch (e) { $('#erro', f).textContent = e.message; b.disabled = false; } }; });
      await Nuvem.sair(); if (!r) return ligar();
      tab = { token: r.token, id: r.usuario.id, nome: r.usuario.nome }; L.set('mep_tablet', tab); navigator.storage?.persist?.(); comecar();
    });
    if (!Nuvem.usuario) Entrada.entrar('Este aparelho ainda não está ligado às máquinas. Um gestor ou administrador entra uma vez para ligar.');
  }
  function sobre() { const n = fila().length, r = L.get('mep_tab_recusados', []); janela(`<h2>${h(tab.nome)}</h2><p>${n ? `${n} apontamento${n > 1 ? 's' : ''} guardado${n > 1 ? 's' : ''} neste tablet, esperando a internet. Pode continuar usando.` : 'Todos os apontamentos já foram enviados.'}</p>${r.length ? `<br><div class="aviso"><span>O sistema não aceitou ${r.length}. Mostre ao gestor:<br>${r.map(x => { let e = {}; try { e = JSON.parse(x.txt); } catch (z) {} return `${h(e.nome)} · ${h(e.tipo)} · ${nomePed(e)} · ${e.quando ? new Date(e.quando).toLocaleString('pt-BR') : ''}: ${h(x.erro)}`; }).join('<br>')}</span></div><button type="button" class="bt" id="vi">O gestor já viu</button>` : ''}<div class="fim">${Tema.botao()}<button type="button" class="bt" data-x>Fechar</button><button type="button" class="bt p" id="ag">Atualizar agora</button></div>`, (f, ok) => { $('#ag', f).onclick = () => { ok(1); enviar(); }; if ($('#vi', f)) $('#vi', f).onclick = () => { L.del('mep_tab_recusados'); ok(1); pintar(); }; }); }

  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const { a, v } = b.dataset; ({ maq: () => { maq = v; quem = null; pintar(); scrollTo(0, 0); }, voltar: () => { maq = quem = null; pintar(); }, sobre, religar: () => { maq = quem = null; tab = null; ligar(); } }[a] || (() => acao(a, v)))(); });
  document.addEventListener('pointerdown', () => toque = Date.now()); document.addEventListener('keydown', () => toque = Date.now());
  addEventListener('online', () => { tent = 0; enviar(); }); addEventListener('offline', () => { sit = 'fora'; pintarSeDer(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { acordado(); if (tab) enviar(); } });
  // Parado por um tempo: volta para o começo e esquece quem estava usando.
  setInterval(() => { if (!tab) return; if ((maq || dl.open) && Date.now() - toque > OP().ocioso * 1000) { fecha?.(null); maq = quem = null; pintar(); } if (recarregar && !maq && !dl.open) location.reload(); }, 5000);
  setInterval(() => { if (tab) pintarSeDer(); }, 20000);
  const acordado = () => navigator.wakeLock?.request('screen').catch(() => {});
  function comecar() { $('#entrada').hidden = true; $('#entrada').innerHTML = ''; document.body.classList.remove('fora'); if (base) Entrada.vestir(base.marca); else Entrada.vestir(); sit = 'ok'; tent = 0; pintar(); acordado(); enviar(); }
  if ('serviceWorker' in navigator) { const tinha = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', { scope: 'operador.html' }).then(r => setInterval(() => r.update().catch(() => {}), 36e5)).catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha) recarregar = true; }); }
  tab ? comecar() : ligar();
})();
