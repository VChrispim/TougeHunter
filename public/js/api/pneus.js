import { apiRequest } from '../shared.js';

export function registrarMontagem(dados) {
  return apiRequest('/pneus', {
    method: 'POST',
    body: JSON.stringify(dados)
  });
}

export function buscarMontagensAtuais(placa) {
  return apiRequest(`/pneus/${encodeURIComponent(placa)}/atual`);
}

export function buscarHistoricoPneus(placa, limite = 30) {
  return apiRequest(`/pneus/${encodeURIComponent(placa)}?limite=${limite}`);
}
