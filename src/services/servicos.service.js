const db = require('../database');

function getResumoServicos(placa, kmAtual) {
  const proximos = db.prepare(`
    SELECT * FROM servicos WHERE placa = ?
    AND (proxima_data >= date('now') OR (proxima_km IS NOT NULL AND proxima_km >= ?))
    ORDER BY proxima_data ASC, proxima_km ASC LIMIT 3
  `).all(placa, kmAtual || 0);

  const total = db.prepare('SELECT COUNT(*) as t FROM servicos WHERE placa = ?').get(placa).t;
  const pendentes = proximos.filter(s => s.proxima_km && kmAtual && s.proxima_km <= kmAtual).length;

  return {
    status: pendentes > 0 ? 'atencao' : (total > 0 ? 'ok' : 'sem_dados'),
    total_servicos: total,
    proximos,
    pendentes,
    mensagem: proximos.length
      ? `Próximo: ${proximos[0].tipo}${proximos[0].proxima_km ? ` (${proximos[0].proxima_km} km)` : ''}`
      : (total > 0 ? `${total} serviço(s) no histórico` : 'Nenhum serviço registrado')
  };
}

function listar(placa, limite) {
  return db.prepare(`
    SELECT * FROM servicos WHERE placa = ?
    ORDER BY data_servico DESC, id DESC LIMIT ?
  `).all(placa, limite);
}

function registrar(placa, body) {
  const { tipo, descricao, data_servico, quilometragem, valor, proxima_km, proxima_data, observacoes } = body;

  if (!tipo || !data_servico) {
    return { error: 'Tipo e data do serviço são obrigatórios.' };
  }

  const result = db.prepare(`
    INSERT INTO servicos (placa, tipo, descricao, data_servico, quilometragem, valor, proxima_km, proxima_data, observacoes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    placa, tipo, descricao || null, data_servico,
    quilometragem ? Number(quilometragem) : null,
    valor ? Number(valor) : null,
    proxima_km ? Number(proxima_km) : null,
    proxima_data || null,
    observacoes || null
  );

  return { id: result.lastInsertRowid, message: 'Serviço registrado' };
}

module.exports = { getResumoServicos, listar, registrar };
