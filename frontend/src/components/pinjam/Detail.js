
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPinjamById, updatePinjam } from '../../services/pinjamService';
import { getCurrentUser } from '../../services/auth';
import '../../css/Pinjam.css';
import { IMAGE_URL } from '../../services/api';

const Detail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const user = getCurrentUser();
  const isAdmin = user?.peran === 'admin';
  const backPath = isAdmin ? '/admin/pinjam' : '/pinjaman';

  // ==========================================
  // FETCH DETAIL PEMINJAMAN
  // ==========================================
  const fetchDetail = async () => {
    setLoading(true);

    try {
      const res = await getPinjamById(id);
      setData(res.data || res);
    } catch (err) {
      setMessage({
        type: 'error',
        text:
          err.response?.data?.message ||
          err.message ||
          'Gagal memuat detail peminjaman.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  // ==========================================
  // UPDATE STATUS PEMINJAMAN
  // ==========================================
  const handleStatusChange = async (newStatus, confirmLabel) => {
    if (!window.confirm(confirmLabel)) return;

    setSubmitting(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await updatePinjam(id, { status: newStatus });

      setMessage({
        type: 'success',
        text: res.message || 'Status peminjaman berhasil diperbarui.',
      });

      await fetchDetail();
    } catch (err) {
      setMessage({
        type: 'error',
        text:
          err.response?.data?.message ||
          err.message ||
          'Gagal memperbarui status peminjaman.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // LOADING & EMPTY STATE
  // ==========================================
  if (loading) {
    return (
      <div className="pinjam-page detail-page-container">
        <p style={{ color: '#8C7A6B' }}>
          Memuat detail transaksi peminjaman...
        </p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="pinjam-page detail-page-container">
        <div className="pinjam-modal-error">
          {message.text || 'Data transaksi tidak ditemukan.'}
        </div>

        <button
          type="button"
          className="btn-back-pill"
          onClick={() => navigate(backPath)}
        >
          <span>←</span>
          <span>Kembali ke Daftar Peminjaman</span>
        </button>
      </div>
    );
  }

  // ==========================================
  // DATA TRANSAKSI
  // ==========================================
  const trxCode = `TRX-PIN-${String(data.id_peminjaman).padStart(4, '0')}`;
  const book = data.daftar_buku?.[0];
  const status = String(data.status || '').toLowerCase();

  // ==========================================
  // INFORMASI JATUH TEMPO
  // ==========================================
  const getDueInfo = () => {
    if (!data.tanggal_jatuh_tempo) {
      return {
        overdueDays: 0,
        label: 'Belum Berjalan',
        sub: 'Menunggu pengambilan buku fisik',
        color: '#8C7A6B',
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(data.tanggal_jatuh_tempo);
    due.setHours(0, 0, 0, 0);

    const diffDays = Math.floor(
      (due - today) / (1000 * 60 * 60 * 24)
    );

    if (status === 'selesai') {
      return {
        overdueDays: 0,
        label: 'Sudah Dikembalikan',
        sub: 'Transaksi selesai & buku kembali',
        color: '#2F6F44',
      };
    }

    if (diffDays < 0) {
      const late = Math.abs(diffDays);

      return {
        overdueDays: late,
        label: `Terlambat ${late} Hari`,
        sub: 'Melewati batas jatuh tempo',
        color: '#B42318',
      };
    }

    return {
      overdueDays: 0,
      label: 'Tepat Waktu',
      sub:
        diffDays === 0
          ? 'Jatuh tempo hari ini'
          : `Sisa ${diffDays} hari lagi`,
      color: '#2F6F44',
    };
  };

  const dueInfo = getDueInfo();
// ==========================================
// STATUS BADGE
// ==========================================
const statusBadgeMap = {
  menunggu: {
    label: 'MENUNGGU KONFIRMASI',
    className: 'detail-menunggu',
  },
  siap_diambil: {
    label: 'SIAP DIAMBIL',
    className: 'detail-siap-diambil',
  },
  dipinjam: {
    label: 'SEDANG BERJALAN',
    className: 'detail-dipinjam',
  },
  selesai: {
    label: 'SELESAI',
    className: 'detail-selesai',
  },
  ditolak: {
    label: 'DITOLAK',
    className: 'detail-ditolak',
  },
  dibatalkan: {
    label: 'DIBATALKAN',
    className: 'detail-dibatalkan',
  },
  kedaluwarsa: {
    label: 'KEDALUWARSA',
    className: 'detail-ditolak',
  },
};

const currentBadge =
  dueInfo.overdueDays > 0 && status === 'dipinjam'
    ? {
        label: `TERLAMBAT ${dueInfo.overdueDays} HARI`,
        className: 'detail-ditolak',
      }
    : statusBadgeMap[status] || {
        label: status.toUpperCase() || 'TIDAK DIKETAHUI',
        className: 'detail-dibatalkan',
      };
      
  // ==========================================
  // HELPER FUNCTIONS
  // ==========================================
  const getInitials = (name = '') =>
    name
      .split(' ')
      .slice(0, 2)
      .map((n) => n[0])
      .join('')
      .toUpperCase() || 'AG';

  const formatTanggal = (dateStr) => {
    if (!dateStr) return '—';

    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatJam = (dateStr) => {
    if (!dateStr) return '';

    return (
      'Pukul ' +
      new Date(dateStr).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }) +
      ' WIB'
    );
  };

  // ==========================================
  // TOMBOL AKSI BERDASARKAN ROLE & STATUS
  // ==========================================
  const renderActionButtons = (variant = 'banner') => {
    const isBanner = variant === 'banner';

    // ANGGOTA: membatalkan pengajuan
    if (!isAdmin) {
      if (['menunggu', 'siap_diambil'].includes(status)) {
        return (
          <button
            type="button"
            className={
              isBanner
                ? 'btn-detail-banner-danger'
                : 'btn-detail-danger'
            }
            disabled={submitting}
            onClick={() =>
              handleStatusChange(
                'dibatalkan',
                'Apakah Anda yakin ingin membatalkan pengajuan peminjaman ini?'
              )
            }
          >
            <span className="material-symbols-outlined">
              cancel
            </span>
            <span>Batalkan Pinjaman</span>
          </button>
        );
      }

      return null;
    }

    // ADMIN: MENUNGGU -> DITOLAK / SIAP DIAMBIL
    if (status === 'menunggu') {
      return (
        <>
          <button
            type="button"
            className={
              isBanner
                ? 'btn-detail-banner-danger'
                : 'btn-detail-danger'
            }
            disabled={submitting}
            onClick={() =>
              handleStatusChange(
                'ditolak',
                'Tolak pengajuan peminjaman ini?'
              )
            }
          >
            <span className="material-symbols-outlined">
              close
            </span>
            <span>Tolak Pengajuan</span>
          </button>

          <button
            type="button"
            className={
              isBanner
                ? 'btn-detail-banner-primary'
                : 'btn-detail-primary'
            }
            disabled={submitting}
            onClick={() =>
              handleStatusChange(
                'siap_diambil',
                'Konfirmasi buku sudah disiapkan dan ubah status menjadi Siap Diambil?'
              )
            }
          >
            <span className="material-symbols-outlined">
              inventory_2
            </span>
            <span>Siap Diambil</span>
          </button>
        </>
      );
    }

    // ADMIN: SIAP DIAMBIL -> DIBATALKAN / DIPINJAM
    if (status === 'siap_diambil') {
      return (
        <>
          <button
            type="button"
            className={
              isBanner
                ? 'btn-detail-banner-danger'
                : 'btn-detail-danger'
            }
            disabled={submitting}
            onClick={() =>
              handleStatusChange(
                'dibatalkan',
                'Batalkan transaksi peminjaman ini?'
              )
            }
          >
            <span className="material-symbols-outlined">
              close
            </span>
            <span>Batalkan</span>
          </button>

          <button
            type="button"
            className={
              isBanner
                ? 'btn-detail-banner-primary'
                : 'btn-detail-primary'
            }
            disabled={submitting}
            onClick={() =>
              handleStatusChange(
                'dipinjam',
                'Konfirmasi buku fisik telah diserahkan ke anggota (Status: Dipinjam)?'
              )
            }
          >
            <span className="material-symbols-outlined">
              handshake
            </span>
            <span>Serahkan Buku</span>
          </button>
        </>
      );
    }

    // ADMIN: DIPINJAM -> HALAMAN CREATE PENGEMBALIAN
    if (status === 'dipinjam') {
      const daftarBuku = Array.isArray(data.daftar_buku)
        ? data.daftar_buku
        : [];

      const idDetailPeminjaman =
        daftarBuku[0]?.id_detail_peminjaman;

      return (
        <button
          type="button"
          className={
            isBanner
              ? 'btn-detail-banner-primary'
              : 'btn-detail-primary'
          }
          disabled={submitting}
          onClick={() => {
            if (idDetailPeminjaman) {
              navigate(
                `/admin/kembali/create/${idDetailPeminjaman}`
              );
            } else {
              alert(
                'ID detail peminjaman tidak ditemukan pada transaksi ini.'
              );
            }
          }}
        >
          <span className="material-symbols-outlined">
            task_alt
          </span>
          <span>Selesaikan Pengembalian</span>
        </button>
      );
    }

    return null;
  };

  // ==========================================
  // RENDER
  // ==========================================
  return (
    <div className="pinjam-page detail-page-container">

      {/* TOMBOL KEMBALI */}
      <div style={{ marginBottom: '14px' }}>
        <button
          type="button"
          className="btn-back-pill"
          onClick={() => navigate(backPath)}
        >
          <span>←</span>
          <span>Kembali ke Daftar Peminjaman</span>
        </button>
      </div>

      {/* HEADER DETAIL TRANSAKSI */}
      <div className="detail-top-header">
        <div className="detail-header-main">
          <div className="detail-title-row">
            <h1 className="detail-page-title">
              Detail Transaksi
            </h1>

            <span
              className={`status-pill-badge detail-status-badge ${currentBadge.className}`}
            >
              {currentBadge.label}
            </span>
          </div>

          <div className="detail-subtitle">
            <span>
              ID: <strong>{trxCode}</strong>
            </span>

            <span className="detail-dot-sep">•</span>

            <span>
              Diajukan pada {formatTanggal(data.tanggal_peminjaman)}
            </span>
          </div>
        </div>

        <div className="detail-header-actions">
          {renderActionButtons('banner')}
        </div>
      </div>

      {/* NOTIFIKASI */}
      {message.text && (
        <div
          className={
            message.type === 'error'
              ? 'pinjam-modal-error'
              : 'alert alert-success detail-alert-spacing'
          }
        >
          {message.text}
        </div>
      )}

      {/* CARD 1: IDENTITAS PEMINJAM */}
      {isAdmin && (
        <div className="detail-section-card">
          <div className="detail-card-header">
            <h3 className="detail-card-title">
              <span className="material-symbols-outlined detail-card-title-icon">
                badge
              </span>
              <span>Identitas Peminjam</span>
            </h3>
          </div>

          <div className="detail-identity-grid">
            <div className="user-cell">
              <div
                className="avatar-circle"
                style={{
                  width: '44px',
                  height: '44px',
                  fontSize: '14px',
                }}
              >
                {getInitials(data.nama_anggota)}
              </div>

              <div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: '15px',
                    color: 'var(--color-walnut)',
                  }}
                >
                  {data.nama_anggota}
                </div>

                <div className="trx-sub">
                  ID Anggota:{' '}
                  {data.nomor_anggota || `USR-${data.id_pengguna}`}
                </div>
              </div>
            </div>

            <div>
              <div className="detail-meta-label">
                EMAIL TERDAFTAR
              </div>
              <div className="detail-meta-value">
                {data.email || '—'}
              </div>
            </div>

            <div>
              <div className="detail-meta-label">
                WAKTU TRANSAKSI MASUK
              </div>
              <div className="detail-meta-value">
                {formatTanggal(data.tanggal_peminjaman)}
              </div>
              <div className="trx-sub">
                {formatJam(data.tanggal_peminjaman)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CARD 2: BUKU YANG DIPINJAM */}
      <div className="detail-section-card">
        <div className="detail-card-header">
          <h3 className="detail-card-title">
            <span className="material-symbols-outlined detail-card-title-icon">
              menu_book
            </span>
            <span>Buku yang Dipinjam</span>
          </h3>

          {book && (
            <span className="detail-eks-pill">
              EKS-{String(book.id_eksemplar).padStart(4, '0')}
            </span>
          )}
        </div>

        {book ? (
          <div className="detail-book-rich">
            {/* SAMPUL BUKU */}
            <div className="detail-book-cover-box">
              {book.gambar_sampul ? (
                <img
                  src={
                    book.gambar_sampul.startsWith('http')
                      ? book.gambar_sampul
                      : `${IMAGE_URL}/${book.gambar_sampul.replace(/^\/+/, '')}`
                  }
                  alt={book.judul}
                  className="detail-book-cover-img"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}

              <div
                className="detail-book-cover-fallback"
                style={{
                  display: book.gambar_sampul ? 'none' : 'flex',
                }}
              >
                <span className="material-symbols-outlined">
                  auto_stories
                </span>
              </div>
            </div>

            {/* INFORMASI BUKU */}
            <div className="detail-book-body">
              <div className="detail-book-top-info">
                <div>
                  <h4 className="detail-book-title">
                    {book.judul}
                  </h4>
                  <div className="detail-book-author">
                    Oleh {book.penulis}
                  </div>
                </div>
              </div>

              <div className="detail-book-specs-grid">
                <div>
                  <div className="detail-meta-label">
                    ID BUKU
                  </div>
                  <div className="detail-meta-value">
                    BK-{book.id_buku}
                  </div>
                </div>

                <div>
                  <div className="detail-meta-label">
                    NO. URUT EKSEMPLAR
                  </div>
                  <div className="detail-meta-value">
                    Eksemplar #{book.nomor_urut || 1}
                  </div>
                </div>

                <div>
                  <div className="detail-meta-label">
                    STATUS EKSEMPLAR
                  </div>
                  <div
                    className="detail-meta-value"
                    style={{ textTransform: 'capitalize' }}
                  >
                    {book.status_buku === 'nonaktif'
                      ? '-'
                      : book.status_eksemplar || 'Tercatat'}
                  </div>
                </div>

                <div>
                  <div className="detail-meta-label">
                    STATUS BUKU
                  </div>
                  <div
                    className="detail-meta-value"
                    style={{
                      textTransform: 'capitalize',
                      color:
                        book.status_buku === 'nonaktif'
                          ? '#C0392B'
                          : '#4E6B48',
                    }}
                  >
                    {book.status_buku === 'nonaktif'
                      ? 'Nonaktif'
                      : 'Aktif'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p style={{ color: '#8C7A6B', margin: 0 }}>
            Detail buku tidak tersedia.
          </p>
        )}
      </div>

      {/* BARIS 3 KOLOM: TANGGAL, JATUH TEMPO, CATATAN */}
      <div className="detail-grid-3">

        {/* TANGGAL PINJAM */}
        <div
          className="detail-section-card"
          style={{ marginBottom: 0 }}
        >
          <div className="info-card-label">
            <span>TANGGAL PINJAM / AMBIL</span>
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '18px' }}
            >
              calendar_today
            </span>
          </div>

          <div
            style={{
              fontSize: '19px',
              fontWeight: 700,
              color: 'var(--color-walnut)',
            }}
          >
            {data.waktu_pengambilan
              ? formatTanggal(data.waktu_pengambilan)
              : formatTanggal(data.tanggal_peminjaman)}
          </div>

          <div className="trx-sub" style={{ marginTop: '4px' }}>
            {data.waktu_pengambilan
              ? formatJam(data.waktu_pengambilan)
              : 'Waktu pengajuan transaksi'}
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border-light)',
              marginTop: '14px',
              paddingTop: '10px',
              fontSize: '12px',
              color: 'var(--color-walnut-muted)',
            }}
          >
            Durasi standar: 7 hari kalender
          </div>
        </div>

        {/* BATAS JATUH TEMPO */}
        <div
          className="detail-section-card"
          style={{ marginBottom: 0 }}
        >
          <div className="info-card-label">
            <span>BATAS JATUH TEMPO</span>
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '18px' }}
            >
              event_available
            </span>
          </div>

          <div
            style={{
              fontSize: '19px',
              fontWeight: 700,
              color:
                dueInfo.overdueDays > 0
                  ? '#B42318'
                  : 'var(--color-walnut)',
            }}
          >
            {data.tanggal_jatuh_tempo
              ? formatTanggal(data.tanggal_jatuh_tempo)
              : 'Belum Ditentukan'}
          </div>

          <div className="trx-sub" style={{ marginTop: '4px' }}>
            {data.tanggal_jatuh_tempo
              ? 'Pukul 23:59 WIB'
              : 'Aktif setelah buku diserahkan'}
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border-light)',
              marginTop: '14px',
              paddingTop: '10px',
              fontSize: '12px',
              color: dueInfo.color,
              fontWeight: 600,
            }}
          >
            {dueInfo.sub}
          </div>
        </div>

        {/* CATATAN PEMINJAMAN */}
        <div
          className="detail-section-card"
          style={{ marginBottom: 0 }}
        >
          <div className="info-card-label">
            <span>CATATAN & TUJUAN PEMINJAMAN</span>
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '18px' }}
            >
              description
            </span>
          </div>

          <div
            style={{
              fontSize: '19px',
              fontWeight: 700,
              color: 'var(--color-walnut)',
            }}
          >
            {data.catatan
              ? `"${data.catatan}"`
              : 'Tidak ada catatan tambahan'}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Detail;
