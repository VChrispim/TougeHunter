import { apiRequest } from '../shared.js';

export function listarCnhOrfas() {
  return apiRequest('/cnh/orfas');
}

export function reivindicarCnh(numero_registro) {
  return apiRequest('/cnh/orfas/reivindicar', {
    method: 'POST',
    body: JSON.stringify({ numero_registro })
  });
}

export function reivindicarTodasCnh() {
  return apiRequest('/cnh/orfas/reivindicar', {
    method: 'POST',
    body: JSON.stringify({ todas: true })
  });
}
