const db = require('../database');

const MESES_ALERTA = 2;

function listar(usuarioId) {
  return db.prepare(`
    SELECT * FROM cnhs
    WHERE ativo = 1 AND usuario_id = ?
    ORDER BY validade ASC
  `).all(usuarioId);
}

function listarOrfas() {
  return db.prepare(`
    SELECT * FROM cnhs
    WHERE ativo = 1 AND usuario_id IS NULL
    ORDER BY validade ASC
  `).all();
}

function possuiCnh(usuarioId, numero) {
  const norm = numero.trim().replace(/\D/g, '');
  return !!db.prepare(`
    SELECT 1 FROM cnhs WHERE numero_registro = ? AND usuario_id = ? AND ativo = 1
  `).get(norm, usuarioId);
}

function getResumoCnh(usuarioId) {
  const hoje = new Date();
  const limite = new Date();
  limite.setMonth(limite.getMonth() + MESES_ALERTA);
  const hojeStr = hoje.toISOString().slice(0, 10);
  const limiteStr = limite.toISOString().slice(0, 10);

  const todas = listar(usuarioId);
  if (todas.length === 0) {
    return { status: 'sem_dados', mensagem: 'Nenhuma CNH cadastrada', total: 0, vencidas: 0, proximas: 0 };
  }

  const vencidas = todas.filter(c => c.validade < hojeStr);
  const proximas = todas.filter(c => c.validade >= hojeStr && c.validade <= limiteStr);

  let status = 'ok';
  let mensagem = `${todas.length} CNH(s) cadastrada(s)`;

  if (vencidas.length) {
    status = 'atrasado';
    mensagem = `${vencidas.length} CNH(s) vencida(s)`;
  } else if (proximas.length) {
    status = 'atencao';
    mensagem = `${proximas.length} CNH(s) vence(m) em ${MESES_ALERTA} meses`;
  }

  return { status, mensagem, total: todas.length, vencidas: vencidas.length, proximas: proximas.length };
}

function validar(body) {
  const { numero_registro, nome, categoria, validade } = body;
  if (!numero_registro?.trim() || !nome?.trim() || !categoria?.trim() || !validade) {
    return { error: 'Número, nome, categoria e validade são obrigatórios.' };
  }
  return {
    numero_registro: numero_registro.trim().replace(/\D/g, ''),
    nome: nome.trim(),
    categoria: categoria.trim().toUpperCase(),
    cpf: body.cpf?.replace(/\D/g, '') || null,
    validade,
    emissao: body.emissao || null,
    primeira_habilitacao: body.primeira_habilitacao || null,
    observacoes: body.observacoes?.trim() || null
  };
}

function registrar(usuarioId, body) {
  const dados = validar(body);
  if (dados.error) return dados;

  const existente = db.prepare('SELECT usuario_id FROM cnhs WHERE numero_registro = ?').get(dados.numero_registro);
  if (existente?.usuario_id && existente.usuario_id !== usuarioId) {
    return { error: 'Esta CNH já está vinculada a outra conta.' };
  }

  try {
    if (existente) {
      db.prepare(`
        UPDATE cnhs SET nome = ?, categoria = ?, cpf = ?, validade = ?,
          emissao = ?, primeira_habilitacao = ?, observacoes = ?, usuario_id = ?, ativo = 1
        WHERE numero_registro = ?
      `).run(
        dados.nome, dados.categoria, dados.cpf, dados.validade,
        dados.emissao, dados.primeira_habilitacao, dados.observacoes, usuarioId,
        dados.numero_registro
      );
    } else {
      db.prepare(`
        INSERT INTO cnhs (numero_registro, nome, categoria, cpf, validade, emissao, primeira_habilitacao, observacoes, usuario_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        dados.numero_registro, dados.nome, dados.categoria, dados.cpf,
        dados.validade, dados.emissao, dados.primeira_habilitacao, dados.observacoes, usuarioId
      );
    }
    return { numero_registro: dados.numero_registro, message: 'CNH cadastrada' };
  } catch (e) {
    if (e.message.includes('UNIQUE')) return { error: 'CNH com este número já cadastrada.' };
    throw e;
  }
}

function atualizar(usuarioId, numero, body) {
  if (!possuiCnh(usuarioId, numero)) {
    return { error: 'CNH não encontrada na sua conta.', status: 404 };
  }
  const dados = validar({ ...body, numero_registro: numero });
  if (dados.error) return dados;
  db.prepare(`
    UPDATE cnhs SET nome = ?, categoria = ?, cpf = ?, validade = ?,
      emissao = ?, primeira_habilitacao = ?, observacoes = ?
    WHERE numero_registro = ? AND usuario_id = ?
  `).run(
    dados.nome, dados.categoria, dados.cpf, dados.validade,
    dados.emissao, dados.primeira_habilitacao, dados.observacoes,
    dados.numero_registro, usuarioId
  );
  return { ok: true };
}

function reivindicarOrfa(usuarioId, numero) {
  const norm = numero.trim().replace(/\D/g, '');
  const cnh = db.prepare('SELECT * FROM cnhs WHERE numero_registro = ? AND ativo = 1').get(norm);
  if (!cnh) return { error: 'CNH não encontrada.', status: 404 };
  if (cnh.usuario_id) {
    return { error: 'Esta CNH já está vinculada a uma conta.', status: 409 };
  }
  db.prepare('UPDATE cnhs SET usuario_id = ? WHERE numero_registro = ?').run(usuarioId, norm);
  return { numero_registro: norm, message: 'CNH importada para sua conta.' };
}

function reivindicarTodasOrfas(usuarioId) {
  const orfas = listarOrfas();
  if (orfas.length === 0) {
    return { importadas: 0, cnhs: [], message: 'Nenhuma CNH disponível para importar.' };
  }
  const importar = db.transaction((ids) => {
    for (const id of ids) {
      db.prepare('UPDATE cnhs SET usuario_id = ? WHERE numero_registro = ? AND usuario_id IS NULL')
        .run(usuarioId, id);
    }
  });
  importar(orfas.map(c => c.numero_registro));
  return {
    importadas: orfas.length,
    cnhs: orfas.map(c => c.numero_registro),
    message: `${orfas.length} CNH(s) importada(s) para sua conta.`
  };
}

module.exports = {
  getResumoCnh, listar, listarOrfas, registrar, atualizar,
  reivindicarOrfa, reivindicarTodasOrfas, MESES_ALERTA
};
