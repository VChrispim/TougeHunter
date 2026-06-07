import { listarGaragem, adicionarVeiculo, removerVeiculo } from './api/garagem.js';
import {
  exigirAuth, sair, obterUsuario, salvarSessao,
  formatarPlaca, formatarKm, mascaraPlaca, normalizarPlaca
} from './shared.js';

const listaEl = document.getElementById('garagem-lista');
const vazioEl = document.getElementById('garagem-vazia');
const errorEl = document.getElementById('garagem-error');
const modalEl = document.getElementById('modal-adicionar');
const placaInput = document.getElementById('nova-placa');

if (!exigirAuth()) throw new Error('auth');

const usuario = obterUsuario();
if (usuario) {
  document.getElementById('usuario-nome').textContent = usuario.nome;
}

placaInput.addEventListener('input', (e) => {
  e.target.value = mascaraPlaca(e.target.value);
});

function renderVeiculo(item) {
  const nome = item.apelido || item.veiculo.modelo || 'Veículo';
  const detalhes = [
    item.veiculo.modelo && item.apelido ? item.veiculo.modelo : null,
    item.veiculo.ano,
    item.veiculo.cor
  ].filter(Boolean).join(' · ');

  return `
    <article class="garagem-card card">
      <div class="garagem-card-main">
        <span class="placa-badge">${formatarPlaca(item.placa)}</span>
        <div>
          <h3>${nome}</h3>
          <p class="text-secondary">${detalhes || 'Sem dados cadastrados'}</p>
          <p class="text-secondary">${item.km_atual != null ? formatarKm(item.km_atual) : 'KM não registrada'}</p>
        </div>
      </div>
      <div class="garagem-card-actions">
        <a href="portal.html" class="btn btn-primary btn-sm" data-abrir="${item.placa}">Abrir portal</a>
        <button type="button" class="btn btn-secondary btn-sm" data-remover="${item.placa}">Remover</button>
      </div>
    </article>
  `;
}

async function carregar() {
  errorEl.hidden = true;
  try {
    const data = await listarGaragem();
    if (data.total === 0) {
      listaEl.innerHTML = '';
      vazioEl.hidden = false;
      return;
    }
    vazioEl.hidden = true;
    listaEl.innerHTML = data.veiculos.map(renderVeiculo).join('');

    listaEl.querySelectorAll('[data-abrir]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        salvarSessao(btn.dataset.abrir);
        window.location.href = 'portal.html';
      });
    });

    listaEl.querySelectorAll('[data-remover]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const placa = btn.dataset.remover;
        if (!confirm(`Remover ${formatarPlaca(placa)} da sua garagem?`)) return;
        try {
          await removerVeiculo(placa);
          carregar();
        } catch (err) {
          errorEl.textContent = err.message;
          errorEl.hidden = false;
        }
      });
    });
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.hidden = false;
  }
}

document.getElementById('btn-adicionar').addEventListener('click', () => {
  document.getElementById('nova-placa').value = '';
  document.getElementById('novo-modelo').value = '';
  document.getElementById('novo-apelido').value = '';
  modalEl.hidden = false;
});

document.getElementById('form-adicionar').addEventListener('submit', async (e) => {
  e.preventDefault();
  const placa = normalizarPlaca(placaInput.value);
  if (placa.length < 7) {
    alert('Digite a placa completa.');
    return;
  }
  try {
    await adicionarVeiculo({
      placa,
      apelido: document.getElementById('novo-apelido').value || null,
      modelo: document.getElementById('novo-modelo').value || null
    });
    modalEl.hidden = true;
    carregar();
  } catch (err) {
    alert(err.message);
  }
});

document.getElementById('btn-sair').addEventListener('click', sair);

document.querySelectorAll('[data-close-modal]').forEach(btn => {
  btn.addEventListener('click', () => { modalEl.hidden = true; });
});
document.querySelector('#modal-adicionar .modal-backdrop')?.addEventListener('click', () => {
  modalEl.hidden = true;
});

carregar();
