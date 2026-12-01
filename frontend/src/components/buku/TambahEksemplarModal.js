import React, { useState } from 'react';

export default function TambahEksemplarModal({
  book,
  submitting,
  onClose,
  onSubmit,
}) {
  const [count, setCount] = useState(1);
  const [lantai, setLantai] = useState('Lantai 2 - Sektor C');
  const [rak, setRak] = useState('Rak C-01 (Umum & Referensi)');
  const [kondisi, setKondisi] = useState('Mulus / Prima (Baru)');

  const nextUrut = (book.eksemplar?.length || Number(book.stok_total || 0)) + 1;

  const now = new Date();
  const formattedDate = now.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="mb-modal-backdrop" onClick={onClose}>
      <div className="mb-modal-box mb-eks-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="mb-modal-header">
          <div>
            <h3 className="mb-modal-title">Tambah Eksemplar Baru</h3>
            <p className="mb-modal-subtitle">
              Koleksi: <strong>{book.judul}</strong>
            </p>
          </div>
          <button type="button" className="mb-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        {/* Baris 1: Lantai/Gedung & Kode/Baris Rak */}
        <div className="mb-form-grid">
          <div className="form-group">
            <label className="form-label">Lantai / Gedung *</label>
            <div className="mb-input-icon-wrap">
              <span className="material-symbols-outlined">apartment</span>
              <select
                className="form-control mb-input-with-icon"
                value={lantai}
                onChange={(e) => setLantai(e.target.value)}
              >
                <option value="Lantai 1 - Sektor A">Lantai 1 - Sektor A</option>
                <option value="Lantai 1 - Sektor B">Lantai 1 - Sektor B</option>
                <option value="Lantai 2 - Sektor C">Lantai 2 - Sektor C</option>
                <option value="Lantai 3 - Sektor D">Lantai 3 - Sektor D</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Kode / Baris Rak *</label>
            <div className="mb-input-icon-wrap">
              <span className="material-symbols-outlined">shelves</span>
              <select
                className="form-control mb-input-with-icon"
                value={rak}
                onChange={(e) => setRak(e.target.value)}
              >
                <option value="Rak A-01 (Sastra & Fiksi)">Rak A-01 (Sastra &amp; Fiksi)</option>
                <option value="Rak B-04 (Bisnis & Ekonomi)">Rak B-04 (Bisnis &amp; Ekonomi)</option>
                <option value="Rak C-01 (Umum & Referensi)">Rak C-01 (Umum &amp; Referensi)</option>
                <option value="Rak D-02 (Sains & Teknologi)">Rak D-02 (Sains &amp; Teknologi)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Baris 2: Card Jumlah Stok / Eksemplar Baru + Info Box */}
        <div className="mb-eks-card-group">
          <div className="mb-stepper-box" style={{ marginBottom: '10px', border: 'none', padding: 0, background: 'transparent' }}>
            <div>
              <strong style={{ fontSize: '13.5px' }}>Jumlah Stok / Eksemplar Baru</strong>
              <p>Tambah unit fisik baru sekaligus</p>
            </div>
            <div className="mb-stepper">
              <button
                type="button"
                onClick={() => setCount((c) => Math.max(1, c - 1))}
              >
                &minus;
              </button>
              <span>{count}</span>
              <button
                type="button"
                onClick={() => setCount((c) => c + 1)}
              >
                +
              </button>
            </div>
          </div>

          <div className="mb-eks-info-pill">
            <span className="material-symbols-outlined">info</span>
            <span>
              Nomor barcode/ID eksemplar akan digenerate otomatis secara berurutan (
              <code>{book.isbn}{nextUrut}</code>, dst.) sesuai jumlah stok.
            </span>
          </div>
        </div>

        {/* Baris 3: Kondisi Fisik Buku */}
        <div className="form-group">
          <label className="form-label">Kondisi Fisik Buku *</label>
          <div className="mb-input-icon-wrap">
            <span className="material-symbols-outlined">verified</span>
            <select
              className="form-control mb-input-with-icon"
              value={kondisi}
              onChange={(e) => setKondisi(e.target.value)}
            >
              <option value="Mulus / Prima (Baru)">Mulus / Prima (Baru)</option>
              <option value="Baik">Baik</option>
              <option value="Cukup">Cukup</option>
            </select>
          </div>
        </div>

        {/* Baris 4: Tanggal Registrasi Masuk */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <div className="mb-cover-label-row">
            <label className="form-label" style={{ marginBottom: 0 }}>
              Tanggal Registrasi Masuk
            </label>
            <span className="mb-auto-badge">Tercatat Otomatis</span>
          </div>
          <div className="mb-reg-date-box">
            <div className="mb-reg-date-left">
              <span className="material-symbols-outlined">calendar_today</span>
              <span>
                <strong>{formattedDate}</strong> &bull; Pukul {formattedTime} WIB
              </span>
            </div>
            <span className="badge badge-warning">Hari Ini</span>
          </div>
        </div>

        {/* Footer */}
        <div className="mb-modal-footer-split">
          <span className="mb-footer-hint">Periksa kembali data sebelum menyimpan.</span>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Batal
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                onSubmit({
                  jumlahTambah: count,
                  lokasi_lantai: lantai,
                  kode_rak: rak,
                  kondisi_buku: kondisi,
                })
              }
              disabled={submitting}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                inventory_2
              </span>
              {submitting ? 'Menyimpan...' : 'Simpan Eksemplar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
