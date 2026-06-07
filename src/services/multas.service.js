const db = require('../database');

const MESES_ALERTA = 2;

function listar(placa, limite = 30) {
  return db.prepare(`
    SELECT * FROM multas WHERE placa = ?
    ORDER BY data_vencimento DESC, id DESC LIMIT ?
  `).all(placa, limite);
}

function getResumoMultas(placa) {
  const hoje = new Date().toISOString().slice(0, 10);
  const limiteAlerta = new Date();
  limiteAlerta.setMonth(limiteAlerta.getMonth() + MESES_ALERTA);
  const limiteStr = limiteAlerta.toISOString().slice(0, 10);

  const todas = db.prepare('SELECT * FROM multas WHERE placa = ?').all(placa);
  const pendentes = todas.filter(m => !m.pagamento_realizado);
  const vencidas = pendentes.filter(m => m.data_vencimento < hoje);
  const proximas = pendentes.filter(m => m.data_vencimento >= hoje && m.data_vencimento <= limiteStr);
  const anoAtual = new Date().getFullYear();
  const pagasAno = todas.filter(m =>
    m.pagamento_realizado && m.data_pagamento && new Date(m.data_pagamento).getFullYear() === anoAtual
  );

  let status = 'ok';
  let mensagem = pendentes.length === 0
    ? (todas.length ? 'Nenhuma multa pendente' : 'Nenhuma multa registrada')
    : `${pendentes.length} multa(s) pendente(s)`;

  if (vencidas.length) {
    status = 'atrasado';
    mensagem = `${vencidas.length} multa(s) vencida(s)`;
  } else if (proximas.length) {
    status = 'atencao';
    mensagem = `${proximas.length} multa(s) vence(m) em breve`;
  } else if (todas.length === 0) {
    status = 'sem_dados';
    mensagem = 'Nenhuma multa registrada';
  }

  const totalPendente = pendentes.reduce((s, m) => s + m.valor, 0);
  const totalAno = pagasAno.reduce((s, m) => s + m.valor, 0);

  return {
    status,
    mensagem,
    total: todas.length,
    pendentes: pendentes.length,
    vencidas: vencidas.length,
    total_pendente: Math.round(totalPendente * 100) / 100,
    total_pago_ano: Math.round(totalAno * 100) / 100
  };
}

function validar(body) {
  const { data_ocorrencia, data_vencimento, valor } = body;
  if (!data_ocorrencia || !data_vencimento || valor == null) {
    return { error: 'Data da ocorrência, vencimento e valor são obrigatórios.' };
  }
  if (Number(valor) <= 0) return { error: 'Valor deve ser maior que zero.' };
  return {
    data_ocorrencia,
    local_ocorrencia: body.local_ocorrencia?.trim() || null,
    data_vencimento,
    valor: Number(valor),
    observacoes: body.observacoes?.trim() || null
  };
}

function registrar(placa, body) {
  const dados = validar(body);
  if (dados.error) return dados;
  const r = db.prepare(`
    INSERT INTO multas (placa, data_ocorrencia, local_ocorrencia, data_vencimento, valor, observacoes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(placa, dados.data_ocorrencia, dados.local_ocorrencia, dados.data_vencimento, dados.valor, dados.observacoes);
  return { id: r.lastInsertRowid, message: 'Multa registrada' };
}

function registrarPagamento(id, placa, data_pagamento) {
  const row = db.prepare('SELECT id FROM multas WHERE id = ? AND placa = ?').get(id, placa);
  if (!row) return { error: 'Multa não encontrada.', status: 404 };
  db.prepare(`
    UPDATE multas SET pagamento_realizado = 1, data_pagamento = ? WHERE id = ?
  `).run(data_pagamento, id);
  return { ok: true };
}

module.exports = { getResumoMultas, listar, registrar, registrarPagamento, MESES_ALERTA };
