import { apiRequest } from '../shared.js';

export function listarGaragem() {
  return apiRequest('/garagem');
}

export function adicionarVeiculo(dados) {
  return apiRequest('/garagem/veiculos', {
    method: 'POST',
    body: JSON.stringify(dados)
  });
}

export function removerVeiculo(placa) {
  return apiRequest(`/garagem/veiculos/${encodeURIComponent(placa)}`, {
    method: 'DELETE'
  });
}
