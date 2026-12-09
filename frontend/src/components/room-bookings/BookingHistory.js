
import React, { useEffect, useMemo, useState } from "react";
import roomBookingApi from "../../services/roomBookingApi";
import BookingDetail from "./BookingDetail";
import "../../css/RoomCatalog.css";

function BookingHistory() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [selectedBooking, setSelectedBooking] = useState(null);

  const filterOptions = [
    { value: "semua", label: "Semua" },
    { value: "menunggu", label: "Menunggu" },
    { value: "disetujui", label: "Disetujui" },
    { value: "ditolak", label: "Ditolak" },
    { value: "dibatalkan", label: "Dibatalkan" },
    { value: "selesai", label: "Selesai" },
  ];

  // Mengambil data booking anggota
  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await roomBookingApi.get("/room-bookings");
      const data = response.data?.data || [];

      const sortedBookings = [...data].sort(
        (a, b) =>
          Number(b.id_peminjaman_ruang) -
          Number(a.id_peminjaman_ruang)
      );

      setBookings(sortedBookings);
    } catch (err) {
      console.error("Gagal mengambil riwayat booking:", err);

      setError(
        err.response?.data?.message ||
          "Gagal memuat riwayat booking. Silakan coba kembali."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  // Membatalkan booking
  const handleCancelBooking = async (id) => {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin membatalkan booking ruangan ini?"
    );

    if (!confirmed) return;

    try {
      await roomBookingApi.patch(`/room-bookings/${id}/cancel`);

      alert("Booking berhasil dibatalkan.");

      setSelectedBooking(null);
      await fetchBookings();
    } catch (err) {
      console.error("Gagal membatalkan booking:", err);

      alert(
        err.response?.data?.message ||
          "Gagal membatalkan booking. Silakan coba kembali."
      );
    }
  };

  // Menghitung jumlah booking berdasarkan status
  const statusCounts = useMemo(() => {
    const counts = {
      semua: bookings.length,
      menunggu: 0,
      disetujui: 0,
      ditolak: 0,
      dibatalkan: 0,
      selesai: 0,
    };

    bookings.forEach((booking) => {
      const status = String(booking.status || "").toLowerCase();

      if (Object.prototype.hasOwnProperty.call(counts, status)) {
        counts[status]++;
      }
    });

    return counts;
  }, [bookings]);

  // Pencarian dan filter status
  const filteredBookings = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return bookings.filter((booking) => {
      const id = String(booking.id_peminjaman_ruang || "");
      const kodeBooking = `BKG-${id.padStart(4, "0")}`;

      const namaRuang = String(
        booking.nama_ruang || ""
      ).toLowerCase();

      const namaPengguna = String(
        booking.nama_pengguna || ""
      ).toLowerCase();

      const status = String(
        booking.status || ""
      ).toLowerCase();

      const cocokSearch =
        !keyword ||
        id.toLowerCase().includes(keyword) ||
        kodeBooking.toLowerCase().includes(keyword) ||
        namaRuang.includes(keyword) ||
        namaPengguna.includes(keyword);

      const cocokStatus =
        statusFilter === "semua" || status === statusFilter;

      return cocokSearch && cocokStatus;
    });
  }, [bookings, search, statusFilter]);

  // Format tanggal
  const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "-";

    return parsedDate.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // Format jam
  const formatTime = (time) => {
    if (!time) return "-";
    return String(time).slice(0, 5);
  };

  // Label status
  const getStatusLabel = (status) => {
    const labels = {
      menunggu: "Menunggu",
      disetujui: "Disetujui",
      ditolak: "Ditolak",
      dibatalkan: "Dibatalkan",
      selesai: "Selesai",
    };

    return (
      labels[String(status || "").toLowerCase()] ||
      status ||
      "-"
    );
  };

  const getStatusClass = (status) => {
    return String(status || "").toLowerCase();
  };

  return (
    <div className="booking-history-page">

      
      {/* HEADER HIJAU */}
      <div className="booking-history-header">

        {/* JUDUL DAN REFRESH */}
        <div className="booking-history-header-top">
          <div>
            <span className="booking-history-eyebrow">
              ANGGOTA
            </span>

            <h1>Riwayat Booking Ruangan</h1>

            <p>
              Lihat dan kelola riwayat reservasi ruangan
              yang telah kamu ajukan.
            </p>
          </div>

          <button
            type="button"
            className="booking-refresh-button"
            onClick={fetchBookings}
            disabled={loading}
          >
            <span className="booking-refresh-icon">↻</span>
            {loading ? "Memuat..." : "Refresh"}
          </button>
        </div>

        {/* SEARCH DAN FILTER SEJAJAR */}
        <div className="booking-history-tools">

          {/* SEARCH */}
          <div className="booking-history-search-wrapper">
            <span className="booking-history-search-icon">
              ⌕
            </span>

            <input
              type="text"
              placeholder="Cari kode booking, nama ruangan, atau pemesan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {search && (
              <button
                type="button"
                className="booking-history-search-clear"
                onClick={() => setSearch("")}
                aria-label="Hapus pencarian"
              >
                ×
              </button>
            )}
          </div>

          {/* FILTER STATUS */}
          <div className="booking-history-filter-bar">
            <div className="booking-history-filter-pills">
              {filterOptions.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  className={`booking-history-filter-pill ${
                    statusFilter === filter.value ? "active" : ""
                  }`}
                  onClick={() => setStatusFilter(filter.value)}
                >
                  <span className="booking-history-filter-label">
                    {filter.label}
                  </span>

                  <span className="booking-history-filter-count">
                    ({statusCounts[filter.value]})
                  </span>
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* PESAN ERROR */}
      {error && (
        <div className="booking-history-error">
          {error}
        </div>
      )}

      {/* KONTEN TABEL */}
      <div className="booking-history-content">

        <div className="booking-history-table-heading">
          <div>
            <h2>Daftar Riwayat Booking</h2>
            <p>
              Berikut adalah daftar pengajuan reservasi ruangan kamu.
            </p>
          </div>
        </div>

        {/* TABEL BOOKING */}
        <div className="booking-history-table-wrapper">
          <table className="booking-history-table">
            <thead>
              <tr>
                <th>Kode Booking</th>
                <th>Nama Ruangan</th>
                <th>Tanggal & Sesi</th>
                <th>Jumlah Orang</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="booking-history-message">
                    Memuat riwayat booking...
                  </td>
                </tr>
              ) : filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan="6" className="booking-history-message">
                    {search || statusFilter !== "semua"
                      ? "Tidak ada booking yang sesuai dengan pencarian atau filter."
                      : "Belum ada riwayat booking ruangan."}
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking) => {
                  const id = booking.id_peminjaman_ruang;
                  const kodeBooking =
                    `BKG-${String(id).padStart(4, "0")}`;

                  return (
                    <tr key={id}>
                      <td className="booking-history-code">
                        {kodeBooking}
                      </td>

                      <td>
                        <div className="booking-history-room-name">
                          <strong>
                            {booking.nama_ruang || "-"}
                          </strong>
                        </div>
                      </td>

                      <td>
                        <div className="booking-history-schedule">
                          <strong>
                            {formatDate(booking.tanggal_peminjaman)}
                          </strong>

                          <span>
                            {formatTime(booking.jam_mulai)} -{" "}
                            {formatTime(booking.jam_selesai)}
                          </span>
                        </div>
                      </td>

                      <td>
                        {booking.jumlah_orang || "-"} orang
                      </td>

                      <td>
                        <span
                          className={`booking-history-status ${getStatusClass(
                            booking.status
                          )}`}
                        >
                          {getStatusLabel(booking.status)}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="booking-history-detail-button"
                          onClick={() => setSelectedBooking(booking)}
                        >
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* FOOTER TABEL */}
        <div className="booking-history-footer">
          Menampilkan {filteredBookings.length} dari{" "}
          {bookings.length} booking
        </div>
      </div>

      {/* MODAL DETAIL */}
      {selectedBooking && (
        <BookingDetail
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onUpdateStatus={() => {}}
          onCancel={handleCancelBooking}
          isAdmin={false}
        />
      )}

    </div>
  );
}

export default BookingHistory;