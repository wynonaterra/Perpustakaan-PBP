import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPinjamById, updatePinjam } from '../../services/pinjamService';
import { getCurrentUser } from '../../services/auth';
import '../../css/Pinjam.css';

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

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await getPinjamById(id);
      setData(res.data);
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

  const handleStatusChange = async (newStatus, confirmLabel) => {
    if (!window.confirm(confirmLabel)) return;

    setSubmitting(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await updatePinjam(id, { status: newStatus });
      setMessage({ type: 'success', text: res.message || 'Status peminjaman berhasil diperbarui.' });
      fetchDetail();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memperbarui status peminjaman.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="pinjam-page" style={{ paddingTop: '20px' }}>
        <p style={{ color: '#8C7A6B' }}>Memuat detail transaksi peminjaman...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="pinjam-page" style={{ paddingTop: '20px' }}>
        <div className="pinjam-modal-error">{message.text || 'Data transaksi tidak ditemukan.'}</div>
        <button type="button" className="btn-detail-mini" onClick={() => navigate(backPath)}>
          ← Kembali ke Daftar Peminjaman
        </button>
      </div>
    );
  }

  const trxCode = `TRX-PIN-${String(data.id_peminjaman).padStart(4, '0')}`;
  const book = data.daftar_buku?.[0];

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
    const diffDays = Math.floor((due - today) / (1000 * 60 * 60 * 24));

    if (data.status === 'selesai') {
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
      sub: diffDays === 0 ? 'Jatuh tempo hari ini' : `Sisa ${diffDays} hari lagi`,
      color: '#2F6F44',
    };
  };

  const dueInfo = getDueInfo();

  const statusBadgeMap = {
    menunggu: { label: 'MENUNGGU KONFIRMASI', bg: '#FDF6EC', color: '#9A6726' },
    siap_diambil: { label: 'SIAP DIAMBIL', bg: '#EDF4FA', color: '#3B6E9C' },
    dipinjam: { label: 'SEDANG BERJALAN • AKTIF', bg: '#EBF5EE', color: '#2F6F44' },
    selesai: { label: 'SELESAI • DIKEMBALIKAN', bg: '#EBF5EE', color: '#2F6F44' },
    ditolak: { label: 'DITOLAK', bg: '#FDECEC', color: '#B42318' },
    dibatalkan: { label: 'DIBATALKAN', bg: '#F3EFEA', color: '#7D6B5D' },
    kedaluwarsa: { label: 'KEDALUWARSA', bg: '#FDECEC', color: '#B42318' },
  };

  const currentBadge =
    dueInfo.overdueDays > 0 && data.status === 'dipinjam'
      ? { label: `TERLAMBAT ${dueInfo.overdueDays} HARI`, bg: '#FDECEC', color: '#B42318' }
      : statusBadgeMap[data.status] || { label: data.status.toUpperCase(), bg: '#F5EFE4', color: '#5B4034' };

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

  const renderActionButtons = () => {
    // USER / ANGGOTA: hanya bisa membatalkan saat menunggu atau siap_diambil
    if (!isAdmin) {
      if (['menunggu', 'siap_diambil'].includes(data.status)) {
        return (
          <button
            type="button"
            className="btn btn-danger"
            disabled={submitting}
            onClick={() =>
              handleStatusChange(
                'dibatalkan',
                'Apakah Anda yakin ingin membatalkan pengajuan peminjaman ini?'
              )
            }
          >
            Batalkan Pinjaman
          </button>
        );
      }
      return null;
    }

    // ADMIN:
    if (data.status === 'menunggu') {
      return (
        <>
          <button
            type="button"
            className="btn btn-danger"
            disabled={submitting}
            onClick={() => handleStatusChange('ditolak', 'Tolak pengajuan peminjaman ini?')}
          >
            Tolak Pengajuan
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={submitting}
            onClick={() =>
              handleStatusChange(
                'siap_diambil',
                'Konfirmasi buku sudah disiapkan dan ubah status menjadi Siap Diambil?'
              )
            }
          >
            Siap Diambil
          </button>
        </>
      );
    }

    if (data.status === 'siap_diambil') {
      return (
        <>
          <button
            type="button"
            className="btn btn-danger"
            disabled={submitting}
            onClick={() => handleStatusChange('dibatalkan', 'Batalkan transaksi peminjaman ini?')}
          >
            Batalkan
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={submitting}
            onClick={() =>
              handleStatusChange(
                'dipinjam',
                'Konfirmasi buku fisik telah diserahkan ke anggota (Status: Dipinjam)?'
              )
            }
          >
            Serahkan Buku (Dipinjam)
          </button>
        </>
      );
    }

    if (data.status === 'dipinjam') {
      return (
        <button
          type="button"
          className="btn btn-primary"
          disabled={submitting}
          onClick={() =>
            handleStatusChange(
              'selesai',
              'Konfirmasi buku telah dikembalikan dan selesaikan transaksi ini?'
            )
          }
        >
          Selesaikan Pengembalian
        </button>
      );
    }

    return null;
  };

  return (
    <div className="pinjam-page" style={{ paddingTop: '16px', paddingBottom: '32px' }}>
      <div className="detail-breadcrumb" onClick={() => navigate(backPath)}>
        <span>←</span>
        <span>Kembali ke Daftar Peminjaman</span>
      </div>

      <div className="detail-top-header">
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
            <h1 style={{ margin: 0, fontSize: '26px', color: 'var(--color-walnut)' }}>
              Detail Transaksi
            </h1>
            <span
              className="status-pill-badge"
              style={{
                backgroundColor: currentBadge.bg,
                color: currentBadge.color,
                fontSize: '11px',
                letterSpacing: '0.04em',
              }}
            >
              {currentBadge.label}
            </span>
          </div>
          <div style={{ fontSize: '13px', color: 'var(--color-walnut-muted)', marginTop: '6px' }}>
            ID Sirkulasi: <strong>{trxCode}</strong> • Diajukan pada{' '}
            {formatTanggal(data.tanggal_peminjaman)}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          {renderActionButtons()}
        </div>
      </div>

      {message.text && (
        <div
          className={message.type === 'error' ? 'pinjam-modal-error' : 'alert alert-success'}
          style={{ marginBottom: '18px' }}
        >
          {message.text}
        </div>
      )}

      {/* CARD 1: IDENTITAS PEMINJAM */}
      <div className="detail-section-card">
        <div className="info-card-label">
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px',
              textTransform: 'none',
              color: 'var(--color-walnut)',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '19px', color: 'var(--color-olive-dark)' }}>
              badge
            </span>
            <strong>Identitas Peminjam</strong>
          </span>
          <span
            style={{
              fontSize: '10.5px',
              color: '#2F6F44',
              backgroundColor: '#EBF5EE',
              padding: '4px 10px',
              borderRadius: '999px',
            }}
          >
            KEANGGOTAAN TERVERIFIKASI
          </span>
        </div>

        <div className="detail-identity-grid">
          <div className="user-cell">
            <div className="avatar-circle" style={{ width: '44px', height: '44px', fontSize: '14px' }}>
              {getInitials(data.nama_anggota)}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--color-walnut)' }}>
                {data.nama_anggota}
              </div>
              <div className="trx-sub">
                ID Anggota: {data.nomor_anggota || `USR-${data.id_pengguna}`}
              </div>
            </div>
          </div>

          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-walnut-muted)', textTransform: 'uppercase' }}>
              EMAIL TERDAFTAR
            </div>
            <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--color-walnut)', marginTop: '4px' }}>
              {data.email || '—'}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-walnut-muted)', textTransform: 'uppercase' }}>
              WAKTU TRANSAKSI MASUK
            </div>
            <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--color-walnut)', marginTop: '4px' }}>
              {formatTanggal(data.tanggal_peminjaman)}
            </div>
            <div className="trx-sub">{formatJam(data.tanggal_peminjaman)}</div>
          </div>
        </div>
      </div>

      {/* CARD 2: BUKU YANG DIPINJAM */}
      <div className="detail-section-card">
        <div className="info-card-label">
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px',
              textTransform: 'none',
              color: 'var(--color-walnut)',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '19px', color: 'var(--color-olive-dark)' }}>
              menu_book
            </span>
            <strong>Buku yang Dipinjam</strong>
          </span>
          {book && (
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: '#5B4034',
                backgroundColor: '#F5EFE4',
                padding: '4px 10px',
                borderRadius: '8px',
              }}
            >
              EKS-{String(book.id_eksemplar).padStart(4, '0')}
            </span>
          )}
        </div>

        {book ? (
          <div className="detail-book-layout">
            <div className="detail-book-cover">
              <span className="material-symbols-outlined" style={{ fontSize: '34px', color: '#8C7A6B' }}>
                auto_stories
              </span>
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  color: 'var(--color-olive-dark)',
                  textTransform: 'uppercase',
                }}
              >
                KOLEKSI PERPUSTAKAAN • 1 EKSEMPLAR
              </div>
              <h3 style={{ margin: '4px 0', fontSize: '18px', color: 'var(--color-walnut)' }}>
                {book.judul}
              </h3>
              <div style={{ fontSize: '13.5px', color: 'var(--color-walnut-muted)', marginBottom: '14px' }}>
                Oleh {book.penulis}
              </div>

              <div className="detail-book-meta">
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-walnut-muted)' }}>
                    ID BUKU
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '13px', marginTop: '2px' }}>
                    BK-{book.id_buku}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-walnut-muted)' }}>
                    NO. URUT EKSEMPLAR
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '13px', marginTop: '2px' }}>
                    Eksemplar #{book.nomor_urut || 1}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-walnut-muted)' }}>
                    STATUS EKSEMPLAR
                  </div>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: '13px',
                      marginTop: '2px',
                      textTransform: 'capitalize',
                    }}
                  >
                    {book.status_eksemplar || 'Tercatat'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-walnut-muted)' }}>
                    JUMLAH PINJAM
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '13px', marginTop: '2px' }}>
                    1 Eksemplar Fisik
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p style={{ color: '#8C7A6B', margin: 0 }}>Detail buku tidak tersedia.</p>
        )}
      </div>

      {/* BARIS 3 KOLOM SEJAJAR */}
      <div className="detail-grid-3">
        <div className="detail-section-card" style={{ marginBottom: 0 }}>
          <div className="info-card-label">
            <span>TANGGAL PINJAM / AMBIL</span>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              calendar_today
            </span>
          </div>
          <div style={{ fontSize: '19px', fontWeight: 700, color: 'var(--color-walnut)' }}>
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

        <div className="detail-section-card" style={{ marginBottom: 0 }}>
          <div className="info-card-label">
            <span>BATAS JATUH TEMPO</span>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              event_available
            </span>
          </div>
          <div
            style={{
              fontSize: '19px',
              fontWeight: 700,
              color: dueInfo.overdueDays > 0 ? '#B42318' : 'var(--color-walnut)',
            }}
          >
            {data.tanggal_jatuh_tempo ? formatTanggal(data.tanggal_jatuh_tempo) : 'Belum Ditentukan'}
          </div>
          <div className="trx-sub" style={{ marginTop: '4px' }}>
            {data.tanggal_jatuh_tempo ? 'Pukul 23:59 WIB' : 'Aktif setelah buku diserahkan'}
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
      </div>

      {/* CARD 4: CATATAN & TUJUAN PEMINJAMAN */}
      <div className="detail-section-card" style={{ marginTop: '18px' }}>
        <div className="info-card-label">
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '14px',
              textTransform: 'none',
              color: 'var(--color-walnut)',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '19px', color: 'var(--color-olive-dark)' }}>
              description
            </span>
            <strong>Catatan & Tujuan Peminjaman</strong>
          </span>
        </div>

        <div className="detail-note-quote">
          {data.catatan
            ? `"${data.catatan}"`
            : 'Tidak ada catatan tambahan yang dilampirkan pada transaksi ini.'}
        </div>
      </div>


      {/* BAR AKSI BAWAH */}
      <div className="detail-action-bar">
        <button type="button" className="btn-detail-mini" onClick={() => navigate(backPath)}>
          ← Kembali ke Daftar
        </button>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          {renderActionButtons()}
        </div>
      </div>
    </div>
  );
};

export default Detail;