import React from "react";
import { IMAGE_URL } from "../../services/api";

const getImageUrl = (foto) => {
  if (!foto) return null;

  if (
    foto.startsWith("data:image") ||
    foto.startsWith("http://") ||
    foto.startsWith("https://")
  ) {
    return foto;
  }

  return `${IMAGE_URL}/${foto.replace(/^\/+/, "")}`;
};

function RoomList({ rooms = [], onBook }) {
  if (rooms.length === 0) {
    return (
      <div className="catalog-empty">
        <h3>Ruangan tidak ditemukan</h3>
        <p>Coba ubah kata kunci atau filter pencarian.</p>
      </div>
    );
  }

  return (
    <div className="catalog-room-grid">
      {rooms.map((room) => {
        const isActive = room.status === "aktif";
        const imageUrl = getImageUrl(room.foto);

        return (
          <article
            className="catalog-room-card"
            key={room.id_ruang}
          >
            <div className="catalog-room-image">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={room.nama_ruang}
                />
              ) : (
                <div className="catalog-no-image">
                  Foto belum tersedia
                </div>
              )}

              <span
                className={`catalog-status ${
                  isActive ? "active" : "inactive"
                }`}
              >
                {isActive ? "Tersedia" : "Tidak Aktif"}
              </span>
            </div>

            <div className="catalog-room-content">
              <h3>{room.nama_ruang}</h3>

              <p className="catalog-room-location">
                <strong>Lokasi:</strong>{" "}
                {room.lokasi || "-"}
              </p>

              <p>
                <strong>Kapasitas:</strong>{" "}
                {room.kapasitas || 0} orang
              </p>

              <div className="catalog-facilities">
                <strong>Fasilitas</strong>
                <p>{room.fasilitas || "Belum ada informasi fasilitas."}</p>
              </div>

              <button
                type="button"
                className={`catalog-book-button ${
                  !isActive ? "disabled" : ""
                }`}
                disabled={!isActive}
                onClick={() => onBook(room.id_ruang)}
              >
                {isActive
                  ? "Ajukan Peminjaman"
                  : "Tidak Tersedia"}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default RoomList;
