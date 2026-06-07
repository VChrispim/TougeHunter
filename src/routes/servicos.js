const express = require('express');
const { getVeiculoDoUsuario } = require('../services/garagem.service');
const servicosService = require('../services/servicos.service');

const router = express.Router();

router.get('/:placa', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  const limite = Math.min(parseInt(req.query.limite, 10) || 30, 100);
  const servicos = servicosService.listar(check.placa, limite);
  res.json({ placa: check.placa, total: servicos.length, servicos });
});

router.post('/', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.body.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  const result = servicosService.registrar(check.placa, req.body);
  if (result.error) return res.status(400).json({ error: result.error });
  res.status(201).json(result);
});

module.exports = router;
