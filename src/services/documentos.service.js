const db = require('../database');

const MESES_ALERTA = 3;

function listar(placa, limite = 30) {
  return db.prepare(`
    SELECT * FROM pagamentos_documento WHERE placa = ?
    ORDER BY data_vencimento DESC, id DESC LIMIT ?
  `).all(placa, limite);
}

function getResumoDocumentos(placa) {
  const anoAtual = new Date().getFullYear();
  const hoje = new Date().toISOString().slice(0, 10);
  const limiteAlerta = new Date();
  limiteAlerta.setMonth(limiteAlerta.getMonth() + MESES_ALERTA);
  const limiteStr = limiteAlerta.toISOString().slice(0, 10);

  const todos = db.prepare('SELECT * FROM pagamentos_documento WHERE placa = ?').all(placa);
  const pagosAno = todos.filter(d =>
    d.data_pagamento && new Date(d.data_pagamento).getFullYear() === anoAtual
  );
  const pendentes = todos.filter(d => !d.data_pagamento);
  const vencidos = pendentes.filter(d => d.data_vencimento < hoje);
  const proximos = pendentes.filter(d => d.data_vencimento >= hoje && d.data_vencimento <= limiteStr);

  let status = 'ok';
  let mensagem = pagosAno.length
    ? `${pagosAno.length} documento(s) pago(s) em ${anoAtual}`
    : 'Nenhum documento pago este ano';

  if (vencidos.length) {
    status = 'atrasado';
    mensagem = `${vencidos.length} documento(s) vencido(s)`;
  } else if (proximos.length) {
    status = 'atencao';
    mensagem = `${proximos.length} documento(s) vence(m) em ${MESES_ALERTA} meses`;
  } else if (pagosAno.length === 0 && todos.length === 0) {
    status = 'sem_dados';
    mensagem = 'Nenhum documento registrado (IPVA, licenciamento…)';
  } else if (pagosAno.length === 0) {
    status = 'atencao';
    mensagem = `Nenhum pagamento registrado em ${anoAtual}`;
  }

  const totalAno = pagosAno.reduce((s, d) => s + d.valor, 0);

  return {
    status,
    mensagem,
    total_registros: todos.length,
    pagos_ano: pagosAno.length,
    pendentes: pendentes.length,
    vencidos: vencidos.length,
    total_gasto_ano: Math.round(totalAno * 100) / 100,
    proximo_vencimento: pendentes.sort((a, b) => a.data_vencimento.localeCompare(b.data_vencimento))[0] || null
  };
}

function validar(body) {
  const { descricao, data_vencimento, valor } = body;
  if (!descricao?.trim() || !data_vencimento || valor == null) {
    return { error: 'Descrição, vencimento e valor são obrigatórios.' };
  }
  if (Number(valor) <= 0) return { error: 'Valor deve ser maior que zero.' };
  return {
    descricao: descricao.trim(),
    data_vencimento,
    data_pagamento: body.data_pagamento || null,
    valor: Number(valor),
    observacoes: body.observacoes?.trim() || null
  };
}

function registrar(placa, body) {
  const dados = validar(body);
  if (dados.error) return dados;
  const r = db.prepare(`
    INSERT INTO pagamentos_documento (placa, descricao, data_vencimento, data_pagamento, valor, observacoes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(placa, dados.descricao, dados.data_vencimento, dados.data_pagamento, dados.valor, dados.observacoes);
  return { id: r.lastInsertRowid, message: 'Documento registrado' };
}

function registrarPagamento(id, placa, data_pagamento) {
  const row = db.prepare('SELECT id FROM pagamentos_documento WHERE id = ? AND placa = ?').get(id, placa);
  if (!row) return { error: 'Registro não encontrado.', status: 404 };
  db.prepare('UPDATE pagamentos_documento SET data_pagamento = ? WHERE id = ?').run(data_pagamento, id);
  return { ok: true };
}

module.exports = { getResumoDocumentos, listar, registrar, registrarPagamento, MESES_ALERTA };
