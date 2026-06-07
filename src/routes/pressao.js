const express = require('express');
const { getVeiculoDoUsuario } = require('../services/garagem.service');
const { atualizarVeiculo } = require('../services/veiculo.service');
const pressaoService = require('../services/pressao.service');

const router = express.Router();

router.get('/consulta/:placa', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  res.json(pressaoService.consultarVeiculo(check.placa, check.veiculo));
});

router.post('/calibragem', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.body.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  const result = pressaoService.registrarCalibragem(check.placa, req.body);
  if (result.error) return res.status(400).json({ error: result.error });
  res.status(201).json(result);
});

router.get('/historico/:placa/:pneu?', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });

  const pneu = req.params.pneu ? req.params.pneu.toUpperCase() : null;
  const limite = Math.min(parseInt(req.query.limite, 10) || 50, 200);
  if (pneu && !pressaoService.validarPneu(pneu)) {
    return res.status(400).json({ error: 'Pneu inválido.' });
  }

  const historico = pressaoService.getHistorico(check.placa, pneu, limite);
  res.json({ placa: check.placa, pneu, total: historico.length, historico });
});

router.get('/estatisticas/:placa', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  res.json(pressaoService.getEstatisticas(check.placa));
});

router.put('/veiculo/:placa', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  const veiculo = atualizarVeiculo(check.placa, req.body);
  res.json(veiculo);
});

module.exports = router;
module.exports.getResumoPressao = pressaoService.getResumoPressao;
