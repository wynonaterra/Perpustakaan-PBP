const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const router = express.Router();

const authController = require('./auth.controller');
const authMiddleware = require('../../middleware/authMiddleware');

// Ambil fungsi verifyToken baik jika diekspor langsung maupun sebagai objek
const verifyToken = authMiddleware.verifyToken || authMiddleware;

// Middleware pengecekan peran admin
const isAdmin =
  authMiddleware.isAdmin ||
  ((req, res, next) => {
    if (req.user?.peran !== 'admin') {
      return res.status(403).json({ message: 'Akses ditolak. Khusus administrator.' });
    }
    next();
  });

// Otomatis membuat folder backend/uploads/profil saat server dijalankan
const uploadDir = path.join(process.cwd(), 'uploads', 'profil');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `user_${req.user.id_pengguna}_${Date.now()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Format file harus berupa gambar (JPG, PNG, WebP).'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // Maks 5 MB
});

// Public routes
router.post('/register', authController.register);
router.post('/login', authController.login);

// Protected routes
router.get('/profile', verifyToken, authController.getProfile);
router.put(
  '/profile',
  verifyToken,
  upload.single('foto_profil'),
  authController.updateProfile
);

// Admin-only routes
router.post('/admin/create', verifyToken, isAdmin, authController.createAdmin);
router.get('/admin/list', verifyToken, isAdmin, authController.listAdmins);

module.exports = router;