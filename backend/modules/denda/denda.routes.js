const express = require('express');
const router = express.Router();

const dendaController = require('./denda.controller');

router.get('/', verifyToken, dendaController.getAll);
router.get('/:id', verifyToken, dendaController.getById);
router.put('/:id', verifyToken, dendaController.update);

module.exports = router;