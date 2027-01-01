/* Conversa com a API: sessão, fila de envio e atualização.
   Cada alteração entra numa fila guardada no aparelho e só sai dela quando o servidor confirma.
   Se a internet cair, a fila espera. Reenviar é seguro: o servidor reconhece o mesmo envio. */
const Nuvem = (() => {
  const L = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
  const json = (t, p) => { try { return JSON.parse(t) ?? p; } catch (e) { return p; } };
  const TABS = ['maquinas', 'turnos', 'excecoes', 'feriados', 'pedidos'];
  const CFG = ['ref', 'limA', 'limN', 'hor', 'dias'], MARCA = ['empresa', 'subtitulo', 'corTopo', 'corAcao', 'logo', 'logoAlt', 'logoNome', 'intervalo', 'ordem'];
  let ses = json(L.get('mep_sessao'), null), rev = -1, filaMem = [], rodando = null, tent = 0, relogio = 0, ouvir = {}, sit = 'ok';
  const uid = () => crypto.randomUUID(), kFila = () => 'mep_fila_' + (ses ? ses.usuario.id : ''), kEst = () => 'mep_estado_' + (ses ? ses.usuario.id : '');
  const limparSessao = () => { if (ses) { L.del(kEst()); L.del('mep_sessao'); } clearTimeout(relogio); ses = null; rev = -1; };
  if (ses && ses.ate && Date.now() >= ses.ate) limparSessao();
  const fila = () => { const t = L.get(kFila()); return t === null ? filaMem : json(t, []); };
  const porFila = f => { filaMem = f; if (f.length) { if (!L.set(kFila(), JSON.stringify(f))) { L.del(kFila()); ouvir.aviso?.('Este navegador não consegue guardar alterações. Não feche a página até aparecer "Salvo".'); } } else L.del(kFila()); };
  const situacao = s => { sit = s; ouvir.situacao?.(s, fila().length); };

  async function api(acao, dados = {}) {
    if (!window.MEP.API) throw Object.assign(Error('O endereço do servidor ainda não foi configurado.'), { rede: true });
    let r;
    const c = new AbortController(), t = setTimeout(() => c.abort(), 60000);
    // text/plain evita a consulta prévia do navegador, que o Google não responde.
    try { r = await (await fetch(window.MEP.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ acao, token: ses?.token, ...dados }), signal: c.signal })).json(); }
    catch (e) { throw Object.assign(Error('Sem conexão com o servidor.'), { rede: true }); } finally { clearTimeout(t); }
    if (!r.ok) throw Object.assign(Error(r.erro || 'Erro no servidor.'), { recusado: !r.interno && !r.ocupado && !r.sessao && !r.trocar, ...r, rede: r.interno || r.ocupado });
    return r;
  }
  const abrirSessao = (r, manter) => { ses = { token: r.token, usuario: r.usuario, ate: Date.now() + (manter ? 30 * 24 : 12) * 36e5 }; L.set('mep_sessao', JSON.stringify(ses)); rev = -1; return r.usuario; };
  async function sair() { const t = ses?.token; limparSessao(); if (t) { try { await api('sair', { token: t }); } catch (e) {} } }

  /* estado <-> planilha */
  const plano = st => ({ ...Object.fromEntries(CFG.map(k => [k, st.cfg[k]])), tipos: st.tipos, motivos: st.motivos, paradas: st.paradas, tiposFer: st.tiposFer, tablet: st.tablet, ...Object.fromEntries(MARCA.map(k => [k, st.marca[k]])) });
  const deServidor = r => ({ v: 1, feito: r.feito || {}, copia: r.copia || null, ...Object.fromEntries(TABS.map(t => [t, r.tabelas[t].sort((a, b) => a.ordem - b.ordem || (a.id < b.id ? -1 : 1))])), cfg: Object.fromEntries(CFG.map(k => [k, r.config[k]])), tipos: r.config.tipos, motivos: r.config.motivos || [], paradas: r.config.paradas, tiposFer: r.config.tiposFer, tablet: r.config.tablet || {}, marca: Object.fromEntries(MARCA.map(k => [k, r.config[k]])) });
  const ig = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // Itens novos ganham id; itens sem ordem recebem um número entre os vizinhos, e só eles mudam na planilha.
  function numerar(st) {
    for (const t of TABS) { const l = st[t]; for (const x of l) if (!x.id) x.id = uid();
      for (let i = 0; i < l.length; i++) if (typeof l[i].ordem !== 'number') { let j = i; while (j < l.length && typeof l[j].ordem !== 'number') j++; const a = i ? l[i - 1].ordem : j < l.length ? l[j].ordem - (j - i) - 1 : 0, b = j < l.length ? l[j].ordem : a + (j - i) + 1; for (let k = i; k < j; k++) l[k].ordem = a + (b - a) * (k - i + 1) / (j - i + 1); i = j; }
      for (let i = 1; i < l.length; i++) if (!(l[i].ordem - l[i - 1].ordem > 1e-6)) { l.forEach((x, k) => x.ordem = k + 1); break; } }
  }
  function diferenca(a, b) {
    const ops = [];
    for (const t of TABS) { const era = new Map(a[t].map(x => [x.id, x])), vi = new Set();
      for (const x of b[t]) { vi.add(x.id); const y = era.get(x.id), { id, ...c } = x; if (!y) { ops.push({ op: 'criar', t, id, campos: c }); continue; } const antes = {}, campos = {}; for (const k in c) if (!ig(c[k], y[k])) { antes[k] = y[k] ?? null; campos[k] = c[k]; } if (Object.keys(campos).length) ops.push({ op: 'alterar', t, id, antes, campos }); }
      for (const y of a[t]) if (!vi.has(y.id)) { const { id, ...antes } = y; ops.push({ op: 'excluir', t, id, antes }); } }
    const p = plano(a), q = plano(b); for (const k in q) if (!ig(p[k], q[k])) ops.push({ op: 'alterar', t: 'config', id: k, antes: { valor: p[k] }, campos: { valor: q[k] } });
    return ops;
  }
  const inverso = ops => ops.map(o => o.op === 'criar' ? { op: 'excluir', t: o.t, id: o.id, antes: o.campos } : o.op === 'alterar' ? { ...o, antes: o.campos, campos: o.antes } : o.op === 'excluir' ? { op: 'restaurar', t: o.t, id: o.id, campos: o.antes } : { op: 'excluir', t: o.t, id: o.id, antes: o.campos }).reverse();
  function aplicar(st, ops) {
    for (const o of ops) {
      if (o.t === 'config') { (CFG.includes(o.id) ? st.cfg : ['tipos', 'motivos', 'paradas', 'tiposFer', 'tablet'].includes(o.id) ? st : st.marca)[o.id] = o.campos.valor; continue; }
      const l = st[o.t], i = l.findIndex(x => x.id === o.id);
      if (o.op === 'excluir') { if (i >= 0) l.splice(i, 1); } else if (i >= 0) Object.assign(l[i], o.campos); else if (o.op !== 'alterar') l.push({ id: o.id, ...structuredClone(o.campos) });
    }
    for (const t of TABS) st[t].sort((a, b) => a.ordem - b.ordem || (a.id < b.id ? -1 : 1));
    return st;
  }

  /* envio e atualização, um de cada vez, inclusive entre abas */
  const exclusivo = fn => navigator.locks ? navigator.locks.request('mep-envio', fn) : fn();
  async function ciclo(forcar) {
    if (!ses || ses.usuario.trocar) return;
    try {
      while (fila().length) {
        situacao('enviando'); const x = fila()[0];
        try { const r = await api('gravar', { req: x.req, ops: x.ops }); if (r.revAntes === rev) rev = r.rev; else forcar = true; porFila(fila().filter(y => y.req !== x.req)); tent = 0; }
        catch (e) { if (!e.recusado && !e.conflito) throw e; porFila(fila().filter(y => y.req !== x.req)); rev = -1; forcar = true; ouvir.recusa?.(e.message); }
      }
      if (forcar || rev < 0 || !document.hidden) {
        const r = await api('novidades', { rev });
        if (r.eu && ses) { ses.usuario = { ...ses.usuario, ...r.eu }; L.set('mep_sessao', JSON.stringify(ses)); }
        if (!r.igual && ouvir.podeAtualizar?.() !== false) { const st = deServidor(r); L.set(kEst(), JSON.stringify(st)); for (const x of fila()) aplicar(st, x.ops); rev = r.rev; ouvir.estado?.(st); }
      }
      tent = 0; situacao(fila().length ? 'enviando' : 'ok');
    } catch (e) {
      if (e.sessao || e.trocar) { if (e.sessao) limparSessao(); situacao('sessao'); ouvir.sessao?.(e); return; }
      tent++; situacao(e.rede ? 'fora' : 'erro');
    }
  }
  function sincronizar(forcar) {
    clearTimeout(relogio);
    if (rodando) { rodando.outra = true; return rodando.p; }
    const m = rodando = { outra: false };
    m.p = Promise.resolve(exclusivo(() => ciclo(forcar))).finally(() => { rodando = null; clearTimeout(relogio); if (!ses) return; if (m.outra && sit === 'ok') return sincronizar(); const base = (ouvir.intervalo?.() || 60) * 1000; relogio = setTimeout(sincronizar, m.outra && sit === 'enviando' ? 50 : sit === 'ok' ? base : sit === 'sessao' ? 3e8 : Math.min(60000, 3000 * 2 ** Math.min(tent, 5))); });
    return m.p;
  }
  function enviar(ops) { porFila([...fila(), { req: uid(), ops, quando: Date.now() }]); situacao(sit === 'fora' ? 'fora' : 'enviando'); sincronizar(); }
  function guardado() { const st = json(L.get(kEst()), null); if (!st) return null; for (const x of fila()) aplicar(st, x.ops); return st; }
  addEventListener('online', () => { tent = 0; sincronizar(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ses) sincronizar(); });
  addEventListener('beforeunload', e => { if (fila().length && L.get(kFila()) === null) e.preventDefault(); });
  return { api, abrirSessao, limparSessao, sair, numerar, diferenca, inverso, aplicar, enviar, sincronizar, guardado, fila, uid, TABS, ligar: o => ouvir = o, get usuario() { return ses?.usuario || null; } };
})();
