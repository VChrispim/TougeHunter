import {
  consultarVeiculo,
  registrarCalibragem,
  buscarHistorico,
  buscarEstatisticas,
  atualizarVeiculoPressao
} from './api/pressao.js';
import { exigirPlaca, formatarPlaca, formatarData, formatarKm } from './shared.js';

const PNEU_LABELS = {
  DE: 'Dianteiro Esquerdo',
  DD: 'Dianteiro Direito',
  TE: 'Traseiro Esquerdo',
  TD: 'Traseiro Direito'
};

const STATUS_LABELS = {
  excelente: 'Excelente',
  normal: 'Normal',
  'atenção': 'Atenção',
  'crítico': 'Crítico',
  aguardando: 'Aguardando',
  sem_dados: 'Sem dados'
};

const ORDEM_PNEUS = ['DE', 'DD', 'TE', 'TD'];

let placaAtual = '';
let dadosVeiculo = null;
let passoCalibracao = 1;

function statusClass(status) {
  if (status === 'sem_dados') return 'sem-dados';
  return status.replace('ç', 'c').replace('ã', 'a');
}

function renderPneuCard(pneu, dados) {
  const diff = dados.diferenca != null ? `${dados.diferenca > 0 ? '+' : ''}${dados.diferenca}` : '—';
  const taxa = dados.aguardando
    ? '—'
    : dados.taxa_vazamento != null ? `${dados.taxa_vazamento} PSI/dia` : '—';
  const eixo = ['DE', 'DD'].includes(pneu) ? 'dianteira' : 'traseira';
  const avisoAguardando = dados.mensagem
    ? `<p class="pneu-aviso-aguardando">${dados.mensagem}</p>`
    : '';

  return `
    <article class="pneu-card status-${statusClass(dados.status)}" data-pneu="${pneu}" data-eixo="${eixo}">
      <header class="pneu-card-header">
        <span class="pneu-posicao">${pneu}</span>
        <span class="pneu-nome">${PNEU_LABELS[pneu]}</span>
        <span class="status-badge">${dados.icone || '❓'} ${STATUS_LABELS[dados.status] || dados.status}</span>
      </header>
      <div class="pneu-pressoes">
        <div class="pressao-item">
          <span class="pressao-label">Estava</span>
          <span class="pressao-valor">${dados.pressao_antes ?? '—'}<small>PSI</small></span>
        </div>
        <div class="pressao-item">
          <span class="pressao-label">Desejada</span>
          <span class="pressao-valor">${dados.pressao_desejada ?? '—'}<small>PSI</small></span>
        </div>
        <div class="pressao-item">
          <span class="pressao-label">Diferença</span>
          <span class="pressao-valor diff">${diff}<small>PSI</small></span>
        </div>
      </div>
      <div class="pneu-meta">
        <span>Vazamento: <strong>${taxa}</strong></span>
      </div>
      ${avisoAguardando}
      <div class="pneu-actions">
        <button class="btn btn-sm btn-secondary btn-historico-pneu" data-pneu="${pneu}">Histórico</button>
      </div>
    </article>
  `;
}

function renderDashboard(veiculo) {
  document.getElementById('placa-display').textContent = formatarPlaca(veiculo.placa);
  document.getElementById('veiculo-info').textContent = [
    veiculo.modelo,
    veiculo.ano,
    veiculo.cor
  ].filter(Boolean).join(' · ') || 'Veículo não identificado';

  document.getElementById('ultima-atualizacao').textContent =
    veiculo.ultima_atualizacao ? formatarData(veiculo.ultima_atualizacao) : 'Nenhuma calibragem';

  const ultimaKm = veiculo.ultima_sessao?.quilometragem;
  document.getElementById('ultima-km').textContent = ultimaKm != null ? formatarKm(ultimaKm) : '—';

  const grid = document.getElementById('pneus-grid');
  grid.innerHTML = `
    <div class="eixo-grupo">
      <h3 class="eixo-grupo-titulo">Dianteira · desejada ${veiculo.ultima_sessao?.pressao_desejada_dianteira ?? '—'} PSI</h3>
      <div class="eixo-grupo-cards">
        ${renderPneuCard('DE', veiculo.pneus.DE)}
        ${renderPneuCard('DD', veiculo.pneus.DD)}
      </div>
    </div>
    <div class="eixo-grupo">
      <h3 class="eixo-grupo-titulo">Traseira · desejada ${veiculo.ultima_sessao?.pressao_desejada_traseira ?? '—'} PSI</h3>
      <div class="eixo-grupo-cards">
        ${renderPneuCard('TE', veiculo.pneus.TE)}
        ${renderPneuCard('TD', veiculo.pneus.TD)}
      </div>
    </div>
  `;

  grid.querySelectorAll('.btn-historico-pneu').forEach(btn => {
    btn.addEventListener('click', () => abrirModalHistorico(btn.dataset.pneu));
  });
}

async function carregarDashboard() {
  placaAtual = exigirPlaca();
  if (!placaAtual) return;

  try {
    dadosVeiculo = await consultarVeiculo(placaAtual);
    renderDashboard(dadosVeiculo);
    await carregarEstatisticas();
  } catch (err) {
    document.getElementById('dashboard-error').textContent = err.message;
    document.getElementById('dashboard-error').hidden = false;
  }
}

async function carregarEstatisticas() {
  try {
    const stats = await buscarEstatisticas(placaAtual);
    document.getElementById('stat-total').textContent = stats.total_sessoes;
    document.getElementById('stat-media').textContent =
      stats.media_vazamento != null ? `${stats.media_vazamento} PSI/dia` : '—';
    document.getElementById('stat-alertas').textContent = stats.alertas.length;

    const alertasEl = document.getElementById('alertas-list');
    if (stats.alertas.length === 0) {
      alertasEl.innerHTML = '<p class="text-secondary">Nenhum alerta ativo.</p>';
    } else {
      alertasEl.innerHTML = stats.alertas.map(a =>
        `<div class="alerta-item">🚨 ${PNEU_LABELS[a.pneu]} — ${STATUS_LABELS[a.status]} (${a.taxa} PSI/dia)</div>`
      ).join('');
    }
  } catch {
    /* optional */
  }
}

function atualizarPassoCalibracao(passo) {
  passoCalibracao = passo;
  document.querySelectorAll('.calibracao-passo').forEach(el => {
    el.hidden = Number(el.dataset.passo) !== passo;
  });
  document.querySelectorAll('.step-indicator .step').forEach(el => {
    const n = Number(el.dataset.step);
    el.classList.toggle('active', n === passo);
    el.classList.toggle('done', n < passo);
  });
  document.getElementById('btn-calibracao-voltar').hidden = passo === 1;
  document.getElementById('btn-calibracao-proximo').hidden = passo === 4;
  document.getElementById('btn-calibracao-concluido').hidden = passo !== 4;
  document.getElementById('btn-calibracao-concluido').disabled = false;
  document.getElementById('btn-calibracao-concluido').textContent = 'Concluído';

  if (passo === 4) renderResumoCalibracao();
}

function renderResumoCalibracao() {
  const km = document.getElementById('cal-km').value;
  const resumo = document.getElementById('cal-resumo');
  const linhas = [
    { pneu: 'DE', antes: 'cal-de-antes', des: 'cal-dianteira-desejada' },
    { pneu: 'DD', antes: 'cal-dd-antes', des: 'cal-dianteira-desejada' },
    { pneu: 'TE', antes: 'cal-te-antes', des: 'cal-traseira-desejada' },
    { pneu: 'TD', antes: 'cal-td-antes', des: 'cal-traseira-desejada' }
  ];

  resumo.innerHTML = `
    <p><strong>KM:</strong> ${formatarKm(km)}</p>
    <table class="resumo-table">
      <thead><tr><th>Pneu</th><th>Estava</th><th>Desejada</th></tr></thead>
      <tbody>
        ${linhas.map(l => `
          <tr>
            <td>${l.pneu}</td>
            <td>${document.getElementById(l.antes).value} PSI</td>
            <td>${document.getElementById(l.des).value} PSI</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function abrirModalCalibracao() {
  const ultimaKm = dadosVeiculo?.ultima_sessao?.quilometragem;
  const ultima = dadosVeiculo?.ultima_sessao;

  document.getElementById('cal-km').value = '';
  document.getElementById('cal-km').min = ultimaKm != null ? ultimaKm : 0;
  document.getElementById('cal-km-hint').textContent = ultimaKm != null
    ? `Última KM: ${formatarKm(ultimaKm)}`
    : 'Quilometragem no momento da calibração';

  document.getElementById('cal-de-antes').value = '';
  document.getElementById('cal-dd-antes').value = '';
  document.getElementById('cal-te-antes').value = '';
  document.getElementById('cal-td-antes').value = '';
  document.getElementById('cal-dianteira-desejada').value = ultima?.pressao_desejada_dianteira ?? '';
  document.getElementById('cal-traseira-desejada').value = ultima?.pressao_desejada_traseira ?? '';
  document.getElementById('cal-obs').value = '';
  document.getElementById('cal-referencia').checked = !ultima;
  document.getElementById('cal-error').hidden = true;

  document.getElementById('modal-calibragem').hidden = false;
  atualizarPassoCalibracao(1);
}

function validarPasso(passo) {
  const errorEl = document.getElementById('cal-error');
  errorEl.hidden = true;

  if (passo === 1) {
    const km = document.getElementById('cal-km').value;
    if (!km || Number(km) < 0) {
      errorEl.textContent = 'Informe a quilometragem atual.';
      errorEl.hidden = false;
      return false;
    }
    const min = Number(document.getElementById('cal-km').min);
    if (min && Number(km) < min) {
      errorEl.textContent = `A KM não pode ser menor que ${formatarKm(min)}.`;
      errorEl.hidden = false;
      return false;
    }
  }

  if (passo === 2) {
    if (!document.getElementById('cal-de-antes').value || !document.getElementById('cal-dd-antes').value) {
      errorEl.textContent = 'Informe a pressão que estava em DE e DD.';
      errorEl.hidden = false;
      return false;
    }
    if (!document.getElementById('cal-dianteira-desejada').value) {
      errorEl.textContent = 'Informe a pressão desejada do eixo dianteiro.';
      errorEl.hidden = false;
      return false;
    }
  }

  if (passo === 3) {
    if (!document.getElementById('cal-te-antes').value || !document.getElementById('cal-td-antes').value) {
      errorEl.textContent = 'Informe a pressão que estava em TE e TD.';
      errorEl.hidden = false;
      return false;
    }
    if (!document.getElementById('cal-traseira-desejada').value) {
      errorEl.textContent = 'Informe a pressão desejada do eixo traseiro.';
      errorEl.hidden = false;
      return false;
    }
  }

  return true;
}

function coletarDadosCalibracao() {
  return {
    placa: placaAtual,
    quilometragem: Number(document.getElementById('cal-km').value),
    pressao_desejada_dianteira: Number(document.getElementById('cal-dianteira-desejada').value),
    pressao_desejada_traseira: Number(document.getElementById('cal-traseira-desejada').value),
    pneus: {
      DE: { pressao_antes: Number(document.getElementById('cal-de-antes').value) },
      DD: { pressao_antes: Number(document.getElementById('cal-dd-antes').value) },
      TE: { pressao_antes: Number(document.getElementById('cal-te-antes').value) },
      TD: { pressao_antes: Number(document.getElementById('cal-td-antes').value) }
    },
    observacoes: document.getElementById('cal-obs').value || null,
    referencia: document.getElementById('cal-referencia').checked
  };
}

async function salvarCalibracao() {
  if (!validarPasso(3)) return;

  const errorEl = document.getElementById('cal-error');
  const btnConcluido = document.getElementById('btn-calibracao-concluido');
  errorEl.hidden = true;

  btnConcluido.disabled = true;
  btnConcluido.textContent = 'Salvando...';

  try {
    const result = await registrarCalibragem(coletarDadosCalibracao());
    fecharModais();
    await carregarDashboard();

    const alertas = ORDEM_PNEUS
      .filter(p => result.analise?.[p]?.alerta)
      .map(p => `${PNEU_LABELS[p]}: ${result.analise[p].status} (${result.analise[p].taxa_vazamento} PSI/dia)`);

    if (alertas.length) {
      alert(`⚠️ Alerta de vazamento:\n${alertas.join('\n')}`);
    }
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.hidden = false;
    btnConcluido.disabled = false;
    btnConcluido.textContent = 'Concluído';
  }
}

async function abrirModalHistorico(pneu = null) {
  document.getElementById('hist-titulo').textContent = pneu
    ? `Histórico — ${PNEU_LABELS[pneu]}`
    : 'Histórico de calibrações';

  const thead = document.getElementById('hist-thead');
  thead.innerHTML = pneu
    ? `<tr><th>Data</th><th>KM</th><th>Estava</th><th>Desejada</th><th>Ref.</th><th>Obs.</th></tr>`
    : `<tr><th>Data</th><th>KM</th><th>DE</th><th>DD</th><th>TE</th><th>TD</th><th>Des. Diant.</th><th>Des. Tras.</th></tr>`;

  const tbody = document.getElementById('hist-tbody');
  tbody.innerHTML = `<tr><td colspan="${pneu ? 6 : 8}">Carregando...</td></tr>`;
  document.getElementById('modal-historico').hidden = false;

  try {
    const { historico } = await buscarHistorico(placaAtual, pneu, { limite: 30 });
    if (historico.length === 0) {
      tbody.innerHTML = `<tr><td colspan="${pneu ? 6 : 8}">Nenhum registro encontrado.</td></tr>`;
      return;
    }

    tbody.innerHTML = historico.map(h => {
      if (pneu) {
        return `
          <tr>
            <td>${formatarData(h.data_calibragem)}</td>
            <td>${formatarKm(h.quilometragem)}</td>
            <td>${h.pressao_antes} PSI</td>
            <td>${h.pressao_desejada} PSI</td>
            <td>${h.eh_referencia ? '📌' : '—'}</td>
            <td>${h.observacoes || '—'}</td>
          </tr>
        `;
      }
      const p = h.pneus;
      return `
        <tr>
          <td>${formatarData(h.data_calibragem)}</td>
          <td>${formatarKm(h.quilometragem)}</td>
          <td>${p.DE.pressao_antes}</td>
          <td>${p.DD.pressao_antes}</td>
          <td>${p.TE.pressao_antes}</td>
          <td>${p.TD.pressao_antes}</td>
          <td>${h.pressao_desejada_dianteira}</td>
          <td>${h.pressao_desejada_traseira}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="${pneu ? 6 : 8}">${err.message}</td></tr>`;
  }
}

function fecharModais() {
  document.querySelectorAll('.modal').forEach(m => { m.hidden = true; });
}

document.getElementById('btn-nova-calibracao').addEventListener('click', abrirModalCalibracao);
document.getElementById('btn-historico-geral').addEventListener('click', () => abrirModalHistorico());

document.getElementById('btn-calibracao-voltar').addEventListener('click', () => {
  if (passoCalibracao > 1) atualizarPassoCalibracao(passoCalibracao - 1);
});

document.getElementById('btn-calibracao-proximo').addEventListener('click', () => {
  if (validarPasso(passoCalibracao) && passoCalibracao < 4) {
    atualizarPassoCalibracao(passoCalibracao + 1);
  }
});

document.getElementById('btn-calibracao-concluido').addEventListener('click', salvarCalibracao);

document.getElementById('form-calibragem').addEventListener('submit', (e) => {
  e.preventDefault();
  if (passoCalibracao === 4) salvarCalibracao();
});

document.getElementById('form-veiculo').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await atualizarVeiculoPressao(placaAtual, {
      modelo: document.getElementById('vei-modelo').value || null,
      ano: document.getElementById('vei-ano').value ? Number(document.getElementById('vei-ano').value) : null,
      cor: document.getElementById('vei-cor').value || null,
      observacoes: document.getElementById('vei-obs').value || null
    });
    dadosVeiculo = await consultarVeiculo(placaAtual);
    renderDashboard(dadosVeiculo);
    document.getElementById('modal-veiculo').hidden = true;
  } catch (err) {
    alert(err.message);
  }
});

document.getElementById('btn-editar-veiculo').addEventListener('click', () => {
  document.getElementById('vei-modelo').value = dadosVeiculo?.modelo || '';
  document.getElementById('vei-ano').value = dadosVeiculo?.ano || '';
  document.getElementById('vei-cor').value = dadosVeiculo?.cor || '';
  document.getElementById('vei-obs').value = dadosVeiculo?.observacoes || '';
  document.getElementById('modal-veiculo').hidden = false;
});

document.querySelectorAll('[data-close-modal]').forEach(btn => {
  btn.addEventListener('click', fecharModais);
});

document.querySelectorAll('.modal-backdrop').forEach(el => {
  el.addEventListener('click', fecharModais);
});

carregarDashboard();
