import { apiRequest } from '../shared.js';

export function carregarPortal(placa) {
  return apiRequest(`/portal/${encodeURIComponent(placa)}`);
}

export function atualizarVeiculo(placa, dados) {
  return apiRequest(`/portal/${encodeURIComponent(placa)}/veiculo`, {
    method: 'PUT',
    body: JSON.stringify(dados)
  });
}
