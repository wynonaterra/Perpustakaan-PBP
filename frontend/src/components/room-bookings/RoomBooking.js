import React, {
  useState,
  useEffect,
  useCallback,
} from "react";

import "../../css/RoomBooking.css";

import BookingList from "./BookingList";
import BookingForm from "./BookingForm";
import BookingDetail from "./BookingDetail";
import roomBookingApi from "../../services/roomBookingApi";

// MEMBACA ROLE USER
const getUserRole = () => {
  const savedRole =
    localStorage.getItem("peran") ||
    localStorage.getItem("role");

  if (savedRole) {
    return savedRole;
  }

  try {
    const token = localStorage.getItem("token");

    if (!token) {
      return "";
    }

    const payload = JSON.parse(
      atob(
        token
          .split(".")[1]
          .replace(/-/g, "+")
          .replace(/_/g, "/")
      )
    );

    return payload.peran || "";
  } catch {
    return "";
  }
};


 
// FORMAT DATA BACKEND → FRONTEND
 
const formatBooking = (item) => {
  const id = item.id_peminjaman_ruang;

  const jamMulai = String(
    item.jam_mulai || ""
  ).slice(0, 5);

  const jamSelesai = String(
    item.jam_selesai || ""
  ).slice(0, 5);

  const statusMap = {
    menunggu: "Menunggu",
    disetujui: "Disetujui",
    ditolak: "Ditolak",
    dibatalkan: "Dibatalkan",
    selesai: "Selesai",
  };

  return {
    id,

    kode: `RSV-${String(id).padStart(3, "0")}`,

    // SEKARANG MENGGUNAKAN nama_pengguna
    nama: item.nama_pengguna || "-",

    ruangan:
      item.nama_ruang || "-",

    jumlah_orang:
      item.jumlah_orang || 0,

    tanggal: String(
      item.tanggal_peminjaman
    ).slice(0, 10),

    sesi: `${jamMulai} - ${jamSelesai}`,

    status:
      statusMap[item.status] ||
      item.status,

    keperluan:
      item.catatan || "-",
  };
};


function RoomBooking() {
  const [bookings, setBookings] =
    useState([]);

  const [showForm, setShowForm] =
    useState(false);

  const [selectedBooking, setSelectedBooking] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const role = getUserRole();

  const isAdmin = role === "admin";


   
  // GET BOOKING
   
  const fetchBookings = useCallback(
    async () => {
      try {
        setLoading(true);
        setError("");

        const response =
          await roomBookingApi.get(
            "/room-bookings"
          );

        const data =
          response.data.data || [];

        setBookings(
          data.map(formatBooking)
        );

      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Gagal mengambil data reservasi. Periksa koneksi backend."
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );


  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);


   
  // STATISTIK
   
  const totalBooking =
    bookings.length;

  const menunggu =
    bookings.filter(
      (item) =>
        item.status === "Menunggu"
    ).length;

  const disetujui =
    bookings.filter(
      (item) =>
        item.status === "Disetujui"
    ).length;

  const ditolak =
    bookings.filter(
      (item) =>
        item.status === "Ditolak"
    ).length;


   
  // TAMBAH BOOKING
   
  const handleAddBooking = async (
    formData
  ) => {
    try {
      await roomBookingApi.post(
        "/room-bookings",
        formData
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


   
  // UPDATE STATUS ADMIN
   
  const handleUpdateStatus = async (
    id,
    status
  ) => {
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


   
  // CANCEL BOOKING ANGGOTA
   
  const handleCancelBooking = async (
    id
  ) => {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin membatalkan reservasi ini?"
    );

    if (!confirmed) {
      return;
    }

    try {
      await roomBookingApi.patch(
        `/room-bookings/${id}/cancel`
      );

      setSelectedBooking(null);

      await fetchBookings();

    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Gagal membatalkan reservasi."
      );
    }
  };


  return (
    <div className="room-booking-page">

      {/* =====================================================
          HEADER
      ===================================================== */}
      <div className="room-booking-header">

        <div>
          <h1>Booking Ruangan</h1>

          <p>
            Kelola reservasi dan peminjaman
            ruang perpustakaan.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() =>
            setShowForm(true)
          }
        >
          + Tambah Reservasi
        </button>

      </div>


      {/* =====================================================
          STATISTIK
      ===================================================== */}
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


      {/* =====================================================
          ERROR
      ===================================================== */}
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


      {/* =====================================================
          LIST
      ===================================================== */}
      <BookingList
        bookings={bookings}
        onDetail={setSelectedBooking}
        loading={loading}
      />


      {/* =====================================================
          FORM
      ===================================================== */}
      {showForm && (
        <BookingForm
          onClose={() =>
            setShowForm(false)
          }
          onSubmit={handleAddBooking}
          isAdmin={isAdmin}
        />
      )}


      {/* =====================================================
          DETAIL
      ===================================================== */}
      {selectedBooking && (
        <BookingDetail
          booking={selectedBooking}
          onClose={() =>
            setSelectedBooking(null)
          }
          onUpdateStatus={
            handleUpdateStatus
          }
          onCancel={
            handleCancelBooking
          }
          isAdmin={isAdmin}
        />
      )}

    </div>
  );
}

export default RoomBooking;