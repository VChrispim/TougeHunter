const express = require('express');
const { requireAuth } = require('../middleware/auth');
const authRoutes = require('./auth');
const garagemRoutes = require('./garagem');
const hubRoutes = require('./hub');
const oleoRoutes = require('./oleo');
const pressaoRoutes = require('./pressao');
const pneusRoutes = require('./pneus');
const pecasRoutes = require('./pecas');
const documentosRoutes = require('./documentos');
const multasRoutes = require('./multas');
const cnhRoutes = require('./cnh');
const custosRoutes = require('./custos');
const abastecimentosRoutes = require('./abastecimentos');
const servicosRoutes = require('./servicos');

const router = express.Router();

router.use('/auth', authRoutes);
router.use(requireAuth);
router.use('/garagem', garagemRoutes);
router.use('/hub', hubRoutes);
router.use('/portal', hubRoutes);
router.use('/oleo', oleoRoutes);
router.use('/pressao', pressaoRoutes);
router.use('/pneus', pneusRoutes);
router.use('/pecas', pecasRoutes);
router.use('/documentos', documentosRoutes);
router.use('/multas', multasRoutes);
router.use('/cnh', cnhRoutes);
router.use('/custos', custosRoutes);
router.use('/abastecimentos', abastecimentosRoutes);
router.use('/servicos', servicosRoutes);

router.use('/', pressaoRoutes);

module.exports = router;
