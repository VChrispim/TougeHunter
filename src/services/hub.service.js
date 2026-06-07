const { MODULOS } = require('../config/modulos');
const { ensureVeiculo, getKmAtual, mapVeiculoResumo } = require('./veiculo.service');
const { getResumoPressao } = require('./pressao.service');
const { getResumoOleo } = require('./oleo.service');
const { getResumoAbastecimento } = require('./abastecimento.service');
const { getResumoServicos } = require('./servicos.service');
const { getResumoPneus } = require('./pneus.service');
const { getResumoPecas } = require('./pecas.service');
const { getResumoDocumentos } = require('./documentos.service');
const { getResumoMultas } = require('./multas.service');
const { getResumoCnh } = require('./cnh.service');
const { getResumoCustos } = require('./custos.service');

function buildHubResponse(placa, usuarioId) {
  const veiculo = ensureVeiculo(placa);
  const kmAtual = getKmAtual(placa);

  const pressao = getResumoPressao(placa);
  const oleo = getResumoOleo(veiculo, kmAtual);
  const pneus = getResumoPneus(placa);
  const pecas = getResumoPecas(placa, kmAtual);
  const abastecimento = getResumoAbastecimento(placa);
  const servicos = getResumoServicos(placa, kmAtual);
  const documentos = getResumoDocumentos(placa);
  const multas = getResumoMultas(placa);
  const cnh = getResumoCnh(usuarioId);
  const custos = getResumoCustos(placa);

  const alertas = [];
  if (pressao.alertas > 0) {
    alertas.push({ modulo: 'pressao', nivel: 'atencao', texto: `${pressao.alertas} pneu(s) com alerta de vazamento` });
  }
  if (oleo.status === 'atrasado') alertas.push({ modulo: 'oleo', nivel: 'critico', texto: oleo.mensagem });
  else if (oleo.status === 'atencao') alertas.push({ modulo: 'oleo', nivel: 'atencao', texto: oleo.mensagem });
  if (pecas.pendentes > 0) alertas.push({ modulo: 'pecas', nivel: 'atencao', texto: pecas.mensagem });
  if (servicos.pendentes > 0) alertas.push({ modulo: 'servicos', nivel: 'atencao', texto: `${servicos.pendentes} serviço(s) pendente(s)` });
  if (documentos.status === 'atrasado') alertas.push({ modulo: 'documentos', nivel: 'critico', texto: documentos.mensagem });
  else if (documentos.status === 'atencao') alertas.push({ modulo: 'documentos', nivel: 'atencao', texto: documentos.mensagem });
  if (multas.status === 'atrasado') alertas.push({ modulo: 'multas', nivel: 'critico', texto: multas.mensagem });
  else if (multas.status === 'atencao') alertas.push({ modulo: 'multas', nivel: 'atencao', texto: multas.mensagem });
  if (cnh.status === 'atrasado') alertas.push({ modulo: 'cnh', nivel: 'critico', texto: cnh.mensagem });
  else if (cnh.status === 'atencao') alertas.push({ modulo: 'cnh', nivel: 'atencao', texto: cnh.mensagem });

  const modulos = {
    custos: { ...custos, ...pickModuloMeta('custos') },
    pressao: { ...pressao, ...pickModuloMeta('pressao') },
    oleo: { ...oleo, ...pickModuloMeta('oleo') },
    pneus: { ...pneus, ...pickModuloMeta('pneus') },
    pecas: { ...pecas, ...pickModuloMeta('pecas') },
    abastecimento: { ...abastecimento, ...pickModuloMeta('abastecimento') },
    servicos: { ...servicos, ...pickModuloMeta('servicos') },
    documentos: { ...documentos, ...pickModuloMeta('documentos') },
    multas: { ...multas, ...pickModuloMeta('multas') },
    cnh: { ...cnh, ...pickModuloMeta('cnh') }
  };

  return {
    placa: veiculo.placa,
    veiculo: mapVeiculoResumo(veiculo),
    km_atual: kmAtual,
    modulos,
    alertas
  };
}

function pickModuloMeta(id) {
  const m = MODULOS[id];
  return { titulo: m.titulo, icone: m.icone, url: m.url, api: m.api };
}

module.exports = { buildHubResponse };
