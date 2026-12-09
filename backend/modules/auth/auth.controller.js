const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authModel = require('./auth.model');

const formatTitleCase = (text) => {
  if (!text) return '';
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const createToken = (user) => {
  return jwt.sign(
    {
      id_pengguna: user.id_pengguna,
      email: user.email,
      peran: user.peran,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    }
  );
};

// ============================================================================
// AUTENTIKASI PUBLIK & PROFIL PENGGUNA
// ============================================================================

const register = async (req, res, next) => {
  try {
    const { nama, email, kata_sandi, alamat, no_telepon } = req.body;

    if (!nama || !email || !kata_sandi) {
      return res.status(400).json({ message: 'Nama, email, dan kata sandi wajib diisi.' });
    }
    if (kata_sandi.trim().length < 6) {
      return res.status(400).json({ message: 'Kata sandi minimal 6 karakter.' });
    }

    const exists = await authModel.findUserByEmail(email);
    if (exists) {
      return res.status(409).json({ message: 'Email sudah terdaftar.' });
    }

    const formattedNama = formatTitleCase(nama);
    const hashedPassword = await bcrypt.hash(kata_sandi, 10);
    const data = await authModel.registerAnggota({
      nama: formattedNama,
      email,
      hashedPassword,
      alamat,
      no_telepon,
    });

    res.status(201).json({
      message: 'Registrasi berhasil. Silakan login.',
      data,
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, kata_sandi } = req.body;

    if (!email || !kata_sandi) {
      return res.status(400).json({ message: 'Email dan kata sandi wajib diisi.' });
    }

    const user = await authModel.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: 'Email atau kata sandi salah.' });
    }

    const valid = await bcrypt.compare(kata_sandi, user.kata_sandi);
    if (!valid) {
      return res.status(401).json({ message: 'Email atau kata sandi salah.' });
    }

    if (user.status === 'nonaktif') {
      return res.status(403).json({
        message: 'Akun Anda berstatus nonaktif. Hubungi administrator perpustakaan.',
      });
    }

    const token = createToken(user);

    res.json({
      message: 'Login berhasil.',
      token,
      user: {
        id_pengguna: user.id_pengguna,
        nomor_anggota: user.nomor_anggota || null,
        nama: user.nama,
        email: user.email,
        peran: user.peran,
        status: user.status,
        foto_profil: user.foto_profil || null,
      },
    });
  } catch (err) {
    next(err);
  }
};

const createAdmin = async (req, res, next) => {
  try {
    const { nama, email, kata_sandi, alamat, no_telepon, admin_key } = req.body;

    if (!nama || !email || !kata_sandi || !admin_key) {
      return res.status(400).json({
        message: 'Nama, email, kata sandi, dan Admin Secret Key wajib diisi.',
      });
    }

    if (admin_key !== process.env.ADMIN_SECRET_KEY) {
      return res.status(403).json({ message: 'Admin Secret Key tidak valid.' });
    }

    const exists = await authModel.findUserByEmail(email);
    if (exists) {
      return res.status(409).json({ message: 'Email sudah terdaftar.' });
    }

    const formattedNama = formatTitleCase(nama);
    const hashedPassword = await bcrypt.hash(kata_sandi, 10);
    const data = await authModel.registerAdmin({
      nama: formattedNama,
      email,
      hashedPassword,
      alamat,
      no_telepon,
    });

    res.status(201).json({
      message: `Akun admin ${data.nama} berhasil dibuat.`,
      data,
    });
  } catch (err) {
    next(err);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id_pengguna || req.user.id;
    const user = await authModel.getUserById(userId);

    if (!user) {
      return res.status(404).json({ message: 'Data pengguna tidak ditemukan.' });
    }

    res.json({
      message: 'Data profile berhasil diambil.',
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user.id_pengguna || req.user.id;
    const { nama, no_telepon, alamat, kata_sandi, hapus_foto } = req.body;

    if (!nama || !nama.trim()) {
      return res.status(400).json({ message: 'Nama lengkap wajib diisi.' });
    }

    let hashedPassword = null;
    if (kata_sandi && kata_sandi.trim().length > 0) {
      if (kata_sandi.trim().length < 6) {
        return res.status(400).json({ message: 'Kata sandi minimal 6 karakter.' });
      }
      hashedPassword = await bcrypt.hash(kata_sandi.trim(), 10);
    }

    let fotoProfil = undefined;
    if (req.file) {
      fotoProfil = `/uploads/profil/${req.file.filename}`;
    } else if (hapus_foto === 'true' || hapus_foto === true) {
      fotoProfil = null;
    }

    const updatedUser = await authModel.updateUserProfile(userId, {
      nama: formatTitleCase(nama),
      no_telepon: no_telepon !== undefined ? no_telepon.trim() || null : undefined,
      alamat: alamat !== undefined ? alamat.trim() || null : undefined,
      hashedPassword,
      fotoProfil,
    });

    if (!updatedUser) {
      return res.status(404).json({ message: 'Data pengguna tidak ditemukan.' });
    }

    res.json({
      message: 'Profil berhasil diperbarui.',
      data: updatedUser,
    });
  } catch (err) {
    next(err);
  }
};

const listAdmins = async (req, res, next) => {
  try {
    const admins = await authModel.getAllAdmins();
    res.json({
      message: 'Data admin berhasil diambil.',
      data: admins,
    });
  } catch (err) {
    next(err);
  }
};

// ============================================================================
// MANAJEMEN AKUN PENGGUNA (KHUSUS ADMIN)
// ============================================================================

const getAllUsers = async (req, res, next) => {
  try {
    const users = await authModel.getAllUsersWithSummary();
    res.json({
      success: true,
      message: 'Daftar akun pengguna berhasil diambil.',
      data: users,
    });
  } catch (err) {
    next(err);
  }
};

const getUserDetail = async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    if (!Number.isInteger(targetId)) {
      return res.status(400).json({ message: 'ID pengguna tidak valid.' });
    }

    const detail = await authModel.getUserDetailWithHistory(targetId);
    if (!detail) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }

    res.json({
      success: true,
      message: 'Detail pengguna berhasil diambil.',
      data: detail,
    });
  } catch (err) {
    next(err);
  }
};

const createUserByAdmin = async (req, res, next) => {
  try {
    const { nama, email, kata_sandi, no_telepon, alamat, peran, status } = req.body;

    if (!nama || !email || !kata_sandi) {
      return res.status(400).json({ message: 'Nama, email, dan kata sandi wajib diisi.' });
    }
    if (kata_sandi.trim().length < 6) {
      return res.status(400).json({ message: 'Kata sandi minimal 6 karakter.' });
    }

    const exists = await authModel.findUserByEmail(email);
    if (exists) {
      return res.status(409).json({ message: 'Email sudah terdaftar di sistem.' });
    }

    const formattedNama = formatTitleCase(nama);
    const hashedPassword = await bcrypt.hash(kata_sandi.trim(), 10);

    const data = await authModel.createUserByAdmin({
      nama: formattedNama,
      email,
      hashedPassword,
      no_telepon,
      alamat,
      peran,
      status,
    });

    res.status(201).json({
      success: true,
      message: `Akun ${data.nama} berhasil dibuat.`,
      data,
    });
  } catch (err) {
    next(err);
  }
};

const updateUserByAdmin = async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const currentAdminId = Number(req.user.id_pengguna || req.user.id);
    const { status } = req.body;

    if (!Number.isInteger(targetId)) {
      return res.status(400).json({ message: 'ID pengguna tidak valid.' });
    }

    if (!['aktif', 'nonaktif'].includes(status)) {
      return res.status(400).json({ message: 'Status akun harus "aktif" atau "nonaktif".' });
    }

    if (targetId === currentAdminId && status === 'nonaktif') {
      return res.status(400).json({
        message: 'Anda tidak dapat menonaktifkan akun Anda sendiri.',
      });
    }

    const updated = await authModel.updateUserStatusByAdmin(targetId, status);
    if (!updated) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }

    res.json({
      success: true,
      message: `Status akun ${updated.nama} berhasil diubah menjadi ${updated.status}.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  createAdmin,
  getProfile,
  updateProfile,
  listAdmins,
  getAllUsers,
  getUserDetail,
  createUserByAdmin,
  updateUserByAdmin,
};