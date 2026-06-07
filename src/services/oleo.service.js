const db = require('../database');
const { TIPOS_OLEO } = require('../config/modulos');
const { getKmAtual } = require('./veiculo.service');

function getUltimaTrocaOleo(placa) {
  return db.prepare(`
    SELECT * FROM trocas_oleo WHERE placa = ?
    ORDER BY data_troca DESC, id DESC LIMIT 1
  `).get(placa);
}

function formatarTipoOleo(tipo) {
  return TIPOS_OLEO[tipo] || tipo;
}

function validarDadosTrocaOleo(body) {
  const km = body.quilometragem ?? body.ultima_troca_oleo_km;
  const data = body.data_troca ?? body.ultima_troca_oleo_data;
  const { tipo_oleo, viscosidade, litros_drenados } = body;

  if (km == null || !data) return { error: 'KM e data da troca são obrigatórios.' };
  if (!tipo_oleo || !TIPOS_OLEO[tipo_oleo]) {
    return { error: 'Informe o tipo de óleo (mineral, semi_sintetico ou sintetico).' };
  }
  if (!viscosidade || !/^\d{1,2}W-\d{2}$/i.test(String(viscosidade).trim())) {
    return { error: 'Informe a viscosidade no formato 5W-30, 10W-40, etc.' };
  }
  if (litros_drenados != null && litros_drenados !== '') {
    const litros = Number(litros_drenados);
    if (Number.isNaN(litros) || litros <= 0 || litros > 20) {
      return { error: 'Litros drenados deve ser entre 0,1 e 20 L.' };
    }
  }

  return {
    km: Number(km),
    data,
    tipo_oleo,
    oleo_marca: body.oleo_marca?.trim() || null,
    viscosidade: String(viscosidade).trim().toUpperCase(),
    litros_drenados: litros_drenados != null && litros_drenados !== '' ? Number(litros_drenados) : null,
    intervalo_oleo_km: body.intervalo_oleo_km != null ? Number(body.intervalo_oleo_km) : null,
    observacoes: body.observacoes?.trim() || null
  };
}

function syncVeiculoOleoFromHistorico(placa, intervaloOleoKm) {
  const ultima = getUltimaTrocaOleo(placa);
  if (!ultima) {
    db.prepare(`
      UPDATE veiculos SET ultima_troca_oleo_km = NULL, ultima_troca_oleo_data = NULL,
        atualizado_em = CURRENT_TIMESTAMP WHERE placa = ?
    `).run(placa);
    return;
  }
  db.prepare(`
    UPDATE veiculos SET ultima_troca_oleo_km = ?, ultima_troca_oleo_data = ?,
      intervalo_oleo_km = COALESCE(?, intervalo_oleo_km), atualizado_em = CURRENT_TIMESTAMP
    WHERE placa = ?
  `).run(ultima.quilometragem, ultima.data_troca, intervaloOleoKm ?? null, placa);
}

function mapUltimaTrocaResumo(ultimaTroca) {
  if (!ultimaTroca) return null;
  return {
    id: ultimaTroca.id,
    quilometragem: ultimaTroca.quilometragem,
    data_troca: ultimaTroca.data_troca,
    tipo_oleo: ultimaTroca.tipo_oleo,
    tipo_oleo_label: formatarTipoOleo(ultimaTroca.tipo_oleo),
    oleo_marca: ultimaTroca.oleo_marca,
    viscosidade: ultimaTroca.viscosidade,
    litros_drenados: ultimaTroca.litros_drenados
  };
}

function getResumoOleo(veiculo, kmAtual) {
  const ultimaTroca = getUltimaTrocaOleo(veiculo.placa);

  if (!veiculo.ultima_troca_oleo_km) {
    return {
      status: 'sem_dados',
      mensagem: 'Troca de óleo não registrada',
      km_restantes: null,
      proxima_km: null,
      ultima_troca: null
    };
  }

  const intervalo = veiculo.intervalo_oleo_km || 10000;
  const proximaKm = veiculo.ultima_troca_oleo_km + intervalo;
  const kmRestantes = kmAtual != null ? proximaKm - kmAtual : null;

  let status = 'ok';
  let mensagem = 'Troca de óleo em dia';

  if (kmRestantes != null) {
    if (kmRestantes <= 0) {
      status = 'atrasado';
      mensagem = `Troca de óleo atrasada (${Math.abs(kmRestantes)} km)`;
    } else if (kmRestantes <= 1000) {
      status = 'atencao';
      mensagem = `Troca de óleo em ${kmRestantes.toLocaleString('pt-BR')} km`;
    } else {
      mensagem = `Próxima troca em ${kmRestantes.toLocaleString('pt-BR')} km`;
    }
  }

  return {
    status,
    mensagem,
    km_restantes: kmRestantes,
    proxima_km: proximaKm,
    ultima_troca_km: veiculo.ultima_troca_oleo_km,
    ultima_troca_data: veiculo.ultima_troca_oleo_data,
    intervalo_km: intervalo,
    ultima_troca: mapUltimaTrocaResumo(ultimaTroca)
  };
}

function getHistorico(placa, limite) {
  const trocas = db.prepare(`
    SELECT * FROM trocas_oleo WHERE placa = ?
    ORDER BY data_troca DESC, id DESC LIMIT ?
  `).all(placa, limite);
  return trocas.map(t => ({ ...t, tipo_oleo_label: formatarTipoOleo(t.tipo_oleo) }));
}

function registrarTroca(placa, body) {
  const dados = validarDadosTrocaOleo(body);
  if (dados.error) return dados;

  const kmAtual = getKmAtual(placa);
  if (kmAtual != null && dados.km < kmAtual) {
    return { error: `KM da troca não pode ser menor que ${kmAtual}.` };
  }

  db.transaction(() => {
    db.prepare(`
      INSERT INTO trocas_oleo (placa, quilometragem, data_troca, tipo_oleo, oleo_marca, viscosidade, litros_drenados, observacoes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      placa, dados.km, dados.data, dados.tipo_oleo, dados.oleo_marca,
      dados.viscosidade, dados.litros_drenados, dados.observacoes
    );
    syncVeiculoOleoFromHistorico(placa, dados.intervalo_oleo_km);
  })();

  return { ok: true };
}

function editarUltimaTroca(placa, body) {
  const ultima = getUltimaTrocaOleo(placa);
  if (!ultima) return { error: 'Nenhuma troca de óleo registrada para editar.', status: 404 };

  const dados = validarDadosTrocaOleo(body);
  if (dados.error) return dados;

  const penultima = db.prepare(`
    SELECT quilometragem FROM trocas_oleo
    WHERE placa = ? AND id != ? ORDER BY data_troca DESC, id DESC LIMIT 1
  `).get(placa, ultima.id);

  if (penultima && dados.km < penultima.quilometragem) {
    return { error: `KM da troca não pode ser menor que a troca anterior (${penultima.quilometragem}).` };
  }

  db.transaction(() => {
    db.prepare(`
      UPDATE trocas_oleo SET quilometragem = ?, data_troca = ?, tipo_oleo = ?, oleo_marca = ?,
        viscosidade = ?, litros_drenados = ?, observacoes = ?
      WHERE id = ? AND placa = ?
    `).run(
      dados.km, dados.data, dados.tipo_oleo, dados.oleo_marca,
      dados.viscosidade, dados.litros_drenados, dados.observacoes,
      ultima.id, placa
    );
    syncVeiculoOleoFromHistorico(placa, dados.intervalo_oleo_km);
  })();

  return { ok: true };
}

module.exports = {
  getResumoOleo,
  getHistorico,
  registrarTroca,
  editarUltimaTroca,
  formatarTipoOleo
};
