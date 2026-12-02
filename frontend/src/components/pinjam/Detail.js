import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPinjamById, updatePinjam } from '../../services/pinjamService';
import { getCurrentUser } from '../../services/auth';
import '../../css/Pinjam.css';

const STATUS_TRANSISI = {
  menunggu: ['disetujui', 'ditolak', 'dibatalkan'],
  disetujui: ['siap_diambil', 'dibatalkan'],
  siap_diambil: ['dipinjam', 'kedaluwarsa', 'dibatalkan'],
  dipinjam: [],
  ditolak: [],
  dibatalkan: [],
  kedaluwarsa: [],
  selesai: [],
};

const Detail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = getCurrentUser();
  const isAdmin = user?.peran === 'admin';
  const backPath = isAdmin ? '/admin/pinjam' : '/pinjaman-saya';

  const [detail, setDetail] = useState(null);
  const [statusBaru, setStatusBaru] = useState('');
  const [batasPengambilan, setBatasPengambilan] = useState('');
  const [catatanAdmin, setCatatanAdmin] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await getPinjamById(id);
      const data = res.data;
      setDetail(data);
      setCatatanAdmin(data.catatan || '');
      if (data.batas_pengambilan) {
        setBatasPengambilan(new Date(data.batas_pengambilan).toISOString().slice(0, 16));
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memuat detail peminjaman.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const handleUpdate = async (targetStatus) => {
    const chosenStatus = targetStatus || statusBaru;
    if (!chosenStatus) {
      setMessage({ type: 'error', text: 'Pilih status tujuan terlebih dahulu.' });
      return;
    }

    try {
      const payload = {
        status: chosenStatus,
        catatan: catatanAdmin,
      };
      if (batasPengambilan) {
        payload.batas_pengambilan = new Date(batasPengambilan).toISOString();
      }

      const res = await updatePinjam(id, payload);
      setMessage({ type: 'success', text: res.message });
      setStatusBaru('');
      fetchDetail();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memperbarui status peminjaman.',
      });
    }
  };

  if (loading) return <p>Memuat detail transaksi...</p>;

  if (!detail) {
    return (
      <div className="card">
        <div className="alert alert-error">{message.text || 'Transaksi tidak ditemukan.'}</div>
        <button className="btn btn-primary" onClick={() => navigate(backPath)}>
          Kembali ke Daftar
        </button>
      </div>
    );
  }

  // Hitung keterlambatan & estimasi denda (misal Rp 2.000/hari)
  let overdueDays = 0;
  if (detail.status === 'dipinjam' && detail.tanggal_jatuh_tempo) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(detail.tanggal_jatuh_tempo);
    due.setHours(0, 0, 0, 0);
    const diff = Math.floor((today - due) / (1000 * 60 * 60 * 24));
    if (diff > 0) overdueDays = diff;
  }

  const nextStatuses = STATUS_TRANSISI[detail.status] || [];
  const canMemberCancel =
    !isAdmin && ['menunggu', 'disetujui', 'siap_diambil'].includes(detail.status);

  const initials = (detail.nama_anggota || 'AG')
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <div>
      {/* Breadcrumb */}
      <div className="detail-breadcrumb" onClick={() => navigate(backPath)}>
        <span>← Daftar Sirkulasi</span>
        <span>/</span>
        <strong style={{ color: 'var(--text-primary)' }}>Detail Transaksi</strong>
      </div>

      {/* Header Transaksi & Badge Status */}
      <div className="detail-header-row">
        <h1 style={{ fontSize: '26px' }}>
          TRX-PIN-{String(detail.id_peminjaman).padStart(4, '0')}
        </h1>
        <span
          style={{
            padding: '5px 14px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 700,
            textTransform: 'uppercase',
            background:
              overdueDays > 0 || ['ditolak', 'dibatalkan', 'kedaluwarsa'].includes(detail.status)
                ? 'var(--status-danger-text)'
                : detail.status === 'selesai' || detail.status === 'disetujui'
                ? 'var(--color-primary)'
                : 'var(--color-dark)',
            color: '#FFFFFF',
          }}
        >
          {overdueDays > 0 ? `TERLAMBAT ${overdueDays} HARI` : detail.status.replace('_', ' ')}
        </span>
      </div>

      {message.text && (
        <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {message.text}
        </div>
      )}

      {/* Banner Status / Keterlambatan */}
      <div className={`detail-banner-alert ${overdueDays > 0 ? 'danger' : ''}`}>
        <div>
          <strong>
            {overdueDays > 0
              ? `Terlambat ${overdueDays} Hari`
              : `Status Sirkulasi: ${detail.status.replace('_', ' ').toUpperCase()}`}
          </strong>
          {detail.tanggal_jatuh_tempo && (
            <span style={{ marginLeft: '10px' }}>
              • Batas Pengembalian:{' '}
              <strong>
                {new Date(detail.tanggal_jatuh_tempo).toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </strong>
            </span>
          )}
        </div>
        {overdueDays > 0 && (
          <div>
            Estimasi Denda:{' '}
            <strong style={{ fontSize: '15px' }}>
              Rp {(overdueDays * 2000).toLocaleString('id-ID')}
            </strong>{' '}
            <small>(Rp 2.000/hari)</small>
          </div>
        )}
      </div>

      {/* 2 KARTU UTAMA: INFORMASI PEMINJAM & BUKU DIPINJAM */}
      <div className="detail-grid-2">
        {/* Kartu Kiri: Informasi Peminjam */}
        <div className="card">
          <div className="info-card-label">
            <span>INFORMASI PEMINJAM</span>
            <span
              style={{
                background: 'var(--status-success-bg)',
                color: 'var(--status-success-text)',
                padding: '2px 10px',
                borderRadius: '999px',
                fontSize: '11px',
              }}
            >
              • Aktif
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              className="avatar-circle"
              style={{ width: '56px', height: '56px', fontSize: '18px' }}
            >
              {initials}
            </div>
            <div>
              <h3 style={{ fontSize: '18px', marginBottom: '2px' }}>{detail.nama_anggota}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '10px' }}>
                {detail.nomor_anggota || `ID-${detail.id_pengguna}`} • Anggota Perpustakaan
              </p>
              {detail.email && (
                <a
                  href={`mailto:${detail.email}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 12px',
                    borderRadius: '8px',
                    border: 'var(--border-light)',
                    background: 'var(--bg-main)',
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  ✉ {detail.email}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Kartu Kanan: Buku & Eksemplar Dipinjam */}
        <div className="card">
          <div className="info-card-label">
            <span>BUKU DIPINJAM ({detail.daftar_buku?.length || 0} EKSEMPLAR)</span>
            <span className="eks-code">
              {detail.daftar_buku?.[0]
                ? `EKS-${String(detail.daftar_buku[0].id_eksemplar).padStart(4, '0')}`
                : '-'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {detail.daftar_buku?.map((buku) => (
              <div
                key={buku.id_detail_peminjaman}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  paddingBottom: '10px',
                  borderBottom: '1px solid #F2ECE1',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="book-thumb-mini" style={{ width: '42px', height: '56px' }}>
                    <span className="material-symbols-outlined">menu_book</span>
                  </div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: '15px' }}>
                      {buku.judul}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '12.5px' }}>
                      {buku.penulis} • Eksemplar #{buku.nomor_urut}
                    </div>
                  </div>
                </div>
                <span className="eks-code">
                  EKS-{String(buku.id_eksemplar).padStart(4, '0')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3 KARTU INFORMASI WAKTU & CATATAN */}
      <div className="detail-grid-3">
        <div className="card">
          <div className="info-card-label">📅 TANGGAL PENGAJUAN</div>
          <div style={{ fontSize: '17px', fontWeight: 700 }}>
            {new Date(detail.tanggal_peminjaman).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
          </div>
          <div className="trx-sub">
            {new Date(detail.tanggal_peminjaman).toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            })}{' '}
            WIB
          </div>
        </div>

        <div className="card">
          <div
            className="info-card-label"
            style={{ color: overdueDays > 0 ? 'var(--status-danger-text)' : 'var(--text-secondary)' }}
          >
            🗓️ JATUH TEMPO / BATAS AMBIL
          </div>
          <div
            style={{
              fontSize: '17px',
              fontWeight: 700,
              color: overdueDays > 0 ? 'var(--status-danger-text)' : 'var(--text-primary)',
            }}
          >
            {detail.tanggal_jatuh_tempo
              ? new Date(detail.tanggal_jatuh_tempo).toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : detail.batas_pengambilan
              ? new Date(detail.batas_pengambilan).toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Menunggu Pengambilan'}
          </div>
          <div className="trx-sub">
            {detail.waktu_pengambilan
              ? `Diambil: ${new Date(detail.waktu_pengambilan).toLocaleDateString('id-ID')}`
              : 'Durasi pinjam: 7 Hari'}
          </div>
        </div>

        <div className="card">
          <div className="info-card-label">📄 CATATAN PEMINJAMAN</div>
          <div style={{ fontSize: '15px', fontWeight: 600 }}>
            {detail.catatan || 'Tidak ada catatan khusus'}
          </div>
          <div className="trx-sub" style={{ textTransform: 'capitalize' }}>
            Status: {detail.status.replace('_', ' ')}
          </div>
        </div>
      </div>

      {/* PANEL FORM UPDATE ADMIN (Jika masih bisa diproses) */}
      {isAdmin && nextStatuses.length > 0 && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <div className="info-card-label">PROSES PERSYARATAN & STATUS (ADMIN)</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>Status Berikutnya</label>
              <select
                className="input-field"
                style={{ marginTop: '4px' }}
                value={statusBaru}
                onChange={(e) => setStatusBaru(e.target.value)}
              >
                <option value="">-- Pilih Status --</option>
                {nextStatuses.map((st) => (
                  <option key={st} value={st}>
                    {st.replace('_', ' ').toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>Batas Pengambilan (Opsional)</label>
              <input
                type="datetime-local"
                className="input-field"
                style={{ marginTop: '4px' }}
                value={batasPengambilan}
                onChange={(e) => setBatasPengambilan(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: 600 }}>Catatan Petugas</label>
              <input
                type="text"
                className="input-field"
                style={{ marginTop: '4px' }}
                value={catatanAdmin}
                onChange={(e) => setCatatanAdmin(e.target.value)}
                placeholder="Keterangan..."
              />
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM ACTION BAR (Sesuai Referensi Gambar 2) */}
      <div className="detail-action-bar">
        <button
          type="button"
          className="btn"
          style={{ background: 'var(--bg-main)', color: 'var(--text-primary)' }}
          onClick={() => navigate(backPath)}
        >
          ← Kembali
        </button>

        <div style={{ display: 'flex', gap: '10px' }}>
          {canMemberCancel && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => handleUpdate('dibatalkan')}
            >
              Batalkan Pengajuan
            </button>
          )}

          {isAdmin && nextStatuses.length > 0 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleUpdate()}
            >
              ✓ Simpan & Proses Status
            </button>
          )}

          {isAdmin && detail.status === 'dipinjam' && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/admin/pengembalian')}
            >
              ✓ Proses Pengembalian Buku
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Detail;