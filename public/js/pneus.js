import { carregarPortal } from './api/portal.js';
import { registrarMontagem, buscarMontagensAtuais, buscarHistoricoPneus } from './api/pneus.js';
import { exigirPlaca, formatarKm, formatarData } from './shared.js';

let placa = '';

async function carregar() {
  placa = exigirPlaca();
  if (!placa) return;

  document.getElementById('pn-data').valueAsDate = new Date();

  const portal = await carregarPortal(placa);
  if (portal.km_atual != null) {
    document.getElementById('pn-km').value = portal.km_atual;
    document.getElementById('pn-km').min = portal.km_atual;
  }

  const { montados } = await buscarMontagensAtuais(placa);
  const atualEl = document.getElementById('pneus-atual');
  if (!montados.length) {
    atualEl.innerHTML = '<p class="text-secondary">Nenhum pneu registrado ainda.</p>';
  } else {
    atualEl.innerHTML = `
      <h2 style="font-size:1.125rem;margin-bottom:0.75rem;">Montados agora</h2>
      <dl class="detalhes-lista">
        ${montados.map(m => `
          <div><dt>${m.pneu}</dt><dd>${m.marca} ${m.modelo || ''} · ${m.medida}</dd></div>
        `).join('')}
      </dl>
    `;
  }

  const { montagens } = await buscarHistoricoPneus(placa);
  const tbody = document.getElementById('pneus-tbody');
  if (!montagens.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhuma montagem registrada.</td></tr>';
    return;
  }
  tbody.innerHTML = montagens.map(m => `
    <tr>
      <td>${formatarData(m.data_montagem)}</td>
      <td>${m.pneu}</td>
      <td>${m.marca}${m.modelo ? ` ${m.modelo}` : ''}</td>
      <td>${m.medida}</td>
      <td>${formatarKm(m.quilometragem)}</td>
    </tr>
  `).join('');
}

document.getElementById('form-pneus').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await registrarMontagem({
      placa,
      quilometragem: Number(document.getElementById('pn-km').value),
      data_montagem: document.getElementById('pn-data').value,
      pneu: document.getElementById('pn-posicao').value,
      marca: document.getElementById('pn-marca').value,
      modelo: document.getElementById('pn-modelo').value || null,
      medida: document.getElementById('pn-medida').value,
      tipo_pneu: document.getElementById('pn-tipo').value || null,
      profundidade_sulco: document.getElementById('pn-sulco').value
        ? Number(document.getElementById('pn-sulco').value) : null
    });
    e.target.reset();
    document.getElementById('pn-data').valueAsDate = new Date();
    carregar();
  } catch (err) {
    alert(err.message);
  }
});

carregar();
