
import React, { useEffect, useState } from "react";
import roomBookingApi from "../../services/roomBookingApi";

function BookingForm({ onClose, onSubmit }) {
  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [errorRooms, setErrorRooms] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    nama: "",
    id_ruang: "",
    kapasitas: "",
    tanggal: "",
    jamMulai: "",
    jamSelesai: "",
    keperluan: "",
  });

  const [jamError, setJamError] = useState("");

  // Mengambil daftar ruangan dari backend
  useEffect(() => {
    const fetchRooms = async () => {
      try {
        setLoadingRooms(true);
        setErrorRooms("");

        const response = await roomBookingApi.get("/rooms");

        const activeRooms = (response.data.data || []).filter(
          (room) => room.status === "aktif"
        );

        setRooms(activeRooms);
      } catch (error) {
        setErrorRooms(
          error.response?.data?.message ||
          "Gagal mengambil daftar ruangan."
        );
      } finally {
        setLoadingRooms(false);
      }
    };

    fetchRooms();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (name === "jamMulai" || name === "jamSelesai") {
      setJamError("");
    }
  };

  const validasiJam = () => {
    const { jamMulai, jamSelesai } = formData;

    if (!jamMulai || !jamSelesai) {
      setJamError("Jam mulai dan jam selesai wajib diisi.");
      return false;
    }

    if (jamMulai < "07:00" || jamMulai > "19:00") {
      setJamError("Jam mulai harus berada antara 07.00–19.00.");
      return false;
    }

    if (jamSelesai < "07:00" || jamSelesai > "19:00") {
      setJamError("Jam selesai harus berada antara 07.00–19.00.");
      return false;
    }

    if (jamSelesai <= jamMulai) {
      setJamError("Jam selesai harus lebih besar dari jam mulai.");
      return false;
    }

    setJamError("");
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validasiJam()) return;

    const dataReservasi = {
      nama_pemesan: formData.nama,
      id_ruang: Number(formData.id_ruang),
      tanggal_peminjaman: formData.tanggal,
      jam_mulai: formData.jamMulai,
      jam_selesai: formData.jamSelesai,
      jumlah_orang: Number(formData.kapasitas),
      catatan: formData.keperluan,
    };

    try {
      setSubmitting(true);
      await onSubmit(dataReservasi);
    } catch (error) {
      // Pesan error ditangani oleh komponen induk
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rb-modal-overlay">
      <div className="rb-modal">
        <div className="rb-modal-header">
          <div>
            <h2>Tambah Reservasi</h2>
            <p>Masukkan informasi pemesanan ruangan.</p>
          </div>

          <button
            className="rb-close"
            onClick={onClose}
            type="button"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Nama Pemesan</label>
            <input
              type="text"
              name="nama"
              className="form-control"
              value={formData.nama}
              onChange={handleChange}
              placeholder="Masukkan nama pemesan"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Ruangan</label>
            <select
              name="id_ruang"
              className="form-control"
              value={formData.id_ruang}
              onChange={handleChange}
              required
              disabled={loadingRooms || rooms.length === 0}
            >
              <option value="">
                {loadingRooms
                  ? "Memuat daftar ruangan..."
                  : "Pilih ruangan"}
              </option>

              {rooms.map((room) => (
                <option
                  key={room.id_ruang}
                  value={room.id_ruang}
                >
                  {room.nama_ruang} - Kapasitas {room.kapasitas}
                </option>
              ))}
            </select>

            {errorRooms && (
              <p className="rb-time-error">{errorRooms}</p>
            )}

            {!loadingRooms && !errorRooms && rooms.length === 0 && (
              <p className="rb-time-error">
                Belum ada ruangan aktif yang tersedia.
              </p>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Kapasitas</label>
            <input
              type="number"
              name="kapasitas"
              className="form-control"
              value={formData.kapasitas}
              onChange={handleChange}
              placeholder="Jumlah peserta"
              min="1"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Tanggal Reservasi</label>
            <input
              type="date"
              name="tanggal"
              className="form-control"
              value={formData.tanggal}
              onChange={handleChange}
              min={new Date().toLocaleDateString("en-CA")}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Sesi Waktu Reservasi</label>

            <div className="rb-time-inputs">
              <div>
                <label className="rb-time-label">Jam Mulai</label>
                <input
                  type="time"
                  name="jamMulai"
                  className="form-control"
                  value={formData.jamMulai}
                  onChange={handleChange}
                  min="07:00"
                  max="19:00"
                  required
                />
              </div>

              <div>
                <label className="rb-time-label">Jam Selesai</label>
                <input
                  type="time"
                  name="jamSelesai"
                  className="form-control"
                  value={formData.jamSelesai}
                  onChange={handleChange}
                  min="07:00"
                  max="19:00"
                  required
                />
              </div>
            </div>

            <p className="rb-time-info">
              Jam operasional reservasi: 07.00–19.00 WIB.
            </p>

            {jamError && (
              <p className="rb-time-error">{jamError}</p>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Keperluan</label>
            <textarea
              name="keperluan"
              className="form-control"
              value={formData.keperluan}
              onChange={handleChange}
              placeholder="Tuliskan keperluan reservasi"
              rows="3"
              required
            />
          </div>

          <div className="rb-form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
            >
              Batal
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || loadingRooms || rooms.length === 0}
            >
              {submitting ? "Menyimpan..." : "Simpan Reservasi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default BookingForm;
