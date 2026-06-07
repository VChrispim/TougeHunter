import { apiRequest, exigirPlaca, formatarKm, formatarData, formatarMoeda } from './shared.js';
import { carregarPortal } from './api/portal.js';

let placa = '';

async function carregar() {
  placa = exigirPlaca();
  if (!placa) return;

  const portal = await carregarPortal(placa);
  document.getElementById('doc-resumo').innerHTML = `
    <h2 style="font-size:1.125rem;margin-bottom:0.5rem;">Resumo</h2>
    <p><strong>${portal.modulos.documentos.mensagem}</strong></p>
    <p class="text-secondary">Gasto com documentos em ${new Date().getFullYear()}: ${formatarMoeda(portal.modulos.documentos.total_gasto_ano || 0)}</p>
  `;

  const { documentos } = await apiRequest(`/documentos/${encodeURIComponent(placa)}`);
  const tbody = document.getElementById('doc-tbody');
  if (!documentos.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhum documento registrado.</td></tr>';
    return;
  }
  tbody.innerHTML = documentos.map(d => `
    <tr>
      <td>${d.descricao}</td>
      <td>${formatarData(d.data_vencimento)}</td>
      <td>${d.data_pagamento ? formatarData(d.data_pagamento) : '<span class="text-warning">Pendente</span>'}</td>
      <td>${formatarMoeda(d.valor)}</td>
      <td>${!d.data_pagamento ? `<button class="btn btn-sm btn-secondary btn-pagar" data-id="${d.id}">Marcar pago</button>` : '—'}</td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.btn-pagar').forEach(btn => {
    btn.addEventListener('click', async () => {
      await apiRequest(`/documentos/${encodeURIComponent(placa)}/${btn.dataset.id}/pagar`, { method: 'PATCH', body: '{}' });
      carregar();
    });
  });
}

document.getElementById('form-doc').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiRequest('/documentos', {
      method: 'POST',
      body: JSON.stringify({
        placa,
        descricao: document.getElementById('doc-desc').value,
        data_vencimento: document.getElementById('doc-venc').value,
        data_pagamento: document.getElementById('doc-pago').value || null,
        valor: Number(document.getElementById('doc-valor').value)
      })
    });
    e.target.reset();
    carregar();
  } catch (err) { alert(err.message); }
});

document.getElementById('doc-pago').valueAsDate = null;
carregar();
