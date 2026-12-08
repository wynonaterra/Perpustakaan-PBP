const express = require('express');
const router = express.Router();

const dendaController = require('./denda.controller');

router.get('/', dendaController.getAll);
router.get('/:id', dendaController.getById);
router.put('/:id', dendaController.update);

module.exports = router;