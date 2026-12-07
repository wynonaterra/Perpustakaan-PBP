const bookingModel = require('./booking.model');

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

const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (
      !Number.isInteger(Number(id)) ||
      Number(id) <= 0
    ) {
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

    if (
      req.user.peran === 'anggota' &&
      Number(booking.id_pengguna) !==
        Number(req.user.id_pengguna)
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


const createBooking = async (req, res, next) => {
  try {
    if (!['admin', 'anggota'].includes(req.user.peran)) {
      return res.status(403).json({
        message: 'Kamu tidak memiliki izin membuat reservasi.'
      });
    }

    const { nama_pengguna, email_pengguna } = req.body;
    console.log("DATA BOOKING DARI FRONTEND:", req.body);
    console.log("EMAIL YANG DITERIMA:", email_pengguna);

    if (!nama_pengguna?.trim()) {
      return res.status(400).json({
        message: 'Nama pemesan wajib diisi.'
      });
    }

    let idPengguna;

    if (req.user.peran === 'admin') {
      if (!email_pengguna?.trim()) {
        return res.status(400).json({
          message: 'Email pengguna wajib diisi.'
        });
      }

      // Cari akun anggota berdasarkan email
      const targetUser =
        await bookingModel.getActiveUserByEmail(
          email_pengguna.trim()
        );

      if (!targetUser) {
        return res.status(404).json({
          message: 'Email tidak ditemukan atau akun tidak aktif.'
        });
      }

      if (targetUser.peran !== 'anggota') {
        return res.status(400).json({
          message: 'Email tersebut bukan akun anggota.'
        });
      }

      idPengguna = targetUser.id_pengguna;

    } else {
      // Anggota menggunakan identitas dari token login
      if (!req.user.id_pengguna) {
        return res.status(403).json({
          message: 'ID pengguna tidak ditemukan pada token.'
        });
      }

      idPengguna = req.user.id_pengguna;
    }

    const bookingData = {
      ...req.body,
      id_pengguna: idPengguna,
      nama_pengguna: nama_pengguna.trim(),
      peran: req.user.peran
    };

    const booking = await bookingModel.createBooking(bookingData);

    return res.status(201).json({
      message: 'Reservasi berhasil dibuat.',
      data: booking
    });

  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message
      });
    }

    next(error);
  }
};

 
// UPDATE STATUS OLEH ADMIN
 
const updateBookingStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (
      !Number.isInteger(Number(id)) ||
      Number(id) <= 0
    ) {
      return res.status(400).json({
        message: 'ID peminjaman tidak valid.'
      });
    }

    const existingBooking =
      await bookingModel.getBookingById(id);

    if (!existingBooking) {
      return res.status(404).json({
        message: 'Data peminjaman tidak ditemukan.'
      });
    }

    if (existingBooking.status !== 'menunggu') {
      return res.status(409).json({
        message: 'Peminjaman ini sudah diproses sebelumnya.'
      });
    }

    const booking =
      await bookingModel.updateBookingStatus(
        id,
        status
      );

    if (!booking) {
      return res.status(409).json({
        message: 'Status peminjaman gagal diperbarui.'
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


 
// CANCEL BOOKING
 
const cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (
      !Number.isInteger(Number(id)) ||
      Number(id) <= 0
    ) {
      return res.status(400).json({
        message: 'ID peminjaman tidak valid.'
      });
    }

    if (!req.user.id_pengguna) {
      return res.status(403).json({
        message: 'ID pengguna tidak ditemukan pada token.'
      });
    }

    const booking =
      await bookingModel.cancelBooking(
        id,
        req.user.id_pengguna
      );

    if (!booking) {
      return res.status(404).json({
        message:
          'Peminjaman tidak ditemukan atau tidak dapat dibatalkan.'
      });
    }

    return res.status(200).json({
      message:
        'Pengajuan peminjaman berhasil dibatalkan.',
      data: booking
    });

  } catch (error) {
    next(error);
  }
};


 
// MENYELESAIKAN BOOKING OLEH ADMIN
 
const completeBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (
      !Number.isInteger(Number(id)) ||
      Number(id) <= 0
    ) {
      return res.status(400).json({
        message: 'ID peminjaman tidak valid.'
      });
    }

    const existingBooking =
      await bookingModel.getBookingById(id);

    if (!existingBooking) {
      return res.status(404).json({
        message: 'Data peminjaman tidak ditemukan.'
      });
    }

    if (existingBooking.status !== 'disetujui') {
      return res.status(409).json({
        message:
          'Peminjaman hanya dapat diselesaikan jika sudah disetujui.'
      });
    }

    const booking =
      await bookingModel.completeBooking(id);

    if (!booking) {
      return res.status(409).json({
        message: 'Peminjaman gagal diselesaikan.'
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

// DELETE BOOKING OLEH ADMIN
const deleteBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.user.peran !== 'admin') {
      return res.status(403).json({
        message: 'Hanya admin yang dapat menghapus riwayat booking.'
      });
    }

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        message: 'ID peminjaman tidak valid.'
      });
    }

    const booking = await bookingModel.deleteBooking(id);

    if (!booking) {
      return res.status(404).json({
        message: 'Data booking tidak ditemukan.'
      });
    }

    return res.status(200).json({
      message: 'Riwayat booking berhasil dihapus.',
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
  completeBooking,
  deleteBooking
};