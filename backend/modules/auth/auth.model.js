const pool = require('../../config/database');

const USER_SELECT_FIELDS = `
  id_pengguna,
  nomor_anggota,
  nama,
  email,
  peran,
  alamat,
  no_telepon,
  status,
  foto_profil,
  dibuat_pada
`;

// Cari user berdasarkan email (case-insensitive)
const findUserByEmail = async (email) => {
  const result = await pool.query(
    `SELECT ${USER_SELECT_FIELDS}, kata_sandi
     FROM public.pengguna
     WHERE LOWER(email) = LOWER(TRIM($1))
     LIMIT 1`,
    [email]
  );
  return result.rows[0];
};

// Ambil data user berdasarkan ID
const getUserById = async (id_pengguna) => {
  const result = await pool.query(
    `SELECT ${USER_SELECT_FIELDS}
     FROM public.pengguna
     WHERE id_pengguna = $1`,
    [id_pengguna]
  );
  return result.rows[0];
};

// Generator nomor_anggota aman dari bentrok (AGT-0001 / ADM-0001)
const generateNomorAnggota = async (peran) => {
  const prefix = peran === 'admin' ? 'ADM' : 'AGT';
  const res = await pool.query(
    `SELECT COALESCE(
       MAX(NULLIF(regexp_replace(nomor_anggota, '[^0-9]', '', 'g'), '')::int),
       0
     ) + 1 AS next_num
     FROM public.pengguna
     WHERE peran = $1 AND nomor_anggota LIKE $2`,
    [peran, `${prefix}-%`]
  );
  const nextNum = res.rows[0]?.next_num || 1;
  return `${prefix}-${String(nextNum).padStart(4, '0')}`;
};

// Registrasi anggota baru
const registerAnggota = async ({ nama, email, hashedPassword, alamat, no_telepon }) => {
  const nomorAnggota = await generateNomorAnggota('anggota');

  const result = await pool.query(
    `INSERT INTO public.pengguna (nomor_anggota, nama, email, kata_sandi, peran, alamat, no_telepon, status)
     VALUES ($1, $2, LOWER(TRIM($3)), $4, 'anggota', $5, $6, 'aktif')
     RETURNING ${USER_SELECT_FIELDS}`,
    [nomorAnggota, nama.trim(), email, hashedPassword, alamat || null, no_telepon || null]
  );
  return result.rows[0];
};

// Tambah admin baru
const registerAdmin = async ({ nama, email, hashedPassword, alamat, no_telepon }) => {
  const nomorAdmin = await generateNomorAnggota('admin');

  const result = await pool.query(
    `INSERT INTO public.pengguna (nomor_anggota, nama, email, kata_sandi, peran, alamat, no_telepon, status)
     VALUES ($1, $2, LOWER(TRIM($3)), $4, 'admin', $5, $6, 'aktif')
     RETURNING ${USER_SELECT_FIELDS}`,
    [nomorAdmin, nama.trim(), email, hashedPassword, alamat || null, no_telepon || null]
  );
  return result.rows[0];
};

// Update profil & foto profil user yang sedang login (oleh pemilik akun sendiri)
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

  if (fields.length === 0) return getUserById(id_pengguna);

  values.push(id_pengguna);

  const result = await pool.query(
    `UPDATE public.pengguna
     SET ${fields.join(', ')}
     WHERE id_pengguna = $${idx}
     RETURNING ${USER_SELECT_FIELDS}`,
    values
  );

  return result.rows[0];
};

// Ambil semua admin
const getAllAdmins = async () => {
  const result = await pool.query(
    `SELECT ${USER_SELECT_FIELDS}
     FROM public.pengguna
     WHERE peran = 'admin'
     ORDER BY id_pengguna ASC`
  );
  return result.rows;
};

// ============================================================================
// MANAJEMEN AKUN ADMIN (LIST, DETAIL RIWAYAT, TAMBAH AKUN, & UBAH STATUS)
// ============================================================================

const getAllUsersWithSummary = async () => {
  const result = await pool.query(
    `SELECT
       u.id_pengguna,
       u.nomor_anggota,
       u.nama,
       u.email,
       u.peran,
       u.alamat,
       u.no_telepon,
       u.status,
       u.foto_profil,
       u.dibuat_pada,
       COALESCE(p_agg.buku_dipinjam, 0)::int AS buku_dipinjam,
       COALESCE(p_agg.total_pinjam, 0)::int AS total_pinjam,
       COALESCE(p_agg.jumlah_terlambat, 0)::int AS jumlah_terlambat,
       COALESCE(p_agg.hari_terlambat_maks, 0)::int AS hari_terlambat_maks,
       COALESCE(d_agg.denda_belum_lunas, 0)::numeric AS denda_belum_lunas
     FROM public.pengguna u
     LEFT JOIN (
       SELECT
         id_pengguna,
         COUNT(*) FILTER (
           WHERE LOWER(status) IN ('menunggu', 'disetujui', 'siap_diambil', 'dipinjam')
         ) AS buku_dipinjam,
         COUNT(*) FILTER (
           WHERE LOWER(status) NOT IN ('ditolak', 'dibatalkan', 'kedaluwarsa')
         ) AS total_pinjam,
         COUNT(*) FILTER (
           WHERE LOWER(status) = 'dipinjam' AND tanggal_jatuh_tempo < CURRENT_DATE
         ) AS jumlah_terlambat,
         COALESCE(
           MAX(
             CASE
               WHEN LOWER(status) = 'dipinjam' AND tanggal_jatuh_tempo < CURRENT_DATE
               THEN (CURRENT_DATE - tanggal_jatuh_tempo::date)
               ELSE 0
             END
           ),
           0
         ) AS hari_terlambat_maks
       FROM public.peminjaman
       GROUP BY id_pengguna
     ) p_agg ON p_agg.id_pengguna = u.id_pengguna
     LEFT JOIN (
       SELECT
         pm.id_pengguna,
         SUM(dn.jumlah_denda) AS denda_belum_lunas
       FROM public.denda dn
       JOIN public.pengembalian pg ON pg.id_pengembalian = dn.id_pengembalian
       JOIN public.detail_peminjaman dp ON dp.id_detail_peminjaman = pg.id_detail_peminjaman
       JOIN public.peminjaman pm ON pm.id_peminjaman = dp.id_peminjaman
       WHERE LOWER(dn.status_pembayaran) <> 'lunas'
       GROUP BY pm.id_pengguna
     ) d_agg ON d_agg.id_pengguna = u.id_pengguna
     ORDER BY u.dibuat_pada DESC, u.id_pengguna DESC`
  );
  return result.rows;
};

const getUserDetailWithHistory = async (id_pengguna) => {
  const user = await getUserById(id_pengguna);
  if (!user) return null;

  // 1. Riwayat peminjaman buku (detail_peminjaman -> eksemplar_buku -> buku)
  const riwayatRes = await pool.query(
    `SELECT
       pm.id_peminjaman,
       pm.tanggal_peminjaman,
       pm.tanggal_jatuh_tempo,
       pm.status,
       pm.catatan,
       STRING_AGG(DISTINCT b.judul, ', ') AS judul,
       STRING_AGG(DISTINCT b.penulis, ', ') AS penulis,
       MAX(pg.tanggal_pengembalian) AS tanggal_pengembalian,
       COALESCE(SUM(dn.jumlah_denda), 0)::numeric AS jumlah_denda,
       MAX(dn.status_pembayaran) AS status_pembayaran
     FROM public.peminjaman pm
     LEFT JOIN public.detail_peminjaman dp ON dp.id_peminjaman = pm.id_peminjaman
     LEFT JOIN public.eksemplar_buku eb ON eb.id_eksemplar = dp.id_eksemplar
     LEFT JOIN public.buku b ON b.id_buku = eb.id_buku
     LEFT JOIN public.pengembalian pg ON pg.id_detail_peminjaman = dp.id_detail_peminjaman
     LEFT JOIN public.denda dn ON dn.id_pengembalian = pg.id_pengembalian
     WHERE pm.id_pengguna = $1
     GROUP BY pm.id_peminjaman
     ORDER BY pm.tanggal_peminjaman DESC, pm.id_peminjaman DESC`,
    [id_pengguna]
  );

  // 2. Riwayat peminjaman ruangan (tanpa kolom pr.keperluan)
  const ruangRes = await pool.query(
    `SELECT
       pr.id_peminjaman_ruang,
       pr.id_ruang,
       r.nama_ruang,
       r.lokasi,
       pr.tanggal_peminjaman,
       pr.jam_mulai,
       pr.jam_selesai,
       pr.jumlah_orang,
       pr.status
     FROM public.peminjaman_ruang pr
     LEFT JOIN public.ruang r ON r.id_ruang = pr.id_ruang
     WHERE pr.id_pengguna = $1
     ORDER BY pr.tanggal_peminjaman DESC, pr.jam_mulai DESC`,
    [id_pengguna]
  );

  // 3. Total riwayat denda & denda belum lunas
  const dendaRes = await pool.query(
    `SELECT
       COALESCE(SUM(dn.jumlah_denda), 0)::numeric AS total_semua_denda,
       COALESCE(SUM(dn.jumlah_denda) FILTER (WHERE LOWER(dn.status_pembayaran) <> 'lunas'), 0)::numeric AS total_denda_belum_lunas
     FROM public.denda dn
     JOIN public.pengembalian pg ON pg.id_pengembalian = dn.id_pengembalian
     JOIN public.detail_peminjaman dp ON dp.id_detail_peminjaman = pg.id_detail_peminjaman
     JOIN public.peminjaman pm ON pm.id_peminjaman = dp.id_peminjaman
     WHERE pm.id_pengguna = $1`,
    [id_pengguna]
  );

  return {
    user,
    riwayat_buku: riwayatRes.rows,
    riwayat_ruang: ruangRes.rows,
    total_denda_aktif: Number(dendaRes.rows[0]?.total_semua_denda || 0),
    total_denda_belum_lunas: Number(dendaRes.rows[0]?.total_denda_belum_lunas || 0),
  };
};

const createUserByAdmin = async ({ nama, email, hashedPassword, no_telepon, alamat, peran, status }) => {
  const roleFinal = peran === 'admin' ? 'admin' : 'anggota';
  const nomorAnggota = await generateNomorAnggota(roleFinal);

  const result = await pool.query(
    `INSERT INTO public.pengguna (nomor_anggota, nama, email, kata_sandi, peran, alamat, no_telepon, status)
     VALUES ($1, $2, LOWER(TRIM($3)), $4, $5, $6, $7, $8)
     RETURNING ${USER_SELECT_FIELDS}`,
    [
      nomorAnggota,
      nama.trim(),
      email,
      hashedPassword,
      roleFinal,
      alamat || null,
      no_telepon || null,
      status === 'nonaktif' ? 'nonaktif' : 'aktif',
    ]
  );
  return result.rows[0];
};

// Admin hanya boleh mengubah status akun ('aktif' / 'nonaktif')
const updateUserStatusByAdmin = async (id_pengguna, status) => {
  const statusFinal = String(status || '').trim().toLowerCase();
  if (!['aktif', 'nonaktif'].includes(statusFinal)) {
    throw new Error('Status akun harus aktif atau nonaktif.');
  }
  const result = await pool.query(
    `UPDATE public.pengguna
     SET status = $1
     WHERE id_pengguna = $2
     RETURNING ${USER_SELECT_FIELDS}`,
    [statusFinal, id_pengguna]
  );
  return result.rows[0];
};

module.exports = {
  findUserByEmail,
  getUserById,
  registerAnggota,
  registerAdmin,
  updateUserProfile,
  getAllAdmins,
  getAllUsersWithSummary,
  getUserDetailWithHistory,
  createUserByAdmin,
  updateUserStatusByAdmin,
};