const pool = require('../../config/database');

// Cari user berdasarkan email (untuk Login & cek duplikat Register)
const findUserByEmail = async (email) => {
  const result = await pool.query(
    `SELECT id_pengguna, nomor_anggota, nama, email, kata_sandi, peran, alamat, no_telepon, status, foto_profil, dibuat_pada
     FROM public.pengguna
     WHERE email = $1`,
    [email]
  );
  return result.rows[0];
};

// Ambil data user berdasarkan ID (untuk GET /api/auth/profile)
const getUserById = async (id_pengguna) => {
  const result = await pool.query(
    `SELECT id_pengguna, nomor_anggota, nama, email, peran, alamat, no_telepon, status, foto_profil, dibuat_pada
     FROM public.pengguna
     WHERE id_pengguna = $1`,
    [id_pengguna]
  );
  return result.rows[0];
};

// Registrasi anggota baru (nomor_anggota otomatis AGT-0001, AGT-0002, dst.)
const registerAnggota = async ({ nama, email, hashedPassword, alamat, no_telepon }) => {
  const countRes = await pool.query(
    `SELECT COUNT(*)::int AS total FROM public.pengguna WHERE peran = 'anggota'`
  );
  const nextNum = (countRes.rows[0]?.total || 0) + 1;
  const nomorAnggota = `AGT-${String(nextNum).padStart(4, '0')}`;

  const result = await pool.query(
    `INSERT INTO public.pengguna (nomor_anggota, nama, email, kata_sandi, peran, alamat, no_telepon, status)
     VALUES ($1, $2, $3, $4, 'anggota', $5, $6, 'aktif')
     RETURNING id_pengguna, nomor_anggota, nama, email, peran, alamat, no_telepon, status, foto_profil, dibuat_pada`,
    [nomorAnggota, nama, email, hashedPassword, alamat || null, no_telepon || null]
  );
  return result.rows[0];
};

// Tambah admin baru (nomor_anggota otomatis ADM-0001, ADM-0002, dst.)
const registerAdmin = async ({ nama, email, hashedPassword, alamat, no_telepon }) => {
  const countRes = await pool.query(
    `SELECT COUNT(*)::int AS total FROM public.pengguna WHERE peran = 'admin'`
  );
  const nextNum = (countRes.rows[0]?.total || 0) + 1;
  const nomorAdmin = `ADM-${String(nextNum).padStart(4, '0')}`;

  const result = await pool.query(
    `INSERT INTO public.pengguna (nomor_anggota, nama, email, kata_sandi, peran, alamat, no_telepon, status)
     VALUES ($1, $2, $3, $4, 'admin', $5, $6, 'aktif')
     RETURNING id_pengguna, nomor_anggota, nama, email, peran, alamat, no_telepon, status, foto_profil, dibuat_pada`,
    [nomorAdmin, nama, email, hashedPassword, alamat || null, no_telepon || null]
  );
  return result.rows[0];
};

// Update profil & foto profil user yang sedang login (untuk PUT /api/auth/profile)
const updateUserProfile = async (
  id_pengguna,
  { nama, no_telepon, alamat, hashedPassword, fotoProfil }
) => {
  const fields = [];
  const values = [];
  let idx = 1;

  if (nama !== undefined) {
    fields.push(`nama = $${idx++}`);
    values.push(nama);
  }
  if (no_telepon !== undefined) {
    fields.push(`no_telepon = $${idx++}`);
    values.push(no_telepon);
  }
  if (alamat !== undefined) {
    fields.push(`alamat = $${idx++}`);
    values.push(alamat);
  }
  if (hashedPassword) {
    fields.push(`kata_sandi = $${idx++}`);
    values.push(hashedPassword);
  }
  if (fotoProfil !== undefined) {
    fields.push(`foto_profil = $${idx++}`);
    values.push(fotoProfil);
  }

  if (fields.length === 0) return null;

  values.push(id_pengguna);

  const result = await pool.query(
    `UPDATE public.pengguna
     SET ${fields.join(', ')}
     WHERE id_pengguna = $${idx}
     RETURNING id_pengguna, nomor_anggota, nama, email, peran, alamat, no_telepon, status, foto_profil, dibuat_pada`,
    values
  );

  return result.rows[0];
};

// Ambil semua daftar admin aktif/terdaftar
const getAllAdmins = async () => {
  const result = await pool.query(
    `SELECT id_pengguna, nomor_anggota, nama, email, peran, alamat, no_telepon, status, foto_profil, dibuat_pada
     FROM public.pengguna
     WHERE peran = 'admin'
     ORDER BY id_pengguna ASC`
  );
  return result.rows;
};

module.exports = {
  findUserByEmail,
  getUserById,
  registerAnggota,
  registerAdmin,
  updateUserProfile,
  getAllAdmins,
};