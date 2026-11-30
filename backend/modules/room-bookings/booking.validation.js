const validateBooking = (req, res, next) => {
  const {
    id_ruang,
    nama_pengguna,
    tanggal_peminjaman,
    jam_mulai,
    jam_selesai,
    jumlah_orang,
    catatan
  } = req.body;

  if (
    !Number.isInteger(Number(id_ruang)) ||
    Number(id_ruang) <= 0
  ) {
    return res.status(400).json({
      message: 'ID ruangan harus berupa angka positif.'
    });
  }

  if (req.user?.peran === 'admin') {
    if (
      typeof nama_pengguna !== 'string' ||
      !nama_pengguna.trim()
    ) {
      return res.status(400).json({
        message: 'Nama pengguna wajib diisi untuk booking admin.'
      });
    }

    if (nama_pengguna.trim().length > 150) {
      return res.status(400).json({
        message: 'Nama pengguna maksimal 150 karakter.'
      });
    }
  }

  if (
    typeof tanggal_peminjaman !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(tanggal_peminjaman)
  ) {
    return res.status(400).json({
      message:
        'Tanggal peminjaman harus menggunakan format YYYY-MM-DD.'
    });
  }


  const date =
    new Date(`${tanggal_peminjaman}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== tanggal_peminjaman
  ) {
    return res.status(400).json({
      message: 'Tanggal peminjaman tidak valid.'
    });
  }

  const today =
    new Date().toISOString().slice(0, 10);

  if (tanggal_peminjaman < today) {
    return res.status(400).json({
      message:
        'Tanggal peminjaman tidak boleh kurang dari hari ini.'
    });
  }

  const timeRegex =
    /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

  if (
    typeof jam_mulai !== 'string' ||
    typeof jam_selesai !== 'string' ||
    !timeRegex.test(jam_mulai) ||
    !timeRegex.test(jam_selesai)
  ) {
    return res.status(400).json({
      message:
        'Jam harus menggunakan format HH:MM atau HH:MM:SS.'
    });
  }

  const toSeconds = (time) => {
    const parts = time.split(':').map(Number);

    return (
      parts[0] * 3600 +
      parts[1] * 60 +
      (parts[2] || 0)
    );
  };

  const mulai = toSeconds(jam_mulai);
  const selesai = toSeconds(jam_selesai);

  const JAM_MULAI_MIN = 7 * 3600;
  const JAM_SELESAI_MAX = 19 * 3600;


  if (mulai < JAM_MULAI_MIN) {
    return res.status(400).json({
      message:
        'Peminjaman hanya dapat dilakukan mulai pukul 07:00.'
    });
  }


  if (selesai > JAM_SELESAI_MAX) {
    return res.status(400).json({
      message:
        'Peminjaman hanya dapat dilakukan sampai pukul 19:00.'
    });
  }

  if (selesai <= mulai) {
    return res.status(400).json({
      message:
        'Jam selesai harus lebih besar dari jam mulai.'
    });
  }

  if (
    !Number.isInteger(Number(jumlah_orang)) ||
    Number(jumlah_orang) <= 0
  ) {
    return res.status(400).json({
      message:
        'Jumlah orang harus berupa bilangan bulat lebih dari 0.'
    });
  }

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

const validateBookingStatus = (req, res, next) => {
  const { status } = req.body;

  if (!['disetujui', 'ditolak'].includes(status)) {
    return res.status(400).json({
      message:
        'Status hanya boleh disetujui atau ditolak.'
    });
  }

  next();
};


module.exports = {
  validateBooking,
  validateBookingStatus
};