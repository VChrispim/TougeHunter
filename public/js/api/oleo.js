import { apiRequest } from '../shared.js';

export function registrarTrocaOleo(placa, dados) {
  return apiRequest(`/oleo/${encodeURIComponent(placa)}`, {
    method: 'PUT',
    body: JSON.stringify(dados)
  });
}

export function editarUltimaTrocaOleo(placa, dados) {
  return apiRequest(`/oleo/${encodeURIComponent(placa)}/ultima`, {
    method: 'PATCH',
    body: JSON.stringify(dados)
  });
}

export function buscarHistoricoOleo(placa, limite = 20) {
  return apiRequest(`/oleo/${encodeURIComponent(placa)}/historico?limite=${limite}`);
}
