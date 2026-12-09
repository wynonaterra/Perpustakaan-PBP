const validateBooking = (req, res, next) => {
  const {
    email,
    id_ruang,
    tanggal_peminjaman,
    jam_mulai,
    jam_selesai,
    jumlah_orang,
    catatan
  } = req.body;

  // =========================================================
  // VALIDASI ID RUANGAN
  // =========================================================
  if (
    typeof email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return res.status(400).json({
      message: 'Email anggota wajib diisi dengan format yang valid.'
    });
  }

  if (
    !Number.isInteger(Number(id_ruang)) ||
    Number(id_ruang) <= 0
  ) {
    return res.status(400).json({
      message: 'ID ruangan harus berupa angka positif.'
    });
  }

  // =========================================================
  // VALIDASI TANGGAL
  // Format YYYY-MM-DD dan harus merupakan tanggal valid
  // =========================================================
  if (
    typeof tanggal_peminjaman !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(tanggal_peminjaman)
  ) {
    return res.status(400).json({
      message: 'Tanggal peminjaman harus menggunakan format YYYY-MM-DD.'
    });
  }

  const [tahun, bulan, hari] = tanggal_peminjaman
    .split('-')
    .map(Number);

  const date = new Date(Date.UTC(tahun, bulan - 1, hari));

  if (
    date.getUTCFullYear() !== tahun ||
    date.getUTCMonth() !== bulan - 1 ||
    date.getUTCDate() !== hari
  ) {
    return res.status(400).json({
      message: 'Tanggal peminjaman tidak valid.'
    });
  }

  // =========================================================
  // VALIDASI FORMAT JAM
  // =========================================================
  const timeRegex = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

  if (
    typeof jam_mulai !== 'string' ||
    typeof jam_selesai !== 'string' ||
    !timeRegex.test(jam_mulai) ||
    !timeRegex.test(jam_selesai)
  ) {
    return res.status(400).json({
      message: 'Jam harus menggunakan format HH:MM atau HH:MM:SS.'
    });
  }

  const toSeconds = (time) => {
    const [hours, minutes, seconds = 0] = time
      .split(':')
      .map(Number);

    return hours * 3600 + minutes * 60 + seconds;
  };

  const mulai = toSeconds(jam_mulai);
  const selesai = toSeconds(jam_selesai);

  // =========================================================
  // VALIDASI JAM OPERASIONAL: 07:00 - 19:00
  // =========================================================
  const JAM_BUKA = 7 * 3600;
  const JAM_TUTUP = 19 * 3600;

  if (mulai < JAM_BUKA) {
    return res.status(400).json({
      message: 'Peminjaman hanya dapat dimulai pukul 07:00.'
    });
  }

  if (selesai > JAM_TUTUP) {
    return res.status(400).json({
      message: 'Peminjaman hanya dapat dilakukan sampai pukul 19:00.'
    });
  }

  if (selesai <= mulai) {
    return res.status(400).json({
      message: 'Jam selesai harus lebih besar dari jam mulai.'
    });
  }

  // =========================================================
  // VALIDASI JUMLAH ORANG
  // =========================================================
  if (
    !Number.isInteger(Number(jumlah_orang)) ||
    Number(jumlah_orang) <= 0
  ) {
    return res.status(400).json({
      message: 'Jumlah orang harus berupa bilangan bulat lebih dari 0.'
    });
  }

  // =========================================================
  // VALIDASI CATATAN
  // =========================================================
  if (
    catatan !== undefined &&
    catatan !== null &&
    typeof catatan !== 'string'
  ) {
    return res.status(400).json({
      message: 'Catatan harus berupa teks.'
    });
  }

  if (typeof catatan === 'string' && catatan.length > 500) {
    return res.status(400).json({
      message: 'Catatan maksimal 500 karakter.'
    });
  }

  next();
};


// =========================================================
// VALIDASI STATUS BOOKING OLEH ADMIN
// =========================================================
const validateBookingStatus = (req, res, next) => {
  const { status } = req.body;

  if (!['disetujui', 'ditolak'].includes(status)) {
    return res.status(400).json({
      message: 'Status hanya boleh disetujui atau ditolak.'
    });
  }

  next();
};


module.exports = {
  validateBooking,
  validateBookingStatus
};
