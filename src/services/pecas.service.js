const db = require('../database');
const { CATEGORIAS_PECA } = require('../config/modulos');
const { getKmAtual } = require('./veiculo.service');

const CATEGORIAS_LABEL = {
  filtros: 'Filtros',
  freios: 'Freios',
  correias: 'Correias',
  velas: 'Velas',
  suspensao: 'Suspensão',
  fluidos: 'Fluidos',
  eletrica: 'Elétrica',
  outros: 'Outros'
};

function getResumoPecas(placa, kmAtual) {
  const total = db.prepare('SELECT COUNT(*) as t FROM pecas_revisao WHERE placa = ?').get(placa).t;
  const ultimas = db.prepare(`
    SELECT * FROM pecas_revisao WHERE placa = ?
    ORDER BY data_troca DESC, id DESC LIMIT 3
  `).all(placa);

  const pendentes = db.prepare(`
    SELECT COUNT(*) as t FROM pecas_revisao WHERE placa = ?
    AND proxima_km IS NOT NULL AND proxima_km <= ?
  `).get(placa, kmAtual || 999999999).t;

  if (total === 0) {
    return { status: 'sem_dados', mensagem: 'Nenhuma peça registrada', total_pecas: 0, pendentes: 0, ultimas: [] };
  }

  let status = 'ok';
  let mensagem = `${total} peça(s) no histórico`;
  if (pendentes > 0) {
    status = 'atencao';
    mensagem = `${pendentes} peça(s) com troca pendente`;
  } else if (ultimas[0]) {
    mensagem = `Última: ${ultimas[0].nome_peca}`;
  }

  return {
    status,
    mensagem,
    total_pecas: total,
    pendentes,
    ultimas: ultimas.map(p => ({
      ...p,
      categoria_label: CATEGORIAS_LABEL[p.categoria] || p.categoria
    }))
  };
}

function listar(placa, limite) {
  return db.prepare(`
    SELECT * FROM pecas_revisao WHERE placa = ?
    ORDER BY data_troca DESC, id DESC LIMIT ?
  `).all(placa, limite).map(p => ({
    ...p,
    categoria_label: CATEGORIAS_LABEL[p.categoria] || p.categoria
  }));
}

function validarPeca(body) {
  const { data_troca, categoria, nome_peca } = body;

  if (!data_troca || !categoria || !nome_peca?.trim()) {
    return { error: 'Data, categoria e nome da peça são obrigatórios.' };
  }
  if (!CATEGORIAS_PECA.includes(categoria)) {
    return { error: `Categoria inválida. Use: ${CATEGORIAS_PECA.join(', ')}.` };
  }

  return {
    data_troca,
    categoria,
    nome_peca: nome_peca.trim(),
    quilometragem: body.quilometragem != null && body.quilometragem !== '' ? Number(body.quilometragem) : null,
    marca: body.marca?.trim() || null,
    valor: body.valor != null && body.valor !== '' ? Number(body.valor) : null,
    proxima_km: body.proxima_km != null && body.proxima_km !== '' ? Number(body.proxima_km) : null,
    proxima_data: body.proxima_data || null,
    observacoes: body.observacoes?.trim() || null
  };
}

function registrar(placa, body) {
  const dados = validarPeca(body);
  if (dados.error) return dados;

  if (dados.quilometragem != null) {
    const kmAtual = getKmAtual(placa);
    if (kmAtual != null && dados.quilometragem < kmAtual) {
      return { error: `KM não pode ser menor que ${kmAtual}.` };
    }
  }

  const result = db.prepare(`
    INSERT INTO pecas_revisao (placa, data_troca, quilometragem, categoria, nome_peca, marca, valor, proxima_km, proxima_data, observacoes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    placa, dados.data_troca, dados.quilometragem, dados.categoria, dados.nome_peca,
    dados.marca, dados.valor, dados.proxima_km, dados.proxima_data, dados.observacoes
  );

  return { id: result.lastInsertRowid, message: 'Peça registrada' };
}

module.exports = {
  CATEGORIAS_PECA,
  CATEGORIAS_LABEL,
  getResumoPecas,
  listar,
  registrar
};
