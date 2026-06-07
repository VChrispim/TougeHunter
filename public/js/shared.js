const API_BASE = '/api';
const TOKEN_KEY = 'autogaragem_token';
const PLACA_KEY = 'autogaragem_placa';
const USUARIO_KEY = 'autogaragem_usuario';

export async function apiRequest(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = obterToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });
  const data = await response.json();
  if (response.status === 401) {
    limparSessao();
    if (!window.location.pathname.endsWith('index.html') && window.location.pathname !== '/') {
      window.location.href = 'index.html';
    }
    throw new Error(data.error || 'Sessão expirada.');
  }
  if (!response.ok) throw new Error(data.error || 'Erro na requisição');
  return data;
}

export function normalizarPlaca(valor) {
  return valor.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

export function formatarPlaca(valor) {
  const limpa = normalizarPlaca(valor);
  if (limpa.length <= 3) return limpa;
  return `${limpa.slice(0, 3)}-${limpa.slice(3, 7)}`;
}

export function mascaraPlaca(valor) {
  const limpa = normalizarPlaca(valor).slice(0, 7);
  if (limpa.length <= 3) return limpa;
  if (limpa.length <= 4) return `${limpa.slice(0, 3)}-${limpa.slice(3)}`;
  return `${limpa.slice(0, 3)}-${limpa.slice(3, 7)}`;
}

export function salvarToken(token) {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function obterToken() {
  return sessionStorage.getItem(TOKEN_KEY) || '';
}

export function salvarUsuario(usuario) {
  sessionStorage.setItem(USUARIO_KEY, JSON.stringify(usuario));
}

export function obterUsuario() {
  const raw = sessionStorage.getItem(USUARIO_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function salvarSessao(placa) {
  sessionStorage.setItem(PLACA_KEY, normalizarPlaca(placa));
}

export function obterPlacaSessao() {
  const params = new URLSearchParams(window.location.search);
  const urlPlaca = params.get('placa');
  if (urlPlaca) {
    const norm = normalizarPlaca(urlPlaca);
    salvarSessao(norm);
    return norm;
  }
  return sessionStorage.getItem(PLACA_KEY) || '';
}

export function exigirAuth(redirect = 'index.html') {
  if (!obterToken()) {
    window.location.href = redirect;
    return false;
  }
  return true;
}

export function exigirPlaca(redirect = 'garagem.html') {
  if (!exigirAuth()) return null;
  const placa = obterPlacaSessao();
  if (!placa) {
    window.location.href = redirect;
    return null;
  }
  return placa;
}

export function limparSessao() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(PLACA_KEY);
  sessionStorage.removeItem(USUARIO_KEY);
}

export function sair() {
  limparSessao();
  window.location.href = 'index.html';
}

export function formatarData(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

export function formatarKm(km) {
  if (km == null) return '—';
  return `${Number(km).toLocaleString('pt-BR')} km`;
}

export function formatarMoeda(valor) {
  if (valor == null) return '—';
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
