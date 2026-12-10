const bookingModel = require('./booking.model');


// =========================================================
// GET SEMUA BOOKING
// Admin: semua booking
// Anggota: booking miliknya sendiri
// =========================================================
const getAllBookings = async (req, res, next) => {
  try {
    let bookings;

    if (req.user.peran === 'admin') {
      bookings = await bookingModel.getAllBookings();
    } else {
      if (!req.user.id_pengguna) {
        return res.status(403).json({
          message: 'ID pengguna tidak ditemukan pada token.'
        });
      }

      bookings = await bookingModel.getBookingsByMember(
        req.user.id_pengguna
      );
    }

    return res.status(200).json({
      message: 'Data peminjaman berhasil diambil.',
      data: bookings
    });

  } catch (error) {
    next(error);
  }
};


// =========================================================
// GET DETAIL BOOKING
// =========================================================
const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        message: 'ID peminjaman tidak valid.'
      });
    }

    const booking = await bookingModel.getBookingById(id);

    if (!booking) {
      return res.status(404).json({
        message: 'Data peminjaman tidak ditemukan.'
      });
    }

    // Anggota hanya dapat melihat booking miliknya
    if (
      req.user.peran === 'anggota' &&
      Number(booking.id_pengguna) !== Number(req.user.id_pengguna)
    ) {
      return res.status(403).json({
        message: 'Kamu tidak memiliki akses ke peminjaman ini.'
      });
    }

    return res.status(200).json({
      message: 'Detail peminjaman berhasil diambil.',
      data: booking
    });

  } catch (error) {
    next(error);
  }
};


// =========================================================
// CREATE BOOKING
// =========================================================

const createBooking = async (req, res) => {
  try {
    let anggota;

    if (req.user.peran === 'admin') {
      // Admin mencari anggota berdasarkan email
      const email = req.body.email?.trim();

      anggota = await bookingModel.getActiveMemberByEmail(email);
    } else {
      // Anggota menggunakan identitas dari token login
      if (!req.user.id_pengguna) {
        return res.status(403).json({
          message: 'ID pengguna tidak ditemukan pada token.'
        });
      }

      anggota = await bookingModel.getActiveMemberById(
        req.user.id_pengguna
      );
    }

    // Pastikan anggota ditemukan dan masih aktif
    if (!anggota) {
      return res.status(403).json({
        message: 'Anggota tidak ditemukan atau akun tidak aktif.'
      });
    }

    // Simpan booking menggunakan ID anggota yang valid
    const booking = await bookingModel.createBooking({
      ...req.body,
      id_pengguna: anggota.id_pengguna
    });

    return res.status(201).json({
      message: 'Pengajuan peminjaman berhasil dibuat.',
      data: {
        ...booking,
        nama_pengguna: anggota.nama,
        email_pengguna: anggota.email
      }
    });

  } catch (error) {
    console.error('CREATE BOOKING ERROR:', error);

    return res.status(error.statusCode || 500).json({
      message: error.message || 'Terjadi kesalahan pada server.'
    });
  }
};

// =========================================================
// UPDATE STATUS OLEH ADMIN
// menunggu -> disetujui / ditolak
// =========================================================
const updateBookingStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        message: 'ID peminjaman tidak valid.'
      });
    }

    const booking = await bookingModel.updateBookingStatus(
      id,
      status
    );

    if (!booking) {
      return res.status(409).json({
        message:
          'Peminjaman tidak ditemukan atau sudah diproses sebelumnya.'
      });
    }

    return res.status(200).json({
      message:
        status === 'disetujui'
          ? 'Peminjaman berhasil disetujui.'
          : 'Peminjaman berhasil ditolak.',
      data: booking
    });

  } catch (error) {
    next(error);
  }
};


// =========================================================
// CANCEL BOOKING OLEH ANGGOTA
// menunggu -> dibatalkan
// =========================================================
const cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        message: 'ID peminjaman tidak valid.'
      });
    }

    if (!req.user.id_pengguna) {
      return res.status(403).json({
        message: 'ID pengguna tidak ditemukan pada token.'
      });
    }

    const booking = await bookingModel.cancelBooking(
      id,
      req.user.id_pengguna
    );

    if (!booking) {
      return res.status(409).json({
        message:
          'Peminjaman tidak ditemukan, bukan milik Anda, atau sudah tidak dapat dibatalkan.'
      });
    }

    return res.status(200).json({
      message: 'Pengajuan peminjaman berhasil dibatalkan.',
      data: booking
    });

  } catch (error) {
    next(error);
  }
};


// =========================================================
// COMPLETE BOOKING OLEH ADMIN
// disetujui -> selesai
// =========================================================
const completeBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        message: 'ID peminjaman tidak valid.'
      });
    }

    const booking = await bookingModel.completeBooking(id);

    if (!booking) {
      return res.status(409).json({
        message:
          'Peminjaman tidak ditemukan atau belum disetujui.'
      });
    }

    return res.status(200).json({
      message: 'Peminjaman berhasil diselesaikan.',
      data: booking
    });

  } catch (error) {
    next(error);
  }
};


module.exports = {
  getAllBookings,
  getBookingById,
  createBooking,
  updateBookingStatus,
  cancelBooking,
  completeBooking
};
