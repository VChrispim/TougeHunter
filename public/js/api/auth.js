import { apiRequest } from '../shared.js';

export function registrar(dados) {
  return apiRequest('/auth/registro', {
    method: 'POST',
    body: JSON.stringify(dados)
  });
}

export function login(dados) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(dados)
  });
}

export function carregarPerfil() {
  return apiRequest('/auth/me');
}
