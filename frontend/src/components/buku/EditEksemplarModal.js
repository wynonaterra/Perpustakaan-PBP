import React, { useState, useEffect } from 'react';

export default function EditEksemplarModal({
  eksemplar,
  bookTitle,
  submitting,
  onClose,
  onSubmit,
}) {
  const [lokasiLantai, setLokasiLantai] = useState('Lantai 1 - Sektor A');
  const [kodeRak, setKodeRak] = useState('Rak A-01 (Sastra & Fiksi)');
  const [kondisiBuku, setKondisiBuku] = useState('Mulus / Prima (Baru)');
  const [status, setStatus] = useState('tersedia');

  useEffect(() => {
    if (eksemplar) {
      setLokasiLantai(eksemplar.lokasi_lantai || 'Lantai 1 - Sektor A');
      setKodeRak(eksemplar.kode_rak || 'Rak A-01 (Sastra & Fiksi)');
      setKondisiBuku(eksemplar.kondisi_buku || 'Mulus / Prima (Baru)');
      setStatus(eksemplar.status || 'tersedia');
    }
  }, [eksemplar]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(eksemplar.id_eksemplar, {
      lokasi_lantai: lokasiLantai,
      kode_rak: kodeRak,
      kondisi_buku: kondisiBuku,
      status,
    });
  };

  return (
    <div className="mb-modal-backdrop" onClick={onClose}>
      <div className="mb-modal-box mb-eks-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="mb-modal-header">
          <div>
            <h3 className="mb-modal-title">Edit Eksemplar #{String(eksemplar.nomor_urut).padStart(2, '0')}</h3>
            <p className="mb-modal-subtitle">
              {bookTitle} &bull; ID: <code>{eksemplar.id_eksemplar}</code>
            </p>
          </div>
          <button type="button" className="mb-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-form-grid">
            <div className="form-group">
              <label className="form-label">Lantai / Gedung *</label>
              <select
                className="form-control"
                value={lokasiLantai}
                onChange={(e) => setLokasiLantai(e.target.value)}
              >
                <option value="Lantai 1 - Sektor A">Lantai 1 - Sektor A</option>
                <option value="Lantai 1 - Sektor B">Lantai 1 - Sektor B</option>
                <option value="Lantai 2 - Sektor C">Lantai 2 - Sektor C</option>
                <option value="Lantai 3 - Sektor D">Lantai 3 - Sektor D</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Kode / Baris Rak *</label>
              <select
                className="form-control"
                value={kodeRak}
                onChange={(e) => setKodeRak(e.target.value)}
              >
                <option value="Rak A-01 (Sastra & Fiksi)">Rak A-01 (Sastra &amp; Fiksi)</option>
                <option value="Rak B-04 (Bisnis & Ekonomi)">Rak B-04 (Bisnis &amp; Ekonomi)</option>
                <option value="Rak C-01 (Umum & Referensi)">Rak C-01 (Umum &amp; Referensi)</option>
                <option value="Rak D-02 (Sains & Teknologi)">Rak D-02 (Sains &amp; Teknologi)</option>
              </select>
            </div>
          </div>

          <div className="mb-form-grid">
            <div className="form-group">
              <label className="form-label">Kondisi Fisik Buku *</label>
              <select
                className="form-control"
                value={kondisiBuku}
                onChange={(e) => setKondisiBuku(e.target.value)}
              >
                <option value="Mulus / Prima (Baru)">Mulus / Prima (Baru)</option>
                <option value="Baik">Baik</option>
                <option value="Cukup">Cukup</option>
                <option value="Rusak">Rusak</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Status Sirkulasi *</label>
              <select
                className="form-control"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="tersedia">Tersedia di Rak</option>
                <option value="dipesan">Dipesan</option>
                <option value="dipinjam">Dipinjam</option>
                <option value="rusak">Rusak</option>
                <option value="hilang">Hilang</option>
              </select>
            </div>
          </div>

          <div className="mb-modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}