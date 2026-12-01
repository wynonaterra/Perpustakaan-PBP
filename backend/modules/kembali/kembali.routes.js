const express = require('express');
const router = express.Router();

const kembaliController = require('./kembali.controller');

// Preview perhitungan denda real-time untuk halaman Konfirmasi Pengembalian Buku
router.get(
    '/preview/:id_detail_peminjaman',
    kembaliController.previewTagihan
);

router.get('/', kembaliController.getAll);
router.get('/:id', kembaliController.getById);
router.post('/', kembaliController.create);

module.exports = router;