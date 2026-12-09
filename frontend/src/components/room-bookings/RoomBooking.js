
import React, { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../services/api";

import BookingForm from "./BookingForm";
import BookingDetail from "./BookingDetail";

import "../../css/RoomBooking.css";

// MENGAMBIL ROLE PENGGUNA
const getUserRole = () => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");

    return String(
      user.peran || localStorage.getItem("peran") || ""
    )
      .toLowerCase()
      .trim();
  } catch {
    return String(localStorage.getItem("peran") || "")
      .toLowerCase()
      .trim();
  }
};

// FORMAT DATA RESERVASI
const formatBooking = (booking) => ({
  ...booking,
  id: booking.id_peminjaman_ruang,
  kode:
    booking.kode_reservasi ||
    `RSV-${String(booking.id_peminjaman_ruang).padStart(4, "0")}`,
  nama: booking.nama_pengguna || "-",
  email: booking.email_pengguna || "-",
  ruangan: booking.nama_ruang || "-",
  kapasitas: booking.kapasitas || "-",
  tanggal: booking.tanggal_peminjaman,
  jamMulai: booking.jam_mulai,
  jamSelesai: booking.jam_selesai,
  jumlahOrang: booking.jumlah_orang,
  status: String(booking.status || "").toLowerCase().trim(),
  catatan: booking.catatan || "-",
});

// FORMAT TANGGAL
const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
};

// FORMAT JAM
const formatTime = (time) => {
  if (!time) return "-";
  return String(time).slice(0, 5);
};

// LABEL STATUS
const statusLabel = (status) => {
  const labels = {
    menunggu: "Menunggu",
    disetujui: "Disetujui",
    ditolak: "Ditolak",
    dibatalkan: "Dibatalkan",
    selesai: "Selesai",
  };

  return labels[String(status || "").toLowerCase().trim()] || status || "-";
};

function RoomBooking() {
  const role = getUserRole();
  const isAdmin = role === "admin";

  const [bookings, setBookings] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeFilter, setActiveFilter] = useState("semua");
  const [searchTerm, setSearchTerm] = useState("");

  // MENGAMBIL DATA RESERVASI
  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/room-bookings");
      const data = response.data?.data || response.data || [];

      const formattedData = Array.isArray(data)
        ? data.map(formatBooking)
        : [];

      formattedData.sort(
        (a, b) => Number(b.id) - Number(a.id)
      );

      setBookings(formattedData);
    } catch (err) {
      console.error("Gagal mengambil data reservasi:", err);

      setError(
        err.response?.data?.message ||
          "Gagal mengambil data reservasi. Silakan coba kembali."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // TOTAL RESERVASI
  const totalBooking = bookings.length;

  // HITUNG STATUS RESERVASI
  const statusCounts = useMemo(() => {
    const count = {
      menunggu: 0,
      disetujui: 0,
      ditolak: 0,
      selesai: 0,
    };

    bookings.forEach((booking) => {
      const status = String(booking.status || "")
        .toLowerCase()
        .trim();

      if (Object.prototype.hasOwnProperty.call(count, status)) {
        count[status] += 1;
      }
    });

    return count;
  }, [bookings]);

  // FILTER STATUS
  const filterOptions = [
    {
      label: "Semua",
      value: "semua",
      count: totalBooking,
    },
    {
      label: "Menunggu",
      value: "menunggu",
      count: statusCounts.menunggu,
    },
    {
      label: "Disetujui",
      value: "disetujui",
      count: statusCounts.disetujui,
    },
    {
      label: "Ditolak",
      value: "ditolak",
      count: statusCounts.ditolak,
    },
    {
      label: "Selesai",
      value: "selesai",
      count: statusCounts.selesai,
    },
  ];

  // PENCARIAN DAN FILTER RESERVASI
  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const status = String(booking.status || "")
        .toLowerCase()
        .trim();

      const matchesFilter =
        activeFilter === "semua" || status === activeFilter;

      const keyword = searchTerm.toLowerCase().trim();

      const matchesSearch =
        !keyword ||
        [
          booking.kode,
          booking.nama,
          booking.email,
          booking.ruangan,
        ].some((value) =>
          String(value || "").toLowerCase().includes(keyword)
        );

      return matchesFilter && matchesSearch;
    });
  }, [bookings, activeFilter, searchTerm]);

  // MEMBUAT RESERVASI BARU
  const handleAddBooking = async (bookingData) => {
    try {
      await api.post("/room-bookings", bookingData);

      setShowForm(false);
      setActiveFilter("semua");
      setSearchTerm("");

      await fetchBookings();
    } catch (err) {
      console.error("Gagal membuat reservasi:", err);
      throw err;
    }
  };

  // MENYETUJUI ATAU MENOLAK RESERVASI
  const handleStatusUpdate = async (id, status) => {
    const confirmation =
      status === "disetujui"
        ? "Apakah reservasi ini akan disetujui?"
        : "Apakah reservasi ini akan ditolak?";

    if (!window.confirm(confirmation)) return;

    try {
      await api.patch(`/room-bookings/${id}/status`, {
        status,
      });

      await fetchBookings();
      setSelectedBooking(null);
    } catch (err) {
      console.error("Gagal mengubah status:", err);

      alert(
        err.response?.data?.message ||
          "Gagal mengubah status reservasi."
      );
    }
  };

  // MENYELESAIKAN RESERVASI
  const handleCompleteBooking = async (id) => {
    try {
      await api.patch(`/room-bookings/${id}/complete`);

      await fetchBookings();
      setSelectedBooking(null);
    } catch (err) {
      console.error("Gagal menyelesaikan reservasi:", err);

      alert(
        err.response?.data?.message ||
          "Gagal menyelesaikan reservasi."
      );
    }
  };

  // MEMBATALKAN RESERVASI
  const handleCancelBooking = async (id) => {
    if (!window.confirm("Apakah reservasi ini akan dibatalkan?")) {
      return;
    }

    try {
      await api.patch(`/room-bookings/${id}/cancel`);

      await fetchBookings();
      setSelectedBooking(null);
    } catch (err) {
      console.error("Gagal membatalkan reservasi:", err);

      alert(
        err.response?.data?.message ||
          "Gagal membatalkan reservasi."
      );
    }
  };

  // MEMBUKA DETAIL RESERVASI
  const handleViewDetail = (booking) => {
    setSelectedBooking(booking);
  };

  // TOMBOL KELOLA
  const renderActions = (booking) => {
    return (
      <div className="rb-action-buttons">
        <button
          type="button"
          className="rb-action-btn rb-detail-btn"
          onClick={() => handleViewDetail(booking)}
          title="Kelola reservasi"
        >
          Kelola
        </button>
      </div>
    );
  };

  return (
    <div className="rb-page">

      {/* HEADER */}
      <section className="rb-header">
        <div className="rb-header-top">
          <div>
            <h1>Booking Ruangan</h1>
            <p>
              Kelola reservasi dan peminjaman ruang perpustakaan.
            </p>
          </div>

          {/* TOMBOL TAMBAH RESERVASI UNTUK SEMUA ROLE */}
          <button
            type="button"
            className="rb-add-button"
            onClick={() => setShowForm(true)}
          >
            + Buat Reservasi
          </button>
        </div>

        {/* PENCARIAN DAN FILTER KHUSUS ADMIN */}
        {isAdmin && (
          <div className="rb-header-tools">

            <div className="rb-search-wrapper">
              <svg
                className="rb-search-icon"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="11"
                  cy="11"
                  r="7"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />

                <path
                  d="m16 16 4 4"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>

              <input
                type="text"
                className="rb-search-input"
                placeholder="Cari kode, nama, email, atau ruangan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              {searchTerm && (
                <button
                  type="button"
                  className="rb-search-clear"
                  onClick={() => setSearchTerm("")}
                  aria-label="Hapus pencarian"
                >
                  ×
                </button>
              )}
            </div>

            <div className="rb-filter-bar">
              <div className="rb-filter-pills">
                {filterOptions.map((option) => (
                  <button
                    type="button"
                    key={option.value}
                    className={`rb-filter-pill ${
                      activeFilter === option.value ? "active" : ""
                    }`}
                    onClick={() => setActiveFilter(option.value)}
                  >
                    {option.label}

                    <span className="rb-filter-count">
                      ({option.count})
                    </span>
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}
      </section>

      {/* DAFTAR RESERVASI */}
      <section className="rb-content">

        <div className="rb-table-heading">
          <div>
            <h2>Daftar Reservasi</h2>
            <p>
              Daftar reservasi ruangan yang tercatat dalam sistem.
            </p>
          </div>

          {/* REFRESH UNTUK ANGGOTA */}
          {!isAdmin && (
            <button
              type="button"
              className="rb-refresh-button"
              onClick={fetchBookings}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          )}
        </div>

        {error && (
          <div className="rb-error-message">
            {error}
          </div>
        )}

        <div className="rb-table-container">
          <table className="rb-table">

            <thead>
              <tr>
                <th>Kode Reservasi</th>
                <th>Nama Pemesan</th>
                <th>Ruangan</th>
                <th>Jadwal</th>
                <th>Jumlah Orang</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="rb-table-message">
                    Memuat data reservasi...
                  </td>
                </tr>
              ) : filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan="7" className="rb-table-message">
                    {searchTerm || activeFilter !== "semua"
                      ? "Tidak ada reservasi yang sesuai dengan pencarian atau filter."
                      : "Belum ada data reservasi."}
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking) => (
                  <tr key={booking.id}>

                    <td className="rb-code-cell">
                      {booking.kode}
                    </td>

                    <td>
                      <div className="rb-name-cell">
                        <strong>{booking.nama}</strong>
                        <span>{booking.email}</span>
                      </div>
                    </td>

                    <td>{booking.ruangan}</td>

                    <td>
                      <div className="rb-schedule-cell">
                        <strong>
                          {formatDate(booking.tanggal)}
                        </strong>

                        <span>
                          {formatTime(booking.jamMulai)} -{" "}
                          {formatTime(booking.jamSelesai)}
                        </span>
                      </div>
                    </td>

                    <td>
                      {booking.jumlahOrang || "-"} orang
                    </td>

                    <td>
                      <span
                        className={`rb-status-badge rb-status-${booking.status}`}
                      >
                        {statusLabel(booking.status)}
                      </span>
                    </td>

                    <td>
                      {renderActions(booking)}
                    </td>

                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>

        <div className="rb-table-footer">
          Menampilkan {filteredBookings.length} dari {totalBooking} reservasi
        </div>

      </section>

      {/* MODAL BUAT RESERVASI */}
      {showForm && (
        <BookingForm
          onClose={() => setShowForm(false)}
          onSubmit={handleAddBooking}
          isAdmin={isAdmin}
        />
      )}

      {/* MODAL DETAIL DAN KELOLA RESERVASI */}
      {selectedBooking && (
        <BookingDetail
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onUpdateStatus={handleStatusUpdate}
          onComplete={handleCompleteBooking}
          onCancel={handleCancelBooking}
          isAdmin={isAdmin}
        />
      )}

    </div>
  );
}

export default RoomBooking;
