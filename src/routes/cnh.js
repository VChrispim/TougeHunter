const express = require('express');
const cnhService = require('../services/cnh.service');

const router = express.Router();

router.get('/orfas', (req, res) => {
  const cnhs = cnhService.listarOrfas();
  res.json({ total: cnhs.length, cnhs });
});

router.post('/orfas/reivindicar', (req, res) => {
  const { numero_registro, todas } = req.body;
  if (todas) {
    const result = cnhService.reivindicarTodasOrfas(req.usuario.id);
    return res.json(result);
  }
  if (!numero_registro) {
    return res.status(400).json({ error: 'Informe numero_registro ou todas: true.' });
  }
  const result = cnhService.reivindicarOrfa(req.usuario.id, numero_registro);
  if (result.error) return res.status(result.status || 400).json({ error: result.error });
  res.json(result);
});

router.get('/', (req, res) => {
  const cnhs = cnhService.listar(req.usuario.id);
  res.json({
    total: cnhs.length,
    cnhs,
    resumo: cnhService.getResumoCnh(req.usuario.id)
  });
});

router.post('/', (req, res) => {
  const result = cnhService.registrar(req.usuario.id, req.body);
  if (result.error) return res.status(400).json({ error: result.error });
  res.status(201).json(result);
});

router.put('/:numero', (req, res) => {
  const result = cnhService.atualizar(req.usuario.id, req.params.numero, req.body);
  if (result.error) return res.status(result.status || 400).json({ error: result.error });
  res.json({ message: 'CNH atualizada' });
});

module.exports = router;
