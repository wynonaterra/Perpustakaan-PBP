
import React, {
  useState,
  useEffect,
  useCallback,
} from "react";

import "../../css/RoomBooking.css";

import BookingForm from "./BookingForm";
import BookingDetail from "./BookingDetail";
import roomBookingApi from "../../services/roomBookingApi";

// MEMBACA ROLE USER
const getUserRole = () => {
  try {
    const storedUser = JSON.parse(
      localStorage.getItem("user") || "{}"
    );

    const userRole = storedUser.peran || storedUser.role;

    if (userRole) {
      return String(userRole).toLowerCase();
    }

    const savedRole =
      localStorage.getItem("peran") ||
      localStorage.getItem("role");

    if (savedRole) {
      return savedRole.toLowerCase();
    }

    const token = localStorage.getItem("token");

    if (!token) return "";

    const payload = JSON.parse(
      atob(
        token
          .split(".")[1]
          .replace(/-/g, "+")
          .replace(/_/g, "/")
      )
    );

    return String(
      payload.peran || payload.role || ""
    ).toLowerCase();
  } catch {
    return "";
  }
};

// FORMAT DATA BACKEND KE FRONTEND
const formatBooking = (item) => {
  const id = item.id_peminjaman_ruang;

  const jamMulai = String(item.jam_mulai || "").slice(0, 5);
  const jamSelesai = String(item.jam_selesai || "").slice(0, 5);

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
    nama: item.nama_pengguna || item.nama_akun || "-",
    email: item.email_pengguna || "-",
    ruangan: item.nama_ruang || "-",
    jumlah_orang: item.jumlah_orang || 0,
    tanggal: item.tanggal_peminjaman
      ? String(item.tanggal_peminjaman).slice(0, 10)
      : "-",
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

  // MENGAMBIL DATA PEMINJAMAN
  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await roomBookingApi.get("/room-bookings");
      const data = response.data.data || [];
        const formattedData = data.map(formatBooking);

        // Urutkan berdasarkan ID booking dari terkecil ke terbesar
        formattedData.sort((a, b) => Number(a.id) - Number(b.id));

        setBookings(formattedData);
        } catch (err) {
          setError(
            err.response?.data?.message ||
              "Gagal mengambil data peminjaman. Periksa koneksi backend."
          );
        } finally {
          setLoading(false);
        }
      }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // STATISTIK PEMINJAMAN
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

  // MENAMBAH PENGAJUAN PEMINJAMAN
  const handleAddBooking = async (formData) => {
    try {
      await roomBookingApi.post("/room-bookings", formData);

      setShowForm(false);
      await fetchBookings();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Gagal mengajukan peminjaman ruangan."
      );

      throw err;
    }
  };

  // MEMPERBARUI STATUS (ADMIN)
  const handleUpdateStatus = async (id, status) => {
    if (!isAdmin) return;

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
          "Gagal memperbarui status peminjaman."
      );
    }
  };

  // MENGHAPUS RIWAYAT BOOKING (ADMIN)
  const handleDeleteBooking = async (id) => {
    if (!isAdmin) return;

    try {
      await roomBookingApi.delete(`/room-bookings/${id}`);

      setSelectedBooking(null);
      await fetchBookings();

      alert("Riwayat booking berhasil dihapus.");
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Gagal menghapus riwayat booking."
      );
    }
  };

  // MEMBATALKAN PENGAJUAN (ANGGOTA)
  const handleCancelBooking = async (id) => {
    if (isAdmin) return;

    const confirmed = window.confirm(
      "Apakah kamu yakin ingin membatalkan pengajuan peminjaman ini?"
    );

    if (!confirmed) return;

    try {
      await roomBookingApi.patch(
        `/room-bookings/${id}/cancel`
      );

      setSelectedBooking(null);
      await fetchBookings();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Gagal membatalkan pengajuan peminjaman."
      );
    }
  };

  return (
    <div className="room-booking-page">

      {/* HEADER HALAMAN */}
      <div className="room-booking-header">
        <div>
          <h1>
            {isAdmin
              ? "Booking Ruangan"
              : "Peminjaman Ruangan"}
          </h1>

          <p>
            {isAdmin
              ? "Kelola pengajuan reservasi ruang perpustakaan."
              : "Ajukan peminjaman dan pantau status ruangan yang kamu pinjam."}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowForm(true)}
        >
          {isAdmin
            ? "+ Tambah Reservasi"
            : "+ Ajukan Peminjaman"}
        </button>
      </div>

      {/* STATISTIK KHUSUS ADMIN */}
      {isAdmin && (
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
      )}

      {/* ERROR */}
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

      {/* TABEL PEMINJAMAN */}
      <div className="rb-booking-table-section">

        {/* JUDUL TABEL DAN TOMBOL REFRESH */}
        <div className="rb-table-header">
          <div>
            <h2>
              {isAdmin
                ? "Daftar Reservasi"
                : "Riwayat Peminjaman Saya"}
            </h2>

            <p>
              {isAdmin
                ? "Informasi seluruh pengajuan peminjaman ruangan."
                : "Daftar pengajuan peminjaman ruangan yang telah kamu lakukan."}
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              className="rb-refresh-button"
              onClick={fetchBookings}
              disabled={loading}
            >
              ↻ {loading ? "Memuat..." : "Perbarui"}
            </button>
          )}
        </div>

        {/* KONDISI DATA */}
        {loading ? (
          <p className="rb-empty-state">
            Memuat data peminjaman...
          </p>
        ) : bookings.length === 0 ? (
          <div className="rb-empty-state">
            <p>
              {isAdmin
                ? "Belum ada data reservasi ruangan."
                : "Kamu belum memiliki riwayat peminjaman ruangan."}
            </p>
          </div>
        ) : (
          <div className="rb-table-wrapper">
            <table className="rb-booking-table">
              <thead>
                <tr>
                  <th>Kode Peminjaman</th>

                  {isAdmin && (
                    <>
                      <th>Nama Pemesan</th>
                      <th>Email Pengguna</th>
                    </>
                  )}

                  <th>Ruangan</th>
                  <th>Jumlah Orang</th>
                  <th>Tanggal & Sesi</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.kode}</td>

                    {isAdmin && (
                      <>
                        <td>{booking.nama}</td>
                        <td>{booking.email}</td>
                      </>
                    )}

                    <td>{booking.ruangan}</td>

                    <td>{booking.jumlah_orang} orang</td>

                    <td>
                      <div>{booking.tanggal}</div>
                      <small>{booking.sesi}</small>
                    </td>

                    <td>
                      <span
                        className={`rb-status rb-status-${booking.status.toLowerCase()}`}
                      >
                        {booking.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="rb-manage-button"
                        onClick={() => setSelectedBooking(booking)}
                      >
                        {isAdmin ? "Kelola" : "Detail"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* FORM PEMINJAMAN */}
      {showForm && (
        <BookingForm
          onClose={() => setShowForm(false)}
          onSubmit={handleAddBooking}
          isAdmin={isAdmin}
        />
      )}

      {/* DETAIL PEMINJAMAN */}
      {selectedBooking && (
        <BookingDetail
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onUpdateStatus={handleUpdateStatus}
          onCancel={handleCancelBooking}
          onDelete={handleDeleteBooking}
          isAdmin={isAdmin}
        />
      )}

    </div>
  );
}

export default RoomBooking;
