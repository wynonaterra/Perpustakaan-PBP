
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
  const savedRole =
    localStorage.getItem("peran") ||
    localStorage.getItem("role");

  if (savedRole) return savedRole;

  try {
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

    return payload.peran || "";
  } catch {
    return "";
  }
};

// FORMAT DATA BACKEND KE FRONTEND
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
    nama: item.nama_pengguna || "-",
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
  const [selectedBooking, setSelectedBooking] =
    useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const role = getUserRole();
  const isAdmin = role === "admin";

  // MENGAMBIL DATA BOOKING
  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await roomBookingApi.get(
        "/room-bookings"
      );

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

  // STATISTIK RESERVASI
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

  // MENAMBAH RESERVASI
  const handleAddBooking = async (formData) => {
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

  // MEMPERBARUI STATUS RESERVASI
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

  // MEMBATALKAN RESERVASI
  const handleCancelBooking = async (id) => {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin membatalkan reservasi ini?"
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
          "Gagal membatalkan reservasi."
      );
    }
  };

  return (
    <div className="room-booking-page">

      {/* HEADER */}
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
          onClick={() => setShowForm(true)}
        >
          + Tambah Reservasi
        </button>
      </div>

      {/* STATISTIK */}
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

      {/* TABEL DAFTAR RESERVASI */}
      <div className="rb-booking-table-section">
        <div className="rb-table-header">
          <div>
            <h2>Daftar Reservasi</h2>
            <p>
              Informasi reservasi dan peminjaman
              ruang perpustakaan.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="rb-empty-state">
            Memuat data reservasi...
          </p>
        ) : bookings.length === 0 ? (
          <p className="rb-empty-state">
            Belum ada data reservasi.
          </p>
        ) : (
          <div className="rb-table-wrapper">
            <table className="rb-booking-table">
              <thead>
                <tr>
                  <th>Kode Reservasi</th>
                  <th>Nama Pemesan</th>
                  <th>Ruangan</th>
                  <th>Kapasitas</th>
                  <th>Jadwal Tanggal & Sesi</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.kode}</td>

                    <td>{booking.nama}</td>

                    <td>{booking.ruangan}</td>

                    <td>
                      {booking.jumlah_orang} orang
                    </td>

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
                        onClick={() =>
                          setSelectedBooking(booking)
                        }
                      >
                        Kelola
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* FORM TAMBAH RESERVASI */}
      {showForm && (
        <BookingForm
          onClose={() => setShowForm(false)}
          onSubmit={handleAddBooking}
          isAdmin={isAdmin}
        />
      )}

      {/* DETAIL RESERVASI */}
      {selectedBooking && (
        <BookingDetail
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onUpdateStatus={handleUpdateStatus}
          onCancel={handleCancelBooking}
          isAdmin={isAdmin}
        />
      )}

    </div>
  );
}

export default RoomBooking;
