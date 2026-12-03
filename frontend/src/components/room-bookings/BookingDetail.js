
import React from "react";

function BookingDetail({
  booking,
  onClose,
  onUpdateStatus,
  onCancel,
  onDelete,
  isAdmin,
}) {
  const status = String(booking.status || "").toLowerCase();

  const statusLabels = {
    menunggu: "Menunggu",
    disetujui: "Disetujui",
    ditolak: "Ditolak",
    dibatalkan: "Dibatalkan",
    selesai: "Selesai",
  };

  const bookingId =
    booking.id_peminjaman_ruang || booking.id;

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
    return time ? String(time).slice(0, 5) : "-";
  };

  // MENGHAPUS RIWAYAT BOOKING
  const handleDelete = () => {
    const confirmed = window.confirm(
      "Apakah Anda yakin ingin menghapus riwayat booking ini? Data yang dihapus tidak dapat dikembalikan."
    );

    if (confirmed && onDelete) {
      onDelete(bookingId);
    }
  };

  return (
    <div className="rb-modal-overlay">
      <div className="rb-modal">
        <div className="rb-modal-header">
          <div>
            <h2>Detail Reservasi</h2>
            <p>Informasi lengkap pemesanan ruangan.</p>
          </div>

          <button
            className="rb-close"
            onClick={onClose}
            type="button"
          >
            &times;
          </button>
        </div>

        <div className="rb-detail-list">
          <div>
            <span>Kode Reservasi</span>
            <strong>
              {booking.kode ||
                `BKG-${String(bookingId || "").padStart(4, "0")}`}
            </strong>
          </div>

          <div>
            <span>Email / Pemesan</span>
            <strong>
              {booking.email_pengguna ||
                booking.email ||
                booking.nama_pengguna ||
                booking.nama ||
                "-"}
            </strong>
          </div>

          <div>
            <span>Ruangan</span>
            <strong>
              {booking.nama_ruang || booking.ruangan || "-"}
            </strong>
          </div>

          <div>
            <span>Jumlah Orang</span>
            <strong>{booking.jumlah_orang || 0} orang</strong>
          </div>

          <div>
            <span>Tanggal Reservasi</span>
            <strong>
              {booking.tanggal
                ? booking.tanggal
                : formatDate(booking.tanggal_peminjaman)}
            </strong>
          </div>

          <div>
            <span>Sesi Waktu</span>
            <strong>
              {booking.sesi ||
                `${formatTime(booking.jam_mulai)} - ${formatTime(
                  booking.jam_selesai
                )}`}
            </strong>
          </div>

          <div>
            <span>Keperluan</span>
            <strong>
              {booking.keperluan || booking.catatan || "-"}
            </strong>
          </div>

          <div>
            <span>Status</span>
            <strong>
              {statusLabels[status] || booking.status || "-"}
            </strong>
          </div>
        </div>

        <div className="rb-detail-actions">
          {/* TOMBOL KELOLA STATUS ADMIN */}
          {isAdmin && status === "menunggu" && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  onUpdateStatus(bookingId, "ditolak")
                }
              >
                Tolak
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  onUpdateStatus(bookingId, "disetujui")
                }
              >
                Setujui
              </button>
            </>
          )}

          {/* TOMBOL BATAL ANGGOTA */}
          {!isAdmin && status === "menunggu" && onCancel && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onCancel(bookingId)}
            >
              Batalkan Booking
            </button>
          )}

          {/* TOMBOL HAPUS KHUSUS ADMIN */}
          {isAdmin && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleDelete}
            >
              Hapus
            </button>
          )}

          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

export default BookingDetail;
