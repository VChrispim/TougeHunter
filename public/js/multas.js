import { apiRequest, exigirPlaca, formatarData, formatarMoeda } from './shared.js';
import { carregarPortal } from './api/portal.js';

let placa = '';

async function carregar() {
  placa = exigirPlaca();
  if (!placa) return;

  const portal = await carregarPortal(placa);
  document.getElementById('mult-resumo').innerHTML = `
    <h2 style="font-size:1.125rem;margin-bottom:0.5rem;">Resumo</h2>
    <p><strong>${portal.modulos.multas.mensagem}</strong></p>
    <p class="text-secondary">Pendente: ${formatarMoeda(portal.modulos.multas.total_pendente || 0)}</p>
  `;

  const { multas } = await apiRequest(`/multas/${encodeURIComponent(placa)}`);
  const tbody = document.getElementById('mult-tbody');
  if (!multas.length) {
    tbody.innerHTML = '<tr><td colspan="6">Nenhuma multa registrada.</td></tr>';
    return;
  }
  tbody.innerHTML = multas.map(m => `
    <tr>
      <td>${formatarData(m.data_ocorrencia)}</td>
      <td>${m.local_ocorrencia || '—'}</td>
      <td>${formatarData(m.data_vencimento)}</td>
      <td>${formatarMoeda(m.valor)}</td>
      <td>${m.pagamento_realizado ? formatarData(m.data_pagamento) : 'Pendente'}</td>
      <td>${!m.pagamento_realizado ? `<button class="btn btn-sm btn-secondary btn-pagar" data-id="${m.id}">Pagar</button>` : '—'}</td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.btn-pagar').forEach(btn => {
    btn.addEventListener('click', async () => {
      await apiRequest(`/multas/${encodeURIComponent(placa)}/${btn.dataset.id}/pagar`, { method: 'PATCH', body: '{}' });
      carregar();
    });
  });
}

document.getElementById('form-mult').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiRequest('/multas', {
      method: 'POST',
      body: JSON.stringify({
        placa,
        data_ocorrencia: document.getElementById('mult-ocor').value,
        local_ocorrencia: document.getElementById('mult-local').value || null,
        data_vencimento: document.getElementById('mult-venc').value,
        valor: Number(document.getElementById('mult-valor').value)
      })
    });
    e.target.reset();
    carregar();
  } catch (err) { alert(err.message); }
});

carregar();
