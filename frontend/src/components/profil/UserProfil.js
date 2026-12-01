import React, { useEffect, useState } from 'react';
import EditProfil from './EditProfil';
import '../../css/Profil.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const SERVER_URL = API_URL.replace(/\/api$/, '');
const MAX_KUOTA_PINJAM = 3;
const ITEMS_PER_PAGE = 10;

export default function UserProfil() {
  const token = localStorage.getItem('token');

  const [profile, setProfile] = useState(null);
  const [riwayatBuku, setRiwayatBuku] = useState([]);
  const [riwayatRuang, setRiwayatRuang] = useState([]);
  const [totalDendaAktif, setTotalDendaAktif] = useState(0);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);

  // Pagination state (10 baris per halaman)
  const [pageBuku, setPageBuku] = useState(1);
  const [pageRuang, setPageRuang] = useState(1);

  // Modal Detail Peminjaman Buku & Ruangan
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [selectedRoom, setSelectedRoom] = useState(null);

  const fetchUserData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const resProfile = await fetch(`${API_URL}/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const jsonProfile = await resProfile.json();
      if (!resProfile.ok) {
        throw new Error(jsonProfile.message || 'Gagal memuat profil pengguna.');
      }
      setProfile(jsonProfile.data);

      const [resBuku, resRuang, resDenda] = await Promise.all([
        fetch(`${API_URL}/loans/my`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
        fetch(`${API_URL}/room-bookings/my`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
        fetch(`${API_URL}/fines/my`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
      ]);

      if (resBuku && resBuku.ok) {
        const jsonBuku = await resBuku.json();
        setRiwayatBuku(jsonBuku.data || []);
      }

      if (resRuang && resRuang.ok) {
        const jsonRuang = await resRuang.json();
        setRiwayatRuang(jsonRuang.data || []);
      }

      if (resDenda && resDenda.ok) {
        const jsonDenda = await resDenda.json();
        const daftarDenda = jsonDenda.data || [];
        const belumLunas = daftarDenda
          .filter((d) => (d.status_pembayaran || '').toLowerCase() !== 'lunas')
          .reduce((acc, item) => acc + Number(item.jumlah_denda || 0), 0);
        setTotalDendaAktif(belumLunas);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleProfileUpdated = (updatedData) => {
    const oldUser = JSON.parse(localStorage.getItem('user') || '{}');
    localStorage.setItem(
      'user',
      JSON.stringify({
        ...oldUser,
        ...updatedData,
        nama_lengkap: updatedData.nama,
        role: updatedData.peran,
      })
    );
    setShowEditModal(false);
    window.location.reload();
  };

  if (loading) {
    return <div className="card">Memuat data profil anggota...</div>;
  }

  if (errorMsg) {
    return (
      <div className="card" style={{ color: 'var(--color-danger)' }}>
        {errorMsg}
      </div>
    );
  }

  const namaUser = profile?.nama || 'Anggota Perpustakaan';
  const initials = namaUser
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  const avatarUrl = profile?.foto_profil
    ? profile.foto_profil.startsWith('http')
      ? profile.foto_profil
      : `${SERVER_URL}${profile.foto_profil.startsWith('/') ? '' : '/'}${profile.foto_profil}`
    : null;

  // Hitung statistik riil dari data database
  const statusAktifList = ['menunggu', 'disetujui', 'siap_diambil', 'dipinjam'];
  const jumlahBukuAktif = riwayatBuku.filter((item) =>
    statusAktifList.includes((item.status || '').toLowerCase())
  ).length;
  const sisaKuota = Math.max(0, MAX_KUOTA_PINJAM - jumlahBukuAktif);

  const selesaiList = riwayatBuku.filter(
    (item) => (item.status || '').toLowerCase() === 'selesai'
  );
  const tepatWaktuCount = selesaiList.filter((item) => !item.terlambat).length;
  const persentaseKetepatan =
    selesaiList.length > 0
      ? Math.round((tepatWaktuCount / selesaiList.length) * 100)
      : 100;

  // Pagination calculation
  const totalPagesBuku = Math.max(1, Math.ceil(riwayatBuku.length / ITEMS_PER_PAGE));
  const paginatedBuku = riwayatBuku.slice(
    (pageBuku - 1) * ITEMS_PER_PAGE,
    pageBuku * ITEMS_PER_PAGE
  );

  const totalPagesRuang = Math.max(1, Math.ceil(riwayatRuang.length / ITEMS_PER_PAGE));
  const paginatedRuang = riwayatRuang.slice(
    (pageRuang - 1) * ITEMS_PER_PAGE,
    pageRuang * ITEMS_PER_PAGE
  );

  const formatTanggal = (isoDate) => {
    if (!isoDate) return '-';
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatTanggalHari = (isoDate) => {
    if (!isoDate) return '-';
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return isoDate;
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

  const getLoanDisplayInfo = (item) => {
    const statusRaw = (item.status || '').toLowerCase();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = item.tanggal_jatuh_tempo ? new Date(item.tanggal_jatuh_tempo) : null;
    if (due) due.setHours(0, 0, 0, 0);

    const diffDays = due ? Math.round((due - today) / (1000 * 60 * 60 * 24)) : null;

    if (statusRaw === 'dipinjam' && diffDays !== null && diffDays < 0) {
      const telatHari = Math.abs(diffDays);
      return {
        isLate: true,
        isActive: false,
        badgeClass: 'user-pill-danger',
        badgeText: `Terlambat ${telatHari} Hari`,
        ketClass: 'text-danger-bold',
        ketText: item.keterangan || `Denda ${formatRupiah(telatHari * 1000)}`,
      };
    }

    if (statusRaw === 'dipinjam' || statusRaw === 'siap_diambil') {
      return {
        isLate: false,
        isActive: true,
        badgeClass: 'user-pill-olive',
        badgeText: statusRaw === 'siap_diambil' ? 'Siap Diambil' : 'Sedang Dipinjam',
        ketClass: 'text-olive-bold',
        ketText:
          diffDays !== null && diffDays >= 0
            ? `Sisa ${diffDays} Hari`
            : item.keterangan || 'Aktif',
      };
    }

    if (statusRaw === 'menunggu' || statusRaw === 'disetujui') {
      return {
        isLate: false,
        isActive: true,
        badgeClass: 'user-pill-info',
        badgeText: statusRaw === 'menunggu' ? 'Menunggu Konfirmasi' : 'Disetujui',
        ketClass: 'text-muted-normal',
        ketText: item.keterangan || 'Menunggu pengambilan',
      };
    }

    if (statusRaw === 'ditolak' || statusRaw === 'dibatalkan' || statusRaw === 'kedaluwarsa') {
      return {
        isLate: false,
        isActive: false,
        badgeClass: 'user-pill-danger',
        badgeText: item.status,
        ketClass: 'text-muted-normal',
        ketText: item.keterangan || '-',
      };
    }

    return {
      isLate: false,
      isActive: false,
      badgeClass: 'user-pill-sand',
      badgeText: 'Selesai',
      ketClass: 'text-muted-normal',
      ketText: item.keterangan || 'Tepat Waktu',
    };
  };

  const getRoomDisplayInfo = (rg) => {
    const s = (rg.status || '').toLowerCase();
    if (s === 'disetujui') {
      return {
        isActive: true,
        badgeClass: 'user-pill-olive-solid',
        badgeText: 'Mendatang / Aktif',
      };
    }
    if (s === 'menunggu') {
      return {
        isActive: true,
        badgeClass: 'user-pill-info',
        badgeText: 'Menunggu Persetujuan',
      };
    }
    if (s === 'ditolak' || s === 'dibatalkan') {
      return {
        isActive: false,
        badgeClass: 'user-pill-danger',
        badgeText: rg.status,
      };
    }
    return {
      isActive: false,
      badgeClass: 'user-pill-olive',
      badgeText: 'Selesai',
    };
  };

  return (
    <div className="user-ref-page">
      {/* 1. BANNER PROFIL & 4 KARTU STATISTIK */}
      <section className="user-ref-banner">
        <div className="user-ref-glow" />

        <div className="user-ref-top">
          <div className="user-ref-identity">
            <div className="user-ref-avatar-box">
              {avatarUrl ? (
                <img src={avatarUrl} alt={namaUser} className="user-ref-avatar-img" />
              ) : (
                <div className="user-ref-avatar-initials">{initials}</div>
              )}
            </div>

            <div className="user-ref-meta">
              <div className="user-ref-name-row">
                <h2>{namaUser}</h2>
                <span className={`user-pill-status ${profile?.status === 'nonaktif' ? 'nonaktif' : 'aktif'}`}>
                  {profile?.status === 'nonaktif' ? 'Nonaktif' : 'Aktif'}
                </span>
                {profile?.nomor_anggota && (
                  <span className="user-pill-member">{profile.nomor_anggota}</span>
                )}
              </div>

              <div className="user-ref-contacts">
                <span className="user-ref-contact-item">
                  <span className="material-symbols-outlined">alternate_email</span>
                  {profile?.email || '-'}
                </span>
                <span className="user-ref-contact-item">
                  <span className="material-symbols-outlined">phone_android</span>
                  {profile?.no_telepon || 'Belum diisi'}
                </span>
                {profile?.alamat && (
                  <span className="user-ref-contact-item">
                    <span className="material-symbols-outlined">location_on</span>
                    {profile.alamat}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="user-ref-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowEditModal(true)}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                edit
              </span>
              Edit Profil
            </button>
          </div>
        </div>

        {/* 4 MINI STAT CARDS */}
        <div className="user-ref-stats">
          <div className="user-ref-stat-box">
            <div className="user-ref-stat-icon olive">
              <span className="material-symbols-outlined">book</span>
            </div>
            <div className="user-ref-stat-body">
              <span className="user-ref-stat-label">Sisa Kuota</span>
              <span className="user-ref-stat-val olive">
                {sisaKuota}/{MAX_KUOTA_PINJAM}
              </span>
              <span className="user-ref-stat-sub">{jumlahBukuAktif} Buku Aktif</span>
            </div>
          </div>

          <div className="user-ref-stat-box">
            <div className="user-ref-stat-icon sand">
              <span className="material-symbols-outlined">verified</span>
            </div>
            <div className="user-ref-stat-body">
              <span className="user-ref-stat-label">Ketepatan</span>
              <span className="user-ref-stat-val sand">{persentaseKetepatan}%</span>
              <span className="user-ref-stat-sub olive">Tepat Waktu</span>
            </div>
          </div>

          <div className="user-ref-stat-box">
            <div className="user-ref-stat-icon ocean">
              <span className="material-symbols-outlined">library_books</span>
            </div>
            <div className="user-ref-stat-body">
              <span className="user-ref-stat-label">Total Baca</span>
              <span className="user-ref-stat-val ocean">{riwayatBuku.length}</span>
              <span className="user-ref-stat-sub">Riwayat Pinjam</span>
            </div>
          </div>

          <div className={`user-ref-stat-box ${totalDendaAktif > 0 ? 'danger' : ''}`}>
            <div className={`user-ref-stat-icon ${totalDendaAktif > 0 ? 'danger' : 'olive'}`}>
              <span className="material-symbols-outlined">receipt_long</span>
            </div>
            <div className="user-ref-stat-body">
              <span
                className="user-ref-stat-label"
                style={totalDendaAktif > 0 ? { color: 'var(--color-danger)' } : {}}
              >
                Denda
              </span>
              <span className="user-ref-stat-val">{formatRupiah(totalDendaAktif)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. RIWAYAT PEMINJAMAN BUKU (PAGINATION 10 BARIS) */}
      <section className="card">
        <div className="user-ref-section-head">
          <h3>Riwayat Peminjaman Buku</h3>
          <p>Daftar seluruh peminjaman aktif, terlambat, dan yang telah selesai dikembalikan</p>
        </div>

        <div className="table-wrapper">
          <table className="user-ref-table">
            <thead>
              <tr>
                <th>JUDUL &amp; PENGARANG</th>
                <th>TGL PINJAM</th>
                <th>TENGGAT</th>
                <th>STATUS</th>
                <th>KETERANGAN</th>
                <th style={{ textAlign: 'right' }}>AKSI</th>
              </tr>
            </thead>
            <tbody>
              {paginatedBuku.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty-table-state">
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
                          {item.judul || item.daftar_buku || `Transaksi #${item.id_peminjaman}`}
                        </div>
                        <div className="cell-title-sub">
                          {item.penulis || item.penerbit || `ID Peminjaman #${item.id_peminjaman}`}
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
                      <td className={info.ketClass}>{info.ketText}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className={`btn-detail-row ${info.isLate ? 'primary' : 'soft'}`}
                          onClick={() => setSelectedLoan(item)}
                        >
                          Lihat Detail
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION RIWAYAT BUKU */}
        {riwayatBuku.length > 0 && (
          <div className="table-pagination-bar">
            <span className="pagination-info">
              Menampilkan {(pageBuku - 1) * ITEMS_PER_PAGE + 1} –{' '}
              {Math.min(pageBuku * ITEMS_PER_PAGE, riwayatBuku.length)} dari {riwayatBuku.length} riwayat (Halaman {pageBuku} dari {totalPagesBuku})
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
      </section>

      {/* 3. RIWAYAT PEMINJAMAN RUANGAN (PAGINATION 10 BARIS) */}
      <section className="card">
        <div className="user-ref-section-head">
          <h3>Riwayat Peminjaman Ruangan</h3>
          <p>Daftar reservasi ruang diskusi dan fasilitas studi bersama</p>
        </div>

        <div className="table-wrapper">
          <table className="user-ref-table">
            <thead>
              <tr>
                <th>RUANG &amp; LOKASI</th>
                <th>TANGGAL &amp; SESI WAKTU</th>
                <th>STATUS</th>
                <th style={{ textAlign: 'right' }}>AKSI</th>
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
                      className={info.isActive ? 'row-tint-olive' : ''}
                    >
                      <td>
                        <div className="cell-title-main">
                          {rg.nama_ruang || `Ruang #${rg.id_ruang}`}
                        </div>
                        <div className="cell-title-sub">
                          {rg.lokasi || `Kapasitas ${rg.jumlah_orang || 1} orang`}
                        </div>
                      </td>
                      <td>
                        {formatTanggalHari(rg.tanggal_peminjaman)} •{' '}
                        {rg.jam_mulai?.slice(0, 5)} - {rg.jam_selesai?.slice(0, 5)}
                      </td>
                      <td>
                        <span className={`user-pill-badge ${info.badgeClass}`}>
                          {info.badgeText}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className={`btn-detail-row ${info.isActive ? 'primary' : 'soft'}`}
                          onClick={() => setSelectedRoom(rg)}
                        >
                          Lihat Detail
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION RIWAYAT RUANGAN */}
        {riwayatRuang.length > 0 && (
          <div className="table-pagination-bar">
            <span className="pagination-info">
              Menampilkan {(pageRuang - 1) * ITEMS_PER_PAGE + 1} –{' '}
              {Math.min(pageRuang * ITEMS_PER_PAGE, riwayatRuang.length)} dari {riwayatRuang.length} riwayat (Halaman {pageRuang} dari {totalPagesRuang})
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
      </section>

      {/* MODAL EDIT PROFIL & FOTO */}
      {showEditModal && (
        <EditProfil
          profile={profile}
          onClose={() => setShowEditModal(false)}
          onSuccess={handleProfileUpdated}
        />
      )}

      {/* MODAL DETAIL PEMINJAMAN BUKU */}
      {selectedLoan && (
        <div className="modal-overlay">
          <div className="modal-edit-card" style={{ maxWidth: '440px' }}>
            <div className="modal-top-bar">
              <h3>Detail Peminjaman Buku</h3>
              <button
                type="button"
                className="btn-close-icon"
                onClick={() => setSelectedLoan(null)}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="detail-modal-list">
              <div className="detail-modal-row">
                <span>ID Transaksi</span>
                <strong>#{selectedLoan.id_peminjaman}</strong>
              </div>
              <div className="detail-modal-row">
                <span>Judul Koleksi</span>
                <strong>{selectedLoan.judul || selectedLoan.daftar_buku || '-'}</strong>
              </div>
              {selectedLoan.penulis && (
                <div className="detail-modal-row">
                  <span>Pengarang</span>
                  <strong>{selectedLoan.penulis}</strong>
                </div>
              )}
              <div className="detail-modal-row">
                <span>Tanggal Pinjam</span>
                <strong>{formatTanggal(selectedLoan.tanggal_peminjaman)}</strong>
              </div>
              <div className="detail-modal-row">
                <span>Batas Tenggat</span>
                <strong>{formatTanggal(selectedLoan.tanggal_jatuh_tempo)}</strong>
              </div>
              <div className="detail-modal-row">
                <span>Status Saat Ini</span>
                <strong style={{ textTransform: 'capitalize' }}>{selectedLoan.status}</strong>
              </div>
            </div>

            <div className="modal-bottom-actions">
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => setSelectedLoan(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETAIL PEMINJAMAN RUANGAN */}
      {selectedRoom && (
        <div className="modal-overlay">
          <div className="modal-edit-card" style={{ maxWidth: '420px', textAlign: 'center' }}>
            <div className="modal-top-bar">
              <h3>Detail Reservasi Ruangan</h3>
              <button
                type="button"
                className="btn-close-icon"
                onClick={() => setSelectedRoom(null)}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="detail-modal-list" style={{ textAlign: 'left' }}>
              <div className="detail-modal-row">
                <span>Nama Ruangan</span>
                <strong>{selectedRoom.nama_ruang || `Ruang #${selectedRoom.id_ruang}`}</strong>
              </div>
              <div className="detail-modal-row">
                <span>Lokasi</span>
                <strong>{selectedRoom.lokasi || '-'}</strong>
              </div>
              <div className="detail-modal-row">
                <span>Tanggal &amp; Sesi</span>
                <strong>
                  {formatTanggalHari(selectedRoom.tanggal_peminjaman)} •{' '}
                  {selectedRoom.jam_mulai?.slice(0, 5)} - {selectedRoom.jam_selesai?.slice(0, 5)} WIB
                </strong>
              </div>
              <div className="detail-modal-row">
                <span>Jumlah Peserta</span>
                <strong>{selectedRoom.jumlah_orang} Orang</strong>
              </div>
              <div className="detail-modal-row">
                <span>Status Reservasi</span>
                <strong style={{ textTransform: 'capitalize' }}>{selectedRoom.status}</strong>
              </div>
            </div>

            <div className="modal-bottom-actions">
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => setSelectedRoom(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}