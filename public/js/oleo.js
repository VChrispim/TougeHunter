import { carregarPortal, atualizarOleo, editarUltimaTrocaOleo, buscarHistoricoOleo } from './api/portal.js';
import { exigirPlaca, formatarKm, formatarData } from './shared.js';

const TIPO_LABELS = {
  mineral: 'Mineral',
  semi_sintetico: 'Semi-sintético',
  sintetico: 'Sintético'
};

let placa = '';
let ultimaTrocaAtual = null;

function formatarOleoResumo(troca) {
  if (!troca) return '—';
  const partes = [troca.tipo_oleo_label || TIPO_LABELS[troca.tipo_oleo] || troca.tipo_oleo];
  if (troca.oleo_marca) partes.push(troca.oleo_marca);
  if (troca.viscosidade) partes.push(troca.viscosidade);
  return partes.join(' · ');
}

function coletarDadosForm(prefix = 'oleo') {
  const litrosVal = document.getElementById(`${prefix}-litros`).value;
  return {
    quilometragem: Number(document.getElementById(`${prefix}-km`).value),
    data_troca: document.getElementById(`${prefix}-data`).value,
    intervalo_oleo_km: Number(document.getElementById(`${prefix}-intervalo`).value),
    tipo_oleo: document.getElementById(`${prefix}-tipo`).value,
    oleo_marca: document.getElementById(`${prefix}-marca`).value.trim() || null,
    viscosidade: document.getElementById(`${prefix}-viscosidade`).value.trim(),
    litros_drenados: litrosVal ? Number(litrosVal) : null
  };
}

function abrirModalEdicao() {
  if (!ultimaTrocaAtual) return;

  document.getElementById('edit-oleo-km').value = ultimaTrocaAtual.quilometragem;
  document.getElementById('edit-oleo-data').value = ultimaTrocaAtual.data_troca;
  document.getElementById('edit-oleo-tipo').value = ultimaTrocaAtual.tipo_oleo || '';
  document.getElementById('edit-oleo-viscosidade').value = ultimaTrocaAtual.viscosidade || '';
  document.getElementById('edit-oleo-marca').value = ultimaTrocaAtual.oleo_marca || '';
  document.getElementById('edit-oleo-litros').value =
    ultimaTrocaAtual.litros_drenados != null ? ultimaTrocaAtual.litros_drenados : '';
  document.getElementById('edit-oleo-intervalo').value =
    document.getElementById('oleo-intervalo').value || 10000;
  document.getElementById('edit-oleo-error').hidden = true;
  document.getElementById('modal-editar-oleo').hidden = false;
}

function fecharModalEdicao() {
  document.getElementById('modal-editar-oleo').hidden = true;
}

async function carregarHistorico() {
  const tbody = document.getElementById('oleo-tbody');
  try {
    const { trocas } = await buscarHistoricoOleo(placa);
    if (!trocas.length) {
      tbody.innerHTML = '<tr><td colspan="6">Nenhuma troca registrada.</td></tr>';
      return;
    }
    tbody.innerHTML = trocas.map((t, i) => `
      <tr${i === 0 ? ' class="ultima-troca-linha"' : ''}>
        <td>${formatarData(t.data_troca)}${i === 0 ? ' <span class="badge-ultima">última</span>' : ''}</td>
        <td>${formatarKm(t.quilometragem)}</td>
        <td>${t.tipo_oleo_label || TIPO_LABELS[t.tipo_oleo] || t.tipo_oleo}</td>
        <td>${t.oleo_marca || '—'}</td>
        <td>${t.viscosidade}</td>
        <td>${t.litros_drenados != null ? `${t.litros_drenados} L` : '—'}</td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6">${err.message}</td></tr>`;
  }
}

async function init() {
  placa = exigirPlaca();
  if (!placa) return;

  document.getElementById('oleo-data').valueAsDate = new Date();
  document.getElementById('oleo-tipo').value = '';
  document.getElementById('oleo-viscosidade').value = '';
  document.getElementById('oleo-marca').value = '';
  document.getElementById('oleo-litros').value = '';

  try {
    const data = await carregarPortal(placa);
    const oleo = data.modulos.oleo;
    document.getElementById('oleo-intervalo').value = oleo.intervalo_km || 10000;
    if (data.km_atual != null) {
      document.getElementById('oleo-km').value = data.km_atual;
      document.getElementById('oleo-km').min = data.km_atual;
    }

    ultimaTrocaAtual = oleo.ultima_troca;
    const ultima = oleo.ultima_troca;
    const detalhesOleo = ultima ? `
      <div><dt>Óleo utilizado</dt><dd>${formatarOleoResumo(ultima)}</dd></div>
      ${ultima.litros_drenados != null ? `<div><dt>Litros drenados</dt><dd>${ultima.litros_drenados} L</dd></div>` : ''}
    ` : '';

    const btnEditar = ultima
      ? `<button type="button" id="btn-editar-ultima-oleo" class="btn btn-secondary btn-sm" style="margin-top:1rem;">✏️ Corrigir última troca</button>`
      : '';

    document.getElementById('oleo-status').innerHTML = `
      <h2 style="font-size:1.125rem;margin-bottom:0.75rem;">Status</h2>
      <p><strong>${oleo.mensagem}</strong></p>
      <dl class="detalhes-lista" style="margin-top:1rem;">
        <div><dt>Próxima troca</dt><dd>${oleo.proxima_km ? formatarKm(oleo.proxima_km) : '—'}</dd></div>
        <div><dt>KM restantes</dt><dd>${oleo.km_restantes != null ? formatarKm(oleo.km_restantes) : '—'}</dd></div>
        <div><dt>Última troca</dt><dd>${oleo.ultima_troca_km ? formatarKm(oleo.ultima_troca_km) : '—'} ${oleo.ultima_troca_data ? `(${oleo.ultima_troca_data})` : ''}</dd></div>
        ${detalhesOleo}
      </dl>
      ${btnEditar}
    `;

    document.getElementById('btn-editar-ultima-oleo')?.addEventListener('click', abrirModalEdicao);

    await carregarHistorico();
  } catch (err) {
    document.getElementById('oleo-error').textContent = err.message;
    document.getElementById('oleo-error').hidden = false;
  }
}

document.getElementById('form-oleo').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const dados = coletarDadosForm('oleo');
    await atualizarOleo(placa, {
      ultima_troca_oleo_km: dados.quilometragem,
      ultima_troca_oleo_data: dados.data_troca,
      intervalo_oleo_km: dados.intervalo_oleo_km,
      tipo_oleo: dados.tipo_oleo,
      oleo_marca: dados.oleo_marca,
      viscosidade: dados.viscosidade,
      litros_drenados: dados.litros_drenados
    });
    document.getElementById('oleo-litros').value = '';
    document.getElementById('oleo-tipo').value = '';
    document.getElementById('oleo-viscosidade').value = '';
    document.getElementById('oleo-marca').value = '';
    init();
    alert('Troca de óleo registrada!');
  } catch (err) {
    alert(err.message);
  }
});

document.getElementById('form-editar-oleo').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById('edit-oleo-error');
  errorEl.hidden = true;
  try {
    await editarUltimaTrocaOleo(placa, coletarDadosForm('edit-oleo'));
    fecharModalEdicao();
    init();
    alert('Última troca atualizada!');
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.hidden = false;
  }
});

document.querySelectorAll('[data-close-modal]').forEach(btn => {
  btn.addEventListener('click', fecharModalEdicao);
});
document.querySelector('#modal-editar-oleo .modal-backdrop')?.addEventListener('click', fecharModalEdicao);

init();
