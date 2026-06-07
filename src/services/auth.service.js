const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database');

const JWT_SECRET = process.env.JWT_SECRET || 'autogaragem-dev-secret';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '30d';

const stmtByEmail = db.prepare('SELECT * FROM usuarios WHERE email = ?');
const stmtById = db.prepare('SELECT id, email, nome, criado_em FROM usuarios WHERE id = ?');
const stmtInsert = db.prepare(`
  INSERT INTO usuarios (email, senha_hash, nome) VALUES (?, ?, ?)
`);

function normalizarEmail(email) {
  return email.trim().toLowerCase();
}

function mapUsuario(row) {
  if (!row) return null;
  return { id: row.id, email: row.email, nome: row.nome, criado_em: row.criado_em };
}

function gerarToken(usuario) {
  return jwt.sign({ sub: usuario.id, email: usuario.email }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

function verificarToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

function registrar({ email, senha, nome }) {
  const normEmail = normalizarEmail(email);
  if (!normEmail || !normEmail.includes('@')) {
    return { error: 'Informe um e-mail válido.' };
  }
  if (!nome || nome.trim().length < 2) {
    return { error: 'Informe seu nome (mínimo 2 caracteres).' };
  }
  if (!senha || senha.length < 6) {
    return { error: 'A senha deve ter no mínimo 6 caracteres.' };
  }
  if (stmtByEmail.get(normEmail)) {
    return { error: 'Este e-mail já está cadastrado.' };
  }

  const senhaHash = bcrypt.hashSync(senha, 10);
  const result = stmtInsert.run(normEmail, senhaHash, nome.trim());
  const usuario = mapUsuario(stmtById.get(result.lastInsertRowid));
  return { usuario, token: gerarToken(usuario) };
}

function login({ email, senha }) {
  const normEmail = normalizarEmail(email);
  const row = stmtByEmail.get(normEmail);
  if (!row || !bcrypt.compareSync(senha, row.senha_hash)) {
    return { error: 'E-mail ou senha incorretos.' };
  }
  const usuario = mapUsuario(row);
  return { usuario, token: gerarToken(usuario) };
}

function buscarPorId(id) {
  return mapUsuario(stmtById.get(id));
}

module.exports = {
  registrar, login, verificarToken, buscarPorId, gerarToken
};
