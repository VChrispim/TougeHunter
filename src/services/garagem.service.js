const db = require('../database');
const { normalizarPlaca, validarPlaca } = require('../utils/calculations');
const { ensureVeiculo, getKmAtual, mapVeiculoResumo } = require('./veiculo.service');

const stmtListar = db.prepare(`
  SELECT v.placa, v.modelo, v.ano, v.cor, uv.apelido, uv.criado_em AS vinculado_em
  FROM usuario_veiculos uv
  JOIN veiculos v ON v.placa = uv.placa
  WHERE uv.usuario_id = ?
  ORDER BY uv.criado_em ASC
`);

const stmtPossui = db.prepare(`
  SELECT 1 FROM usuario_veiculos WHERE usuario_id = ? AND placa = ?
`);

const stmtDono = db.prepare(`
  SELECT u.email, u.nome FROM usuario_veiculos uv
  JOIN usuarios u ON u.id = uv.usuario_id
  WHERE uv.placa = ? LIMIT 1
`);

const stmtVincular = db.prepare(`
  INSERT INTO usuario_veiculos (usuario_id, placa, apelido) VALUES (?, ?, ?)
`);

const stmtDesvincular = db.prepare(`
  DELETE FROM usuario_veiculos WHERE usuario_id = ? AND placa = ?
`);

function usuarioPossuiVeiculo(usuarioId, placa) {
  return !!stmtPossui.get(usuarioId, normalizarPlaca(placa));
}

function getVeiculoDoUsuario(usuarioId, placa) {
  const norm = normalizarPlaca(placa);
  if (!validarPlaca(norm)) {
    return { error: 'Placa inválida. Use formato AAA-0000 ou AAA-0A00.', status: 400 };
  }
  const veiculo = db.prepare(`
    SELECT v.* FROM veiculos v
    JOIN usuario_veiculos uv ON uv.placa = v.placa
    WHERE uv.usuario_id = ? AND uv.placa = ?
  `).get(usuarioId, norm);
  if (!veiculo) {
    return { error: 'Veículo não encontrado na sua garagem.', status: 403 };
  }
  return { placa: norm, veiculo };
}

function listarGaragem(usuarioId) {
  const veiculos = stmtListar.all(usuarioId).map(v => ({
    placa: v.placa,
    apelido: v.apelido,
    veiculo: mapVeiculoResumo(v),
    km_atual: getKmAtual(v.placa),
    vinculado_em: v.vinculado_em
  }));
  return { total: veiculos.length, veiculos };
}

function adicionarVeiculo(usuarioId, { placa, apelido, ...dadosVeiculo }) {
  const norm = normalizarPlaca(placa);
  if (!validarPlaca(norm)) {
    return { error: 'Placa inválida. Use formato AAA-0000 ou AAA-0A00.' };
  }
  if (usuarioPossuiVeiculo(usuarioId, norm)) {
    return { error: 'Este veículo já está na sua garagem.' };
  }

  const outroDono = stmtDono.get(norm);
  if (outroDono) {
    return { error: 'Esta placa já está vinculada a outra conta.' };
  }

  const jaExiste = db.prepare('SELECT placa FROM veiculos WHERE placa = ?').get(norm);
  if (jaExiste) {
    return { error: 'Esta placa já está cadastrada no sistema.' };
  }

  ensureVeiculo(norm);
  if (Object.keys(dadosVeiculo).length > 0) {
    const { atualizarVeiculo } = require('./veiculo.service');
    atualizarVeiculo(norm, dadosVeiculo);
  }

  stmtVincular.run(usuarioId, norm, apelido?.trim() || null);
  const check = getVeiculoDoUsuario(usuarioId, norm);
  return {
    placa: check.placa,
    apelido: apelido?.trim() || null,
    veiculo: mapVeiculoResumo(check.veiculo),
    km_atual: getKmAtual(norm)
  };
}

function removerVeiculo(usuarioId, placa) {
  const check = getVeiculoDoUsuario(usuarioId, placa);
  if (check.error) return check;
  stmtDesvincular.run(usuarioId, check.placa);
  return { message: 'Veículo removido da garagem.', placa: check.placa };
}

module.exports = {
  usuarioPossuiVeiculo,
  getVeiculoDoUsuario,
  listarGaragem,
  adicionarVeiculo,
  removerVeiculo
};
