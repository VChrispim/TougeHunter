const db = require('../database');
const { normalizarPlaca, validarPlaca } = require('../utils/calculations');

const stmtInsertVeiculo = db.prepare(`INSERT OR IGNORE INTO veiculos (placa) VALUES (?)`);

const stmtUpdateVeiculo = db.prepare(`
  UPDATE veiculos SET
    modelo = COALESCE(?, modelo),
    ano = COALESCE(?, ano),
    cor = COALESCE(?, cor),
    observacoes = COALESCE(?, observacoes),
    renavam = COALESCE(?, renavam),
    chassi = COALESCE(?, chassi),
    medidas_pneus = COALESCE(?, medidas_pneus),
    data_vencimento_ipva = COALESCE(?, data_vencimento_ipva),
    cidade = COALESCE(?, cidade),
    uf = COALESCE(?, uf),
    cpf_cnpj = COALESCE(?, cpf_cnpj),
    atualizado_em = CURRENT_TIMESTAMP
  WHERE placa = ?
`);

function ensureVeiculo(placa) {
  const norm = normalizarPlaca(placa);
  stmtInsertVeiculo.run(norm);
  return db.prepare('SELECT * FROM veiculos WHERE placa = ?').get(norm);
}

function getKmAtual(placa) {
  const row = db.prepare(`
    SELECT MAX(km) as km FROM (
      SELECT quilometragem as km FROM sessoes_calibragem WHERE placa = ?
      UNION ALL SELECT quilometragem as km FROM abastecimentos WHERE placa = ?
      UNION ALL SELECT quilometragem as km FROM servicos WHERE placa = ? AND quilometragem IS NOT NULL
      UNION ALL SELECT quilometragem as km FROM trocas_oleo WHERE placa = ?
      UNION ALL SELECT quilometragem as km FROM montagens_pneu WHERE placa = ?
      UNION ALL SELECT quilometragem as km FROM pecas_revisao WHERE placa = ? AND quilometragem IS NOT NULL
    )
  `).get(placa, placa, placa, placa, placa, placa);
  return row?.km ?? null;
}

function getVeiculoOuErro(placa) {
  const norm = normalizarPlaca(placa);
  if (!validarPlaca(norm)) {
    return { error: 'Placa inválida. Use formato AAA-0000 ou AAA-0A00.' };
  }
  return { placa: norm, veiculo: ensureVeiculo(norm) };
}

function mapVeiculoResumo(veiculo) {
  return {
    modelo: veiculo.modelo,
    ano: veiculo.ano,
    cor: veiculo.cor,
    observacoes: veiculo.observacoes,
    renavam: veiculo.renavam,
    chassi: veiculo.chassi,
    medidas_pneus: veiculo.medidas_pneus,
    data_vencimento_ipva: veiculo.data_vencimento_ipva,
    cidade: veiculo.cidade,
    uf: veiculo.uf,
    cpf_cnpj: veiculo.cpf_cnpj
  };
}

function atualizarVeiculo(placa, dados) {
  stmtUpdateVeiculo.run(
    dados.modelo || null, dados.ano || null, dados.cor || null, dados.observacoes || null,
    dados.renavam || null, dados.chassi || null, dados.medidas_pneus || null,
    dados.data_vencimento_ipva || null, dados.cidade || null, dados.uf || null,
    dados.cpf_cnpj || null, placa
  );
  return db.prepare('SELECT * FROM veiculos WHERE placa = ?').get(placa);
}

module.exports = { ensureVeiculo, getKmAtual, getVeiculoOuErro, atualizarVeiculo, mapVeiculoResumo };
