const validateBooking = (req, res, next) => {
  const {
    id_ruang,
    nama_pemesan,
    tanggal_peminjaman,
    jam_mulai,
    jam_selesai,
    jumlah_orang,
    catatan
  } = req.body;

  // Validasi ID ruangan
  if (
    !Number.isInteger(Number(id_ruang)) ||
    Number(id_ruang) <= 0
  ) {
    return res.status(400).json({
      message: 'ID ruangan harus berupa angka positif.'
    });
  }

  // Validasi nama pemesan khusus admin
  if (req.user?.peran === 'admin') {
    if (
      typeof nama_pemesan !== 'string' ||
      !nama_pemesan.trim()
    ) {
      return res.status(400).json({
        message: 'Nama pemesan wajib diisi.'
      });
    }

    if (nama_pemesan.trim().length > 150) {
      return res.status(400).json({
        message: 'Nama pemesan maksimal 150 karakter.'
      });
    }
  }

  // Validasi tanggal
  if (
    typeof tanggal_peminjaman !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(tanggal_peminjaman)
  ) {
    return res.status(400).json({
      message: 'Tanggal peminjaman harus menggunakan format YYYY-MM-DD.'
    });
  }

  const date = new Date(`${tanggal_peminjaman}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== tanggal_peminjaman
  ) {
    return res.status(400).json({
      message: 'Tanggal peminjaman tidak valid.'
    });
  }

  // Validasi format jam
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

  // Membandingkan jam dalam format detik
  const toSeconds = (time) => {
    const parts = time.split(':').map(Number);
    return parts[0] * 3600 + parts[1] * 60 + (parts[2] || 0);
  };

  if (toSeconds(jam_selesai) <= toSeconds(jam_mulai)) {
    return res.status(400).json({
      message: 'Jam selesai harus lebih besar dari jam mulai.'
    });
  }

  // Validasi jumlah orang
  if (
    !Number.isInteger(Number(jumlah_orang)) ||
    Number(jumlah_orang) <= 0
  ) {
    return res.status(400).json({
      message: 'Jumlah orang harus berupa bilangan bulat lebih dari 0.'
    });
  }

  // Validasi catatan
  if (
    catatan !== undefined &&
    catatan !== null &&
    typeof catatan !== 'string'
  ) {
    return res.status(400).json({
      message: 'Catatan harus berupa teks.'
    });
  }

  next();
};

// Validasi status untuk persetujuan admin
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
