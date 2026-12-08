import React from "react";

function BookingList({
  bookings,
  onDetail,
  loading,
}) {
  const getBadgeClass = (status) => {
    if (status === "Disetujui") {
      return "badge-success";
    }

    if (status === "Menunggu") {
      return "badge-warning";
    }

    if (status === "Selesai") {
      return "badge-success";
    }

    if (status === "Dibatalkan") {
      return "badge-danger";
    }

    return "badge-danger";
  };

  return (
    <div className="card rb-table-section">
      <div className="rb-table-heading">
        <div>
          <h3>Daftar Reservasi Ruangan</h3>
          <p>
            Daftar pemesanan dan peminjaman ruang
            perpustakaan.
          </p>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="table-custom">
          <thead>
            <tr>
              <th>Kode Reservasi</th>
              <th>Nama Pengguna</th>
              <th>Ruangan</th>
              <th>Jumlah Orang</th>
              <th>Jadwal</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="rb-empty">
                  Memuat data reservasi...
                </td>
              </tr>
            ) : bookings.length > 0 ? (
              bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>{booking.kode}</td>

                  <td>{booking.nama}</td>

                  <td>{booking.ruangan}</td>

                  <td>
                    {booking.jumlah_orang} orang
                  </td>

                  <td>
                    {booking.tanggal}
                    <br />
                    <small>
                      {booking.sesi}
                    </small>
                  </td>

                  <td>
                    <span
                      className={`badge ${getBadgeClass(
                        booking.status
                      )}`}
                    >
                      {booking.status}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() =>
                        onDetail(booking)
                      }
                    >
                      Kelola
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="rb-empty">
                  Belum ada data reservasi.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default BookingList;