const authService = require('../services/auth.service');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Autenticação necessária.' });
  }

  const payload = authService.verificarToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Sessão expirada. Faça login novamente.' });
  }

  const usuario = authService.buscarPorId(payload.sub);
  if (!usuario) {
    return res.status(401).json({ error: 'Usuário não encontrado.' });
  }

  req.usuario = usuario;
  req.token = token;
  next();
}

module.exports = { requireAuth };
