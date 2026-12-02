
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

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await roomBookingApi.get("/room-bookings");
      const data = response.data?.data;

      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Gagal mengambil riwayat booking:", err);
      setError(
        err.response?.data?.message ||
        "Gagal mengambil riwayat booking."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancelBooking = async (id) => {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin membatalkan pengajuan booking ini?"
    );

    if (!confirmed) return;

    try {
      await roomBookingApi.patch(`/room-bookings/${id}/cancel`);

      setSelectedBooking(null);
      await fetchBookings();

      alert("Pengajuan booking berhasil dibatalkan.");
    } catch (err) {
      console.error("Gagal membatalkan booking:", err);
      alert(
        err.response?.data?.message ||
        "Gagal membatalkan booking."
      );
    }
  };

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        String(booking.id_peminjaman_ruang || "")
          .toLowerCase()
          .includes(keyword) ||
        (booking.nama_ruang || "").toLowerCase().includes(keyword) ||
        (booking.nama_pengguna || "").toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "semua" ||
        booking.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [bookings, search, statusFilter]);

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    });
  };

  const formatTime = (time) => {
    if (!time) return "-";
    return String(time).slice(0, 5);
  };

  const getStatusLabel = (status) => {
    const labels = {
      menunggu: "Menunggu",
      disetujui: "Disetujui",
      ditolak: "Ditolak",
      dibatalkan: "Dibatalkan",
      selesai: "Selesai",
    };

    return labels[status] || status || "-";
  };

  const getBookingCode = (id) => {
    return `BKG-${String(id).padStart(4, "0")}`;
  };

  const totalMenunggu = bookings.filter(
    (item) => item.status === "menunggu"
  ).length;

  const totalDisetujui = bookings.filter(
    (item) => item.status === "disetujui"
  ).length;

  const totalSelesai = bookings.filter(
    (item) => item.status === "selesai"
  ).length;

  return (
    <div className="booking-history-page">
      <div className="booking-history-header">
        <div>
          <span className="booking-history-eyebrow">
            LAYANAN PERPUSTAKAAN
          </span>
          <h1>Riwayat Booking</h1>
          <p>
            Pantau status pengajuan peminjaman ruanganmu.
          </p>
        </div>

        <button
          className="booking-refresh-button"
          onClick={fetchBookings}
          type="button"
        >
          ↻ Perbarui
        </button>
      </div>

      {/* RINGKASAN */}
      <div className="booking-summary-grid">
        <div className="booking-summary-card">
          <span>Total Pengajuan</span>
          <h2>{bookings.length}</h2>
        </div>

        <div className="booking-summary-card waiting">
          <span>Menunggu</span>
          <h2>{totalMenunggu}</h2>
        </div>

        <div className="booking-summary-card approved">
          <span>Disetujui</span>
          <h2>{totalDisetujui}</h2>
        </div>

        <div className="booking-summary-card completed">
          <span>Selesai</span>
          <h2>{totalSelesai}</h2>
        </div>
      </div>

      {/* FILTER */}
      <div className="booking-history-toolbar">
        <input
          type="text"
          placeholder="Cari kode booking atau nama ruangan..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="semua">Semua Status</option>
          <option value="menunggu">Menunggu</option>
          <option value="disetujui">Disetujui</option>
          <option value="ditolak">Ditolak</option>
          <option value="dibatalkan">Dibatalkan</option>
          <option value="selesai">Selesai</option>
        </select>
      </div>

      {/* TABEL BOOKING */}
      <div className="booking-history-table-wrapper">
        {loading ? (
          <div className="booking-history-message">
            Memuat riwayat booking...
          </div>
        ) : error ? (
          <div className="booking-history-error">
            {error}
            <button type="button" onClick={fetchBookings}>
              Coba Lagi
            </button>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="booking-history-message">
            <h3>Belum ada riwayat booking</h3>
            <p>
              Pengajuan peminjaman ruangan yang kamu lakukan
              akan muncul di halaman ini.
            </p>
          </div>
        ) : (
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
              {filteredBookings.map((booking) => (
                <tr key={booking.id_peminjaman_ruang}>
                  <td>
                    <strong>
                      {getBookingCode(
                        booking.id_peminjaman_ruang
                      )}
                    </strong>
                  </td>

                  <td>{booking.nama_ruang || "-"}</td>

                  <td>
                    <div className="booking-date">
                      {formatDate(booking.tanggal_peminjaman)}
                    </div>
                    <small>
                      {formatTime(booking.jam_mulai)} -{" "}
                      {formatTime(booking.jam_selesai)}
                    </small>
                  </td>

                  <td>{booking.jumlah_orang || 0} orang</td>

                  <td>
                    <span
                      className={`booking-history-status ${booking.status}`}
                    >
                      {getStatusLabel(booking.status)}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="booking-detail-button"
                      onClick={() => setSelectedBooking(booking)}
                    >
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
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
