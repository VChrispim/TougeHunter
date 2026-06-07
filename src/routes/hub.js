const express = require('express');
const { getVeiculoDoUsuario } = require('../services/garagem.service');
const { atualizarVeiculo } = require('../services/veiculo.service');
const { buildHubResponse } = require('../services/hub.service');

const router = express.Router();

router.get('/:placa', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  res.json(buildHubResponse(check.placa, req.usuario.id));
});

router.put('/:placa/veiculo', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  atualizarVeiculo(check.placa, req.body);
  res.json(buildHubResponse(check.placa, req.usuario.id));
});

module.exports = router;
