
const db = require('../../config/database');

// =========================================================
// GET SEMUA BOOKING (ADMIN)
// =========================================================
const getAllBookings = async () => {
  const result = await db.query(`
    SELECT
      p.id_peminjaman_ruang,
      p.id_ruang,
      r.nama_ruang,
      r.lokasi,
      r.kapasitas,
      r.fasilitas,
      p.id_pengguna,
      u.nama AS nama_pengguna,
      u.email AS email_pengguna,
      u.nomor_anggota,
      TO_CHAR(p.tanggal_peminjaman, 'YYYY-MM-DD')
        AS tanggal_peminjaman,
      p.jam_mulai,
      p.jam_selesai,
      p.jumlah_orang,
      p.status,
      p.catatan
    FROM peminjaman_ruang p
    JOIN ruang r
      ON p.id_ruang = r.id_ruang
    LEFT JOIN pengguna u
      ON p.id_pengguna = u.id_pengguna
    ORDER BY
      p.tanggal_peminjaman ASC,
      p.jam_mulai ASC,
      p.id_peminjaman_ruang DESC
  `);

  return result.rows;
};

// =========================================================
// GET BOOKING MILIK ANGGOTA
// =========================================================
const getBookingsByMember = async (id_pengguna) => {
  const result = await db.query(
    `
    SELECT
      p.id_peminjaman_ruang,
      p.id_ruang,
      r.nama_ruang,
      r.lokasi,
      r.kapasitas,
      r.fasilitas,
      p.id_pengguna,
      u.nama AS nama_pengguna,
      u.email AS email_pengguna,
      u.nomor_anggota,
      TO_CHAR(p.tanggal_peminjaman, 'YYYY-MM-DD')
        AS tanggal_peminjaman,
      p.jam_mulai,
      p.jam_selesai,
      p.jumlah_orang,
      p.status,
      p.catatan
    FROM peminjaman_ruang p
    JOIN ruang r
      ON p.id_ruang = r.id_ruang
    LEFT JOIN pengguna u
      ON p.id_pengguna = u.id_pengguna
    WHERE p.id_pengguna = $1
    ORDER BY
      p.tanggal_peminjaman ASC,
      p.jam_mulai ASC,
      p.id_peminjaman_ruang DESC
    `,
    [id_pengguna]
  );

  return result.rows;
};

// =========================================================
// GET ANGGOTA AKTIF BERDASARKAN EMAIL
// Digunakan oleh ADMIN
// =========================================================
const getActiveMemberByEmail = async (email) => {
  const result = await db.query(
    `
    SELECT
      id_pengguna,
      nama,
      email
    FROM pengguna
    WHERE LOWER(TRIM(email)) = LOWER(TRIM($1))
      AND LOWER(TRIM(peran)) = 'anggota'
      AND LOWER(TRIM(status)) = 'aktif'
    LIMIT 1
    `,
    [email]
  );

  return result.rows[0] || null;
};

// =========================================================
// GET ANGGOTA AKTIF BERDASARKAN ID
// Digunakan oleh ANGGOTA YANG SEDANG LOGIN
// =========================================================
const getActiveMemberById = async (id_pengguna) => {
  const result = await db.query(
    `
    SELECT
      id_pengguna,
      nama,
      email
    FROM pengguna
    WHERE id_pengguna = $1
      AND LOWER(TRIM(peran)) = 'anggota'
      AND LOWER(TRIM(status)) = 'aktif'
    LIMIT 1
    `,
    [id_pengguna]
  );

  return result.rows[0] || null;
};

// =========================================================
// GET DETAIL BOOKING
// =========================================================
const getBookingById = async (id) => {
  const result = await db.query(
    `
    SELECT
      p.id_peminjaman_ruang,
      p.id_ruang,
      r.nama_ruang,
      r.lokasi,
      r.kapasitas,
      r.fasilitas,
      p.id_pengguna,
      u.nama AS nama_pengguna,
      u.email AS email_pengguna,
      u.nomor_anggota,
      TO_CHAR(p.tanggal_peminjaman, 'YYYY-MM-DD')
        AS tanggal_peminjaman,
      p.jam_mulai,
      p.jam_selesai,
      p.jumlah_orang,
      p.status,
      p.catatan
    FROM peminjaman_ruang p
    JOIN ruang r
      ON p.id_ruang = r.id_ruang
    LEFT JOIN pengguna u
      ON p.id_pengguna = u.id_pengguna
    WHERE p.id_peminjaman_ruang = $1
    `,
    [id]
  );

  return result.rows[0] || null;
};

// =========================================================
// CREATE BOOKING
// =========================================================
const createBooking = async (data) => {
  const {
    id_ruang,
    id_pengguna,
    tanggal_peminjaman,
    jam_mulai,
    jam_selesai,
    jumlah_orang,
    catatan
  } = data;

  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // -----------------------------------------------------
    // 1. VALIDASI TANGGAL DAN JAM BERDASARKAN WIB
    // -----------------------------------------------------
    const scheduleResult = await client.query(
      `
      SELECT
        $1::DATE < (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE
          AS tanggal_terlewat,

        $1::DATE = (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE
          AND $2::TIME <=
            (NOW() AT TIME ZONE 'Asia/Jakarta')::TIME
          AS jam_terlewat
      `,
      [tanggal_peminjaman, jam_mulai]
    );

    const schedule = scheduleResult.rows[0];

    if (schedule.tanggal_terlewat) {
      const error = new Error(
        'Tanggal peminjaman tidak boleh kurang dari hari ini.'
      );
      error.statusCode = 400;
      throw error;
    }

    if (schedule.jam_terlewat) {
      const error = new Error(
        'Jam mulai yang dipilih sudah terlewat. Silakan pilih jam lain.'
      );
      error.statusCode = 400;
      throw error;
    }

    // -----------------------------------------------------
    // 2. PASTIKAN RUANGAN AKTIF
    // -----------------------------------------------------
    const roomResult = await client.query(
      `
      SELECT
        id_ruang,
        nama_ruang,
        kapasitas,
        status
      FROM ruang
      WHERE id_ruang = $1
        AND LOWER(TRIM(status)) = 'aktif'
      FOR UPDATE
      `,
      [id_ruang]
    );

    const room = roomResult.rows[0];

    if (!room) {
      const error = new Error(
        'Ruangan tidak ditemukan atau sedang tidak aktif.'
      );
      error.statusCode = 404;
      throw error;
    }

    // -----------------------------------------------------
    // 3. VALIDASI KAPASITAS RUANGAN
    // -----------------------------------------------------
    if (Number(jumlah_orang) > Number(room.kapasitas)) {
      const error = new Error(
        `Jumlah orang melebihi kapasitas ruangan (${room.kapasitas} orang).`
      );
      error.statusCode = 400;
      throw error;
    }

    // -----------------------------------------------------
    // 4. PASTIKAN PENGGUNA MASIH AKTIF
    // -----------------------------------------------------
    const userResult = await client.query(
      `
      SELECT
        id_pengguna,
        nama,
        email
      FROM pengguna
      WHERE id_pengguna = $1
        AND LOWER(TRIM(peran)) = 'anggota'
        AND LOWER(TRIM(status)) = 'aktif'
      FOR UPDATE
      `,
      [id_pengguna]
    );

    const user = userResult.rows[0];

    if (!user) {
      const error = new Error(
        'Akun tidak ditemukan atau tidak aktif.'
      );
      error.statusCode = 403;
      throw error;
    }

    // -----------------------------------------------------
    // 5. CEK BENTROK JADWAL
    // Menunggu dan disetujui dianggap memakai slot ruangan
    // -----------------------------------------------------
    const conflictResult = await client.query(
      `
      SELECT id_peminjaman_ruang
      FROM peminjaman_ruang
      WHERE id_ruang = $1
        AND tanggal_peminjaman = $2::DATE
        AND status IN ('menunggu', 'disetujui')
        AND jam_mulai < $4::TIME
        AND jam_selesai > $3::TIME
      LIMIT 1
      `,
      [
        id_ruang,
        tanggal_peminjaman,
        jam_mulai,
        jam_selesai
      ]
    );

    if (conflictResult.rows.length > 0) {
      const error = new Error(
        'Jadwal ruangan sudah terisi atau sedang menunggu persetujuan. Silakan pilih jam lain.'
      );
      error.statusCode = 409;
      throw error;
    }

    // -----------------------------------------------------
    // 6. SIMPAN BOOKING
    // Nama pengguna diambil langsung dari tabel pengguna
    // -----------------------------------------------------
    const insertResult = await client.query(
      `
      INSERT INTO peminjaman_ruang (
        id_ruang,
        id_pengguna,
        nama_pengguna,
        tanggal_peminjaman,
        jam_mulai,
        jam_selesai,
        jumlah_orang,
        status,
        catatan
      )
      VALUES (
        $1, $2, $3, $4::DATE, $5, $6, $7, 'menunggu', $8
      )
      RETURNING
        id_peminjaman_ruang,
        id_ruang,
        id_pengguna,
        nama_pengguna,
        TO_CHAR(tanggal_peminjaman, 'YYYY-MM-DD')
          AS tanggal_peminjaman,
        jam_mulai,
        jam_selesai,
        jumlah_orang,
        status,
        catatan
      `,
      [
        id_ruang,
        id_pengguna,
        user.nama,
        tanggal_peminjaman,
        jam_mulai,
        jam_selesai,
        jumlah_orang,
        catatan?.trim() || null
      ]
    );

    await client.query('COMMIT');

    return insertResult.rows[0];

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// =========================================================
// UPDATE STATUS OLEH ADMIN
// menunggu -> disetujui / ditolak
// =========================================================
const updateBookingStatus = async (id, status) => {
  const result = await db.query(
    `
    UPDATE peminjaman_ruang
    SET status = $2
    WHERE id_peminjaman_ruang = $1
      AND status = 'menunggu'
    RETURNING
      id_peminjaman_ruang,
      id_ruang,
      id_pengguna,
      TO_CHAR(tanggal_peminjaman, 'YYYY-MM-DD')
        AS tanggal_peminjaman,
      jam_mulai,
      jam_selesai,
      jumlah_orang,
      status,
      catatan
    `,
    [id, status]
  );

  return result.rows[0] || null;
};

// =========================================================
// CANCEL BOOKING OLEH ANGGOTA
// =========================================================
const cancelBooking = async (id, id_pengguna) => {
  const result = await db.query(
    `
    UPDATE peminjaman_ruang
    SET status = 'dibatalkan'
    WHERE id_peminjaman_ruang = $1
      AND id_pengguna = $2
      AND status = 'menunggu'
    RETURNING
      id_peminjaman_ruang,
      id_ruang,
      id_pengguna,
      TO_CHAR(tanggal_peminjaman, 'YYYY-MM-DD')
        AS tanggal_peminjaman,
      jam_mulai,
      jam_selesai,
      jumlah_orang,
      status,
      catatan
    `,
    [id, id_pengguna]
  );

  return result.rows[0] || null;
};

// =========================================================
// COMPLETE BOOKING OLEH ADMIN
// disetujui -> selesai
// =========================================================
const completeBooking = async (id) => {
  const result = await db.query(
    `
    UPDATE peminjaman_ruang
    SET status = 'selesai'
    WHERE id_peminjaman_ruang = $1
      AND status = 'disetujui'
    RETURNING
      id_peminjaman_ruang,
      id_ruang,
      id_pengguna,
      TO_CHAR(tanggal_peminjaman, 'YYYY-MM-DD')
        AS tanggal_peminjaman,
      jam_mulai,
      jam_selesai,
      jumlah_orang,
      status,
      catatan
    `,
    [id]
  );

  return result.rows[0] || null;
};

// =========================================================
// EXPORT MODEL
// =========================================================
module.exports = {
  getAllBookings,
  getBookingsByMember,
  getActiveMemberByEmail,
  getActiveMemberById,
  getBookingById,
  createBooking,
  updateBookingStatus,
  cancelBooking,
  completeBooking
};
