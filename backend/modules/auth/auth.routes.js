const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const router = express.Router();

const authController = require('./auth.controller');
const authMiddleware = require('../../middleware/authMiddleware');

const verifyToken = authMiddleware.verifyToken || authMiddleware;

const isAdmin =
  authMiddleware.isAdmin ||
  ((req, res, next) => {
    if (req.user?.peran !== 'admin') {
      return res.status(403).json({ message: 'Akses ditolak. Khusus administrator.' });
    }
    next();
  });

// Otomatis membuat folder backend/uploads/profil
const uploadDir = path.join(process.cwd(), 'uploads', 'profil');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const userId = req.user.id_pengguna || req.user.id;
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `user_${userId}_${Date.now()}${ext}`);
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
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Public routes
router.post('/register', authController.register);
router.post('/login', authController.login);

// Protected routes (Profil Pribadi)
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

// Manajemen Akun Pengguna (Khusus Admin)
router.get('/users', verifyToken, isAdmin, authController.getAllUsers);
router.post('/users', verifyToken, isAdmin, authController.createUserByAdmin);
router.put('/users/:id', verifyToken, isAdmin, authController.updateUserByAdmin);

// Middleware baru: izinkan jika admin ATAU pemilik akun itu sendiri
const allowAdminOrOwner = (req, res, next) => {
  const userRole = String(req.user?.peran || req.user?.role || '').toLowerCase();
  const loggedInId = String(req.user?.id_pengguna || req.user?.id || '');
  const targetId = String(req.params.id || '');

  if (userRole === 'admin' || (loggedInId && loggedInId === targetId)) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: 'Akses ditolak. Khusus administrator.',
  });
};

// Ganti middleware pada route detail user dari isAdmin menjadi allowAdminOrOwner:
router.get('/users/:id/detail', verifyToken, allowAdminOrOwner, authController.getUserDetail);
module.exports = router;