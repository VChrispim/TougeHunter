import { apiRequest, exigirPlaca, formatarKm, formatarMoeda, formatarData } from './shared.js';
import { carregarPortal } from './api/portal.js';

let placa = '';

async function carregar() {
  placa = exigirPlaca();
  if (!placa) return;

  const portal = await carregarPortal(placa);
  const ab = portal.modulos.abastecimento;
  document.getElementById('abast-resumo').innerHTML = `
    <h2 style="font-size:1.125rem;margin-bottom:0.5rem;">Resumo</h2>
    <p>${ab.mensagem}</p>
    <p class="text-secondary" style="margin-top:0.5rem;">Gasto nos últimos 30 dias: ${formatarMoeda(ab.gasto_ultimos_30_dias)}</p>
  `;

  const { abastecimentos } = await apiRequest(`/abastecimentos/${encodeURIComponent(placa)}`);
  const tbody = document.getElementById('abast-tbody');
  if (!abastecimentos.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhum abastecimento registrado.</td></tr>';
    return;
  }
  tbody.innerHTML = abastecimentos.map(a => `
    <tr>
      <td>${formatarData(a.data_abastecimento)}</td>
      <td>${formatarKm(a.quilometragem)}</td>
      <td>${a.litros} L</td>
      <td>${formatarMoeda(a.valor_total)}</td>
      <td>${a.posto || '—'}</td>
    </tr>
  `).join('');
}

document.getElementById('form-abast').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiRequest('/abastecimentos', {
      method: 'POST',
      body: JSON.stringify({
        placa,
        quilometragem: Number(document.getElementById('ab-km').value),
        litros: Number(document.getElementById('ab-litros').value),
        valor_total: Number(document.getElementById('ab-valor').value),
        tipo_combustivel: document.getElementById('ab-tipo').value,
        posto: document.getElementById('ab-posto').value || null
      })
    });
    e.target.reset();
    carregar();
  } catch (err) {
    alert(err.message);
  }
});

carregar();
