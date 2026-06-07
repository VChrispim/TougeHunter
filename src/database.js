require('dotenv').config();
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../database/pneulog.db');
const dbDir = path.dirname(path.resolve(dbPath));

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(path.resolve(dbPath));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function addColumnIfMissing(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some(c => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function migrateSchema() {
  const tableExists = db.prepare(`
    SELECT name FROM sqlite_master WHERE type='table' AND name='sessoes_calibragem'
  `).get();

  if (tableExists) {
    const cols = db.prepare('PRAGMA table_info(sessoes_calibragem)').all();
    if (cols.some(c => c.name === 'dianteira_antes')) {
      db.exec(`DROP TABLE IF EXISTS sessoes_calibragem; DROP TABLE IF EXISTS calibragens;`);
    }
  }

  addColumnIfMissing('veiculos', 'intervalo_oleo_km', 'INTEGER DEFAULT 10000');
  addColumnIfMissing('veiculos', 'ultima_troca_oleo_km', 'INTEGER');
  addColumnIfMissing('veiculos', 'ultima_troca_oleo_data', 'DATE');
  addColumnIfMissing('medicoes_pneu', 'eh_referencia', 'INTEGER DEFAULT 0');
  addColumnIfMissing('veiculos', 'renavam', 'TEXT');
  addColumnIfMissing('veiculos', 'chassi', 'TEXT');
  addColumnIfMissing('veiculos', 'medidas_pneus', 'TEXT');
  addColumnIfMissing('veiculos', 'data_vencimento_ipva', 'DATE');
  addColumnIfMissing('veiculos', 'cidade', 'TEXT');
  addColumnIfMissing('veiculos', 'uf', 'TEXT');
  addColumnIfMissing('veiculos', 'cpf_cnpj', 'TEXT');
  addColumnIfMissing('cnhs', 'usuario_id', 'INTEGER REFERENCES usuarios(id)');

  db.exec(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      senha_hash TEXT NOT NULL,
      nome TEXT NOT NULL,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS usuario_veiculos (
      usuario_id INTEGER NOT NULL,
      placa TEXT NOT NULL,
      apelido TEXT,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (usuario_id, placa),
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (placa) REFERENCES veiculos(placa)
    );

    CREATE INDEX IF NOT EXISTS idx_uv_usuario ON usuario_veiculos(usuario_id);
    CREATE INDEX IF NOT EXISTS idx_uv_placa ON usuario_veiculos(placa);
  `);
}

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS veiculos (
      placa TEXT PRIMARY KEY,
      modelo TEXT,
      ano INTEGER,
      cor TEXT,
      observacoes TEXT,
      intervalo_oleo_km INTEGER DEFAULT 10000,
      ultima_troca_oleo_km INTEGER,
      ultima_troca_oleo_data DATE,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessoes_calibragem (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      placa TEXT NOT NULL,
      quilometragem INTEGER NOT NULL,
      pressao_desejada_dianteira REAL NOT NULL,
      pressao_desejada_traseira REAL NOT NULL,
      observacoes TEXT,
      data_calibragem DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (placa) REFERENCES veiculos(placa)
    );

    CREATE TABLE IF NOT EXISTS medicoes_pneu (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sessao_id INTEGER NOT NULL,
      placa TEXT NOT NULL,
      pneu TEXT NOT NULL CHECK(pneu IN ('DE', 'DD', 'TE', 'TD')),
      pressao_antes REAL NOT NULL,
      FOREIGN KEY (sessao_id) REFERENCES sessoes_calibragem(id) ON DELETE CASCADE,
      FOREIGN KEY (placa) REFERENCES veiculos(placa),
      UNIQUE(sessao_id, pneu)
    );

    CREATE TABLE IF NOT EXISTS abastecimentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      placa TEXT NOT NULL,
      data_abastecimento DATETIME DEFAULT CURRENT_TIMESTAMP,
      quilometragem INTEGER NOT NULL,
      litros REAL NOT NULL,
      valor_total REAL NOT NULL,
      tipo_combustivel TEXT DEFAULT 'gasolina',
      posto TEXT,
      tanque_cheio INTEGER DEFAULT 0,
      observacoes TEXT,
      FOREIGN KEY (placa) REFERENCES veiculos(placa)
    );

    CREATE TABLE IF NOT EXISTS servicos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      placa TEXT NOT NULL,
      tipo TEXT NOT NULL,
      descricao TEXT,
      data_servico DATE NOT NULL,
      quilometragem INTEGER,
      valor REAL,
      proxima_km INTEGER,
      proxima_data DATE,
      observacoes TEXT,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (placa) REFERENCES veiculos(placa)
    );

    CREATE TABLE IF NOT EXISTS trocas_oleo (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      placa TEXT NOT NULL,
      quilometragem INTEGER NOT NULL,
      data_troca DATE NOT NULL,
      tipo_oleo TEXT NOT NULL,
      oleo_marca TEXT,
      viscosidade TEXT NOT NULL,
      litros_drenados REAL,
      observacoes TEXT,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (placa) REFERENCES veiculos(placa)
    );

    CREATE TABLE IF NOT EXISTS montagens_pneu (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      placa TEXT NOT NULL,
      quilometragem INTEGER NOT NULL,
      data_montagem DATE NOT NULL,
      pneu TEXT NOT NULL CHECK(pneu IN ('DE', 'DD', 'TE', 'TD', 'ESTEPE')),
      marca TEXT NOT NULL,
      modelo TEXT,
      medida TEXT NOT NULL,
      tipo_pneu TEXT,
      profundidade_sulco REAL,
      observacoes TEXT,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (placa) REFERENCES veiculos(placa)
    );

    CREATE TABLE IF NOT EXISTS pecas_revisao (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      placa TEXT NOT NULL,
      data_troca DATE NOT NULL,
      quilometragem INTEGER,
      categoria TEXT NOT NULL,
      nome_peca TEXT NOT NULL,
      marca TEXT,
      valor REAL,
      proxima_km INTEGER,
      proxima_data DATE,
      observacoes TEXT,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (placa) REFERENCES veiculos(placa)
    );

    CREATE TABLE IF NOT EXISTS pagamentos_documento (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      placa TEXT NOT NULL,
      descricao TEXT NOT NULL,
      data_vencimento DATE NOT NULL,
      data_pagamento DATE,
      valor REAL NOT NULL,
      observacoes TEXT,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (placa) REFERENCES veiculos(placa)
    );

    CREATE TABLE IF NOT EXISTS multas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      placa TEXT NOT NULL,
      data_ocorrencia DATE NOT NULL,
      local_ocorrencia TEXT,
      data_vencimento DATE NOT NULL,
      data_pagamento DATE,
      valor REAL NOT NULL,
      pagamento_realizado INTEGER DEFAULT 0,
      observacoes TEXT,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (placa) REFERENCES veiculos(placa)
    );

    CREATE TABLE IF NOT EXISTS cnhs (
      numero_registro TEXT PRIMARY KEY,
      nome TEXT NOT NULL,
      categoria TEXT NOT NULL,
      cpf TEXT,
      validade DATE NOT NULL,
      emissao DATE,
      primeira_habilitacao DATE,
      observacoes TEXT,
      ativo INTEGER DEFAULT 1,
      criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_sessoes_placa ON sessoes_calibragem(placa);
    CREATE INDEX IF NOT EXISTS idx_sessoes_data ON sessoes_calibragem(data_calibragem DESC);
    CREATE INDEX IF NOT EXISTS idx_medicoes_sessao ON medicoes_pneu(sessao_id);
    CREATE INDEX IF NOT EXISTS idx_medicoes_placa_pneu ON medicoes_pneu(placa, pneu);
    CREATE INDEX IF NOT EXISTS idx_abast_placa ON abastecimentos(placa);
    CREATE INDEX IF NOT EXISTS idx_abast_data ON abastecimentos(data_abastecimento DESC);
    CREATE INDEX IF NOT EXISTS idx_servicos_placa ON servicos(placa);
    CREATE INDEX IF NOT EXISTS idx_trocas_oleo_placa ON trocas_oleo(placa);
    CREATE INDEX IF NOT EXISTS idx_trocas_oleo_data ON trocas_oleo(data_troca DESC);
    CREATE INDEX IF NOT EXISTS idx_montagens_placa ON montagens_pneu(placa);
    CREATE INDEX IF NOT EXISTS idx_montagens_data ON montagens_pneu(data_montagem DESC);
    CREATE INDEX IF NOT EXISTS idx_pecas_placa ON pecas_revisao(placa);
    CREATE INDEX IF NOT EXISTS idx_pecas_data ON pecas_revisao(data_troca DESC);
    CREATE INDEX IF NOT EXISTS idx_docs_placa ON pagamentos_documento(placa);
    CREATE INDEX IF NOT EXISTS idx_docs_venc ON pagamentos_documento(data_vencimento);
    CREATE INDEX IF NOT EXISTS idx_multas_placa ON multas(placa);
    CREATE INDEX IF NOT EXISTS idx_multas_venc ON multas(data_vencimento);
  `);

  migrateSchema();
  console.log('Banco de dados inicializado:', path.resolve(dbPath));
}

initDatabase();

module.exports = db;

if (require.main === module) {
  console.log('Schema criado com sucesso.');
}
