import React, { useEffect, useMemo, useState } from "react";
import roomBookingApi from "../../services/roomBookingApi";
import RoomList from "./RoomList";
import BookingForm from "../room-bookings/BookingForm";
import "../../css/RoomCatalog.css";

function RoomCatalog() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  // Mengambil daftar ruangan
  const fetchRooms = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await roomBookingApi.get("/rooms");
      const roomData = response.data?.data;

      setRooms(Array.isArray(roomData) ? roomData : []);
    } catch (err) {
      console.error("Gagal mengambil data ruangan:", err);

      setError(
          err.response?.data?.message ||
          "Gagal mengambil data ruangan. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  // Filter pencarian dan status ruangan
  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
          (room.nama_ruang || "").toLowerCase().includes(keyword) ||
          (room.lokasi || "").toLowerCase().includes(keyword) ||
          (room.fasilitas || "").toLowerCase().includes(keyword);

      const matchesStatus =
          statusFilter === "semua" ||
          (statusFilter === "aktif" && room.status === "aktif") ||
          (statusFilter === "nonaktif" && room.status !== "aktif");

      return matchesSearch && matchesStatus;
    });
  }, [rooms, search, statusFilter]);

  // Mengirim pengajuan peminjaman ke backend
  const handleBookingSuccess = async (dataReservasi) => {
    try {
      const response = await roomBookingApi.post(
          "/room-bookings",
          dataReservasi
      );

      console.log("Pengajuan berhasil:", response.data);

      setSelectedRoomId(null);
      setSuccessMessage("Pengajuan peminjaman berhasil dikirim.");

      await fetchRooms();
    } catch (error) {
      console.error(
          "Gagal mengajukan peminjaman:",
          error.response?.data || error
      );

      throw error;
    }
  };

  return (
      <div className="room-catalog-page">
        <div className="detail-top-header">
          <div className="catalog-header">
            <div>
              <h1>Booking Ruangan</h1>

              <p>
                Temukan ruangan yang sesuai dengan kebutuhanmu
                dan ajukan peminjaman dengan mudah.
              </p>
            </div>
          </div>

          <div className="catalog-toolbar">
            <div className="catalog-search">
              <span className="material-symbols-outlined">search</span>

              <input
                  type="text"
                  placeholder="Cari nama, lokasi, atau fasilitas ruangan..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="catalog-pill-group">
              {[
                { value: "semua", label: "Semua Ruangan" },
                { value: "aktif", label: "Tersedia" },
                { value: "nonaktif", label: "Tidak Aktif" },
              ].map((opt) => (
                  <button
                      key={opt.value}
                      type="button"
                      className={`catalog-pill-btn ${
                          statusFilter === opt.value ? "active" : ""
                      }`}
                      onClick={() => setStatusFilter(opt.value)}
                  >
                    {opt.label}
                  </button>
              ))}
            </div>
          </div>
        </div>

        <div className="catalog-information">
          <div className="catalog-information-icon">i</div>

          <div>
            <strong>Informasi Peminjaman</strong>

            <p>
              Pilih ruangan yang tersedia, kemudian lengkapi
              formulir pengajuan peminjaman. Pengajuan akan
              diproses oleh admin perpustakaan.
            </p>
          </div>
        </div>

        <div className="catalog-section-heading">
          <div>
            <h2>Daftar Ruangan</h2>

            <p>{filteredRooms.length} ruangan ditemukan</p>
          </div>
        </div>

        {successMessage && (
            <div className="catalog-success">
              {successMessage}

              <button
                  type="button"
                  onClick={() => setSuccessMessage("")}
              >
                ×
              </button>
            </div>
        )}

        {error && (
            <div className="catalog-error">
              {error}

              <button type="button" onClick={fetchRooms}>
                Coba Lagi
              </button>
            </div>
        )}

        {loading ? (
            <div className="catalog-loading">
              Memuat daftar ruangan...
            </div>
        ) : (
            <RoomList
                rooms={filteredRooms}
                onBook={(roomId) => {
                  setSelectedRoomId(roomId);
                  setSuccessMessage("");
                }}
            />
        )}

        {selectedRoomId !== null && (
            <div className="catalog-modal-overlay">
              <div className="catalog-booking-modal">
                <BookingForm
                    initialRoomId={String(selectedRoomId)}
                    isAdmin={false}
                    onClose={() => setSelectedRoomId(null)}
                    onSubmit={handleBookingSuccess}
                />
              </div>
            </div>
        )}
      </div>
  );
}

export default RoomCatalog;