import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import '../../css/Dashboard.css';

const LOAN_ROWS_PER_PAGE = 10;
const ROOM_ROWS_PER_PAGE = 5;

export default function Dashboard() {
  const navigate = useNavigate();
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');

  const [stats, setStats] = useState({
    totalBuku: 0,
    totalAnggota: 0,
    sedangDipinjam: 0,
    totalDenda: 0,
  });

  const [recentLoans, setRecentLoans] = useState([]);
  const [roomBookings, setRoomBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Pagination (buku 10 data / halaman, ruangan 5 data / halaman)
  const [loanPage, setLoanPage] = useState(1);
  const [roomPage, setRoomPage] = useState(1);

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      setErrorMsg('');

      try {
        const response = await api.get('/admin/dashboard');
        const data = response.data || {};
        const rawStats = data.stats || {};

        setStats({
          totalBuku: Number(rawStats.totalBuku || 0),
          totalAnggota: Number(rawStats.totalAnggota || 0),
          sedangDipinjam: Number(rawStats.sedangDipinjam || 0),
          totalDenda: Number(
            rawStats.totalDenda ??
              rawStats.totalDendaTercatat ??
              rawStats.totalDendaBelumLunas ??
              0
          ),
        });

        setRecentLoans(Array.isArray(data.recentLoans) ? data.recentLoans : []);
        setRoomBookings(Array.isArray(data.roomBookings) ? data.roomBookings : []);
        setLoanPage(1);
        setRoomPage(1);
      } catch (err) {
        setErrorMsg(
          err.response?.data?.message ||
            err.message ||
            'Gagal mengambil data dashboard.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const parseTimestamp = (val) => {
    if (!val) return 0;
    const match = String(val).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime();
    }
    const t = new Date(val).getTime();
    return Number.isNaN(t) ? 0 : t;
  };

  const extractNumericId = (rawId) => {
    const match = String(rawId || '').match(/\d+/);
    return match ? Number(match[0]) : 0;
  };

  // Sirkulasi Peminjaman Terbaru -> sort by newest
  const sortedLoans = [...recentLoans].sort((a, b) => {
    const dateA = parseTimestamp(
      a.dibuat_pada || a.created_at || a.tanggal_peminjaman || a.tgl_pinjam
    );
    const dateB = parseTimestamp(
      b.dibuat_pada || b.created_at || b.tanggal_peminjaman || b.tgl_pinjam
    );
    if (dateA !== dateB) return dateB - dateA;

    const numA = extractNumericId(a.raw_id ?? a.id_peminjaman ?? a.kode ?? a.id);
    const numB = extractNumericId(b.raw_id ?? b.id_peminjaman ?? b.kode ?? b.id);
    return numB - numA;
  });

  // Parse datetime jadwal reservasi ruangan (tanggal + jam mulai)
  const getRoomDatetime = (room) => {
    const rawDate = String(room.tanggal_peminjaman || room.tanggal || '');
    const dateMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const rawTimeStr = String(room.jam_mulai || room.waktu || '');
    const timeMatch = rawTimeStr.match(/(\d{1,2}):(\d{2})/);

    if (dateMatch) {
      const year = Number(dateMatch[1]);
      const month = Number(dateMatch[2]) - 1;
      const day = Number(dateMatch[3]);
      const hour = timeMatch ? Number(timeMatch[1]) : 0;
      const minute = timeMatch ? Number(timeMatch[2]) : 0;
      return new Date(year, month, day, hour, minute, 0).getTime();
    }

    return Number.MAX_SAFE_INTEGER;
  };

  // Reservasi Ruangan Aktif -> sembunyikan yang sudah disetujui / selesai / ditolak / dibatalkan, lalu sort by datetime terdekat di atas
  const activeRoomBookings = roomBookings
    .filter((room) => {
      const s = String(room.status || '').toLowerCase().trim();
      return !['disetujui', 'approved', 'selesai', 'ditolak', 'dibatalkan'].includes(s);
    })
    .sort((a, b) => getRoomDatetime(a) - getRoomDatetime(b));

  // Pagination Sirkulasi (10 data / halaman)
  const totalLoanPages = Math.max(1, Math.ceil(sortedLoans.length / LOAN_ROWS_PER_PAGE));
  const paginatedLoans = sortedLoans.slice(
    (loanPage - 1) * LOAN_ROWS_PER_PAGE,
    loanPage * LOAN_ROWS_PER_PAGE
  );

  // Pagination Reservasi Ruangan (5 data / halaman)
  const totalRoomPages = Math.max(
    1,
    Math.ceil(activeRoomBookings.length / ROOM_ROWS_PER_PAGE)
  );
  const paginatedRooms = activeRoomBookings.slice(
    (roomPage - 1) * ROOM_ROWS_PER_PAGE,
    roomPage * ROOM_ROWS_PER_PAGE
  );

  const renderStatusBadge = (status) => {
    const s = String(status || '').toLowerCase();
    if (s === 'dikembalikan' || s === 'selesai' || s === 'disetujui') {
      return <span className="badge badge-success">{status}</span>;
    }
    if (s === 'terlambat' || s === 'ditolak' || s === 'dibatalkan') {
      return <span className="badge badge-danger">{status}</span>;
    }
    if (s === 'menunggu') {
      return <span className="badge badge-warning">{status}</span>;
    }
    return <span className="badge badge-info">{status}</span>;
  };

  return (
    <div className="dashboard-container">
      {/* BANNER UTAMA */}
      <div className="dashboard-banner">
        <div className="dashboard-banner-copy">
          <span className="dashboard-eyebrow">Pusat Kendali Digilib</span>
          <h1>Halo, {storedUser.nama || storedUser.nama_lengkap || 'Admin Pustakawan'}!</h1>
          <p>
            Semua detak jantung perpustakaan ada di satu layar: pantau koleksi buku,
            sapa anggota aktif, hingga atur jadwal ruang diskusi tanpa ribet.
          </p>
        </div>

        <div className="banner-actions">
          <button
            type="button"
            className="btn btn-banner-light"
            onClick={() => navigate('/admin/pinjam')}
          >
            <span className="material-symbols-outlined">add_circle</span>
            Kelola Peminjaman
          </button>
          <button
            type="button"
            className="btn btn-banner-secondary"
            onClick={() => navigate('/admin/buku')}
          >
            <span className="material-symbols-outlined">menu_book</span>
            Tambah Koleksi
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="dashboard-alert-error">
          <span className="material-symbols-outlined">error</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 4 KARTU STATISTIK */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon olive">
            <span className="material-symbols-outlined">auto_stories</span>
          </div>
          <div className="stat-info">
            <span className="stat-label">Total Koleksi Buku</span>
            <span className="stat-value">
              {loading ? '...' : stats.totalBuku.toLocaleString('id-ID')}
            </span>
            <span className="stat-caption">Eksemplar siap dibaca</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon ocean">
            <span className="material-symbols-outlined">group</span>
          </div>
          <div className="stat-info">
            <span className="stat-label">Sobat Baca Aktif</span>
            <span className="stat-value">
              {loading ? '...' : stats.totalAnggota.toLocaleString('id-ID')}
            </span>
            <span className="stat-caption">Anggota terdaftar</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon sand">
            <span className="material-symbols-outlined">swap_horiz</span>
          </div>
          <div className="stat-info">
            <span className="stat-label">Sedang Dipinjam</span>
            <span className="stat-value">
              {loading ? '...' : stats.sedangDipinjam.toLocaleString('id-ID')}
            </span>
            <span className="stat-caption">Transaksi berjalan</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon danger">
            <span className="material-symbols-outlined">payments</span>
          </div>
          <div className="stat-info">
            <span className="stat-label">Total Denda</span>
            <span className="stat-value">
              {loading ? '...' : `Rp ${stats.totalDenda.toLocaleString('id-ID')}`}
            </span>
            <span className="stat-caption">Akumulasi denda tercatat</span>
          </div>
        </div>
      </div>

      {/* TABEL SIRKULASI TERBARU & JADWAL RUANGAN */}
      <div className="dashboard-main-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Sirkulasi Peminjaman Terbaru</h3>
              <p className="card-subtitle">Jejak buku yang baru saja keluar-masuk rak perpustakaan</p>
            </div>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate('/admin/pinjam')}
            >
              Lihat Semua
            </button>
          </div>

          <div className="table-wrapper">
            <table className="table-custom">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Akun</th>
                  <th>Judul Buku</th>
                  <th>Jatuh Tempo</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="table-empty-cell">
                      Memuat data sirkulasi...
                    </td>
                  </tr>
                ) : paginatedLoans.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="table-empty-cell">
                      Rak masih tenang: belum ada transaksi peminjaman terbaru.
                    </td>
                  </tr>
                ) : (
                  paginatedLoans.map((loan) => (
                    <tr key={loan.id}>
                      <td><strong>{loan.id}</strong></td>
                      <td>{loan.akun || loan.email_anggota || loan.nama_anggota || '-'}</td>
                      <td>{loan.judul_buku}</td>
                      <td>{loan.tgl_kembali}</td>
                      <td>{renderStatusBadge(loan.status)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && sortedLoans.length > 0 && (
            <div className="table-pagination-bar">
              <span className="pagination-info">
                Menampilkan {(loanPage - 1) * LOAN_ROWS_PER_PAGE + 1} –{' '}
                {Math.min(loanPage * LOAN_ROWS_PER_PAGE, sortedLoans.length)} dari{' '}
                {sortedLoans.length} data (Hal {loanPage}/{totalLoanPages})
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="page-nav-btn"
                  disabled={loanPage === 1}
                  onClick={() => setLoanPage((p) => Math.max(1, p - 1))}
                >
                  Sebelumnya
                </button>
                <span className="page-current-pill">{loanPage}</span>
                <button
                  type="button"
                  className="page-nav-btn"
                  disabled={loanPage === totalLoanPages}
                  onClick={() => setLoanPage((p) => Math.min(totalLoanPages, p + 1))}
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Reservasi Ruangan Aktif</h3>
              <p className="card-subtitle">Pengajuan peminjam ruangan terdekat yang menunggu diproses</p>
            </div>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate('/admin/booking-ruang')}
            >
              Kelola
            </button>
          </div>

          <div className="room-list">
            {loading ? (
              <p className="room-empty-text">Memuat jadwal ruangan...</p>
            ) : paginatedRooms.length === 0 ? (
              <p className="room-empty-text">
                Tidak ada pengajuan reservasi ruangan yang menunggu.
              </p>
            ) : (
              paginatedRooms.map((room) => (
                <div key={room.id} className="room-item">
                  <div className="room-item-top">
                    <span className="room-name">{room.nama_ruang}</span>
                    {renderStatusBadge(room.status)}
                  </div>
                  <div className="room-meta">
                    <span className="material-symbols-outlined room-meta-icon">
                      mail
                    </span>
                    <span>{room.akun || room.email_peminjam || room.peminjam || '-'}</span>
                  </div>
                  <div className="room-meta">
                    <span className="material-symbols-outlined room-meta-icon">
                      schedule
                    </span>
                    <span>{room.waktu}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {!loading && activeRoomBookings.length > 0 && (
            <div className="table-pagination-bar">
              <span className="pagination-info">
                Menampilkan {(roomPage - 1) * ROOM_ROWS_PER_PAGE + 1} –{' '}
                {Math.min(roomPage * ROOM_ROWS_PER_PAGE, activeRoomBookings.length)} dari{' '}
                {activeRoomBookings.length} data (Hal {roomPage}/{totalRoomPages})
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="page-nav-btn"
                  disabled={roomPage === 1}
                  onClick={() => setRoomPage((p) => Math.max(1, p - 1))}
                >
                  Sebelumnya
                </button>
                <span className="page-current-pill">{roomPage}</span>
                <button
                  type="button"
                  className="page-nav-btn"
                  disabled={roomPage === totalRoomPages}
                  onClick={() => setRoomPage((p) => Math.min(totalRoomPages, p + 1))}
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}