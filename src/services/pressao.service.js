const db = require('../database');
const { getKmAtual } = require('./veiculo.service');
const {
  calcularTaxaVazamento,
  validarPressao,
  validarQuilometragem,
  validarPneu,
  PNEUS
} = require('../utils/calculations');

const stmtInsertSessao = db.prepare(`
  INSERT INTO sessoes_calibragem (placa, quilometragem, pressao_desejada_dianteira, pressao_desejada_traseira, observacoes)
  VALUES (?, ?, ?, ?, ?)
`);

const stmtInsertMedicao = db.prepare(`
  INSERT INTO medicoes_pneu (sessao_id, placa, pneu, pressao_antes, eh_referencia) VALUES (?, ?, ?, ?, ?)
`);

const stmtClearReferencia = db.prepare(`
  UPDATE medicoes_pneu SET eh_referencia = 0 WHERE placa = ? AND pneu = ?
`);

function getHistoricoPneu(placa, pneu, limite = 100) {
  return db.prepare(`
    SELECT m.pressao_antes, m.eh_referencia, s.data_calibragem, s.quilometragem,
      CASE WHEN m.pneu IN ('DE','DD') THEN s.pressao_desejada_dianteira ELSE s.pressao_desejada_traseira END AS pressao_desejada
    FROM medicoes_pneu m
    JOIN sessoes_calibragem s ON s.id = m.sessao_id
    WHERE m.placa = ? AND m.pneu = ?
    ORDER BY s.data_calibragem DESC, s.id DESC LIMIT ?
  `).all(placa, pneu, limite);
}

function buildPneuData(placa, pneu) {
  const historico = getHistoricoPneu(placa, pneu);
  if (historico.length === 0) {
    return {
      pressao_antes: null, pressao_desejada: null, diferenca: null,
      ultima_calibragem: null, taxa_vazamento: null, status: 'sem_dados'
    };
  }
  const ultima = historico[0];
  const analise = calcularTaxaVazamento(historico);
  return {
    pressao_antes: ultima.pressao_antes,
    pressao_desejada: ultima.pressao_desejada,
    diferenca: Math.round((ultima.pressao_antes - ultima.pressao_desejada) * 10) / 10,
    ultima_calibragem: ultima.data_calibragem,
    quilometragem: ultima.quilometragem,
    taxa_vazamento: analise ? analise.taxaDiaria : null,
    status: analise ? analise.status : 'sem_dados',
    icone: analise ? analise.icone : '❓',
    cor: analise ? analise.cor : 'gray',
    alerta: analise ? analise.alerta : false,
    mensagem: analise?.mensagem || null,
    aguardando: analise?.aguardando || false
  };
}

function getUltimaSessao(placa) {
  const sessao = db.prepare(`
    SELECT * FROM sessoes_calibragem WHERE placa = ?
    ORDER BY data_calibragem DESC, id DESC LIMIT 1
  `).get(placa);
  if (!sessao) return null;
  const medicoes = db.prepare(`SELECT pneu, pressao_antes FROM medicoes_pneu WHERE sessao_id = ?`).all(sessao.id);
  const pneus = {};
  for (const m of medicoes) pneus[m.pneu] = { pressao_antes: m.pressao_antes };
  return { ...sessao, pneus };
}

function formatPressoesDesejadas(sessao) {
  if (!sessao) return null;
  const { pressao_desejada_dianteira: dianteira, pressao_desejada_traseira: traseira } = sessao;
  if (dianteira == null && traseira == null) return null;
  const partes = [];
  if (dianteira != null) partes.push(`Dianteira ${dianteira}`);
  if (traseira != null) partes.push(`Traseira ${traseira}`);
  return `${partes.join(' · ')} PSI`;
}

function getResumoPressao(placa) {
  const alertas = [];
  let piorStatus = 'sem_dados';
  const ordem = { sem_dados: 0, aguardando: 1, excelente: 2, normal: 3, 'atenção': 4, 'crítico': 5 };

  for (const pneu of PNEUS) {
    const dados = buildPneuData(placa, pneu);
    if (dados.alerta) alertas.push({ pneu, status: dados.status });
    if (ordem[dados.status] > ordem[piorStatus]) piorStatus = dados.status;
  }

  const ultimaSessao = getUltimaSessao(placa);
  const pressoesTexto = formatPressoesDesejadas(ultimaSessao);

  return {
    status: piorStatus,
    alertas: alertas.length,
    ultima_calibragem: ultimaSessao?.data_calibragem || null,
    total_sessoes: db.prepare('SELECT COUNT(*) as t FROM sessoes_calibragem WHERE placa = ?').get(placa).t,
    pressoes_desejadas: ultimaSessao
      ? {
          dianteira: ultimaSessao.pressao_desejada_dianteira,
          traseira: ultimaSessao.pressao_desejada_traseira
        }
      : null,
    mensagem: pressoesTexto || 'Nenhuma calibragem registrada'
  };
}

function consultarVeiculo(placa, veiculo) {
  const pneus = {};
  for (const pneu of PNEUS) pneus[pneu] = buildPneuData(placa, pneu);
  const ultimaSessao = getUltimaSessao(placa);
  return {
    ...veiculo,
    pneus,
    ultima_sessao: ultimaSessao,
    ultima_atualizacao: ultimaSessao?.data_calibragem || null
  };
}

function registrarCalibragem(placa, body) {
  const { quilometragem, pressao_desejada_dianteira, pressao_desejada_traseira, pneus, observacoes, referencia } = body;

  if (!validarQuilometragem(quilometragem)) {
    return { error: 'Quilometragem é obrigatória.' };
  }
  if (!validarPressao(pressao_desejada_dianteira) || !validarPressao(pressao_desejada_traseira)) {
    return { error: 'Pressões desejadas devem estar entre 10 e 100 PSI.' };
  }
  for (const pneu of PNEUS) {
    if (!pneus?.[pneu] || !validarPressao(pneus[pneu].pressao_antes)) {
      return { error: `Pressão do pneu ${pneu} é obrigatória.` };
    }
  }

  const kmAtual = getKmAtual(placa);
  if (kmAtual != null && Number(quilometragem) < kmAtual) {
    return { error: `KM (${quilometragem}) não pode ser menor que ${kmAtual}.` };
  }

  const sessaoId = db.transaction(() => {
    const result = stmtInsertSessao.run(
      placa, Number(quilometragem),
      Number(pressao_desejada_dianteira), Number(pressao_desejada_traseira),
      observacoes || null
    );
    const marcarReferencia = referencia ? 1 : 0;
    for (const pneu of PNEUS) {
      if (marcarReferencia) stmtClearReferencia.run(placa, pneu);
      stmtInsertMedicao.run(result.lastInsertRowid, placa, pneu, Number(pneus[pneu].pressao_antes), marcarReferencia);
    }
    return result.lastInsertRowid;
  })();

  const analise = {};
  for (const pneu of PNEUS) {
    const h = calcularTaxaVazamento(getHistoricoPneu(placa, pneu));
    analise[pneu] = h
      ? { taxa_vazamento: h.taxaDiaria, status: h.status, alerta: h.alerta, mensagem: h.mensagem || null, aguardando: h.aguardando || false }
      : { taxa_vazamento: null, status: 'sem_dados', alerta: false, aguardando: false };
  }

  db.prepare('UPDATE veiculos SET atualizado_em = CURRENT_TIMESTAMP WHERE placa = ?').run(placa);

  return {
    id: sessaoId,
    message: 'Calibração registrada com sucesso',
    sessao: getUltimaSessao(placa),
    analise
  };
}

function getHistorico(placa, pneu, limite) {
  const sessoes = db.prepare(`
    SELECT * FROM sessoes_calibragem WHERE placa = ?
    ORDER BY data_calibragem DESC, id DESC LIMIT ?
  `).all(placa, limite);

  return sessoes.map(s => {
    const medicoes = db.prepare('SELECT pneu, pressao_antes, eh_referencia FROM medicoes_pneu WHERE sessao_id = ?').all(s.id);
    const pneusMap = {};
    for (const m of medicoes) {
      pneusMap[m.pneu] = {
        pressao_antes: m.pressao_antes,
        pressao_desejada: ['DE', 'DD'].includes(m.pneu) ? s.pressao_desejada_dianteira : s.pressao_desejada_traseira,
        eh_referencia: m.eh_referencia
      };
    }
    if (pneu) {
      const med = pneusMap[pneu];
      return {
        id: s.id, data_calibragem: s.data_calibragem, quilometragem: s.quilometragem,
        pneu, pressao_antes: med.pressao_antes, pressao_desejada: med.pressao_desejada,
        eh_referencia: med.eh_referencia, observacoes: s.observacoes
      };
    }
    return {
      id: s.id, data_calibragem: s.data_calibragem, quilometragem: s.quilometragem,
      pressao_desejada_dianteira: s.pressao_desejada_dianteira,
      pressao_desejada_traseira: s.pressao_desejada_traseira,
      observacoes: s.observacoes, pneus: pneusMap
    };
  });
}

function getEstatisticas(placa) {
  const porPneu = {};
  const alertas = [];

  for (const pneu of PNEUS) {
    const analise = calcularTaxaVazamento(getHistoricoPneu(placa, pneu));
    porPneu[pneu] = {
      taxa_vazamento: analise ? analise.taxaDiaria : null,
      status: analise ? analise.status : 'sem_dados'
    };
    if (analise && analise.alerta) {
      alertas.push({ pneu, status: analise.status, taxa: analise.taxaDiaria });
    }
  }

  const taxas = Object.values(porPneu).map(p => p.taxa_vazamento).filter(v => v != null);

  return {
    placa,
    total_sessoes: db.prepare('SELECT COUNT(*) as t FROM sessoes_calibragem WHERE placa = ?').get(placa).t,
    media_vazamento: taxas.length
      ? Math.round((taxas.reduce((a, b) => a + b, 0) / taxas.length) * 100) / 100
      : null,
    pneus: porPneu,
    alertas
  };
}

module.exports = {
  PNEUS,
  validarPneu,
  getHistoricoPneu,
  buildPneuData,
  getUltimaSessao,
  getResumoPressao,
  consultarVeiculo,
  registrarCalibragem,
  getHistorico,
  getEstatisticas
};
