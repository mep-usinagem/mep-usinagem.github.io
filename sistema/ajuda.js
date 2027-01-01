/* Ajuda: os assuntos ficam em ASSUNTOS. Para acrescentar um, copie um bloco e mude os textos.
   so: só aparece para quem tem esta permissão. ir: tela que o botão do fim abre. */
const Ajuda = (() => {
  const sem = s => s.replace(/<[^>]*>/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const tab = (c, l) => `<div class="tw"><table><tr>${c.map(x => `<th>${x}</th>`).join('')}</tr>${l.map(x => `<tr>${x.map(y => `<td>${y}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const ASSUNTOS = c => { const { tag, h, nf, st, pode } = c, pct = v => nf(v * 100) + '%', cad = pode('cadastros'); return [
    { id: 'painel', g: 'Dia a dia', ic: 'painel', t: 'Ler o Painel', d: 'Saber em segundos onde está o aperto', ir: 'painel',
      p: ['Leia a frase do alto: ela diz se algum pedido vai atrasar. Ao lado ficam a fila, a ocupação e a máquina mais carregada.', 'Veja o cartão de cada máquina. Cada coluna é um dos próximos 14 dias: a parte azul já está ocupada pela fila e a cinza está livre.', 'Clique no cartão para abrir a fila daquela máquina.', 'No fim da tela, <b>Precisam de atenção</b> reúne os pedidos com problema de prazo ou de máquina.'],
      mais: `<h3>O que cada situação quer dizer</h3><div class="leg">${tag('Livre')}<span>A fila ocupa menos de ${pct(st.cfg.limA)} das horas do período.</span>${tag('Apertado')}<span>De ${pct(st.cfg.limA)} até perto de ${pct(st.cfg.limN)}. Cabe pouca coisa nova.</span>${tag('Não cabe')}<span>${pct(st.cfg.limN)} ou mais. A fila já pede todas as horas do período.</span>${tag('ATRASA')}<span>Pela previsão, o pedido termina depois da entrega.</span></div>`,
      ex: '<p>O torno tem 40 h úteis no período e 50 h em fila. A ocupação é 50 ÷ 40 = <b>125%</b>, e o cartão mostra “50 h em fila, cabem 40 h”.</p>' },
    { id: 'mes', g: 'Dia a dia', ic: 'medidor', t: 'Horas do mês', d: 'Saber se falta serviço ou se já vendeu demais', ir: 'mes',
      p: ['Abra <b>Horas do mês</b>. Cada cartão é um centro de custo, que é o <b>tipo</b> da máquina em Cadastros.', 'O medidor mostra as horas que <b>restam</b> no mês: <b>azul</b> está vendido, <b>azul-claro</b> está ocupado com pedidos de outros meses ou sem data, <b>verde</b> está livre e <b>vermelho</b> não cabe. O número do meio é o que ainda cabe, ou quanto passou.', 'A tarja do alto mostra só o que ainda dá para decidir: de hoje até o fim do mês. Nos últimos dias, ela aponta para o mês seguinte. Toque em <b>Mês inteiro</b> para ver também o que já passou.', 'Toque em outro mês, na faixa do alto, antes de prometer uma entrega.', 'No quadro de baixo, confira de quais serviços vieram as horas vendidas.'],
      mais: `<h3>O que cada situação quer dizer</h3><div class="leg">${tag('Falta serviço')}<span>Menos de ${pct(st.cfg.limA)} das horas que restam estão ocupadas. Dá para vender mais.</span>${tag('No ponto')}<span>De ${pct(st.cfg.limA)} a ${pct(st.cfg.limN)}. O mês está bem ocupado.</span>${tag('Acima da capacidade')}<span>Passou de ${pct(st.cfg.limN)}. Negocie prazo, troque de máquina ou lance hora extra.</span></div>`,
      ex: '<p>O torno tem 200 h no mês e 180 h vendidas: <b>dá para vender 20 h</b>. Se já é dia 20 e 15 dessas horas ficaram para trás sem serviço, só restam <b>5 h</b>. As outras 15 aparecem em “Mês inteiro”, como já passadas sem venda.</p>',
      at: 'O serviço conta inteiro no mês da <b>entrega</b>, mesmo que parte seja feita antes. As horas <b>livres</b> já descontam a fila inteira da máquina, inclusive pedidos de outros meses e sem data.' },
    { id: 'cenario', g: 'Dia a dia', ic: 'ideia', t: 'Hora extra, turno ou freelancer?', d: 'Simular antes de decidir', ir: 'mes',
      p: ['Em <b>Horas do mês</b>, desça até <b>E se eu aumentar a capacidade?</b>', 'Toque em <b>Hora extra</b>, <b>Mais um turno</b> ou <b>Freelancer</b>.', 'Toque na máquina e nas horas por dia, ou no turno. Se quiser, mude os dias e as datas.', 'Veja se resolve e compare as barras <b>Hoje</b> e <b>Com a mudança</b>. Se faltar pouco, o botão azul sugere as horas que resolvem.', 'Para começar de novo, toque em <b>Limpar</b>.'],
      ex: '<p>Faltam 13 h no centro de usinagem. Com 2 h extras por dia, em 10 dias úteis e eficiência de 80%, entram 2 × 10 × 0,8 = <b>16 h úteis</b>. Resolve, e sobram 3 h.</p>',
      at: 'Esta parte só simula. Decidiu? Lance a hora extra no <b>Calendário</b>, ou peça para mudar o turno da máquina em <b>Cadastros</b>.' },
    { id: 'pedido', g: 'Dia a dia', ic: 'pedidos', t: 'Lançar um pedido', d: 'Colocar o serviço na fila da máquina', so: 'pedidos', ir: 'pedidos',
      p: ['Abra <b>Pedidos</b> e clique em <b>+ Novo pedido</b>.', 'O código já vem sugerido na sequência (ex.: OMP.27-001), se ligado em <b>Personalizar</b>, e pode ser editado.', 'Informe o cliente, a peça, a quantidade e a máquina.', 'Preencha a entrega e o tempo: <b>Setup</b> e <b>Usinagem do lote</b>, em horas.', 'Clique em <b>Salvar</b>. Para peça repetida, abra o pedido antigo em <b>Editar</b> e clique em <b>Duplicar</b>.'],
      ex: '<p>Um eixo que passa pelo torno e depois pelo centro de usinagem vira <b>dois lançamentos</b>, um em cada máquina:</p>' + tab(['OP', 'Peça ou operação', 'Máquina', 'Horas'], [['1050', 'Eixo, tornear', 'Torno', '6'], ['1050', 'Eixo, fresar rasgo', 'Centro', '2,5']]),
      at: 'Meia hora é 0,5. Uma hora e meia é 1,5. Para 1h20, use 1,33.' },
    { id: 'importar', g: 'Dia a dia', ic: 'pedidos', t: 'Importar uma lista do Excel', d: 'Lançar vários serviços de uma vez', so: 'pedidos', ir: 'pedidos',
      p: ['Em <b>Pedidos</b>, clique em <b>Importar lista</b>.', 'No Excel, selecione as linhas junto com os títulos das colunas, copie e cole no campo. Se ainda não tem a lista, use <b>Copiar os títulos para o Excel</b> e preencha.', 'Clique em <b>Conferir</b>. Veja se cada coluna foi entendida e, se a lista não diz a máquina, escolha uma.', 'Linha com <b>✕</b> tem erro e não entra. Linha repetida vem desmarcada. Desmarque o que não quiser.', 'Clique em <b>Importar</b>. Os serviços entram no fim da fila de cada máquina.'],
      ex: tab(['Cliente', 'Peça', 'Quantidade', 'Máquina', 'Usinagem (h)', 'Entrega'], [['Exemplo Ltda.', 'Eixo', '50', 'TC01', '6,5', '20/01/2027'], ['Exemplo Ltda.', 'Flange', '10', 'CU01', '1:30', '25/01/2027']]),
      at: 'Nada é gravado antes de <b>Importar</b>, e os pedidos que já existem não mudam. Errou? Use <b>Desfazer</b> no aviso que aparece embaixo.' },
    { id: 'tempo', g: 'Dia a dia', ic: 'calendario', t: 'Ver os pedidos no tempo', d: 'Linha do tempo e entregas do mês', ir: 'pedidos',
      p: ['Em <b>Pedidos</b>, escolha <b>Linha do tempo</b> para ver quando cada máquina faz cada pedido, em 15 dias, 1 mês ou 3 meses.', 'Barra <b>verde</b> termina no prazo e <b>vermelha</b> atrasa. A bandeirinha marca o dia da entrega.', 'Escolha <b>Entregas</b> para ver o mês como uma folhinha, com o que tem de sair em cada dia.', 'Toque em um pedido para abrir. A busca e os filtros do alto valem para todas as visões.'],
      ex: '<p>O cliente pergunta se cabe mais uma entrega no dia 15. Em <b>Entregas</b>, você vê o que já vence nessa semana antes de responder.</p>',
      at: 'As datas saem da ordem da fila. Para mudar, use a <b>Fila por máquina</b>.' },
    { id: 'fila', g: 'Dia a dia', ic: 'ordem', t: 'Mudar a ordem da fila', d: 'Passar um pedido na frente ou para outra máquina', so: 'pedidos', ir: 'pedidos',
      p: ['Em <b>Pedidos</b>, deixe marcada a opção <b>Fila por máquina</b>.', 'Arraste o cartão para a posição certa ou use as setas ↑ e ↓.', 'Para trocar de máquina, arraste o cartão para a outra coluna. No celular, use <b>Editar</b>.', 'Se a mudança fizer algum outro pedido atrasar (ou atrasar mais), o sistema avisa quais pedidos são afetados e pede confirmação antes de salvar.', 'O botão <b>✕ atrasam</b>, no alto, mostra só os que vão atrasar.'],
      ex: '<p>A OP 1050 subiu para o primeiro lugar. Antes de fechar, olhe quem estava na frente: se algum cartão mudou para ' + tag('ATRASA') + ', a urgência de um cliente criou o atraso de outro.</p>',
      at: 'Mudou sem querer? Use <b>Desfazer</b> no aviso que aparece embaixo, ou Ctrl + Z.' },
    { id: 'concluir', g: 'Dia a dia', ic: 'feito', t: 'Concluir um pedido', d: 'Tirar da fila e guardar as horas reais', so: 'pedidos', ir: 'pedidos',
      p: ['No cartão do pedido, clique em <b>✓ Concluir</b>.', 'Informe as horas reais, se souber.', 'Clique em <b>Concluir</b>. O pedido sai da fila e as previsões dos outros melhoram.'],
      ex: '<p>O pedido foi previsto com 8 h e levou 10 h. Na <b>Lista</b>, o desvio aparece como <b>+2</b>. Se isso se repete na mesma peça, o próximo orçamento já sai com o tempo certo.</p>',
      at: 'Quando o operador finaliza no tablet, isso acontece sozinho e as horas reais já vêm preenchidas.' },
    { id: 'andamento', g: 'Dia a dia', ic: 'calculo', t: 'Pedido pela metade', d: 'A fila conta só o que falta', so: 'pedidos', ir: 'pedidos',
      p: ['Com o tablet, não precisa fazer nada: as horas trabalhadas até ontem saem da fila sozinhas.', 'Sem o tablet, clique em <b>Editar</b> no pedido e ponha em <b>Horas reais</b> o que já foi feito até ontem.', 'O cartão passa a mostrar quanto falta, e as previsões de todos melhoram.', 'Se aparecer <b>▲ Passou do previsto</b>, o tempo acabou e o pedido não. Aumente as horas do pedido ou conclua.'],
      ex: '<p>O pedido tem 10 h e 6 h foram feitas até ontem. Na fila, ele ocupa <b>4 h</b>. As horas vendidas do mês continuam <b>10 h</b>.</p>',
      at: 'O trabalho de hoje só é descontado amanhã, porque a fila já conta o dia de hoje inteiro. Na entrega parcial, a fila guarda tempo para as peças que faltam.' },
    { id: 'prazo', g: 'Dia a dia', ic: 'calculo', t: 'Prometer um prazo', d: 'Consultar antes de responder ao cliente', ir: 'sim',
      p: ['Abra <b>Cabe ou não?</b>', 'Toque na máquina, nas horas do serviço e na entrega desejada.', 'Leia a resposta e veja o gráfico dos dias: <b>azul</b> já está na fila, <b>verde</b> é o serviço novo e <b>vermelho</b> é a parte que passa da entrega.', 'Compare com as outras máquinas, logo abaixo. Um toque troca de máquina.', 'Para outra consulta, toque em <b>Limpar</b>.', ...(pode('pedidos') ? ['Fechou com o cliente? Clique em <b>Colocar na fila</b>.'] : [])],
      ex: '<p>A máquina rende 6,4 h úteis por dia e já tem 10 h na fila. O pedido novo tem 12 h.</p><p>São 22 h no total: 22 ÷ 6,4 = 3,4. O pedido termina no <b>4º dia de trabalho</b>.</p>',
      at: 'Esta tela só simula. Nada muda na fila até o pedido ser lançado.' },
    { id: 'calendario', g: 'Dia a dia', ic: 'calendario', t: 'Hora extra, parada e feriado', d: 'Ajustar as horas de um dia', ir: 'cal',
      p: cad ? ['Abra o <b>Calendário</b> e clique no dia da máquina.', 'Escolha o tipo e a quantidade de horas. Hora extra soma, os outros tipos tiram.', 'Se vale para todas, escolha <b>TODAS</b> em <b>Vale para</b>.', 'Clique em <b>Lançar</b>. O dia mostra <b>+4</b> ou <b>−4</b>, e as previsões mudam.'] : ['Abra o <b>Calendário</b>. Cada quadrinho mostra as horas úteis da máquina no dia.', 'Quanto mais forte a cor, mais ocupado está o dia.', 'O número verde com + é hora extra, e o vermelho com − é parada. A coluna colorida é feriado: N nacional, E estadual, M municipal e F folga da empresa.', 'Para lançar uma mudança, fale com quem cuida dos cadastros.'],
      ex: '<p>Sábado de manhã com 4 horas extras: clique no sábado, tipo <b>Hora extra</b>, 4 horas. Na manutenção que tira a tarde de uma máquina: tipo <b>Manutenção</b>, 4 horas.</p>',
      at: cad ? 'Feriado e férias coletivas ficam em <b>Cadastros</b>, aba <b>Feriados</b>, e zeram o dia de todas as máquinas.' : '' },
    { id: 'producao', g: 'Dia a dia', ic: 'producao', t: 'Acompanhar a produção', d: 'Ver o que os operadores apontaram', so: 'producao', ir: 'prod',
      p: ['Abra <b>Produção</b>. Os cartões mostram se cada máquina está produzindo, parada ou livre.', 'A barra compara o tempo trabalhado com o previsto. Se passar, a sobra fica <b>vermelha</b>. Embaixo aparece o próximo da fila.', 'Em <b>Paradas nos últimos 7 dias</b>, veja o que foi perda e o que foi planejado. O tipo de cada motivo se muda em <b>Cadastros</b>.', 'Para ver a tela do tablet, toque no cartão da máquina ou em <b>Ver como operador</b>. Nada é registrado por ali.', 'Confira os apontamentos, um por linha, com quem fez e quando.', ...(pode('corrigir') ? ['Se houve engano, use <b>Anular</b>. A linha continua registrada, mas deixa de valer.'] : [])],
      ex: '<p>Na semana, “Falta de material” apareceu 6 vezes e somou 9 h. É por esse motivo que vale começar a melhoria.</p>',
      at: 'O tempo das paradas é corrido, incluindo noites e fins de semana.' },

    { id: 'ligar', g: 'Tablet dos operadores', ic: 'tablet', t: 'Ligar um tablet', d: 'Preparar o aparelho uma única vez', so: 'tablets',
      p: [`No navegador do tablet, abra <b style="overflow-wrap:anywhere">${h(c.enderecoTablet)}</b>`, 'Se quiser o ícone na tela, toque em <b>Instalar app</b> e abra por ele antes de continuar.', 'Entre com o seu usuário e a sua senha.', 'Dê um nome ao aparelho, como “Tablet do torno”, e toque em <b>Ligar</b>.', 'Um tablet serve para todas as máquinas. Para ele abrir sempre em uma só, toque no aviso do alto da tela e escolha em <b>Este tablet mostra</b>.', 'Pronto: seu acesso sai do tablet e ele passa a servir só para apontar.'],
      ex: '<p>O tablet quebrou ou sumiu? Em <b>Usuários</b>, na lista <b>Tablets ligados</b>, clique em <b>Desligar</b>. Ele deixa de receber as filas.</p>',
      at: 'Faça isso com internet. Depois, a tela abre mesmo quando a conexão cair.' },
    { id: 'apontar', g: 'Tablet dos operadores', ic: 'feito', t: 'Apontar no tablet', d: 'O que o operador faz em cada serviço', so: 'producao',
      p: ['Toque na sua máquina.', 'No pedido, toque em <b>▶ Iniciar</b>, escolha seu nome e digite o PIN.', 'Nas máquinas que usam preparação, o botão é <b>◐ Preparar</b>. Quando a primeira peça for sair, toque em <b>▶ Começar a produzir</b>. Se não houver o que preparar, use <b>▶ Iniciar direto</b>.', 'Se parar, toque em <b>■ Parar</b> e escolha o motivo. Na volta, toque em <b>▶ Voltar a produzir</b>.', 'No fim, toque em <b>✓ Finalizar</b> e informe as peças boas no teclado grande.', 'A cor mostra a situação: <b>verde</b> produzindo, <b>amarela</b> preparando, <b>vermelha</b> parada. A barra compara o tempo trabalhado com o previsto.'],
      ex: tab(['Hora', 'O que tocou', 'Resultado'], [['7h30', 'Iniciar', 'Começa a contar'], ['9h00', 'Parar', 'Para de contar'], ['9h30', 'Voltar a produzir', 'Volta a contar'], ['12h00', 'Finalizar', '4 h reais, sem a meia hora parada']]),
      at: 'Tocou errado? Toque em <b>Desfazer</b> na confirmação ou no aviso que fica embaixo por alguns segundos. Depois disso, só o gestor anula.' },

    { id: 'maquinas', g: 'Gestão', ic: 'maquina', t: 'Máquinas e turnos', d: 'A base de todos os cálculos', so: 'cadastros', ir: 'cad',
      p: ['Em <b>Cadastros</b>, abra a aba <b>Turnos</b> e confira o horário, o intervalo e os dias da semana.', 'Na aba <b>Máquinas</b>, toque em uma máquina para escolher os turnos e a eficiência.', 'Se o cartão mostrar <b>! Confira</b>, falta alguma informação.', 'Máquina parada por muito tempo? Desmarque <b>Máquina ativa</b>, sem excluir.'],
      ex: '<p>Turno das 7h às 17h com 1 h de intervalo tem 9 h. Com eficiência de 80%, a máquina rende <b>7,2 h úteis</b> por dia. O resto cobre setup não previsto, limpeza e pequenas pausas.</p>',
      at: 'O que muda aqui recalcula as previsões de todos.' },
    { id: 'feriados', g: 'Gestão', ic: 'calendario', t: 'Cadastrar os feriados', d: 'Nacionais, estaduais, municipais e férias', so: 'cadastros', ir: 'cad',
      p: ['Em <b>Cadastros</b>, abra a aba <b>Feriados</b> e escolha o ano.', 'Toque em <b>Preencher feriados</b>, escolha o estado e confira a lista. Só os marcados são gravados.', 'Para o municipal, toque em <b>+ Feriado ou férias</b> e escolha o tipo. No ano seguinte, ele aparece sozinho na lista.', 'Férias coletivas: informe a data inicial e, em <b>Até</b>, a data final.'],
      ex: '<p>A empresa para no Carnaval? Ele vem desmarcado, porque nem sempre é feriado. Marque antes de gravar.</p>',
      at: 'Confira os estaduais com o calendário oficial. Feriado zera o dia de todas as máquinas.' },
    { id: 'usuarios', g: 'Gestão', ic: 'usuarios', t: 'Usuários e perfis', d: 'Quem entra e o que cada um pode fazer', so: 'usuarios', ir: 'usu',
      p: ['Em <b>Usuários</b>, clique em <b>+ Novo usuário</b> e escolha o perfil.', 'Anote a senha ou o PIN provisório. Ele aparece uma única vez.', 'Entregue à pessoa. No primeiro acesso, ela cria o próprio.', 'Precisa de algo diferente? Crie um perfil em <b>+ Novo perfil</b> e ligue só o que ele pode fazer.'],
      ex: '<p>Para quem só acompanha: crie o perfil “Consulta” apenas com <b>Ver o painel</b>. Sem a opção dos nomes, os clientes nem chegam ao aparelho dessa pessoa.</p>',
      at: 'Quem saiu da empresa deve ficar inativo. Assim o acesso é cortado e o histórico continua.' },
    { id: 'marca', g: 'Gestão', ic: 'marca', t: 'Deixar com a cara da empresa', d: 'Logotipo, cores e nome', so: 'marca', ir: 'marca',
      p: ['Abra <b>Personalizar</b>.', 'Escolha o logotipo. O sistema mostra como fica antes de salvar.', 'Ajuste a cor do menu e a dos botões.', 'Todos passam a ver a mudança na próxima atualização.'],
      ex: '<p>Escolheu uma cor clara para o menu? O texto muda sozinho para escuro, para continuar legível.</p>' },
    { id: 'excel', g: 'Gestão', ic: 'planilha', t: 'Usar com o Excel', d: 'Baixar uma cópia ou trazer dados',
      p: ['Clique em <b>Baixar em Excel</b> para ter uma cópia com as fórmulas funcionando.', ...(pode('pedidos') && cad ? ['Para trazer dados, use <b>Trazer do Excel</b> e confira o resumo antes de confirmar.'] : [])],
      ex: '<p>Baixar uma cópia no fim do mês é um bom jeito de guardar a foto daquele momento.</p>',
      at: pode('pedidos') && cad ? 'Trazer do Excel <b>substitui</b> o que está no sistema, para todos os usuários.' : '',
      bt: `<button class="bt" data-a="salvar">Baixar em Excel</button>${pode('pedidos') && cad ? '<button class="bt" data-a="abrir">Trazer do Excel</button><button class="bt x" data-a="limpar">Limpar pedidos e máquinas</button>' : ''}` },

    { id: 'calculo', g: 'Para entender', ic: 'historico', t: 'Como a previsão é calculada', d: 'De onde vem cada data',
      p: ['<b>Horas úteis</b> = horas do turno × eficiência, sem feriados e com hora extra ou parada.', '<b>Tempo estimado</b> = setup + usinagem do lote.', '<b>Tempo padrão</b> = setup + ciclo por peça × quantidade. Se faltar uma parte, usa a estimada.', '<b>Término</b> = primeiro dia em que as horas úteis somadas cobrem a fila até aquele pedido, em até 180 dias.'],
      ex: '<p>Tempo padrão de 120 peças, com ciclo de 4 minutos e 1 h de setup: 120 × 4 = 480 minutos, ou 8 h. Com o setup, <b>9 h</b>.</p>',
      at: 'Cada operação é calculada sozinha: a previsão não espera a operação anterior da mesma peça. Pedido em produção conta com todas as horas, mesmo que uma parte já esteja feita.' },
    { id: 'internet', g: 'Para entender', ic: 'semnet', t: 'Quando a internet cai', d: 'O que continua funcionando',
      p: ['A página que já está aberta continua funcionando.', 'No alto aparece <b>▲ Sem conexão</b>, com o número de alterações aguardando.', 'Quando a conexão volta, tudo é enviado sozinho e aparece <b>✓ Salvo</b>.'],
      ex: '<p>O tablet ficou uma hora sem rede e o operador fez cinco apontamentos. Eles chegam depois com o horário em que foram feitos, não com o horário do envio.</p>',
      at: 'Não limpe os dados do navegador com alterações aguardando. No tablet, o primeiro acesso de cada pessoa precisa de internet.' },
    { id: 'dados', g: 'Para entender', ic: 'dados', t: 'Onde ficam os dados', d: 'Planilha, senhas e histórico',
      p: ['Tudo é guardado na planilha Google da empresa, que é privada.', 'Senhas e PINs são guardados cifrados. Ninguém consegue vê-los.', 'Cada alteração registra quem fez e quando.'],
      ex: '<p>A lista mostra os 400 pedidos concluídos mais recentes. Os mais antigos continuam na planilha.</p>',
      at: 'Não digite direto na planilha Google. O sistema confere os dados e registra quem mudou.' },
    { id: 'app', g: 'Para entender', ic: 'instalar', t: 'Instalar como aplicativo', d: 'Abrir pelo ícone, sem a barra do navegador',
      p: ['São dois apps: <b>MEP Painel</b>, para quem cuida da carga, e <b>MEP Máquinas</b>, para apontar. Cada um se instala pela própria tela.', '<b>Computador ou Android:</b> toque em <b>Instalar app</b>. No painel, o botão fica no pé do menu. Na tela das máquinas, fica no alto.', '<b>iPhone ou iPad:</b> abra no Safari, toque em <b>Compartilhar</b> e em <b>Adicionar à Tela de Início</b>.', 'Abra pelo ícone novo. O usuário e a senha são os mesmos.'],
      mais: '<h3>O botão não aparece?</h3><p>O app já pode estar instalado, ou o navegador não oferece a instalação. No computador, use o Chrome ou o Edge. No Android, use o Chrome: menu <b>⋮</b> e <b>Adicionar à tela inicial</b>.</p>',
      ex: '<p>No escritório, o <b>MEP Painel</b> fica na barra de tarefas do computador. No torno, o <b>MEP Máquinas</b> fica na primeira tela do tablet. Os ícones têm uma faixa: azul no painel e verde nas máquinas.</p>',
      at: 'O painel instalado continua precisando de internet para abrir. No iPhone e no iPad, instale o MEP Máquinas <b>antes</b> de ligar o aparelho, porque o app guarda os dados separado do navegador.' },
    { id: 'visual', g: 'Para entender', ic: 'recolher', t: 'Menu e tema da tela', d: 'Mais espaço e conforto para os olhos',
      p: ['No computador, clique em <b>Recolher o menu</b>, no canto de baixo. Ficam só os ícones, com o nome ao passar o mouse.', 'No celular, toque nas três linhas do alto para abrir o menu.', 'No canto de cima, o ícone de sol, lua ou tela troca o tema: claro, escuro ou igual ao aparelho. No tablet dos operadores é igual.'],
      ex: '<p>As duas escolhas valem só para este aparelho. Você pode usar escuro no celular e claro no escritório.</p>' }
  ].filter(x => !x.so || pode(x.so)); };
  const DUVIDAS = pode => [
    ['Esqueci minha senha ou PIN', 'Na tela de entrada, use “Esqueci minha senha ou PIN”. O código chega no e-mail cadastrado. Quem não tem e-mail pede um novo provisório a quem cuida dos usuários.'],
    ['Por que um pedido aparece como atrasado?', 'Porque as horas da fila até ele terminam depois da entrega. Mudar a ordem, trocar de máquina ou lançar hora extra pode resolver.'],
    ['Outra pessoa mudou algo e ainda não vejo', 'A tela busca novidades sozinha de tempos em tempos. Para ver na hora, atualize a página.'],
    ['O nome do cliente não aparece para mim', 'Seu perfil está sem a opção “Ver nomes dos clientes”. Quem cuida dos usuários pode ligar.'],
    ...(pode('producao') ? [['A máquina aparece produzindo, mas está parada', 'Provavelmente esqueceram de tocar em Parar. O operador ainda pode registrar a parada. Se o tempo ficou errado, corrija as horas reais do pedido.']] : [])
  ];
  const corpo = (x, c) => `<div class="tit"><span class="qi">${Icone(x.ic)}</span><div><h2>${x.t}</h2><p class="sub" style="margin:0">${x.d}</p></div></div><ol class="ps">${x.p.map((p, i) => `<li><span class="nu">${i + 1}</span><div>${p}</div></li>`).join('')}</ol>${x.mais || ''}<div class="ex"><h3>${Icone('ideia')} Exemplo</h3>${x.ex}</div>${x.at ? `<p class="ate">${x.at}</p>` : ''}`;
  const cartao = x => `<button class="tpc" data-a="topico" data-v="${x.id}" data-k="tp${x.id}"><span class="qi">${Icone(x.ic)}</span><span><b>${x.t}</b><small>${x.d}</small></span></button>`;
  const duvida = l => l.map(([p, r]) => `<details><summary>${p}</summary><p>${r}</p></details>`).join('');
  function tela(c) {
    const L = ASSUNTOS(c), x = L.find(y => y.id === c.ajuda.id), F = DUVIDAS(c.pode), grupos = [...new Set(L.map(y => y.g))];
    const imp = `<button class="bt cic" data-a="imprimir">${Icone('imprimir')} Imprimir manual</button>`;
    const man = `<div class="man"><h1>Manual do sistema</h1><br>${L.map(y => `<article>${corpo(y, c)}</article>`).join('')}<h2>Dúvidas comuns</h2>${F.map(([p, r]) => `<p><b>${p}</b><br>${r}</p><br>`).join('')}</div>`;
    if (x) {
      const i = L.indexOf(x), ao = L.filter(y => y.g === x.g && y !== x), pr = L[i + 1];
      return `<div class="aj">${c.cab('Ajuda', 'Passo a passo com exemplo', `<button class="bt cic" data-a="topico" data-v="">${Icone('volta')} Todos os assuntos</button>`)}<div class="art"><article>${corpo(x, c)}<div class="lin" style="margin-top:22px">${x.bt || ''}${x.ir ? `<button class="bt p cic" data-a="ir" data-v="${x.ir}">Abrir ${c.h(c.telas[x.ir][0])} ${Icone('seta')}</button>` : ''}${pr ? `<button class="bt" data-a="topico" data-v="${pr.id}">Próximo: ${pr.t}</button>` : ''}</div></article><div class="idx"><p>${x.g}</p>${ao.map(y => `<button data-a="topico" data-v="${y.id}">${y.t}</button>`).join('')}</div></div>${man}</div>`;
    }
    const q = sem(c.ajuda.q).split(/\s+/).filter(Boolean), casa = t => { t = sem(t); return q.every(p => t.includes(p)); };
    const busca = `<div class="bq">${Icone('busca')}<input type="search" data-aj="1" data-k="ajq" value="${c.h(c.ajuda.q)}" placeholder="Buscar: prazo, hora extra, tablet…" aria-label="Buscar na ajuda"></div>`;
    let miolo;
    if (q.length) {
      const a = L.filter(y => casa([y.t, y.d, ...y.p, y.mais || '', y.ex, y.at || ''].join(' '))), d = F.filter(y => casa(y.join(' ')));
      miolo = a.length || d.length ? `<p class="sub" role="status" style="margin-bottom:12px">${a.length + d.length} ${a.length + d.length > 1 ? 'respostas' : 'resposta'}</p><div class="tps">${a.map(cartao).join('')}</div>${d.length ? `<h2 class="ag">Dúvidas comuns</h2>${duvida(d)}` : ''}` : '<div class="cx" role="status">Nada encontrado. Tente uma palavra só, como <b>fila</b>, <b>senha</b> ou <b>feriado</b>.</div>';
    } else {
      const ini = (c.pode('pedidos') ? [['pedido', 'Lance o pedido', 'Com a máquina e as horas'], ['fila', 'Ponha na ordem', 'As previsões mudam na hora'], ['prazo', 'Consulte antes de prometer', 'Em Cabe ou não?']] : [['painel', 'Leia o Painel', 'O que cada cor quer dizer'], ['prazo', 'Consulte um prazo', 'Em Cabe ou não?'], ['calendario', 'Veja os dias', 'No Calendário']]);
      miolo = `<h2 class="ag" style="margin-top:0">Comece por aqui</h2><div class="ini3">${ini.map(([id, t, d], i) => `<button data-a="topico" data-v="${id}"><span class="nu">${i + 1}</span><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>${grupos.map(g => `<h2 class="ag">${g}</h2><div class="tps">${L.filter(y => y.g === g).map(cartao).join('')}</div>`).join('')}<h2 class="ag">Dúvidas comuns</h2>${duvida(F)}`;
    }
    return `<div class="aj">${c.cab('Ajuda', 'O que você quer fazer?', imp)}${busca}${miolo}${man}</div>`;
  }
  return { tela };
})();
