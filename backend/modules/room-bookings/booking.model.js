
const db = require('../../config/database');

// GET SEMUA BOOKING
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
      p.nama_pengguna,
      u.nama AS nama_akun,
      u.email AS email_pengguna,
      u.nomor_anggota,
      p.tanggal_peminjaman,
      p.jam_mulai,
      p.jam_selesai,
      p.jumlah_orang,
      p.status,
      p.catatan
    FROM peminjaman_ruang p
    JOIN ruang r ON p.id_ruang = r.id_ruang
    LEFT JOIN pengguna u ON p.id_pengguna = u.id_pengguna
    ORDER BY
      p.tanggal_peminjaman ASC,
      p.jam_mulai ASC,
      p.id_peminjaman_ruang DESC
  `);

  return result.rows;
};

// GET BOOKING MILIK ANGGOTA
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
      p.nama_pengguna,
      u.nama AS nama_akun,
      u.email AS email_pengguna,
      u.nomor_anggota,
      p.tanggal_peminjaman,
      p.jam_mulai,
      p.jam_selesai,
      p.jumlah_orang,
      p.status,
      p.catatan
    FROM peminjaman_ruang p
    JOIN ruang r ON p.id_ruang = r.id_ruang
    LEFT JOIN pengguna u ON p.id_pengguna = u.id_pengguna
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

// GET DETAIL BOOKING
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
      p.nama_pengguna,
      u.nama AS nama_akun,
      u.email AS email_pengguna,
      u.nomor_anggota,
      p.tanggal_peminjaman,
      p.jam_mulai,
      p.jam_selesai,
      p.jumlah_orang,
      p.status,
      p.catatan
    FROM peminjaman_ruang p
    JOIN ruang r ON p.id_ruang = r.id_ruang
    LEFT JOIN pengguna u ON p.id_pengguna = u.id_pengguna
    WHERE p.id_peminjaman_ruang = $1
    `,
    [id]
  );

  return result.rows[0] || null;
};

// CREATE BOOKING
const createBooking = async (data) => {
  const {
    id_ruang,
    id_pengguna,
    peran,
    nama_pengguna,
    tanggal_peminjaman,
    jam_mulai,
    jam_selesai,
    jumlah_orang,
    catatan
  } = data;

  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // 1. Validasi tanggal dan jam berdasarkan waktu WIB
    const scheduleValidation = await client.query(
      `
      SELECT
        $1::date < (NOW() AT TIME ZONE 'Asia/Jakarta')::date
          AS tanggal_terlewat,

        $1::date = (NOW() AT TIME ZONE 'Asia/Jakarta')::date
        AND $2::time <= (NOW() AT TIME ZONE 'Asia/Jakarta')::time
          AS jam_terlewat
      `,
      [tanggal_peminjaman, jam_mulai]
    );

    const jadwal = scheduleValidation.rows[0];

    if (jadwal.tanggal_terlewat) {
      const error = new Error(
        'Tanggal peminjaman tidak boleh kurang dari hari ini.'
      );
      error.statusCode = 400;
      throw error;
    }

    if (jadwal.jam_terlewat) {
      const error = new Error(
        'Jam yang Anda pilih sudah terlewat. Silakan pilih jam lain yang masih tersedia.'
      );
      error.statusCode = 400;
      throw error;
    }

    // 2. Pastikan ruangan aktif
    const roomResult = await client.query(
      `
      SELECT *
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
        'Ruangan tidak ditemukan atau tidak aktif.'
      );
      error.statusCode = 404;
      throw error;
    }

    // 3. Cek kapasitas
    if (Number(jumlah_orang) > Number(room.kapasitas)) {
      const error = new Error(
        'Jumlah orang melebihi kapasitas ruangan.'
      );
      error.statusCode = 400;
      throw error;
    }

    // 4. Ambil identitas dan status akun dari database
    const userResult = await client.query(
      `
      SELECT
        id_pengguna,
        nama,
        email,
        nomor_anggota,
        peran,
        status
      FROM pengguna
      WHERE id_pengguna = $1
        AND LOWER(TRIM(status)) = 'aktif'
      `,
      [id_pengguna]
    );

    const user = userResult.rows[0];

    if (!user) {
      const error = new Error(
        'Akun Anda tidak aktif atau tidak ditemukan. Silakan hubungi administrator.'
      );
      error.statusCode = 403;
      throw error;
    }

    // 5. Validasi nama/email pemesan
    const namaInput = String(nama_pengguna || '').trim();

    if (!namaInput) {
      const error = new Error(
        'Nama pemesan wajib diisi.'
      );
      error.statusCode = 400;
      throw error;
    }

    let namaPenggunaFinal;

    if (user.peran === 'anggota') {
      // Email harus cocok dengan email akun yang sedang login
      if (
        namaInput.toLowerCase() !==
        String(user.email).trim().toLowerCase()
      ) {
        const error = new Error(
          'Email yang dimasukkan tidak sesuai dengan email akun Anda.'
        );
        error.statusCode = 403;
        throw error;
      }

      // Simpan email resmi dari database
      namaPenggunaFinal = user.email;
    } else {
      // Admin tetap dapat mengisi nama pemesan
      namaPenggunaFinal = namaInput;
    }

    // 6. Cek bentrok jadwal
    const conflictResult = await client.query(
      `
      SELECT id_peminjaman_ruang
      FROM peminjaman_ruang
      WHERE id_ruang = $1
        AND tanggal_peminjaman = $2
        AND status IN ('menunggu', 'disetujui')
        AND jam_mulai < $4
        AND jam_selesai > $3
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
        'Jadwal tersebut sudah diajukan oleh pengguna lain. Silakan pilih jadwal lain.'
      );
      error.statusCode = 409;
      throw error;
    }

    // 7. Simpan booking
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
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'menunggu', $8)
      RETURNING *
      `,
      [
        id_ruang,
        id_pengguna,
        namaPenggunaFinal,
        tanggal_peminjaman,
        jam_mulai,
        jam_selesai,
        jumlah_orang,
        catatan || null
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

// UPDATE STATUS OLEH ADMIN
const updateBookingStatus = async (id, status) => {
  const result = await db.query(
    `
    UPDATE peminjaman_ruang
    SET status = $2
    WHERE id_peminjaman_ruang = $1
      AND status = 'menunggu'
    RETURNING *
    `,
    [id, status]
  );

  return result.rows[0] || null;
};

// CANCEL BOOKING OLEH ANGGOTA
const cancelBooking = async (id, id_pengguna) => {
  const result = await db.query(
    `
    UPDATE peminjaman_ruang
    SET status = 'dibatalkan'
    WHERE id_peminjaman_ruang = $1
      AND id_pengguna = $2
      AND status = 'menunggu'
    RETURNING *
    `,
    [id, id_pengguna]
  );

  return result.rows[0] || null;
};

// COMPLETE BOOKING OLEH ADMIN
const completeBooking = async (id) => {
  const result = await db.query(
    `
    UPDATE peminjaman_ruang
    SET status = 'selesai'
    WHERE id_peminjaman_ruang = $1
      AND status = 'disetujui'
    RETURNING *
    `,
    [id]
  );

  return result.rows[0] || null;
};

// DELETE BOOKING OLEH ADMIN
const deleteBooking = async (id) => {
  const result = await db.query(
    `
    DELETE FROM peminjaman_ruang
    WHERE id_peminjaman_ruang = $1
    RETURNING *
    `,
    [id]
  );

  return result.rows[0] || null;
};

module.exports = {
  getAllBookings,
  getBookingsByMember,
  getBookingById,
  createBooking,
  updateBookingStatus,
  cancelBooking,
  completeBooking,
  deleteBooking
};
