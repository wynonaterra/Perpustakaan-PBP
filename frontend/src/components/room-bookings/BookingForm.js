import React, { useEffect, useState } from "react";
import roomBookingApi from "../../services/roomBookingApi";

function BookingForm({ onClose, onSubmit, isAdmin }) {
  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [errorRooms, setErrorRooms] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    nama_pengguna: "",
    id_ruang: "",
    jumlah_orang: "",
    tanggal_peminjaman: "",
    jam_mulai: "",
    jam_selesai: "",
    catatan: "",
  });

  const [jamError, setJamError] = useState("");

   
  // MENGAMBIL DAFTAR RUANGAN
   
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

   
  // HANDLE INPUT
   
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (name === "jam_mulai" || name === "jam_selesai") {
      setJamError("");
    }
  };

   
  // VALIDASI JAM
   
  const validasiJam = () => {
    const { jam_mulai, jam_selesai } = formData;

    if (!jam_mulai || !jam_selesai) {
      setJamError("Jam mulai dan jam selesai wajib diisi.");
      return false;
    }

    if (jam_mulai < "07:00" || jam_mulai > "19:00") {
      setJamError(
        "Jam mulai harus berada antara 07.00–19.00."
      );
      return false;
    }

    if (jam_selesai < "07:00" || jam_selesai > "19:00") {
      setJamError(
        "Jam selesai harus berada antara 07.00–19.00."
      );
      return false;
    }

    if (jam_selesai <= jam_mulai) {
      setJamError(
        "Jam selesai harus lebih besar dari jam mulai."
      );
      return false;
    }

    setJamError("");
    return true;
  };

   
  // SUBMIT
   
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validasiJam()) return;

    const dataReservasi = {
      id_ruang: Number(formData.id_ruang),
      tanggal_peminjaman: formData.tanggal_peminjaman,
      jam_mulai: formData.jam_mulai,
      jam_selesai: formData.jam_selesai,
      jumlah_orang: Number(formData.jumlah_orang),
      catatan: formData.catatan,
    };

    // Hanya admin yang mengirim nama_pengguna.
    // Anggota akan menggunakan nama dari token/account di backend.
    if (isAdmin) {
      dataReservasi.nama_pengguna =
        formData.nama_pengguna.trim();
    }

    try {
      setSubmitting(true);

      await onSubmit(dataReservasi);
    } catch (error) {
      // Error ditangani oleh komponen induk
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
            <p>
              Masukkan informasi pemesanan ruangan.
            </p>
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

          {/* =================================================
              NAMA PENGGUNA
              Hanya admin
          ================================================= */}
          {isAdmin && (
            <div className="form-group">
              <label className="form-label">
                Nama Pengguna
              </label>

              <input
                type="text"
                name="nama_pengguna"
                className="form-control"
                value={formData.nama_pengguna}
                onChange={handleChange}
                placeholder="Masukkan nama pengguna"
                maxLength="150"
                required
              />
            </div>
          )}

          {/* =================================================
              RUANGAN
          ================================================= */}
          <div className="form-group">
            <label className="form-label">
              Ruangan
            </label>

            <select
              name="id_ruang"
              className="form-control"
              value={formData.id_ruang}
              onChange={handleChange}
              required
              disabled={
                loadingRooms ||
                rooms.length === 0
              }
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
                  {room.nama_ruang} - Kapasitas{" "}
                  {room.kapasitas}
                </option>
              ))}
            </select>

            {errorRooms && (
              <p className="rb-time-error">
                {errorRooms}
              </p>
            )}

            {!loadingRooms &&
              !errorRooms &&
              rooms.length === 0 && (
                <p className="rb-time-error">
                  Belum ada ruangan aktif yang tersedia.
                </p>
              )}
          </div>

          {/* =================================================
              JUMLAH ORANG
          ================================================= */}
          <div className="form-group">
            <label className="form-label">
              Jumlah Orang
            </label>

            <input
              type="number"
              name="jumlah_orang"
              className="form-control"
              value={formData.jumlah_orang}
              onChange={handleChange}
              placeholder="Jumlah peserta"
              min="1"
              required
            />
          </div>

          {/* =================================================
              TANGGAL
          ================================================= */}
          <div className="form-group">
            <label className="form-label">
              Tanggal Reservasi
            </label>

            <input
              type="date"
              name="tanggal_peminjaman"
              className="form-control"
              value={formData.tanggal_peminjaman}
              onChange={handleChange}
              min={new Date().toLocaleDateString("en-CA")}
              required
            />
          </div>

          {/* =================================================
              JAM
          ================================================= */}
          <div className="form-group">
            <label className="form-label">
              Sesi Waktu Reservasi
            </label>

            <div className="rb-time-inputs">
              <div>
                <label className="rb-time-label">
                  Jam Mulai
                </label>

                <input
                  type="time"
                  name="jam_mulai"
                  className="form-control"
                  value={formData.jam_mulai}
                  onChange={handleChange}
                  min="07:00"
                  max="19:00"
                  required
                />
              </div>

              <div>
                <label className="rb-time-label">
                  Jam Selesai
                </label>

                <input
                  type="time"
                  name="jam_selesai"
                  className="form-control"
                  value={formData.jam_selesai}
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
              <p className="rb-time-error">
                {jamError}
              </p>
            )}
          </div>

          {/* =================================================
              CATATAN
          ================================================= */}
          <div className="form-group">
            <label className="form-label">
              Keperluan
            </label>

            <textarea
              name="catatan"
              className="form-control"
              value={formData.catatan}
              onChange={handleChange}
              placeholder="Tuliskan keperluan reservasi"
              rows="3"
            />
          </div>

          {/* =================================================
              ACTION
          ================================================= */}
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
              disabled={
                submitting ||
                loadingRooms ||
                rooms.length === 0
              }
            >
              {submitting
                ? "Menyimpan..."
                : "Simpan Reservasi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default BookingForm;