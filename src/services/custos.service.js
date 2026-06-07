const db = require('../database');

function getCustosConsolidados(placa, ano = new Date().getFullYear()) {
  const combustivel = db.prepare(`
    SELECT COALESCE(SUM(valor_total), 0) as total, COALESCE(SUM(litros), 0) as litros, COUNT(*) as qtd
    FROM abastecimentos WHERE placa = ? AND strftime('%Y', data_abastecimento) = ?
  `).get(placa, String(ano));

  const oleo = db.prepare(`
    SELECT COUNT(*) as qtd FROM trocas_oleo WHERE placa = ? AND strftime('%Y', data_troca) = ?
  `).get(placa, String(ano));

  const servicos = db.prepare(`
    SELECT COALESCE(SUM(valor), 0) as total, COUNT(*) as qtd
    FROM servicos WHERE placa = ? AND valor IS NOT NULL AND strftime('%Y', data_servico) = ?
  `).get(placa, String(ano));

  const pecas = db.prepare(`
    SELECT COALESCE(SUM(valor), 0) as total, COUNT(*) as qtd
    FROM pecas_revisao WHERE placa = ? AND valor IS NOT NULL AND strftime('%Y', data_troca) = ?
  `).get(placa, String(ano));

  const documentos = db.prepare(`
    SELECT COALESCE(SUM(valor), 0) as total, COUNT(*) as qtd
    FROM pagamentos_documento WHERE placa = ? AND data_pagamento IS NOT NULL AND strftime('%Y', data_pagamento) = ?
  `).get(placa, String(ano));

  const multas = db.prepare(`
    SELECT COALESCE(SUM(valor), 0) as total, COUNT(*) as qtd
    FROM multas WHERE placa = ? AND pagamento_realizado = 1 AND strftime('%Y', data_pagamento) = ?
  `).get(placa, String(ano));

  const categorias = [
    { id: 'combustivel', label: 'Combustível', icone: '⛽', total: combustivel.total, qtd: combustivel.qtd, litros: combustivel.litros },
    { id: 'servicos', label: 'Serviços', icone: '🔧', total: servicos.total, qtd: servicos.qtd },
    { id: 'pecas', label: 'Peças', icone: '⚙️', total: pecas.total, qtd: pecas.qtd },
    { id: 'documentos', label: 'Documentos', icone: '📄', total: documentos.total, qtd: documentos.qtd },
    { id: 'multas', label: 'Multas', icone: '🚨', total: multas.total, qtd: multas.qtd },
    { id: 'oleo', label: 'Óleo', icone: '🛢️', total: 0, qtd: oleo.qtd, nota: 'Registre valor nas observações para somar' }
  ].map(c => ({ ...c, total: Math.round(c.total * 100) / 100 }));

  const totalGeral = categorias.reduce((s, c) => s + c.total, 0);

  const kmInicio = db.prepare(`
    SELECT MIN(km) as km FROM (
      SELECT quilometragem as km FROM abastecimentos WHERE placa = ? AND strftime('%Y', data_abastecimento) = ?
      UNION ALL SELECT quilometragem FROM sessoes_calibragem WHERE placa = ? AND strftime('%Y', data_calibragem) = ?
    )
  `).get(placa, String(ano), placa, String(ano));

  const kmFim = db.prepare(`
    SELECT MAX(km) as km FROM (
      SELECT quilometragem as km FROM abastecimentos WHERE placa = ?
      UNION ALL SELECT quilometragem FROM sessoes_calibragem WHERE placa = ?
      UNION ALL SELECT quilometragem FROM trocas_oleo WHERE placa = ?
    )
  `).get(placa, placa, placa);

  const kmPercorridos = kmInicio?.km != null && kmFim?.km != null ? kmFim.km - kmInicio.km : null;
  const custoPorKm = kmPercorridos > 0 ? Math.round((totalGeral / kmPercorridos) * 100) / 100 : null;
  const consumoMedio = combustivel.litros > 0 && kmPercorridos > 0
    ? Math.round((kmPercorridos / combustivel.litros) * 10) / 10
    : null;

  return {
    ano,
    placa,
    total_geral: Math.round(totalGeral * 100) / 100,
    km_percorridos: kmPercorridos,
    custo_por_km: custoPorKm,
    consumo_medio_km_l: consumoMedio,
    categorias: categorias.filter(c => c.total > 0 || c.qtd > 0),
    categorias_todas: categorias,
    mensagem: totalGeral > 0
      ? `R$ ${totalGeral.toFixed(2)} gastos em ${ano}${custoPorKm ? ` · R$ ${custoPorKm}/km` : ''}`
      : `Nenhum gasto registrado em ${ano}`
  };
}

function getResumoCustos(placa) {
  const ano = new Date().getFullYear();
  const dados = getCustosConsolidados(placa, ano);
  return {
    status: dados.total_geral > 0 ? 'ok' : 'sem_dados',
    mensagem: dados.mensagem,
    total_geral: dados.total_geral,
    ano
  };
}

module.exports = { getCustosConsolidados, getResumoCustos };
