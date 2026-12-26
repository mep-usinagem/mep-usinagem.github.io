/* ===== FERIADOS: calcula os nacionais e os estaduais de um ano =====
   Quem usa sempre confere a lista antes de salvar. "talvez" marca os que muitas empresas trabalham.
   Datas em número de série, como no resto do sistema. Tipos: N nacional, E estadual, M municipal, F folga da empresa. */
const Feriados = (() => {
  const s = (a, m, d) => Date.UTC(a, m - 1, d) / 864e5 + 25569;
  // Domingo de Páscoa (regra gregoriana).
  function pascoa(a) {
    const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3), i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451), x = i + m - 7 * n + 114;
    return s(a, Math.floor(x / 31), x % 31 + 1);
  }
  const NAC = [[1, 1, 'Confraternização Universal'], [4, 21, 'Tiradentes'], [5, 1, 'Dia do Trabalho'], [9, 7, 'Independência do Brasil'], [10, 12, 'Nossa Senhora Aparecida'], [11, 2, 'Finados'], [11, 15, 'Proclamação da República'], [11, 20, 'Consciência Negra', 2024], [12, 25, 'Natal']];
  // Estado: nome e feriados estaduais de data fixa. Estado sem data própria, ou que cai em data nacional, fica sem lista.
  const UF = {
    AC: ['Acre', [1, 23, 'Dia do Evangélico'], [6, 15, 'Aniversário do Acre'], [9, 5, 'Dia da Amazônia'], [11, 17, 'Tratado de Petrópolis']],
    AL: ['Alagoas', [6, 24, 'São João'], [6, 29, 'São Pedro'], [9, 16, 'Emancipação de Alagoas']],
    AP: ['Amapá', [3, 19, 'São José'], [9, 13, 'Criação do Território do Amapá']], AM: ['Amazonas', [9, 5, 'Elevação do Amazonas a província']],
    BA: ['Bahia', [7, 2, 'Independência da Bahia']], CE: ['Ceará', [3, 19, 'São José'], [3, 25, 'Data Magna do Ceará']],
    DF: ['Distrito Federal', [11, 30, 'Dia do Evangélico']], ES: ['Espírito Santo'], GO: ['Goiás'], MA: ['Maranhão', [7, 28, 'Adesão do Maranhão à Independência']],
    MT: ['Mato Grosso'], MS: ['Mato Grosso do Sul', [10, 11, 'Criação do Estado']], MG: ['Minas Gerais'], PA: ['Pará', [8, 15, 'Adesão do Grão-Pará à Independência']],
    PB: ['Paraíba', [8, 5, 'Fundação da Paraíba']], PR: ['Paraná'], PE: ['Pernambuco', [3, 6, 'Revolução Pernambucana']], PI: ['Piauí', [10, 19, 'Dia do Piauí']],
    RJ: ['Rio de Janeiro', [4, 23, 'São Jorge']], RN: ['Rio Grande do Norte', [10, 3, 'Mártires de Cunhaú e Uruaçu']], RS: ['Rio Grande do Sul', [9, 20, 'Revolução Farroupilha']],
    RO: ['Rondônia', [1, 4, 'Criação do Estado'], [6, 18, 'Dia do Evangélico']], RR: ['Roraima', [10, 5, 'Criação do Estado']], SC: ['Santa Catarina'],
    SP: ['São Paulo', [7, 9, 'Revolução Constitucionalista']], SE: ['Sergipe', [7, 8, 'Emancipação de Sergipe']], TO: ['Tocantins', [3, 18, 'Autonomia do Tocantins'], [9, 8, 'Nossa Senhora da Natividade'], [10, 5, 'Criação do Estado']]
  };
  function doAno(a, uf) {
    const p = pascoa(a), l = NAC.filter(x => !x[3] || a >= x[3]).map(([m, d, desc]) => ({ d: s(a, m, d), desc, tipo: 'N' }));
    l.push({ d: p - 2, desc: 'Sexta-feira Santa', tipo: 'N' }, { d: p - 48, desc: 'Carnaval (segunda)', tipo: 'F', talvez: true }, { d: p - 47, desc: 'Carnaval (terça)', tipo: 'F', talvez: true }, { d: p + 60, desc: 'Corpus Christi', tipo: 'M', talvez: true });
    for (const [m, d, desc] of (UF[uf] || []).slice(1)) if (!l.some(x => x.d === s(a, m, d))) l.push({ d: s(a, m, d), desc, tipo: 'E' });
    return l.sort((x, y) => x.d - y.d);
  }
  const ano = d => new Date((d - 25569) * 864e5).getUTCFullYear(), chave = t => String(t ?? '').trim().toUpperCase().slice(0, 60);
  // Tipo de um feriado: o que a pessoa escolheu para aquele nome; sem escolha, reconhece pela data. '' = sem tipo.
  function tipo(f, cfg) { const e = cfg?.de?.[chave(f.desc)]; if (e) return e; if (typeof f.d !== 'number') return ''; const x = doAno(ano(f.d), cfg?.uf).find(y => y.d === f.d && !y.talvez); return x ? x.tipo : ''; }
  // Lista para preencher um ano: os calculados e os municipais e estaduais digitados em anos anteriores, na mesma data.
  function sugerir(a, cfg, lista) {
    const l = doAno(a, cfg?.uf), movel = new Set(doAno(a, cfg?.uf).map(x => chave(x.desc)));
    for (const f of lista) {
      if (typeof f.d !== 'number' || ano(f.d) >= a || !['M', 'E'].includes(tipo(f, cfg)) || movel.has(chave(f.desc))) continue;
      const q = new Date((f.d - 25569) * 864e5), d = s(a, q.getUTCMonth() + 1, q.getUTCDate());
      if (ano(d) !== a || q.getUTCMonth() !== new Date((d - 25569) * 864e5).getUTCMonth() || l.some(x => x.d === d)) continue;
      l.push({ d, desc: f.desc, tipo: tipo(f, cfg), repete: true });
    }
    const tem = new Map(lista.map(f => [f.d, f])); l.forEach(x => { if (tem.has(x.d)) x.ja = tem.get(x.d).desc || 'Feriado'; });
    return l.sort((x, y) => x.d - y.d);
  }
  return { pascoa, doAno, tipo, sugerir, chave, UF };
})();
if (typeof module !== 'undefined') module.exports = Feriados;
