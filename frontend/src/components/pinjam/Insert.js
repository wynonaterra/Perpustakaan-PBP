import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { createPinjam } from '../../services/pinjamService';
import { getCurrentUser } from '../../services/auth';
import '../../css/Pinjam.css';

const Insert = () => {
  const [katalogBuku, setKatalogBuku] = useState([]);
  const [selectedBukuId, setSelectedBukuId] = useState('');
  const [jumlahPinjam, setJumlahPinjam] = useState(1);
  const [keranjang, setKeranjang] = useState([]);
  const [catatan, setCatatan] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const user = getCurrentUser();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchBuku = async () => {
      try {
        const res = await api.get('/katalog');
        setKatalogBuku(res.data.data || []);
      } catch (err) {
        setError('Gagal memuat daftar katalog buku.');
      }
    };
    fetchBuku();
  }, []);

  const handleTambahBuku = () => {
    setError('');
    const idBukuNum = Number(selectedBukuId);
    const jumlahNum = Number(jumlahPinjam);

    if (!idBukuNum) {
      setError('Silakan pilih buku terlebih dahulu.');
      return;
    }

    const bukuObj = katalogBuku.find((b) => Number(b.id_buku) === idBukuNum);
    if (!bukuObj) return;

    if (keranjang.some((item) => item.id_buku === idBukuNum)) {
      setError('Buku yang sama tidak boleh dimasukkan lebih dari satu kali.');
      return;
    }

    if (jumlahNum <= 0 || jumlahNum > bukuObj.stok_tersedia) {
      setError(`Jumlah eksemplar harus antara 1 hingga ${bukuObj.stok_tersedia}.`);
      return;
    }

    setKeranjang([
      ...keranjang,
      {
        id_buku: idBukuNum,
        judul: bukuObj.judul,
        penulis: bukuObj.penulis,
        isbn: bukuObj.isbn,
        stok_tersedia: bukuObj.stok_tersedia,
        jumlah: jumlahNum,
      },
    ]);

    setSelectedBukuId('');
    setJumlahPinjam(1);
  };

  const handleHapusItem = (idBuku) => {
    setKeranjang(keranjang.filter((item) => item.id_buku !== idBuku));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (keranjang.length === 0) {
      setError('Minimal satu buku harus dipilih sebelum mengajukan peminjaman.');
      return;
    }

    setSubmitting(true);
    try {
      // Sesuai kontrak pinjam.controller & pinjam.model -> masuk ke peminjaman & detail_peminjaman (id_eksemplar)
      const payload = {
        daftar_buku: keranjang.map((item) => ({
          id_buku: item.id_buku,
          jumlah: item.jumlah,
        })),
        catatan: catatan.trim() || null,
      };

      await createPinjam(payload);
      navigate('/pinjaman-saya');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal membuat pengajuan peminjaman.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedBookObj = katalogBuku.find((b) => Number(b.id_buku) === Number(selectedBukuId));

  return (
    <div style={{ maxWidth: '900px' }}>
      {/* Breadcrumb */}
      <div className="detail-breadcrumb" onClick={() => navigate('/pinjaman-saya')}>
        <span>← Pinjaman Saya</span>
        <span>/</span>
        <strong style={{ color: 'var(--text-primary)' }}>Form Pengajuan Peminjaman</strong>
      </div>

      <h1 style={{ fontSize: '24px', marginBottom: '18px' }}>Ajukan Peminjaman Buku</h1>

      {error && <div className="pinjam-modal-error">{error}</div>}

      {/* Info Peminjam Otomatis dari Akun Login */}
      <div className="detail-banner-alert" style={{ marginBottom: '20px' }}>
        <div>
          <span>Peminjam: </span>
          <strong>{user?.nama || 'Anggota'}</strong>
          {user?.nomor_anggota && <span> ({user.nomor_anggota})</span>}
        </div>
        <div>
          <span>Durasi Peminjaman: </span>
          <strong>7 Hari</strong> <small>(Dihitung sejak buku diambil)</small>
        </div>
      </div>

      {/* Card 1: Pilih Buku & Jumlah Eksemplar */}
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="info-card-label">1. PILIH KOLEKSI BUKU & JUMLAH EKSEMPLAR</div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '2.5fr 1fr auto',
            gap: '12px',
            alignItems: 'end',
          }}
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Judul Buku</label>
            <select
              className="input-field"
              value={selectedBukuId}
              onChange={(e) => {
                setSelectedBukuId(e.target.value);
                setJumlahPinjam(1);
              }}
            >
              <option value="">-- Pilih Buku yang Tersedia --</option>
              {katalogBuku
                .filter((b) => b.stok_tersedia > 0)
                .map((buku) => (
                  <option key={buku.id_buku} value={buku.id_buku}>
                    {buku.judul} — {buku.penulis} (Stok: {buku.stok_tersedia})
                  </option>
                ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Jumlah Eksemplar</label>
            <input
              type="number"
              className="input-field"
              min="1"
              max={selectedBookObj?.stok_tersedia || 1}
              value={jumlahPinjam}
              onChange={(e) => setJumlahPinjam(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn"
            style={{ background: 'var(--color-secondary)', color: '#FFFFFF' }}
            onClick={handleTambahBuku}
          >
            + Tambah ke Daftar
          </button>
        </div>
      </div>

      {/* Card 2: Tabel Ringkasan & Catatan (Tabel peminjaman.catatan) */}
      <form onSubmit={handleSubmit}>
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="info-card-label">
            <span>2. DAFTAR EKSEMPLAR YANG AKAN DIALOKASIKAN</span>
            <span>Total: {keranjang.reduce((acc, cur) => acc + cur.jumlah, 0)} Eksemplar</span>
          </div>

          {keranjang.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', padding: '12px 0 20px' }}>
              Belum ada buku dipilih. Silakan pilih buku pada form di atas.
            </p>
          ) : (
            <table className="data-table" style={{ marginBottom: '20px' }}>
              <thead>
                <tr>
                  <th>JUDUL BUKU</th>
                  <th>PENULIS</th>
                  <th>ALOKASI EKSEMPLAR</th>
                  <th>AKSI</th>
                </tr>
              </thead>
              <tbody>
                {keranjang.map((item) => (
                  <tr key={item.id_buku}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.judul}</div>
                      {item.isbn && <div className="trx-sub">ISBN: {item.isbn}</div>}
                    </td>
                    <td>{item.penulis}</td>
                    <td>
                      <span
                        style={{
                          background: 'var(--bg-sand-tint)',
                          color: 'var(--color-dark)',
                          padding: '3px 10px',
                          borderRadius: '999px',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}
                      >
                        {item.jumlah} Eksemplar (Otomatis Dipesan)
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ padding: '4px 10px', fontSize: '12px' }}
                        onClick={() => handleHapusItem(item.id_buku)}
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Catatan / Tujuan Peminjaman (Opsional)</label>
            <textarea
              className="input-field"
              rows="3"
              placeholder="Contoh: Referensi Tugas Akhir / Diambil besok pukul 10.00 WIB..."
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
            />
          </div>
        </div>

        {/* Bottom Action Bar */}
        <div className="detail-action-bar">
          <button
            type="button"
            className="btn"
            style={{ background: 'var(--bg-main)', color: 'var(--text-primary)' }}
            onClick={() => navigate('/pinjaman-saya')}
          >
            ← Batal & Kembali
          </button>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || keranjang.length === 0}
          >
            {submitting ? 'Memproses Alokasi...' : '✓ Ajukan Peminjaman Sekarang'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Insert;