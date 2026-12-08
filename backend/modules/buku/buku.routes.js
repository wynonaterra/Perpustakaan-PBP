const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const router = express.Router();
const bukuController = require('./buku.controller');

// Pastikan folder uploads/buku tersedia
const uploadDir = path.join(__dirname, '../../uploads/buku');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `sampul-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('File sampul harus berupa gambar (JPG, PNG, WEBP).'));
    }
  },
});

// Route kategori & eksemplar ditaruh di atas /:id agar tidak terbaca sebagai parameter :id
router.get('/kategori', bukuController.getAllKategori);
router.post('/kategori', bukuController.createKategori);
router.put('/eksemplar/:id_eksemplar', bukuController.updateEksemplar);

// CRUD Buku (mendukung JSON URL maupun multipart/form-data upload file)
router.get('/', bukuController.getAllBuku);
router.get('/:id', bukuController.getBukuById);
router.post('/', upload.single('gambar_sampul_file'), bukuController.createBuku);
router.put('/:id', upload.single('gambar_sampul_file'), bukuController.updateBuku);
router.patch('/:id/status', bukuController.updateStatusBuku);
router.delete('/:id', bukuController.deleteBuku);

module.exports = router;
