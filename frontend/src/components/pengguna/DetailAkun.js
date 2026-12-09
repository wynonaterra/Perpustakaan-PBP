import React, { useEffect, useState } from 'react';
import api, { IMAGE_URL } from '../../services/api';
import '../../css/Profil.css';
import '../../css/ManajemenAkun.css';

const MAX_KUOTA_PINJAM = 3;
const ROWS_PER_PAGE = 10;

export default function DetailAkun({ userId, onClose, onEditClick }) {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [detailData, setDetailData] = useState(null);

  // Pagination terpisah untuk Riwayat Buku & Riwayat Ruangan (10 baris per halaman)
  const [pageBuku, setPageBuku] = useState(1);
  const [pageRuang, setPageRuang] = useState(1);

  useEffect(() => {
    if (!userId) return;

    const fetchDetail = async () => {
      setLoading(true);
      setErrorMsg('');
      setPageBuku(1);
      setPageRuang(1);

      try {
        const response = await api.get(`/auth/users/${userId}/detail`);
        setDetailData(response.data.data);
      } catch (err) {
        setErrorMsg(
          err.response?.data?.message ||
            err.message ||
            'Gagal memuat detail pengguna.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [userId]);

  const getAvatarUrl = (foto) => {
    if (!foto) return null;

    return foto.startsWith('http')
      ? foto
      : `${IMAGE_URL}${foto.startsWith('/') ? '' : '/'}${foto}`;
  };

  const getInitials = (nama) =>
    (nama || 'U')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((n) => n[0])
      .join('')
      .toUpperCase();

  const parseLocalDate = (isoDate) => {
    if (!isoDate) return null;
    const datePart = String(isoDate).split('T')[0];
    const parts = datePart.split('-');
    if (parts.length === 3) {
      const year = Number(parts[0]);
      const month = Number(parts[1]) - 1;
      const day = Number(parts[2]);
      if (!Number.isNaN(year) && !Number.isNaN(month) && !Number.isNaN(day)) {
        return new Date(year, month, day);
      }
    }
    const parsed = new Date(isoDate);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  const formatTanggal = (isoDate) => {
    if (!isoDate) return '-';
    const d = parseLocalDate(isoDate);
    if (!d) return isoDate;
    return d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatTanggalHari = (isoDate) => {
    if (!isoDate) return '-';
    const d = parseLocalDate(isoDate);
    if (!d) return isoDate;
    return d.toLocaleDateString('id-ID', {
      weekday: 'long',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatRupiah = (angka) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka || 0);

  const detailUser = detailData?.user || null;
  const detailRiwayatBuku = detailData?.riwayat_buku || [];
  const detailRiwayatRuang = detailData?.riwayat_ruang || [];
  const detailDendaAktif = detailData?.total_denda_aktif || 0;

  // Hitung 4 KPI (Sama persis dengan UserProfil.js)
  const statusAktifList = ['menunggu', 'disetujui', 'siap_diambil', 'dipinjam'];
  const detailBukuAktif = detailRiwayatBuku.filter((item) =>
    statusAktifList.includes(String(item.status || '').toLowerCase())
  ).length;
  const detailSisaKuota = Math.max(0, MAX_KUOTA_PINJAM - detailBukuAktif);

  const detailSelesai = detailRiwayatBuku.filter(
    (item) => String(item.status || '').toLowerCase() === 'selesai'
  );
  const detailTepatWaktu = detailSelesai.filter((item) => {
    if (!item.tanggal_pengembalian || !item.tanggal_jatuh_tempo) return true;
    const tglKembali = parseLocalDate(item.tanggal_pengembalian);
    const tglTenggat = parseLocalDate(item.tanggal_jatuh_tempo);
    if (!tglKembali || !tglTenggat) return true;
    return tglKembali <= tglTenggat;
  }).length;
  const detailKetepatan =
    detailSelesai.length > 0
      ? Math.round((detailTepatWaktu / detailSelesai.length) * 100)
      : 100;

  // Pagination Riwayat Buku (10 baris per halaman)
  const totalPagesBuku = Math.max(1, Math.ceil(detailRiwayatBuku.length / ROWS_PER_PAGE));
  const paginatedBuku = detailRiwayatBuku.slice(
    (pageBuku - 1) * ROWS_PER_PAGE,
    pageBuku * ROWS_PER_PAGE
  );

  // Pagination Riwayat Ruangan (10 baris per halaman)
  const totalPagesRuang = Math.max(1, Math.ceil(detailRiwayatRuang.length / ROWS_PER_PAGE));
  const paginatedRuang = detailRiwayatRuang.slice(
    (pageRuang - 1) * ROWS_PER_PAGE,
    pageRuang * ROWS_PER_PAGE
  );

  const getLoanDisplayInfo = (item) => {
    const statusRaw = String(item.status || '').toLowerCase().trim();
    const dendaTercatat = Number(item.jumlah_denda || 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = parseLocalDate(item.tanggal_jatuh_tempo);
    if (due) due.setHours(0, 0, 0, 0);

    const diffDays = due ? Math.round((due - today) / (1000 * 60 * 60 * 24)) : null;

    if (statusRaw === 'dipinjam' && diffDays !== null && diffDays < 0) {
      const telatHari = Math.abs(diffDays);
      return {
        isLate: true,
        badgeClass: 'user-pill-danger',
        badgeText: `Terlambat ${telatHari} Hari`,
        ketClass: 'text-danger-bold',
        ketText: `Terlambat ${telatHari} Hari`,
        dendaText: `Denda ${formatRupiah(dendaTercatat > 0 ? dendaTercatat : telatHari * 1000)}`,
      };
    }

    if (statusRaw === 'dipinjam' || statusRaw === 'siap_diambil') {
      return {
        isLate: false,
        badgeClass: 'user-pill-olive',
        badgeText: statusRaw === 'siap_diambil' ? 'Siap Diambil' : 'Sedang Dipinjam',
        ketClass: 'text-olive-bold',
        ketText: diffDays !== null && diffDays >= 0 ? `Sisa ${diffDays} Hari` : 'Aktif',
        dendaText: dendaTercatat > 0 ? `Denda ${formatRupiah(dendaTercatat)}` : null,
      };
    }

    if (statusRaw === 'menunggu' || statusRaw === 'disetujui') {
      return {
        isLate: false,
        badgeClass: 'user-pill-info',
        badgeText: statusRaw === 'menunggu' ? 'Menunggu Konfirmasi' : 'Disetujui',
        ketClass: 'text-muted-normal',
        ketText: 'Menunggu pengambilan',
        dendaText: null,
      };
    }

    if (statusRaw === 'ditolak' || statusRaw === 'dibatalkan' || statusRaw === 'kedaluwarsa') {
      return {
        isLate: false,
        badgeClass: 'user-pill-danger',
        badgeText: item.status,
        ketClass: 'text-muted-normal',
        ketText: '-',
        dendaText: null,
      };
    }

    // Status 'selesai': cek apakah dikembalikan melewati tenggat
    let isReturnedLate = false;
    if (item.tanggal_pengembalian && due) {
      const returnedDate = parseLocalDate(item.tanggal_pengembalian);
      if (returnedDate) {
        returnedDate.setHours(0, 0, 0, 0);
        isReturnedLate = returnedDate > due;
      }
    }

    return {
      isLate: isReturnedLate,
      badgeClass: 'user-pill-sand',
      badgeText: 'Selesai',
      ketClass: isReturnedLate ? 'text-danger-bold' : 'text-muted-normal',
      ketText: isReturnedLate ? 'Terlambat' : 'Tepat Waktu',
      dendaText: dendaTercatat > 0 ? `Denda ${formatRupiah(dendaTercatat)}` : null,
    };
  };

  const getRoomDisplayInfo = (rg) => {
    const s = String(rg.status || '').toLowerCase().trim();
    if (s === 'disetujui' || s === 'approved' || s === 'diterima') {
      return {
        isActive: true,
        badgeClass: 'user-pill-olive-solid',
        badgeText: 'Disetujui',
      };
    }
    if (s.includes('menunggu') || s === 'pending') {
      return {
        isActive: true,
        badgeClass: 'user-pill-info',
        badgeText: 'Menunggu',
      };
    }
    if (s === 'ditolak' || s === 'dibatalkan' || s === 'rejected') {
      return {
        isActive: false,
        badgeClass: 'user-pill-danger',
        badgeText: rg.status,
      };
    }
    return {
      isActive: false,
      badgeClass: 'user-pill-olive',
      badgeText: rg.status || 'Selesai',
    };
  };

  return (
    <div className="modal-overlay">
      <div className="modal-detail-wide">
        <div className="modal-top-bar detail-modal-header">
          <div>
            <h3>Detail Informasi Anggota</h3>
            <p className="detail-modal-subtitle">
              Data identitas keanggotaan, ringkasan KPI peminjaman, serta riwayat buku dan ruangan
            </p>
          </div>
          <button type="button" className="btn-close-icon" onClick={onClose}>
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {loading ? (
          <div className="detail-modal-loading">
            Memuat detail anggota dan riwayat peminjaman...
          </div>
        ) : errorMsg ? (
          <div className="detail-modal-error">{errorMsg}</div>
        ) : !detailUser ? null : (
          <>
            {/* 1. DATA DIRI ANGGOTA */}
            <div className="detail-profile-card">
              <div className="detail-profile-top">
                <div className="detail-profile-identity">
                  {getAvatarUrl(detailUser.foto_profil) ? (
                    <img
                      src={getAvatarUrl(detailUser.foto_profil)}
                      alt={detailUser.nama}
                      className="detail-profile-avatar"
                    />
                  ) : (
                    <div className="detail-profile-initials">
                      {getInitials(detailUser.nama)}
                    </div>
                  )}

                  <div>
                    <div className="detail-profile-name-row">
                      <h4 className="detail-profile-name">{detailUser.nama}</h4>
                      <span
                        className={`user-pill-status ${
                          detailUser.status === 'aktif' ? 'aktif' : 'nonaktif'
                        }`}
                      >
                        {detailUser.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                      </span>
                      {detailUser.nomor_anggota && (
                        <span className="user-pill-member">{detailUser.nomor_anggota}</span>
                      )}
                    </div>
                    <p className="detail-profile-joined">
                      Terdaftar sejak {formatTanggal(detailUser.dibuat_pada)}
                    </p>
                  </div>
                </div>

                {onEditClick && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-detail-edit-account"
                    onClick={() => onEditClick(detailUser)}
                  >
                    <span className="material-symbols-outlined">edit</span>
                    Atur Status Akun
                  </button>
                )}
              </div>

              <div className="detail-biodata-grid">
                <div className="detail-bio-item">
                  <span>Email Terdaftar</span>
                  <strong>{detailUser.email || '-'}</strong>
                </div>
                <div className="detail-bio-item">
                  <span>Nomor Telepon</span>
                  <strong>{detailUser.no_telepon || 'Belum diisi'}</strong>
                </div>
                <div className="detail-bio-item">
                  <span>Alamat Domisili</span>
                  <strong>{detailUser.alamat || 'Belum diisi'}</strong>
                </div>
              </div>
            </div>

            {/* 2. 4 KPI SAMA SEPERTI USER PROFIL */}
            <div className="user-ref-stats detail-stats-row">
              <div className="user-ref-stat-box">
                <div className="user-ref-stat-icon olive">
                  <span className="material-symbols-outlined">book</span>
                </div>
                <div className="user-ref-stat-body">
                  <span className="user-ref-stat-label">Sisa Kuota</span>
                  <span className="user-ref-stat-val olive">
                    {detailSisaKuota}/{MAX_KUOTA_PINJAM}
                  </span>
                  <span className="user-ref-stat-sub">{detailBukuAktif} Buku Aktif</span>
                </div>
              </div>

              <div className="user-ref-stat-box">
                <div className="user-ref-stat-icon sand">
                  <span className="material-symbols-outlined">verified</span>
                </div>
                <div className="user-ref-stat-body">
                  <span className="user-ref-stat-label">Ketepatan</span>
                  <span className="user-ref-stat-val sand">{detailKetepatan}%</span>
                  <span className="user-ref-stat-sub olive">Tepat Waktu</span>
                </div>
              </div>

              <div className="user-ref-stat-box">
                <div className="user-ref-stat-icon ocean">
                  <span className="material-symbols-outlined">library_books</span>
                </div>
                <div className="user-ref-stat-body">
                  <span className="user-ref-stat-label">Total Baca</span>
                  <span className="user-ref-stat-val ocean">{detailRiwayatBuku.length}</span>
                  <span className="user-ref-stat-sub">Riwayat Pinjam</span>
                </div>
              </div>

              <div className={`user-ref-stat-box ${detailDendaAktif > 0 ? 'danger' : ''}`}>
                <div className={`user-ref-stat-icon ${detailDendaAktif > 0 ? 'danger' : 'olive'}`}>
                  <span className="material-symbols-outlined">receipt_long</span>
                </div>
                <div className="user-ref-stat-body">
                  <span
                    className={`user-ref-stat-label ${
                      detailDendaAktif > 0 ? 'detail-stat-label-danger' : ''
                    }`}
                  >
                    Denda
                  </span>
                  <span className="user-ref-stat-val">{formatRupiah(detailDendaAktif)}</span>
                </div>
              </div>
            </div>

            {/* 3. RIWAYAT PEMINJAMAN BUKU (10 BARIS PER HALAMAN) */}
            <div className="detail-section-block">
              <h4 className="detail-history-title">
                Riwayat Peminjaman Buku ({detailRiwayatBuku.length})
              </h4>

              <div className="table-wrapper">
                <table className="user-ref-table">
                  <thead>
                    <tr>
                      <th>JUDUL &amp; PENGARANG</th>
                      <th>TGL PINJAM</th>
                      <th>TENGGAT</th>
                      <th>STATUS</th>
                      <th>KETERANGAN</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedBuku.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="empty-table-state">
                          Belum ada riwayat peminjaman buku.
                        </td>
                      </tr>
                    ) : (
                      paginatedBuku.map((item) => {
                        const info = getLoanDisplayInfo(item);
                        return (
                          <tr
                            key={item.id_peminjaman}
                            className={info.isLate ? 'row-tint-danger' : ''}
                          >
                            <td>
                              <div className="cell-title-main">
                                {item.judul || `Transaksi #${item.id_peminjaman}`}
                              </div>
                              <div className="cell-title-sub">
                                {item.penulis || `ID #${item.id_peminjaman}`}
                              </div>
                            </td>
                            <td>{formatTanggal(item.tanggal_peminjaman)}</td>
                            <td className={info.isLate ? 'text-danger-bold' : 'text-strong'}>
                              {formatTanggal(item.tanggal_jatuh_tempo)}
                            </td>
                            <td>
                              <span className={`user-pill-badge ${info.badgeClass}`}>
                                {info.badgeText}
                              </span>
                            </td>
                            <td className={info.ketClass}>
                              <div className="detail-ket-wrap">
                                <span>{info.ketText}</span>
                                {info.dendaText && (
                                  <span className="detail-ket-denda">{info.dendaText}</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {detailRiwayatBuku.length > 0 && (
                <div className="table-pagination-bar">
                  <span className="pagination-info">
                    Menampilkan {(pageBuku - 1) * ROWS_PER_PAGE + 1} –{' '}
                    {Math.min(pageBuku * ROWS_PER_PAGE, detailRiwayatBuku.length)} dari{' '}
                    {detailRiwayatBuku.length} riwayat (Halaman {pageBuku} dari {totalPagesBuku})
                  </span>

                  <div className="pagination-controls">
                    <button
                      type="button"
                      className="page-nav-btn"
                      disabled={pageBuku === 1}
                      onClick={() => setPageBuku((p) => Math.max(1, p - 1))}
                    >
                      Sebelumnya
                    </button>
                    <span className="page-current-pill">{pageBuku}</span>
                    <button
                      type="button"
                      className="page-nav-btn"
                      disabled={pageBuku === totalPagesBuku}
                      onClick={() => setPageBuku((p) => Math.min(totalPagesBuku, p + 1))}
                    >
                      Selanjutnya
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 4. RIWAYAT PEMINJAMAN RUANGAN (10 BARIS PER HALAMAN) */}
            <div className="detail-section-block">
              <h4 className="detail-history-title">
                Riwayat Peminjaman Ruangan ({detailRiwayatRuang.length})
              </h4>

              <div className="table-wrapper">
                <table className="user-ref-table">
                  <thead>
                    <tr>
                      <th>RUANG &amp; LOKASI</th>
                      <th>TANGGAL &amp; SESI WAKTU</th>
                      <th>PESERTA</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRuang.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="empty-table-state">
                          Belum ada riwayat peminjaman ruangan.
                        </td>
                      </tr>
                    ) : (
                      paginatedRuang.map((rg) => {
                        const info = getRoomDisplayInfo(rg);
                        return (
                          <tr
                            key={rg.id_peminjaman_ruang}
                            className={info.isActive ? '' : 'row-tint-danger'}
                          >
                            <td>
                              <div className="cell-title-main">
                                {rg.nama_ruang || `Ruang #${rg.id_ruang}`}
                              </div>
                              <div className="cell-title-sub">
                                {rg.lokasi || 'Gedung Perpustakaan'}
                              </div>
                            </td>
                            <td>
                              {formatTanggalHari(rg.tanggal_peminjaman)} •{' '}
                              {rg.jam_mulai?.slice(0, 5)} - {rg.jam_selesai?.slice(0, 5)}
                            </td>
                            <td>{rg.jumlah_orang || 1} Orang</td>
                            <td>
                              <span className={`user-pill-badge ${info.badgeClass}`}>
                                {info.badgeText}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {detailRiwayatRuang.length > 0 && (
                <div className="table-pagination-bar">
                  <span className="pagination-info">
                    Menampilkan {(pageRuang - 1) * ROWS_PER_PAGE + 1} –{' '}
                    {Math.min(pageRuang * ROWS_PER_PAGE, detailRiwayatRuang.length)} dari{' '}
                    {detailRiwayatRuang.length} riwayat (Halaman {pageRuang} dari {totalPagesRuang})
                  </span>

                  <div className="pagination-controls">
                    <button
                      type="button"
                      className="page-nav-btn"
                      disabled={pageRuang === 1}
                      onClick={() => setPageRuang((p) => Math.max(1, p - 1))}
                    >
                      Sebelumnya
                    </button>
                    <span className="page-current-pill">{pageRuang}</span>
                    <button
                      type="button"
                      className="page-nav-btn"
                      disabled={pageRuang === totalPagesRuang}
                      onClick={() => setPageRuang((p) => Math.min(totalPagesRuang, p + 1))}
                    >
                      Selanjutnya
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}