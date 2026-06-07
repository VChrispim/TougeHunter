const INTERVALO_MINIMO_HORAS = 12;

function classificarStatus(taxaDiaria) {
  if (taxaDiaria == null) return { nivel: 'sem_dados', icone: '❓', cor: 'gray' };
  if (taxaDiaria <= 0.2) return { nivel: 'excelente', icone: '✅', cor: 'green' };
  if (taxaDiaria <= 0.5) return { nivel: 'normal', icone: '👍', cor: 'blue' };
  if (taxaDiaria <= 1.0) return { nivel: 'atenção', icone: '⚠️', cor: 'orange' };
  return { nivel: 'crítico', icone: '🚨', cor: 'red' };
}

function encontrarBaseline(historico) {
  if (!historico || historico.length < 2) return null;

  for (let i = 1; i < historico.length; i++) {
    if (historico[i].eh_referencia) return historico[i];
  }

  return historico[historico.length - 1];
}

function calcularTaxaVazamento(historico) {
  if (!historico || historico.length === 0) return null;

  const ultima = historico[0];

  if (historico.length < 2) {
    return {
      status: 'aguardando',
      icone: '⏳',
      cor: 'gray',
      mensagem: 'Primeira calibragem registrada. Volte após 12h para ver a análise de vazamento.',
      taxaDiaria: null,
      alerta: false,
      aguardando: true
    };
  }

  const baseline = encontrarBaseline(historico);
  if (!baseline) return null;

  const horasDecorridas =
    (new Date(ultima.data_calibragem) - new Date(baseline.data_calibragem)) / (1000 * 60 * 60);

  if (horasDecorridas < INTERVALO_MINIMO_HORAS) {
    const horasRestantes = Math.ceil(INTERVALO_MINIMO_HORAS - horasDecorridas);
    return {
      status: 'aguardando',
      icone: '⏳',
      cor: 'gray',
      mensagem: `Intervalo muito curto para análise. Volte após ${horasRestantes}h para ver a taxa de vazamento.`,
      taxaDiaria: null,
      alerta: false,
      aguardando: true,
      horasDecorridas: Math.round(horasDecorridas * 10) / 10
    };
  }

  const dias = horasDecorridas / 24;
  const psiPerdido = baseline.pressao_desejada - ultima.pressao_antes;
  const taxaDiaria = psiPerdido / dias;
  const status = classificarStatus(taxaDiaria);

  return {
    psiPerdido: Math.round(psiPerdido * 10) / 10,
    dias: Math.round(dias * 10) / 10,
    taxaDiaria: Math.round(taxaDiaria * 100) / 100,
    status: status.nivel,
    icone: status.icone,
    cor: status.cor,
    alerta: status.nivel === 'atenção' || status.nivel === 'crítico',
    aguardando: false,
    baseline_data: baseline.data_calibragem
  };
}

function normalizarPlaca(placa) {
  return placa.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

function validarPlaca(placa) {
  const limpa = normalizarPlaca(placa);
  return /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(limpa) || /^[A-Z]{3}[0-9]{4}$/.test(limpa);
}

function validarPressao(pressao) {
  const valor = Number(pressao);
  return !Number.isNaN(valor) && valor >= 10 && valor <= 100;
}

function validarQuilometragem(km) {
  const valor = Number(km);
  return !Number.isNaN(valor) && valor >= 0 && Number.isInteger(valor);
}

function validarPneu(pneu) {
  return ['DE', 'DD', 'TE', 'TD'].includes(pneu);
}

const PNEUS = ['DE', 'DD', 'TE', 'TD'];

module.exports = {
  INTERVALO_MINIMO_HORAS,
  classificarStatus,
  calcularTaxaVazamento,
  encontrarBaseline,
  normalizarPlaca,
  validarPlaca,
  validarPressao,
  validarQuilometragem,
  validarPneu,
  PNEUS
};
