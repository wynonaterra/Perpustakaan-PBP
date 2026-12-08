import React, { useEffect, useState } from "react";
import roomBookingApi from "../../services/roomBookingApi";
import { IMAGE_URL } from "../../services/api";
import "../../css/RoomManagement.css";

const initialForm = {
  nama_ruang: "",
  lokasi: "",
  kapasitas: "",
  fasilitas: "",
  status: "aktif",
  foto: "",
};

function RoomManagement() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  // Mengambil data ruangan dari backend
  const fetchRooms = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await roomBookingApi.get("/rooms");

      setRooms(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Gagal mengambil data ruangan."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  // Mengubah input form
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Memilih foto dari komputer
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Foto harus berformat JPG, PNG, atau WEBP.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Ukuran foto maksimal 5 MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      setForm((prev) => ({
        ...prev,
        foto: reader.result,
      }));
    };

    reader.onerror = () => {
      alert("Gagal membaca file foto.");
    };

    reader.readAsDataURL(file);
  };

  // Membuka form tambah ruangan
  const openAddForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setShowForm(true);
  };

  // Membuka form edit ruangan
  const openEditForm = (room) => {
    setEditingId(room.id_ruang);

    setForm({
      nama_ruang: room.nama_ruang || "",
      lokasi: room.lokasi || "",
      kapasitas: room.kapasitas || "",
      fasilitas: room.fasilitas || "",
      status: room.status || "aktif",
      foto: room.foto || "",
    });

    setShowForm(true);
  };

  // Menutup form
  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
  };

  // Mengubah alamat foto menjadi URL
// Mengubah alamat foto menjadi URL
  const getImageUrl = (foto) => {
    if (!foto) return "";

    if (
      foto.startsWith("data:image/") ||
      foto.startsWith("http://") ||
      foto.startsWith("https://")
    ) {
      return foto;
    }

    return `${IMAGE_URL}/${foto.replace(/^\/+/, "")}`;
  };

  // Menyimpan data ruangan
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const payload = {
        ...form,
        kapasitas: Number(form.kapasitas),
      };

      if (editingId) {
        await roomBookingApi.put(
          `/rooms/${editingId}`,
          payload
        );

        alert("Data ruangan berhasil diperbarui.");
      } else {
        await roomBookingApi.post(
          "/rooms",
          payload
        );

        alert("Ruangan berhasil ditambahkan.");
      }

      closeForm();
      await fetchRooms();
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Gagal menyimpan data ruangan."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="room-management-page">

      {/* HEADER */}
      <div className="room-management-header">
        <div>
          <h1>Kelola Ruangan</h1>
          <p>
            Kelola informasi, fasilitas, dan
            ketersediaan ruangan perpustakaan.
          </p>
        </div>

        <button
          className="room-add-button"
          onClick={openAddForm}
        >
          + Tambah Ruangan
        </button>
      </div>

      {/* PESAN ERROR */}
      {error && (
        <div className="room-error">
          {error}
          <button onClick={fetchRooms}>
            Coba Lagi
          </button>
        </div>
      )}

      {/* DAFTAR CARD RUANGAN */}
      {loading ? (
        <p className="room-loading">
          Memuat data ruangan...
        </p>
      ) : (
        <div className="room-management-grid">
          {rooms.map((room) => (
            <div
              className="management-room-card"
              key={room.id_ruang}
            >
              <div className="management-room-image">
                {room.foto ? (
                  <img
                    src={getImageUrl(room.foto)}
                    alt={room.nama_ruang}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="management-no-image">
                    Foto belum tersedia
                  </div>
                )}
              </div>

              <div className="management-room-content">
                <div className="management-room-title">
                  <h3>{room.nama_ruang}</h3>

                  <span
                    className={`room-status ${
                      room.status === "aktif"
                        ? "active"
                        : "inactive"
                    }`}
                  >
                    {room.status}
                  </span>
                </div>

                <p>
                  <strong>Lokasi:</strong> {room.lokasi}
                </p>

                <p>
                  <strong>Kapasitas:</strong>{" "}
                  {room.kapasitas} orang
                </p>

                <div className="management-facilities">
                  <strong>Fasilitas:</strong>
                  <p>
                    {room.fasilitas ||
                      "Belum ada informasi fasilitas"}
                  </p>
                </div>

                <button
                  className="room-edit-button"
                  onClick={() => openEditForm(room)}
                >
                  Edit Ruangan
                </button>
              </div>
            </div>
          ))}

          {rooms.length === 0 && (
            <p className="room-loading">
              Belum ada data ruangan.
            </p>
          )}
        </div>
      )}

      {/* MODAL FORM */}
      {showForm && (
        <div className="room-form-overlay">
          <div className="room-form-modal">

            <div className="room-form-header">
              <h2>
                {editingId
                  ? "Edit Ruangan"
                  : "Tambah Ruangan"}
              </h2>

              <button
                type="button"
                className="room-form-close"
                onClick={closeForm}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Nama Ruangan</label>
              <input
                type="text"
                name="nama_ruang"
                value={form.nama_ruang}
                onChange={handleChange}
                placeholder="Contoh: Ruang Diskusi"
                required
              />

              <label>Lokasi</label>
              <input
                type="text"
                name="lokasi"
                value={form.lokasi}
                onChange={handleChange}
                placeholder="Contoh: Lantai 2"
                required
              />

              <label>Kapasitas</label>
              <input
                type="number"
                name="kapasitas"
                value={form.kapasitas}
                onChange={handleChange}
                placeholder="Jumlah orang"
                min="1"
                required
              />

              <label>Fasilitas</label>
              <textarea
                name="fasilitas"
                value={form.fasilitas}
                onChange={handleChange}
                placeholder="Contoh: AC, WiFi, Proyektor"
                required
              />

              {/* INPUT FOTO */}
              <label>Foto Ruangan</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
              />

              <small>
                Format JPG, PNG, atau WEBP. Maksimal 5 MB.
              </small>

              {/* PREVIEW FOTO */}
              {form.foto && (
                <div className="room-photo-preview">
                  <img
                    src={getImageUrl(form.foto)}
                    alt="Preview ruangan"
                  />
                </div>
              )}

              <label>Status Ruangan</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>

              <div className="room-form-actions">
                <button
                  type="button"
                  className="room-cancel-button"
                  onClick={closeForm}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="room-save-button"
                  disabled={saving}
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default RoomManagement;
