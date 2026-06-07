const express = require('express');
const { getVeiculoDoUsuario } = require('../services/garagem.service');
const { buildHubResponse } = require('../services/hub.service');
const oleoService = require('../services/oleo.service');

const router = express.Router();

function handleServiceResult(result, res, placa, usuarioId) {
  if (result.error) {
    return res.status(result.status || 400).json({ error: result.error });
  }
  res.json(buildHubResponse(placa, usuarioId));
}

router.get('/:placa/historico', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  const limite = Math.min(parseInt(req.query.limite, 10) || 20, 100);
  const trocas = oleoService.getHistorico(check.placa, limite);
  res.json({ placa: check.placa, total: trocas.length, trocas });
});

router.put('/:placa', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  handleServiceResult(oleoService.registrarTroca(check.placa, req.body), res, check.placa, req.usuario.id);
});

router.patch('/:placa/ultima', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  handleServiceResult(oleoService.editarUltimaTroca(check.placa, req.body), res, check.placa, req.usuario.id);
});

module.exports = router;
