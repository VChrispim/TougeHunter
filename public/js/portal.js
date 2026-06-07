import { carregarPortal, atualizarVeiculo } from './api/portal.js';
import {
  exigirPlaca, formatarPlaca, formatarKm, sair
} from './shared.js';

const STATUS_LABELS = {
  ok: { label: 'Em dia', class: 'status-ok' },
  excelente: { label: 'Excelente', class: 'status-ok' },
  normal: { label: 'Normal', class: 'status-ok' },
  atencao: { label: 'Atenção', class: 'status-atencao' },
  'atenção': { label: 'Atenção', class: 'status-atencao' },
  critico: { label: 'Crítico', class: 'status-critico' },
  'crítico': { label: 'Crítico', class: 'status-critico' },
  atrasado: { label: 'Atrasado', class: 'status-critico' },
  sem_dados: { label: 'Sem dados', class: 'status-sem-dados' },
  aguardando: { label: 'Aguardando', class: 'status-sem-dados' }
};

let placaAtual = '';
let dadosPortal = null;

function saudacao() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function renderModuloCard(key, mod) {
  const st = STATUS_LABELS[mod.status] || STATUS_LABELS.sem_dados;
  const disponivel = !mod.em_breve;

  return `
    <a href="${disponivel ? mod.url : '#'}" class="modulo-card ${st.class} ${disponivel ? '' : 'modulo-em-breve'}" data-modulo="${key}">
      <div class="modulo-icone">${mod.icone}</div>
      <div class="modulo-info">
        <h3>${mod.titulo}</h3>
        <span class="modulo-status">${st.label}</span>
        <p class="modulo-mensagem">${mod.mensagem || '—'}</p>
      </div>
      ${mod.em_breve ? '<span class="badge-em-breve">Em breve</span>' : '<span class="modulo-seta">→</span>'}
    </a>
  `;
}

function renderPortal(data) {
  dadosPortal = data;
  placaAtual = data.placa;

  document.getElementById('saudacao').textContent = saudacao();
  document.getElementById('placa-display').textContent = formatarPlaca(data.placa);

  const nome = data.veiculo.modelo || 'Seu veículo';
  document.getElementById('welcome-titulo').textContent = nome;
  document.getElementById('veiculo-resumo').textContent = [
    data.veiculo.ano,
    data.veiculo.cor
  ].filter(Boolean).join(' · ') || 'Cadastre os dados do veículo';

  document.getElementById('km-atual').textContent = data.km_atual != null
    ? `Última KM informada: ${formatarKm(data.km_atual)}`
    : 'Última KM ainda não informada';

  const modulos = {
    ...data.modulos,
    custos: { ...data.modulos.custos, em_breve: false, url: 'custos.html' },
    pressao: { ...data.modulos.pressao, em_breve: false, url: 'pressao.html' },
    oleo: { ...data.modulos.oleo, em_breve: false, url: 'oleo.html' },
    pneus: { ...data.modulos.pneus, em_breve: false, url: 'pneus.html' },
    pecas: { ...data.modulos.pecas, em_breve: false, url: 'pecas.html' },
    abastecimento: { ...data.modulos.abastecimento, em_breve: false, url: 'abastecimento.html' },
    servicos: { ...data.modulos.servicos, em_breve: false, url: 'servicos.html' },
    documentos: { ...data.modulos.documentos, em_breve: false, url: 'documentos.html' },
    multas: { ...data.modulos.multas, em_breve: false, url: 'multas.html' },
    cnh: { ...data.modulos.cnh, em_breve: false, url: 'cnh.html' }
  };

  document.getElementById('modulos-grid').innerHTML = Object.entries(modulos)
    .map(([k, m]) => renderModuloCard(k, m))
    .join('');

  document.querySelectorAll('.modulo-card:not(.modulo-em-breve)').forEach(card => {
    card.addEventListener('click', (e) => {
      if (card.classList.contains('modulo-em-breve')) e.preventDefault();
    });
  });

  const banner = document.getElementById('alertas-banner');
  if (data.alertas.length === 0) {
    banner.hidden = true;
  } else {
    banner.hidden = false;
    banner.innerHTML = data.alertas.map(a =>
      `<div class="alerta-banner-item alerta-${a.nivel}">${a.texto}</div>`
    ).join('');
  }

  document.getElementById('veiculo-detalhes').innerHTML = `
    <dl class="detalhes-lista">
      <div><dt>Modelo</dt><dd>${data.veiculo.modelo || '—'}</dd></div>
      <div><dt>Ano</dt><dd>${data.veiculo.ano || '—'}</dd></div>
      <div><dt>Cor</dt><dd>${data.veiculo.cor || '—'}</dd></div>
      <div><dt>Renavam</dt><dd>${data.veiculo.renavam || '—'}</dd></div>
      <div><dt>Medidas pneus</dt><dd>${data.veiculo.medidas_pneus || '—'}</dd></div>
      <div><dt>IPVA vence</dt><dd>${data.veiculo.data_vencimento_ipva || '—'}</dd></div>
    </dl>
  `;
}

async function init() {
  placaAtual = exigirPlaca();
  if (!placaAtual) return;

  try {
    const data = await carregarPortal(placaAtual);
    renderPortal(data);
  } catch (err) {
    document.getElementById('portal-error').textContent = err.message;
    document.getElementById('portal-error').hidden = false;
  }
}

document.getElementById('btn-sair').addEventListener('click', sair);

document.getElementById('btn-editar-veiculo').addEventListener('click', () => {
  const v = dadosPortal?.veiculo || {};
  document.getElementById('vei-modelo').value = v.modelo || '';
  document.getElementById('vei-ano').value = v.ano || '';
  document.getElementById('vei-cor').value = v.cor || '';
  document.getElementById('vei-renavam').value = v.renavam || '';
  document.getElementById('vei-chassi').value = v.chassi || '';
  document.getElementById('vei-medidas').value = v.medidas_pneus || '';
  document.getElementById('vei-ipva').value = v.data_vencimento_ipva || '';
  document.getElementById('vei-cidade').value = v.cidade || '';
  document.getElementById('vei-uf').value = v.uf || '';
  document.getElementById('vei-obs').value = v.observacoes || '';
  document.getElementById('modal-veiculo').hidden = false;
});

document.getElementById('form-veiculo').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await atualizarVeiculo(placaAtual, {
      modelo: document.getElementById('vei-modelo').value || null,
      ano: document.getElementById('vei-ano').value ? Number(document.getElementById('vei-ano').value) : null,
      cor: document.getElementById('vei-cor').value || null,
      renavam: document.getElementById('vei-renavam').value || null,
      chassi: document.getElementById('vei-chassi').value || null,
      medidas_pneus: document.getElementById('vei-medidas').value || null,
      data_vencimento_ipva: document.getElementById('vei-ipva').value || null,
      cidade: document.getElementById('vei-cidade').value || null,
      uf: document.getElementById('vei-uf').value || null,
      observacoes: document.getElementById('vei-obs').value || null
    });
    renderPortal(data);
    document.getElementById('modal-veiculo').hidden = true;
  } catch (err) {
    alert(err.message);
  }
});

document.querySelectorAll('[data-close-modal]').forEach(btn => {
  btn.addEventListener('click', () => { document.getElementById('modal-veiculo').hidden = true; });
});
document.querySelector('.modal-backdrop')?.addEventListener('click', () => {
  document.getElementById('modal-veiculo').hidden = true;
});

init();
