const express = require('express');
const { getVeiculoDoUsuario } = require('../services/garagem.service');
const documentosService = require('../services/documentos.service');

const router = express.Router();

router.get('/:placa', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  const limite = Math.min(parseInt(req.query.limite, 10) || 30, 100);
  const documentos = documentosService.listar(check.placa, limite);
  res.json({ placa: check.placa, total: documentos.length, documentos });
});

router.post('/', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.body.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  const result = documentosService.registrar(check.placa, req.body);
  if (result.error) return res.status(400).json({ error: result.error });
  res.status(201).json(result);
});

router.patch('/:placa/:id/pagar', (req, res) => {
  const check = getVeiculoDoUsuario(req.usuario.id, req.params.placa);
  if (check.error) return res.status(check.status).json({ error: check.error });
  const result = documentosService.registrarPagamento(
    Number(req.params.id), check.placa, req.body.data_pagamento || new Date().toISOString().slice(0, 10)
  );
  if (result.error) return res.status(result.status || 400).json({ error: result.error });
  res.json({ message: 'Pagamento registrado' });
});

module.exports = router;
