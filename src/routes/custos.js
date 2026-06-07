const express = require('express');
const { getVeiculoDoUsuario } = require('../services/garagem.service');
const custosService = require('../services/custos.service');

const router = express.Router();

router.get('/:placa', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  const ano = parseInt(req.query.ano, 10) || new Date().getFullYear();
  res.json(custosService.getCustosConsolidados(check.placa, ano));
});

module.exports = router;
