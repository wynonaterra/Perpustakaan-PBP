import React, { useEffect, useState } from 'react';
import EditProfil from './EditProfil';
import '../../css/Profil.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';
const SERVER_URL = API_URL.replace(/\/api$/, '');

export default function AdminProfil() {
  const token = localStorage.getItem('token');

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);

  const fetchAdminData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`${API_URL}/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Gagal memuat profil admin dari database.');
      }
      setProfile(json.data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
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
    return <div className="card">Memuat data profil administrator...</div>;
  }

  if (errorMsg) {
    return (
      <div className="card" style={{ color: 'var(--color-danger)' }}>
        {errorMsg}
      </div>
    );
  }

  const namaAdmin = profile?.nama || 'Administrator';
  const initials = namaAdmin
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

  const formatTanggal = (isoDate) => {
    if (!isoDate) return '-';
    return new Date(isoDate).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const kodePetugas =
    profile?.nomor_anggota || `ADM-${String(profile?.id_pengguna || 1).padStart(4, '0')}`;
  const isAktif = (profile?.status || 'aktif').toLowerCase() === 'aktif';

  return (
    <div className="admin-exec-page">
      {/* HEADER HALAMAN */}
      <div className="admin-exec-page-head">
        <h1>Informasi Akun Admin</h1>
        <p>Kelola data profil dan keamanan akun administrator perpustakaan.</p>
      </div>

      {/* KARTU UTAMA */}
      <section className="admin-exec-card">
        {/* BARIS IDENTITAS ATAS */}
        <div className="admin-exec-top">
          <div className="admin-exec-identity">
            <div className="admin-exec-avatar">
              {avatarUrl ? (
                <img src={avatarUrl} alt={namaAdmin} className="profil-avatar-foto" />
              ) : (
                <div className="profil-avatar-inisial">{initials}</div>
              )}
              <span className="admin-exec-status-ring" title="Akun Terverifikasi">
                <span className="admin-exec-status-dot" />
              </span>
            </div>

            <div className="admin-exec-name-block">
              <div className="admin-exec-name-row">
                <h2>{namaAdmin}</h2>
                <span className={`admin-exec-pill ${isAktif ? 'aktif' : 'nonaktif'}`}>
                  <span className="pill-dot" />
                  {isAktif ? 'ADMIN AKTIF' : 'NONAKTIF'}
                </span>
              </div>
              <p className="admin-exec-subtitle">Pustakawan • Portal Admin DigiLib</p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowEditModal(true)}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>
              edit
            </span>
            Edit Profil / Sandi
          </button>
        </div>

        <hr className="admin-exec-divider" />

        {/* GRID 3 KOLOM x 2 BARIS (6 KARTU INFO DARI DB) */}
        <div className="admin-exec-grid">
          <div className="admin-exec-tile">
            <div className="admin-exec-tile-label">
              <span className="material-symbols-outlined">badge</span>
              <span>ID PETUGAS</span>
            </div>
            <div className="admin-exec-tile-value">{kodePetugas}</div>
          </div>

          <div className="admin-exec-tile">
            <div className="admin-exec-tile-label">
              <span className="material-symbols-outlined">mail</span>
              <span>EMAIL</span>
            </div>
            <div className="admin-exec-tile-value">{profile?.email || '-'}</div>
          </div>

          <div className="admin-exec-tile">
            <div className="admin-exec-tile-label">
              <span className="material-symbols-outlined">call</span>
              <span>NO. TELEPON</span>
            </div>
            <div className="admin-exec-tile-value">{profile?.no_telepon || 'Belum diisi'}</div>
          </div>

          <div className="admin-exec-tile">
            <div className="admin-exec-tile-label">
              <span className="material-symbols-outlined">verified_user</span>
              <span>PERAN / HAK AKSES</span>
            </div>
            <div className="admin-exec-tile-value">Administrator Perpustakaan</div>
          </div>

          <div className="admin-exec-tile">
            <div className="admin-exec-tile-label">
              <span className="material-symbols-outlined">location_on</span>
              <span>ALAMAT DOMISILI</span>
            </div>
            <div className="admin-exec-tile-value">{profile?.alamat || 'Belum diisi'}</div>
          </div>

          <div className="admin-exec-tile">
            <div className="admin-exec-tile-label">
              <span className="material-symbols-outlined">schedule</span>
              <span>TERDAFTAR SEJAK</span>
            </div>
            <div className="admin-exec-tile-value">{formatTanggal(profile?.dibuat_pada)}</div>
          </div>
        </div>
      </section>

      {showEditModal && (
        <EditProfil
          profile={profile}
          onClose={() => setShowEditModal(false)}
          onSuccess={handleProfileUpdated}
        />
      )}
    </div>
  );
}