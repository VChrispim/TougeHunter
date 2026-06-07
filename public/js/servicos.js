import { apiRequest, exigirPlaca, formatarKm, formatarMoeda, formatarData } from './shared.js';

let placa = '';

async function carregar() {
  placa = exigirPlaca();
  if (!placa) return;
  document.getElementById('sv-data').valueAsDate = new Date();

  const { servicos } = await apiRequest(`/servicos/${encodeURIComponent(placa)}`);
  const tbody = document.getElementById('sv-tbody');
  if (!servicos.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhum serviço registrado.</td></tr>';
    return;
  }
  tbody.innerHTML = servicos.map(s => `
    <tr>
      <td>${s.data_servico}</td>
      <td>${s.tipo}</td>
      <td>${s.quilometragem ? formatarKm(s.quilometragem) : '—'}</td>
      <td>${s.valor ? formatarMoeda(s.valor) : '—'}</td>
      <td>${s.proxima_km ? formatarKm(s.proxima_km) : (s.proxima_data || '—')}</td>
    </tr>
  `).join('');
}

document.getElementById('form-servico').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiRequest('/servicos', {
      method: 'POST',
      body: JSON.stringify({
        placa,
        tipo: document.getElementById('sv-tipo').value,
        data_servico: document.getElementById('sv-data').value,
        quilometragem: document.getElementById('sv-km').value || null,
        valor: document.getElementById('sv-valor').value || null,
        descricao: document.getElementById('sv-desc').value || null,
        proxima_km: document.getElementById('sv-prox-km').value || null,
        proxima_data: document.getElementById('sv-prox-data').value || null
      })
    });
    e.target.reset();
    document.getElementById('sv-data').valueAsDate = new Date();
    carregar();
  } catch (err) {
    alert(err.message);
  }
});

carregar();
