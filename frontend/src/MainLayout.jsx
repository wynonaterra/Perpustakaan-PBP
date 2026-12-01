import React from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';

const ADMIN_MENUS = [
  { section: 'Utama', items: [
    { label: 'Dashboard', path: '/admin/dashboard', icon: 'dashboard' },
  ]},
  { section: 'Master Data', items: [
    { label: 'Kelola Buku', path: '/admin/buku', icon: 'menu_book' },
    { label: 'Data Anggota', path: '/admin/anggota', icon: 'group' },
    { label: 'Kelola Ruangan', path: '/admin/ruangan', icon: 'meeting_room' },
  ]},
  { section: 'Sirkulasi & Layanan', items: [
    { label: 'Peminjaman Buku', path: '/admin/peminjaman', icon: 'swap_horiz' },
    { label: 'Pengembalian', path: '/admin/pengembalian', icon: 'assignment_return' },
    { label: 'Booking Ruangan', path: '/admin/booking-ruang', icon: 'event_available' },
    { label: 'Data Denda', path: '/admin/denda', icon: 'payments' },
  ]},
];

const ANGGOTA_MENUS = [
  { section: 'Eksplorasi', items: [
    { label: 'Katalog Buku', path: '/katalog', icon: 'auto_stories' },
    { label: 'Booking Ruangan', path: '/ruangan', icon: 'meeting_room' },
  ]},
  { section: 'Aktivitas Saya', items: [
    { label: 'Pinjaman Saya', path: '/pinjaman-saya', icon: 'bookmark_added' },
    { label: 'Riwayat Booking', path: '/booking-saya', icon: 'calendar_month' },
    { label: 'Tagihan Denda', path: '/denda-saya', icon: 'receipt_long' },
  ]},
];

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  // Ambil data user dari localStorage
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  const role = storedUser.peran || storedUser.role || 'anggota'; // 'admin' atau 'anggota'
  const namaLengkap =
    storedUser.nama ||
    storedUser.nama_lengkap ||
    (role === 'admin' ? 'Administrator' : 'Anggota Perpus');
  const nomorAnggota = storedUser.nomor_anggota;
  const fotoProfil = storedUser.foto_profil;

  // Base URL server backend jika foto disimpan
const SERVER_URL = (process.env.REACT_APP_API_URL || 'http://localhost:5000/api').replace(/\/api$/, '');
  const avatarSrc = fotoProfil
    ? fotoProfil.startsWith('http')
      ? fotoProfil
      : `${SERVER_URL}${fotoProfil.startsWith('/') ? '' : '/'}${fotoProfil}`
    : null;

  const menuGroups = role === 'admin' ? ADMIN_MENUS : ANGGOTA_MENUS;

  // Cari judul halaman aktif berdasarkan URL saat ini
  const allItems = menuGroups.flatMap((g) => g.items);
  const currentMenu = allItems.find((item) => location.pathname.startsWith(item.path));

  const pageTitle =
    location.pathname === '/admin/profil'
      ? 'Profil Admin'
      : location.pathname === '/profil'
      ? 'Profil Saya'
      : currentMenu
      ? currentMenu.label
      : 'Perpustakaan Digital';

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

  // Inisial nama untuk avatar default ala Google
  const initials = namaLengkap
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <div className="app-layout">
      {/* SIDEBAR */}
      <aside className="app-sidebar">
        <div>
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon">
              <span className="material-symbols-outlined">local_library</span>
            </div>
            <div>
              <div className="sidebar-brand-title">DigiLib</div>
              <div className="sidebar-brand-sub">
                {role === 'admin' ? 'Panel Pustakawan' : 'Portal Anggota'}
              </div>
            </div>
          </div>

          <nav className="sidebar-nav">
            {menuGroups.map((group) => (
              <div key={group.section}>
                <div className="sidebar-section-label">{group.section}</div>
                {group.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive ? 'active' : ''}`
                    }
                  >
                    <span className="material-symbols-outlined">{item.icon}</span>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <button type="button" className="btn-logout" onClick={handleLogout}>
            <span className="material-symbols-outlined">logout</span>
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* MAIN AREA (NAVBAR + CONTENT) */}
      <div className="app-main-wrapper">
        <header className="app-navbar">
          <div className="navbar-left">
            <h2 className="navbar-page-title">{pageTitle}</h2>
          </div>

          <div className="navbar-right">

            <div
              className="user-pill"
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(role === 'admin' ? '/admin/profil' : '/profil')}
              title="Buka Halaman Profil"
            >
              <div className="user-avatar" style={{ overflow: 'hidden' }}>
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={namaLengkap}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="user-meta">
                <span className="user-name">{namaLengkap}</span>
                <span className="user-role">{role}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="app-content">
          {/* Halaman masing-masing anggota tim akan dirender di sini */}
          <Outlet />
        </main>
      </div>
    </div>
  );
}