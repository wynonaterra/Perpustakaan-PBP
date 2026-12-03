import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import api from '../../services/api';
import { createPinjam } from '../../services/pinjamService';
import { getCurrentUser } from '../../services/auth';
import '../../css/Pinjam.css';

const InsertModal = ({ isOpen, onClose, onSuccess }) => {
  const [katalogBuku, setKatalogBuku] = useState([]);
  const [emailAnggota, setEmailAnggota] = useState('');
  const [selectedBukuId, setSelectedBukuId] = useState('');
  const [catatan, setCatatan] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const user = getCurrentUser();
  const isAdmin = user?.peran === 'admin';

  useEffect(() => {
    if (!isOpen) return;

    setError('');
    setEmailAnggota('');
    setSelectedBukuId('');
    setCatatan('');

    const fetchBuku = async () => {
      try {
        let res;
        try {
          res = await api.get('/katalog');
        } catch (errKatalog) {
          if (errKatalog.response?.status === 404) {
            res = await api.get('/buku');
          } else {
            throw errKatalog;
          }
        }

        const list = res.data?.data || res.data || [];
          setKatalogBuku(Array.isArray(list) ? list : []);
        } catch (err) {
          console.error('Error fetchBuku:', err);
          setError(
            err.response?.data?.message ||
              'Gagal memuat daftar katalog buku. Pastikan server backend berjalan.'
          );
        }
      };
    fetchBuku();
  }, [isOpen]);

  if (!isOpen) return null;

  const selectedBookObj = katalogBuku.find(
    (b) => Number(b.id_buku) === Number(selectedBukuId)
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isAdmin && !emailAnggota.trim()) {
      setError('Silakan masukkan email anggota peminjam.');
      return;
    }

    if (!selectedBookObj) {
      setError('Silakan pilih buku terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        daftar_buku: [
          {
            id_buku: Number(selectedBookObj.id_buku),
            jumlah: 1,
          },
        ],
        catatan: catatan.trim() || null,
      };

      // Kirim email_anggota jika diinput oleh Admin
      if (isAdmin) {
        payload.email_anggota = emailAnggota.trim();
      }

      const res = await createPinjam(payload);
      onSuccess(res.message || 'Pengajuan peminjaman berhasil dibuat.');
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mengajukan peminjaman.');
    } finally {
      setSubmitting(false);
    }
  };

  return ReactDOM.createPortal(
    <div className="pinjam-modal-overlay" onClick={onClose}>
      <div className="pinjam-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Modal */}
        <div className="pinjam-modal-header">
          <div>
            <h2>Peminjaman Buku</h2>
          </div>
          <button type="button" className="pinjam-modal-close" onClick={onClose} title="Tutup">
            ×
          </button>
        </div>

        {/* Info Ringkas */}
        <div className="pinjam-modal-info-pill">
          <span>
            {isAdmin ? 'Petugas:' : 'Peminjam:'} <strong>{user?.nama || 'Pengguna'}</strong>
          </span>
          <span>
            Masa Pinjam: <strong>7 Hari</strong> 
          </span>
        </div>

        {error && (
          <div className="pinjam-modal-error">
            <span className="material-symbols-outlined" style={{ fontSize: '18px', flexShrink: 0, marginTop: '1px' }}>
              error
            </span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Khusus Admin: Input Email Anggota */}
          {isAdmin && (
            <div style={{ marginBottom: '14px' }}>
              <label className="pinjam-field-label">
                Email Anggota Peminjam <span style={{ color: '#A63A32' }}>*</span>
              </label>
              <input
                type="email"
                className="pinjam-modal-input"
                placeholder="contoh: anggota@kampus.ac.id"
                value={emailAnggota}
                onChange={(e) => setEmailAnggota(e.target.value)}
                required
              />
            </div>
          )}

          {/* Pilihan Buku */}
          <div style={{ marginBottom: '14px' }}>
            <label className="pinjam-field-label">
              Pilih Koleksi Buku Tersedia <span style={{ color: '#A63A32' }}>*</span>
            </label>
            <select
              className="pinjam-modal-input"
              value={selectedBukuId}
              onChange={(e) => setSelectedBukuId(e.target.value)}
            >
              <option value="">-- Pilih Judul Buku --</option>
              {katalogBuku
                .filter((b) => b.stok_tersedia > 0)
                .map((buku) => (
                  <option key={buku.id_buku} value={buku.id_buku}>
                    {buku.judul} — {buku.penulis} (Tersedia: {buku.stok_tersedia})
                  </option>
                ))}
            </select>
            <div className="pinjam-rule-note">
              <span>ℹ</span>
              <span>1 transaksi hanya berlaku untuk 1 buku.</span>
            </div>
          </div>

          {/* Ringkasan Buku & Alokasi Eksemplar */}
          <div className="pinjam-cart-box">
            <div className="pinjam-cart-header">
              <span>Ringkasan Buku & Eksemplar</span>
              <span>{selectedBookObj ? '1 Eksemplar' : '0 Eksemplar'}</span>
            </div>

            {!selectedBookObj ? (
              <p
                style={{
                  fontSize: '12.5px',
                  color: '#8C7A6B',
                  margin: '4px 0 0',
                  textAlign: 'center',
                  padding: '8px 0',
                }}
              >
                Pilih judul buku di atas untuk melihat rincian alokasi eksemplar.
              </p>
            ) : (
              <div className="pinjam-cart-item">
                <div>
                  <div style={{ fontWeight: 700, color: '#3D2E27' }}>{selectedBookObj.judul}</div>
                  <div style={{ fontSize: '12px', color: '#8C7A6B', marginTop: '2px' }}>
                    {selectedBookObj.penulis} • <strong>1 Eksemplar</strong> (Otomatis dialokasikan)
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ padding: '5px 10px', fontSize: '11.5px', flexShrink: 0 }}
                  onClick={() => setSelectedBukuId('')}
                >
                  Ganti
                </button>
              </div>
            )}
          </div>

          {/* Catatan Peminjaman */}
          <div style={{ marginBottom: 0 }}>
            <label className="pinjam-field-label">Catatan / Keperluan (Opsional)</label>
            <textarea
              className="pinjam-modal-textarea"
              rows="3"
              placeholder="Contoh: Peminjaman untuk referensi tugas kuliah / skripsi..."
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
            />
          </div>

          {/* Footer Tombol */}
          <div className="pinjam-modal-actions">
            <button
              type="button"
              className="btn"
              style={{
                backgroundColor: '#F6F3ED',
                color: '#3D2E27',
                border: '1px solid #E5DEC9',
              }}
              onClick={onClose}
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !selectedBookObj || (isAdmin && !emailAnggota.trim())}
            >
              {submitting ? 'Menyimpan...' : 'Ajukan Peminjaman'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default InsertModal;