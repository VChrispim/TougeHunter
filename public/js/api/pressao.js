import { apiRequest } from '../shared.js';

const BASE = '/pressao';

export function consultarVeiculo(placa) {
  return apiRequest(`${BASE}/consulta/${encodeURIComponent(placa)}`);
}

export function registrarCalibragem(dados) {
  return apiRequest(`${BASE}/calibragem`, {
    method: 'POST',
    body: JSON.stringify(dados)
  });
}

export function buscarHistorico(placa, pneu = null, params = {}) {
  const query = new URLSearchParams(params).toString();
  const suffix = query ? `?${query}` : '';
  const path = pneu
    ? `${BASE}/historico/${encodeURIComponent(placa)}/${pneu}${suffix}`
    : `${BASE}/historico/${encodeURIComponent(placa)}${suffix}`;
  return apiRequest(path);
}

export function buscarEstatisticas(placa) {
  return apiRequest(`${BASE}/estatisticas/${encodeURIComponent(placa)}`);
}

export function atualizarVeiculoPressao(placa, dados) {
  return apiRequest(`${BASE}/veiculo/${encodeURIComponent(placa)}`, {
    method: 'PUT',
    body: JSON.stringify(dados)
  });
}
