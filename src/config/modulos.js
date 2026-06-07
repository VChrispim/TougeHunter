/**
 * Registro central de módulos do hub de manutenção.
 * Campos padronizados: snake_case em PT-BR.
 * Cada módulo expõe resumo { status, mensagem, ... } para o portal.
 */

const STATUS = {
  SEM_DADOS: 'sem_dados',
  OK: 'ok',
  ATENCAO: 'atencao',
  ATRASADO: 'atrasado',
  AGUARDANDO: 'aguardando',
  EXCELENTE: 'excelente',
  NORMAL: 'normal',
  ATENCAO_PNEU: 'atenção',
  CRITICO: 'crítico'
};

const CAMPOS_COMUNS = {
  placa: 'Identificador do veículo (AAA0000)',
  quilometragem: 'Odômetro no momento do registro',
  observacoes: 'Texto livre opcional',
  criado_em: 'Timestamp de criação'
};

const MODULOS = {
  pressao: {
    id: 'pressao',
    titulo: 'Pressão dos Pneus',
    icone: '🛞',
    url: 'pressao.html',
    api: '/api/pressao',
    descricao: 'Calibração, medição e taxa de vazamento',
    campos: {
      sessao: ['quilometragem', 'pressao_desejada_dianteira', 'pressao_desejada_traseira', 'data_calibragem', 'observacoes'],
      medicao: ['pneu', 'pressao_antes', 'eh_referencia']
    }
  },
  oleo: {
    id: 'oleo',
    titulo: 'Troca de Óleo',
    icone: '🛢️',
    url: 'oleo.html',
    api: '/api/oleo',
    descricao: 'Intervalo, tipo, viscosidade e histórico',
    campos: {
      troca: ['quilometragem', 'data_troca', 'tipo_oleo', 'oleo_marca', 'viscosidade', 'litros_drenados', 'intervalo_oleo_km', 'observacoes']
    }
  },
  pneus: {
    id: 'pneus',
    titulo: 'Pneus Montados',
    icone: '🔄',
    url: 'pneus.html',
    api: '/api/pneus',
    descricao: 'Troca de pneus, marca, medida e posição',
    campos: {
      montagem: ['quilometragem', 'data_montagem', 'pneu', 'marca', 'modelo', 'medida', 'tipo_pneu', 'profundidade_sulco', 'observacoes']
    }
  },
  pecas: {
    id: 'pecas',
    titulo: 'Peças de Revisão',
    icone: '⚙️',
    url: 'pecas.html',
    api: '/api/pecas',
    descricao: 'Filtros, freios, correias e itens trocados na revisão',
    campos: {
      peca: ['data_troca', 'quilometragem', 'categoria', 'nome_peca', 'marca', 'valor', 'proxima_km', 'proxima_data', 'observacoes']
    }
  },
  abastecimento: {
    id: 'abastecimento',
    titulo: 'Abastecimento',
    icone: '⛽',
    url: 'abastecimento.html',
    api: '/api/abastecimentos',
    descricao: 'Combustível, consumo e gastos',
    campos: {
      registro: ['quilometragem', 'litros', 'valor_total', 'tipo_combustivel', 'posto', 'tanque_cheio', 'data_abastecimento', 'observacoes']
    }
  },
  servicos: {
    id: 'servicos',
    titulo: 'Serviços & Manutenção',
    icone: '🔧',
    url: 'servicos.html',
    api: '/api/servicos',
    descricao: 'Serviços gerais e lembretes',
    campos: {
      servico: ['tipo', 'descricao', 'data_servico', 'quilometragem', 'valor', 'proxima_km', 'proxima_data', 'observacoes']
    }
  },
  documentos: {
    id: 'documentos',
    titulo: 'Documentos & IPVA',
    icone: '📄',
    url: 'documentos.html',
    api: '/api/documentos',
    descricao: 'IPVA, licenciamento e taxas veiculares',
    campos: {
      pagamento: ['descricao', 'data_vencimento', 'data_pagamento', 'valor', 'observacoes']
    }
  },
  multas: {
    id: 'multas',
    titulo: 'Multas',
    icone: '🚨',
    url: 'multas.html',
    api: '/api/multas',
    descricao: 'Infrações de trânsito e pagamentos',
    campos: {
      multa: ['data_ocorrencia', 'local_ocorrencia', 'data_vencimento', 'data_pagamento', 'valor', 'observacoes']
    }
  },
  cnh: {
    id: 'cnh',
    titulo: 'CNH / Motoristas',
    icone: '🪪',
    url: 'cnh.html',
    api: '/api/cnh',
    descricao: 'Carteira de habilitação e validade',
    campos: {
      cnh: ['numero_registro', 'nome', 'categoria', 'cpf', 'validade', 'emissao', 'primeira_habilitacao', 'observacoes']
    }
  },
  custos: {
    id: 'custos',
    titulo: 'Custos & Estatísticas',
    icone: '📊',
    url: 'custos.html',
    api: '/api/custos',
    descricao: 'Dashboard consolidado de gastos',
    campos: {}
  }
};

const TIPOS_OLEO = {
  mineral: 'Mineral',
  semi_sintetico: 'Semi-sintético',
  sintetico: 'Sintético'
};

const POSICOES_PNEU = ['DE', 'DD', 'TE', 'TD', 'ESTEPE'];

const CATEGORIAS_PECA = [
  'filtros',
  'freios',
  'correias',
  'velas',
  'suspensao',
  'fluidos',
  'eletrica',
  'outros'
];

module.exports = {
  STATUS,
  CAMPOS_COMUNS,
  MODULOS,
  TIPOS_OLEO,
  POSICOES_PNEU,
  CATEGORIAS_PECA
};
