const express = require('express');
const garagemService = require('../services/garagem.service');

const router = express.Router();

router.get('/', (req, res) => {
  res.json(garagemService.listarGaragem(req.usuario.id));
});

router.post('/veiculos', (req, res) => {
  const result = garagemService.adicionarVeiculo(req.usuario.id, req.body);
  if (result.error) return res.status(400).json({ error: result.error });
  res.status(201).json(result);
});

router.delete('/veiculos/:placa', (req, res) => {
  const result = garagemService.removerVeiculo(req.usuario.id, req.params.placa);
  if (result.error) return res.status(result.status || 404).json({ error: result.error });
  res.json(result);
});

module.exports = router;
