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
      u.nomor_anggota,
      p.tanggal_peminjaman,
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
      u.nomor_anggota,
      p.tanggal_peminjaman,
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
      u.nomor_anggota,
      p.tanggal_peminjaman,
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


 
// CREATE BOOKING
 
const createBooking = async (data) => {
  const {
    id_ruang,
    id_pengguna,
    nama_pengguna,
    tanggal_peminjaman,
    jam_mulai,
    jam_selesai,
    jumlah_orang,
    catatan
  } = data;

  const today = new Date().toISOString().slice(0, 10);

  if (tanggal_peminjaman < today) {
    const error = new Error(
      'Tanggal peminjaman tidak boleh kurang dari hari ini.'
    );

    error.statusCode = 400;
    throw error;
  }

  const client = await db.connect();

  try {
    await client.query('BEGIN');

    // =======================================================
    // 1. Pastikan ruangan aktif
    // =======================================================
    const roomResult = await client.query(
      `
      SELECT *
      FROM ruang
      WHERE id_ruang = $1
        AND status = 'aktif'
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

    // =======================================================
    // 2. Cek kapasitas ruangan
    // =======================================================
    if (Number(jumlah_orang) > Number(room.kapasitas)) {
      const error = new Error(
        'Jumlah orang melebihi kapasitas ruangan.'
      );

      error.statusCode = 400;
      throw error;
    }

    // =======================================================
    // 3. Pastikan pengguna aktif
    // =======================================================
    const userResult = await client.query(
      `
      SELECT
        id_pengguna,
        nama,
        nomor_anggota,
        peran,
        status
      FROM pengguna
      WHERE id_pengguna = $1
        AND status = 'aktif'
      `,
      [id_pengguna]
    );

    const user = userResult.rows[0];

    if (!user) {
      const error = new Error(
        'Pengguna tidak ditemukan atau tidak aktif.'
      );

      error.statusCode = 403;
      throw error;
    }

    // =======================================================
    // 4. Tentukan nama pengguna
    // =======================================================
    const namaPenggunaFinal =
      nama_pengguna?.trim() || user.nama;

    // =======================================================
    // 5. Cek bentrok jadwal
    // =======================================================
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
        'Ruangan sudah memiliki pengajuan pada jam tersebut.'
      );

      error.statusCode = 409;
      throw error;
    }

    // =======================================================
    // 6. Simpan booking
    // =======================================================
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
        $1,
        $2,
        $3,
        $4,
        $5,
        $6,
        $7,
        'menunggu',
        $8
      )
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


 
// EXPORT
 
module.exports = {
  getAllBookings,
  getBookingsByMember,
  getBookingById,
  createBooking,
  updateBookingStatus,
  cancelBooking,
  completeBooking
};