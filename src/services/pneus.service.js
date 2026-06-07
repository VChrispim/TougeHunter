const db = require('../database');
const { POSICOES_PNEU } = require('../config/modulos');
const { getKmAtual } = require('./veiculo.service');
const { validarQuilometragem } = require('../utils/calculations');

const POSICOES_LABEL = {
  DE: 'Dianteiro Esquerdo', DD: 'Dianteiro Direito',
  TE: 'Traseiro Esquerdo', TD: 'Traseiro Direito', ESTEPE: 'Estepe'
};

function getMontagensAtuais(placa) {
  return db.prepare(`
    SELECT m.* FROM montagens_pneu m
    INNER JOIN (
      SELECT pneu, MAX(id) as max_id FROM montagens_pneu WHERE placa = ? GROUP BY pneu
    ) ult ON m.id = ult.max_id
    ORDER BY CASE m.pneu WHEN 'DE' THEN 1 WHEN 'DD' THEN 2 WHEN 'TE' THEN 3 WHEN 'TD' THEN 4 ELSE 5 END
  `).all(placa);
}

function getResumoPneus(placa) {
  const atuais = getMontagensAtuais(placa);
  const total = db.prepare('SELECT COUNT(*) as t FROM montagens_pneu WHERE placa = ?').get(placa).t;

  if (atuais.length === 0) {
    return {
      status: 'sem_dados',
      mensagem: 'Nenhum pneu registrado',
      total_montagens: total,
      montados: []
    };
  }

  const resumo = atuais.map(m => `${m.pneu}: ${m.marca} ${m.medida}`).join(' · ');
  return {
    status: 'ok',
    mensagem: resumo,
    total_montagens: total,
    montados: atuais.map(m => ({
      ...m,
      pneu_label: POSICOES_LABEL[m.pneu] || m.pneu
    }))
  };
}

function listarHistorico(placa, limite) {
  return db.prepare(`
    SELECT * FROM montagens_pneu WHERE placa = ?
    ORDER BY data_montagem DESC, id DESC LIMIT ?
  `).all(placa, limite).map(m => ({
    ...m,
    pneu_label: POSICOES_LABEL[m.pneu] || m.pneu
  }));
}

function validarMontagem(body) {
  const { quilometragem, data_montagem, pneu, marca, medida } = body;

  if (!validarQuilometragem(quilometragem) || !data_montagem) {
    return { error: 'KM e data da montagem são obrigatórios.' };
  }
  if (!pneu || !POSICOES_PNEU.includes(pneu)) {
    return { error: `Posição inválida. Use: ${POSICOES_PNEU.join(', ')}.` };
  }
  if (!marca?.trim()) return { error: 'Marca do pneu é obrigatória.' };
  if (!medida?.trim() || !/^\d{3}\/\d{2}\s?R\d{2}$/i.test(medida.trim().replace(/\s+/g, ' '))) {
    return { error: 'Medida inválida. Use formato 195/55 R16.' };
  }

  return {
    quilometragem: Number(quilometragem),
    data_montagem,
    pneu,
    marca: marca.trim(),
    modelo: body.modelo?.trim() || null,
    medida: medida.trim().toUpperCase().replace(/\s+/g, ' '),
    tipo_pneu: body.tipo_pneu?.trim() || null,
    profundidade_sulco: body.profundidade_sulco != null && body.profundidade_sulco !== ''
      ? Number(body.profundidade_sulco) : null,
    observacoes: body.observacoes?.trim() || null
  };
}

function registrarMontagem(placa, body) {
  const dados = validarMontagem(body);
  if (dados.error) return dados;

  const kmAtual = getKmAtual(placa);
  if (kmAtual != null && dados.quilometragem < kmAtual) {
    return { error: `KM não pode ser menor que ${kmAtual}.` };
  }

  const result = db.prepare(`
    INSERT INTO montagens_pneu (placa, quilometragem, data_montagem, pneu, marca, modelo, medida, tipo_pneu, profundidade_sulco, observacoes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    placa, dados.quilometragem, dados.data_montagem, dados.pneu,
    dados.marca, dados.modelo, dados.medida, dados.tipo_pneu,
    dados.profundidade_sulco, dados.observacoes
  );

  return { id: result.lastInsertRowid, message: 'Montagem registrada' };
}

module.exports = {
  POSICOES_PNEU,
  POSICOES_LABEL,
  getResumoPneus,
  getMontagensAtuais,
  listarHistorico,
  registrarMontagem
};
