import { carregarPortal } from './api/portal.js';
import { registrarPeca, buscarPecas } from './api/pecas.js';
import { exigirPlaca, formatarKm, formatarData } from './shared.js';

let placa = '';

async function carregar() {
  placa = exigirPlaca();
  if (!placa) return;

  document.getElementById('pc-data').valueAsDate = new Date();

  const portal = await carregarPortal(placa);
  const mod = portal.modulos.pecas;
  document.getElementById('pecas-resumo').innerHTML = `
    <h2 style="font-size:1.125rem;margin-bottom:0.5rem;">Resumo</h2>
    <p><strong>${mod.mensagem}</strong></p>
    <p class="text-secondary">${mod.total_pecas || 0} registro(s) no histórico</p>
  `;

  if (portal.km_atual != null) {
    document.getElementById('pc-km').value = portal.km_atual;
    document.getElementById('pc-km').min = portal.km_atual;
  }

  const { pecas } = await buscarPecas(placa);
  const tbody = document.getElementById('pecas-tbody');
  if (!pecas.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhuma peça registrada.</td></tr>';
    return;
  }
  tbody.innerHTML = pecas.map(p => `
    <tr>
      <td>${formatarData(p.data_troca)}</td>
      <td>${p.categoria_label || p.categoria}</td>
      <td>${p.nome_peca}${p.marca ? ` (${p.marca})` : ''}</td>
      <td>${p.quilometragem != null ? formatarKm(p.quilometragem) : '—'}</td>
      <td>${p.proxima_km ? formatarKm(p.proxima_km) : p.proxima_data || '—'}</td>
    </tr>
  `).join('');
}

document.getElementById('form-pecas').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await registrarPeca({
      placa,
      data_troca: document.getElementById('pc-data').value,
      quilometragem: document.getElementById('pc-km').value
        ? Number(document.getElementById('pc-km').value) : null,
      categoria: document.getElementById('pc-categoria').value,
      nome_peca: document.getElementById('pc-nome').value,
      marca: document.getElementById('pc-marca').value || null,
      valor: document.getElementById('pc-valor').value
        ? Number(document.getElementById('pc-valor').value) : null,
      proxima_km: document.getElementById('pc-prox-km').value
        ? Number(document.getElementById('pc-prox-km').value) : null,
      proxima_data: document.getElementById('pc-prox-data').value || null
    });
    e.target.reset();
    document.getElementById('pc-data').valueAsDate = new Date();
    carregar();
  } catch (err) {
    alert(err.message);
  }
});

carregar();
