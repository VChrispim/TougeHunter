import { login, registrar } from './api/auth.js';
import { salvarToken, salvarUsuario, obterToken } from './shared.js';

const formLogin = document.getElementById('form-login');
const formRegistro = document.getElementById('form-registro');
const errorEl = document.getElementById('error-msg');
const tabs = document.querySelectorAll('[data-auth-tab]');
const panels = document.querySelectorAll('[data-auth-panel]');

if (obterToken()) {
  window.location.href = 'garagem.html';
}

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.authTab;
    tabs.forEach(t => t.classList.toggle('active', t === tab));
    panels.forEach(p => { p.hidden = p.dataset.authPanel !== target; });
    errorEl.hidden = true;
  });
});

async function handleAuth(promise) {
  errorEl.hidden = true;
  try {
    const data = await promise;
    salvarToken(data.token);
    salvarUsuario(data.usuario);
    window.location.href = 'garagem.html';
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.hidden = false;
  }
}

formLogin.addEventListener('submit', (e) => {
  e.preventDefault();
  handleAuth(login({
    email: document.getElementById('login-email').value,
    senha: document.getElementById('login-senha').value
  }));
});

formRegistro.addEventListener('submit', (e) => {
  e.preventDefault();
  const senha = document.getElementById('reg-senha').value;
  const confirmacao = document.getElementById('reg-senha-conf').value;
  if (senha !== confirmacao) {
    errorEl.textContent = 'As senhas não coincidem.';
    errorEl.hidden = false;
    return;
  }
  handleAuth(registrar({
    nome: document.getElementById('reg-nome').value,
    email: document.getElementById('reg-email').value,
    senha
  }));
});
