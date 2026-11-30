
import React, { useState, useEffect, useCallback } from "react";
import "../../css/RoomBooking.css";

import BookingList from "./BookingList";
import BookingForm from "./BookingForm";
import BookingDetail from "./BookingDetail";
import roomBookingApi from "../../services/roomBookingApi";

// Membaca role pengguna dari token login
const getUserRole = () => {
  const savedRole =
    localStorage.getItem("peran") ||
    localStorage.getItem("role");

  if (savedRole) return savedRole;

  try {
    const token = localStorage.getItem("token");
    if (!token) return "";

    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );

    return payload.peran || "";
  } catch {
    return "";
  }
};

// Mengubah data backend menjadi format frontend
const formatBooking = (item) => {
  const id = item.id_peminjaman_ruang;

  const jamMulai = String(item.jam_mulai || "").slice(0, 5);
  const jamSelesai = String(item.jam_selesai || "").slice(0, 5);

  const statusMap = {
    menunggu: "Menunggu",
    disetujui: "Disetujui",
    ditolak: "Ditolak",
    dibatalkan: "Dibatalkan",
  };

  return {
    id,
    kode: `RSV-${String(id).padStart(3, "0")}`,
    nama: item.nama_pemesan || item.nama_anggota || "-",
    ruangan: item.nama_ruang || "-",
    kapasitas: item.jumlah_orang,
    tanggal: String(item.tanggal_peminjaman).slice(0, 10),
    sesi: `${jamMulai} - ${jamSelesai}`,
    status: statusMap[item.status] || item.status,
    keperluan: item.catatan || "-",
  };
};

function RoomBooking() {
  const [bookings, setBookings] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const role = getUserRole();
  const isAdmin = role === "admin";

  // Mengambil data reservasi dari backend
  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await roomBookingApi.get("/room-bookings");

      const data = response.data.data || [];
      setBookings(data.map(formatBooking));
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Gagal mengambil data reservasi. Periksa koneksi backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Statistik reservasi
  const totalBooking = bookings.length;

  const menunggu = bookings.filter(
    (item) => item.status === "Menunggu"
  ).length;

  const disetujui = bookings.filter(
    (item) => item.status === "Disetujui"
  ).length;

  const ditolak = bookings.filter(
    (item) => item.status === "Ditolak"
  ).length;

  // Menambahkan reservasi ke database
  const handleAddBooking = async (formData) => {
    try {
      const dataReservasi = { ...formData };

      // Anggota menggunakan nama dari akun login
      if (!isAdmin) {
        delete dataReservasi.nama_pemesan;
      }

      await roomBookingApi.post(
        "/room-bookings",
        dataReservasi
      );

      setShowForm(false);
      await fetchBookings();

    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Gagal menyimpan reservasi."
      );

      throw err;
    }
  };

  // Memperbarui status reservasi
  const handleUpdateStatus = async (id, status) => {
    try {
      await roomBookingApi.patch(
        `/room-bookings/${id}/status`,
        { status }
      );

      setSelectedBooking(null);
      await fetchBookings();

    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Gagal memperbarui status reservasi."
      );
    }
  };

  return (
    <div className="room-booking-page">
      <div className="room-booking-header">
        <div>
          <h1>Booking Ruangan</h1>
          <p>Kelola reservasi dan peminjaman ruang perpustakaan.</p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setShowForm(true)}
        >
          + Tambah Reservasi
        </button>
      </div>

      <div className="rb-stat-grid">
        <div className="card">
          <span>Total Reservasi</span>
          <h2>{totalBooking}</h2>
        </div>

        <div className="card">
          <span>Menunggu</span>
          <h2>{menunggu}</h2>
        </div>

        <div className="card">
          <span>Disetujui</span>
          <h2>{disetujui}</h2>
        </div>

        <div className="card">
          <span>Ditolak</span>
          <h2>{ditolak}</h2>
        </div>
      </div>

      {error && (
        <div className="rb-time-error">
          {error}
          <button
            type="button"
            className="btn btn-outline"
            onClick={fetchBookings}
          >
            Coba Lagi
          </button>
        </div>
      )}

      <BookingList
        bookings={bookings}
        onDetail={setSelectedBooking}
        loading={loading}
      />

      {showForm && (
        <BookingForm
          onClose={() => setShowForm(false)}
          onSubmit={handleAddBooking}
        />
      )}

      {selectedBooking && (
        <BookingDetail
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onUpdateStatus={handleUpdateStatus}
          isAdmin={isAdmin}
        />
      )}
    </div>
  );
}

export default RoomBooking;
