const express = require('express');
const authService = require('../services/auth.service');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/registro', (req, res) => {
  const result = authService.registrar(req.body);
  if (result.error) return res.status(400).json({ error: result.error });
  res.status(201).json(result);
});

router.post('/login', (req, res) => {
  const result = authService.login(req.body);
  if (result.error) return res.status(401).json({ error: result.error });
  res.json(result);
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ usuario: req.usuario });
});

module.exports = router;
