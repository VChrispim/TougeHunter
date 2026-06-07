import { apiRequest, exigirPlaca, formatarKm, formatarMoeda } from './shared.js';

let placa = '';

async function carregar(ano) {
  placa = exigirPlaca();
  if (!placa) return;

  const dados = await apiRequest(`/custos/${encodeURIComponent(placa)}?ano=${ano}`);
  document.getElementById('custos-ano').textContent = ano;
  document.getElementById('custos-total').textContent = formatarMoeda(dados.total_geral);
  document.getElementById('custos-km').textContent = dados.km_percorridos != null ? formatarKm(dados.km_percorridos) : '—';
  document.getElementById('custos-km-valor').textContent = dados.custo_por_km != null ? formatarMoeda(dados.custo_por_km) : '—';
  document.getElementById('custos-consumo').textContent = dados.consumo_medio_km_l != null ? `${dados.consumo_medio_km_l} km/L` : '—';

  const grid = document.getElementById('custos-grid');
  const cats = dados.categorias_todas || [];
  grid.innerHTML = cats.map(c => {
    const pct = dados.total_geral > 0 ? Math.round((c.total / dados.total_geral) * 100) : 0;
    return `
      <div class="custo-card">
        <span class="custo-icone">${c.icone}</span>
        <strong>${c.label}</strong>
        <span class="custo-valor">${formatarMoeda(c.total)}</span>
        <span class="text-secondary">${c.qtd} registro(s)${pct ? ` · ${pct}%` : ''}</span>
      </div>
    `;
  }).join('');
}

const anoSelect = document.getElementById('sel-ano');
const anoAtual = new Date().getFullYear();
for (let y = anoAtual; y >= anoAtual - 5; y--) {
  const opt = document.createElement('option');
  opt.value = y;
  opt.textContent = y;
  anoSelect.appendChild(opt);
}
anoSelect.addEventListener('change', () => carregar(Number(anoSelect.value)));
carregar(anoAtual);
