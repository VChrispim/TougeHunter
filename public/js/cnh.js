import { apiRequest, exigirAuth, formatarData } from './shared.js';
import { listarCnhOrfas, reivindicarCnh, reivindicarTodasCnh } from './api/cnh.js';

if (!exigirAuth()) throw new Error('auth');

const orfasSection = document.getElementById('cnh-orfas-section');
const orfasLista = document.getElementById('cnh-orfas-lista');

async function carregarOrfas() {
  try {
    const data = await listarCnhOrfas();
    if (data.total === 0) {
      orfasSection.hidden = true;
      return;
    }
    orfasSection.hidden = false;
    orfasLista.innerHTML = data.cnhs.map(c => `
      <article class="garagem-card card orfa-card">
        <div class="garagem-card-main">
          <div>
            <h3 style="font-size:1rem;">${c.nome}</h3>
            <p class="text-secondary">${c.categoria} · Registro ${c.numero_registro}</p>
            <p class="text-secondary">Validade: ${formatarData(c.validade)}</p>
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-importar-cnh="${c.numero_registro}">Importar</button>
      </article>
    `).join('');

    orfasLista.querySelectorAll('[data-importar-cnh]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await reivindicarCnh(btn.dataset.importarCnh);
          carregar();
          carregarOrfas();
        } catch (err) {
          alert(err.message);
        }
      });
    });
  } catch {
    orfasSection.hidden = true;
  }
}

async function carregar() {
  const { cnhs, resumo } = await apiRequest('/cnh');
  document.getElementById('cnh-resumo').innerHTML = `
    <h2 style="font-size:1.125rem;margin-bottom:0.5rem;">Resumo</h2>
    <p><strong>${resumo.mensagem}</strong></p>
  `;

  const tbody = document.getElementById('cnh-tbody');
  if (!cnhs.length) {
    tbody.innerHTML = '<tr><td colspan="5">Nenhuma CNH cadastrada.</td></tr>';
    return;
  }
  const hoje = new Date().toISOString().slice(0, 10);
  tbody.innerHTML = cnhs.map(c => {
    const vencida = c.validade < hoje;
    return `
      <tr class="${vencida ? 'row-vencida' : ''}">
        <td>${c.nome}</td>
        <td>${c.categoria}</td>
        <td>${c.numero_registro}</td>
        <td>${formatarData(c.validade)}</td>
        <td>${vencida ? '⚠️ Vencida' : '✅ Válida'}</td>
      </tr>
    `;
  }).join('');
}

document.getElementById('form-cnh').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiRequest('/cnh', {
      method: 'POST',
      body: JSON.stringify({
        numero_registro: document.getElementById('cnh-num').value,
        nome: document.getElementById('cnh-nome').value,
        categoria: document.getElementById('cnh-cat').value,
        cpf: document.getElementById('cnh-cpf').value || null,
        validade: document.getElementById('cnh-val').value,
        emissao: document.getElementById('cnh-emissao').value || null
      })
    });
    e.target.reset();
    carregar();
  } catch (err) { alert(err.message); }
});

document.getElementById('btn-importar-todas-cnh').addEventListener('click', async () => {
  if (!confirm('Importar todas as CNHs do sistema anterior para sua conta?')) return;
  try {
    const result = await reivindicarTodasCnh();
    alert(result.message);
    carregar();
    carregarOrfas();
  } catch (err) {
    alert(err.message);
  }
});

carregar();
carregarOrfas();
