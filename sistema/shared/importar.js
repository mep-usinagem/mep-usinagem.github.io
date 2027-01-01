/* ===== IMPORTAR LISTA: entende o que foi copiado do Excel e confere linha por linha. Não grava nada. ===== */
const Importar = (() => {
  const LIMITE = 500;
  // campo, nome na tela, títulos aceitos (sem acento, maiúsculas e pontuação)
  const CAMPOS = [
    ['op', 'Código (OP)', ['op', 'os', 'of', 'omp', 'codigo', 'ordem', 'pedido', 'n pedido', 'numero', 'ordem de producao']],
    ['cli', 'Cliente', ['cliente', 'empresa']],
    ['peca', 'Peça', ['peca', 'peca ou operacao', 'descricao', 'item', 'produto', 'servico', 'operacao', 'desenho']],
    ['qtd', 'Quantidade', ['quantidade', 'qtd', 'qtde', 'quant', 'pecas', 'qt']],
    ['maq', 'Máquina', ['maquina', 'sigla', 'maq']],
    ['se', 'Setup (h)', ['setup', 'setup h', 'setup estimado', 'setup estimado h', 'preparacao', 'preparacao h']],
    ['ue', 'Usinagem do lote (h)', ['usinagem', 'usinagem h', 'usinagem do lote', 'usinagem do lote h', 'usinagem estimada', 'usinagem estimada h', 'horas', 'tempo', 'tempo h', 'tempo total', 'tempo total h', 'total de horas', 'h']],
    ['real', 'Horas já feitas', ['horas reais', 'horas ja feitas', 'feito', 'horas feitas']],
    ['prazo', 'Entrega', ['entrega', 'prazo', 'data de entrega', 'prazo de entrega', 'data entrega']]
  ];
  const MODELO = ['OP', 'Cliente', 'Peça', 'Quantidade', 'Máquina', 'Setup (h)', 'Usinagem do lote (h)', 'Entrega'];
  const PADRAO = ['op', 'cli', 'peca', 'qtd', 'maq', 'se', 'ue', 'prazo'];
  const sem = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  // Excel separa as colunas por tabulação e põe aspas quando a célula tem quebra de linha ou aspas.
  function tabela(txt) {
    txt = String(txt ?? '').replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'); const s = txt.includes('\t') ? '\t' : ';', l = [[]]; let c = '', asp = false, ini = true;
    for (let i = 0; i < txt.length; i++) { const x = txt[i];
      if (asp) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else asp = false; } else c += x; continue; }
      if (x === '"' && ini && fecha(txt, i, s)) { asp = true; ini = false; continue; }
      if (x === s || x === '\n') { l.at(-1).push(c); c = ''; ini = true; if (x === '\n') l.push([]); continue; }
      c += x; ini = false; }
    l.at(-1).push(c);
    return l.map((v, i) => ({ n: i + 1, v: v.map(x => x.replace(/\s+/g, ' ').trim()) })).filter(x => x.v.some(Boolean));
  }
  // Aspa solta, como em 2" de diâmetro, não abre texto: só vale se houver a de fechar logo antes do separador ou do fim da linha.
  function fecha(t, i, s) { for (let j = i + 1; j < t.length; j++) if (t[j] === '"') { if (t[j + 1] === '"') { j++; continue; } return j + 1 >= t.length || t[j + 1] === s || t[j + 1] === '\n'; } return false; }

  function ler(txt) {
    const l = tabela(txt); if (!l.length) return { linhas: [], cols: [], titulos: [], temTitulo: false };
    const larg = Math.max(...l.map(x => x.v.length)), t = l[0].v.map(sem), usados = new Set();
    const acha = t.map(x => { const c = x && CAMPOS.find(k => !usados.has(k[0]) && k[2].includes(x)); if (c) usados.add(c[0]); return c ? c[0] : ''; }), temTitulo = acha.filter(Boolean).length >= 2;
    const cols = Array.from({ length: larg }, (_, i) => temTitulo ? acha[i] || '' : PADRAO[i] || '');
    return { linhas: temTitulo ? l.slice(1) : l, cols, titulos: Array.from({ length: larg }, (_, i) => temTitulo ? l[0].v[i] || '' : ''), temTitulo };
  }

  /* Cada leitura devolve um número, null (vazio) ou NaN (não entendi). Na dúvida, não adivinha. */
  function numero(t, inteiro) {
    t = String(t ?? '').trim(); if (!t) return null;
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) return inteiro ? Number(t.replace(/\./g, '')) : NaN; // 1.500 h: mil e quinhentas ou uma e meia?
    if (/^(\d+|\d{1,3}(\.\d{3})+),\d+$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'));
    return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
  }
  function horas(t) {
    t = String(t ?? '').trim().toLowerCase(); let m;
    if ((m = t.match(/^(\d+)\s*(?::|h)\s*([0-5]\d)(?::[0-5]\d)?\s*(?:m|min)?$/))) return +m[1] + m[2] / 60;
    return numero(t.replace(/\s*(h|hs|hrs|horas?)$/, ''));
  }
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function data(t, hoje) {
    t = String(t ?? '').trim().toLowerCase().replace(/\s+\d\d:\d\d(:\d\d)?$/, ''); if (!t) return null; let a, m, d, x;
    const serial = (a, m, d) => { const q = new Date(Date.UTC(a, m - 1, d)); return q.getUTCFullYear() === a && q.getUTCMonth() === m - 1 && q.getUTCDate() === d ? q.getTime() / 864e5 + 25569 : NaN; };
    if ((x = t.match(/^(\d{4})-(\d\d)-(\d\d)$/))) return serial(+x[1], +x[2], +x[3]);
    if (!(x = t.match(/^(\d{1,2})[\/.\-](\d{1,2}|[a-zç]{3})\.?(?:[\/.\-](\d{4}|\d{2}))?$/))) return NaN;
    d = +x[1]; m = /\d/.test(x[2]) ? +x[2] : MES.indexOf(x[2]) + 1; if (!m) return NaN;
    if (x[3]) { a = +x[3]; return serial(a < 100 ? 2000 + a : a, m, d); }
    // Sem o ano: a data mais próxima de hoje
    const ano = new Date((hoje - 25569) * 864e5).getUTCFullYear(); return [ano - 1, ano, ano + 1].map(y => serial(y, m, d)).filter(v => !Number.isNaN(v)).sort((p, q) => Math.abs(p - hoje) - Math.abs(q - hoje))[0] ?? NaN;
  }

  const chave = p => [p.op, p.peca, p.maq].map(sem).join('|') + (sem(p.op) ? '' : '|' + [sem(p.cli), p.qtd, p.prazo].join('|'));
  // c: { maquinas, pedidos (os que já existem), hoje, maqPadrao }. Devolve uma linha por serviço, com erros (não entra) e avisos (entra se quiser).
  function conferir(lido, c) {
    const porNome = new Map(), ja = new Set(c.pedidos.filter(p => p.status !== 'Concluído').map(chave)), vistos = new Map();
    const por = (k, m) => { k = sem(k); if (k) porNome.set(k, porNome.has(k) && porNome.get(k) !== m ? null : m); };
    c.maquinas.forEach(m => por(m.nome, m)); c.maquinas.forEach(m => { if (sem(m.sigla)) porNome.set(sem(m.sigla), m); }); // a sigla vale mais que o nome
    return lido.linhas.map(({ n, v }) => {
      const t = {}, erros = [], avisos = []; lido.cols.forEach((k, i) => { if (k) t[k] = v[i] || ''; });
      const ve = (k, nome, fn) => { const x = fn(t[k]); if (Number.isNaN(x)) { erros.push(`${nome}: não entendi “${t[k]}”`); return null; } return x; };
      const p = { op: (t.op || '').slice(0, 60), ent: c.hoje, cli: (t.cli || '').slice(0, 200), peca: (t.peca || '').slice(0, 200), qtd: ve('qtd', 'Quantidade', x => numero(String(x ?? '').replace(/\s*(p[cç]s?|pe[cç]as?|un)\.?$/i, ''), true)), maq: '', se: ve('se', 'Setup', horas), ue: ve('ue', 'Usinagem', horas), sp: null, cp: null, usar: 'Estimado', prazo: ve('prazo', 'Entrega', x => data(x, c.hoje)), status: 'Aguardando', real: ve('real', 'Horas já feitas', horas) };
      if (t.maq) { const m = porNome.get(sem(t.maq)); if (m) p.maq = m.sigla; else erros.push(m === null ? `Há mais de uma máquina chamada “${t.maq}”: use a sigla` : `Máquina “${t.maq}” não está em Cadastros`); } else if (c.maqPadrao) p.maq = c.maqPadrao; else erros.push('Falta a máquina');
      if (p.maq) { const m = c.maquinas.find(x => x.sigla === p.maq); if (m && m.ativa !== 'Sim') avisos.push('A máquina está inativa'); }
      if (!p.op && !p.peca) erros.push('Falta o código ou a peça');
      if (!((p.se || 0) + (p.ue || 0) > 0) && !erros.some(e => /^(Setup|Usinagem)/.test(e))) erros.push('Faltam as horas');
      if (p.prazo === null && !erros.some(e => /^Entrega/.test(e))) avisos.push('Sem data de entrega: não entra nas horas do mês'); else if (p.prazo !== null && p.prazo < c.hoje) avisos.push('A entrega já passou');
      let repetido = false; if (!erros.length) { const k = chave(p); if (ja.has(k)) { repetido = true; avisos.push('Já existe um pedido em aberto igual'); } else if (vistos.has(k)) { repetido = true; avisos.push('Igual à linha ' + vistos.get(k)); } else vistos.set(k, n); }
      return { n, p, erros, avisos, marcar: !erros.length && !repetido };
    });
  }
  return { ler, conferir, numero, horas, data, CAMPOS, MODELO, LIMITE };
})();
if (typeof module !== 'undefined') module.exports = Importar;
