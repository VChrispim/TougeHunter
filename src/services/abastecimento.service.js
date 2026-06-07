const db = require('../database');
const { getKmAtual } = require('./veiculo.service');
const { validarQuilometragem } = require('../utils/calculations');

function getResumoAbastecimento(placa) {
  const total = db.prepare('SELECT COUNT(*) as t FROM abastecimentos WHERE placa = ?').get(placa).t;
  const ultimo = db.prepare(`
    SELECT * FROM abastecimentos WHERE placa = ?
    ORDER BY data_abastecimento DESC, id DESC LIMIT 1
  `).get(placa);

  const ultimos2 = db.prepare(`
    SELECT quilometragem, litros, valor_total FROM abastecimentos
    WHERE placa = ? ORDER BY data_abastecimento DESC, id DESC LIMIT 2
  `).all(placa);

  let consumoMedio = null;
  if (ultimos2.length === 2 && ultimos2[0].litros > 0) {
    const kmPerc = ultimos2[0].quilometragem - ultimos2[1].quilometragem;
    if (kmPerc > 0) consumoMedio = Math.round((kmPerc / ultimos2[0].litros) * 10) / 10;
  }

  const gastoMes = db.prepare(`
    SELECT COALESCE(SUM(valor_total), 0) as total FROM abastecimentos
    WHERE placa = ? AND data_abastecimento >= datetime('now', '-30 days')
  `).get(placa).total;

  return {
    status: total > 0 ? 'ok' : 'sem_dados',
    total_abastecimentos: total,
    ultimo_abastecimento: ultimo || null,
    consumo_medio_km_l: consumoMedio,
    gasto_ultimos_30_dias: Math.round(gastoMes * 100) / 100,
    mensagem: total > 0
      ? (consumoMedio ? `${consumoMedio} km/L · R$ ${gastoMes.toFixed(2)}/mês` : `${total} abastecimento(s) registrado(s)`)
      : 'Nenhum abastecimento registrado'
  };
}

function listar(placa, limite) {
  return db.prepare(`
    SELECT * FROM abastecimentos WHERE placa = ?
    ORDER BY data_abastecimento DESC, id DESC LIMIT ?
  `).all(placa, limite);
}

function registrar(placa, body) {
  const { quilometragem, litros, valor_total, tipo_combustivel, posto, tanque_cheio, observacoes } = body;

  if (!validarQuilometragem(quilometragem) || !litros || !valor_total) {
    return { error: 'KM, litros e valor são obrigatórios.' };
  }

  const kmAtual = getKmAtual(placa);
  if (kmAtual != null && Number(quilometragem) < kmAtual) {
    return { error: `KM não pode ser menor que ${kmAtual}.` };
  }

  const result = db.prepare(`
    INSERT INTO abastecimentos (placa, quilometragem, litros, valor_total, tipo_combustivel, posto, tanque_cheio, observacoes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    placa, Number(quilometragem), Number(litros), Number(valor_total),
    tipo_combustivel || 'gasolina', posto || null, tanque_cheio ? 1 : 0, observacoes || null
  );

  return { id: result.lastInsertRowid, message: 'Abastecimento registrado' };
}

module.exports = { getResumoAbastecimento, listar, registrar };
