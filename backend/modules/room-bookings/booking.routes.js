const express = require('express');
const router = express.Router();


const bookingController = require('./booking.controller');

const {
  validateBooking,
  validateBookingStatus
} = require('./booking.validation');

const authorizeRoles = require('../../middleware/roleMiddleware');


// =========================================================
// GET BOOKING
// Admin: semua booking
// Anggota: booking miliknya
// =========================================================
router.get(
  '/',
  authorizeRoles('admin', 'anggota'),
  bookingController.getAllBookings
);


// =========================================================
// GET DETAIL BOOKING
// =========================================================
router.get(
  '/:id',
  authorizeRoles('admin', 'anggota'),
  bookingController.getBookingById
);


// =========================================================
// CREATE BOOKING
// Hanya anggota
// =========================================================
router.post(
  '/',
  authorizeRoles('admin', 'anggota'),
  validateBooking,
  bookingController.createBooking
);

// =========================================================
// ADMIN MENYETUJUI / MENOLAK
// =========================================================
router.patch(
  '/:id/status',
  authorizeRoles('admin'),
  validateBookingStatus,
  bookingController.updateBookingStatus
);


// =========================================================
// ANGGOTA MEMBATALKAN BOOKING
// =========================================================
router.patch(
  '/:id/cancel',
  authorizeRoles('anggota'),
  bookingController.cancelBooking
);


// =========================================================
// ADMIN MENYELESAIKAN BOOKING
// =========================================================
router.patch(
  '/:id/complete',
  authorizeRoles('admin'),
  bookingController.completeBooking
);


module.exports = router;
