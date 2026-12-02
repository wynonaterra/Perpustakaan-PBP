import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../css/Dashboard.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');

  const [stats, setStats] = useState({
    totalBuku: 0,
    totalAnggota: 0,
    sedangDipinjam: 0,
    totalDendaBelumLunas: 0,
  });

  const [recentLoans, setRecentLoans] = useState([]);
  const [roomBookings, setRoomBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_URL}/admin/dashboard`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('Server mengembalikan respons tidak valid. Pastikan backend aktif.');
        }

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Gagal mengambil data dashboard.');
        }

        setStats({
          totalBuku: Number(data.stats?.totalBuku || 0),
          totalAnggota: Number(data.stats?.totalAnggota || 0),
          sedangDipinjam: Number(data.stats?.sedangDipinjam || 0),
          totalDendaBelumLunas: Number(data.stats?.totalDendaBelumLunas || 0),
        });
        setRecentLoans(Array.isArray(data.recentLoans) ? data.recentLoans : []);
        setRoomBookings(Array.isArray(data.roomBookings) ? data.roomBookings : []);
      } catch (err) {
        setErrorMsg(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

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
            Semua detak jantung perpustakaan ada di satu layar—pantau koleksi buku,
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
            <span className="stat-label">Denda Belum Lunas</span>
            <span className="stat-value">
              {loading ? '...' : `Rp ${stats.totalDendaBelumLunas.toLocaleString('id-ID')}`}
            </span>
            <span className="stat-caption">Menunggu penyelesaian</span>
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
                  <th>Anggota</th>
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
                ) : recentLoans.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="table-empty-cell">
                      Rak masih tenang—belum ada transaksi peminjaman terbaru.
                    </td>
                  </tr>
                ) : (
                  recentLoans.map((loan) => (
                    <tr key={loan.id}>
                      <td><strong>{loan.id}</strong></td>
                      <td>{loan.nama_anggota}</td>
                      <td>{loan.judul_buku}</td>
                      <td>{loan.tgl_kembali}</td>
                      <td>{renderStatusBadge(loan.status)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Reservasi Ruangan Aktif</h3>
              <p className="card-subtitle">Siapa saja yang sedang atau akan memakai ruang diskusi</p>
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
            ) : roomBookings.length === 0 ? (
              <p className="room-empty-text">
                Semua ruang diskusi masih lengang mulai hari ini.
              </p>
            ) : (
              roomBookings.map((room) => (
                <div key={room.id} className="room-item">
                  <div className="room-item-top">
                    <span className="room-name">{room.nama_ruang}</span>
                    <span
                      className={`badge ${
                        room.status === 'Disetujui' ? 'badge-success' : 'badge-warning'
                      }`}
                    >
                      {room.status}
                    </span>
                  </div>
                  <div className="room-meta">
                    <span className="material-symbols-outlined room-meta-icon">
                      person
                    </span>
                    <span>{room.peminjam}</span>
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
        </div>
      </div>
    </div>
  );
}