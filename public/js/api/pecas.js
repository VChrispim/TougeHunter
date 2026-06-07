import { apiRequest } from '../shared.js';

export function registrarPeca(dados) {
  return apiRequest('/pecas', {
    method: 'POST',
    body: JSON.stringify(dados)
  });
}

export function buscarPecas(placa, limite = 30) {
  return apiRequest(`/pecas/${encodeURIComponent(placa)}?limite=${limite}`);
}
