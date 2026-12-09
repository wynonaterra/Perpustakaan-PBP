import React from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { IMAGE_URL } from './services/api';

const ADMIN_MENUS = [
  {
    section: 'Utama',
    items: [
      { label: 'Dashboard', path: '/admin/dashboard', icon: 'dashboard' },
    ],
  },
  {
    section: 'Master Data',
    items: [
      { label: 'Kelola Buku', path: '/admin/buku', icon: 'menu_book' },
      { label: 'Data Anggota', path: '/admin/akun', icon: 'group' },
      { label: 'Kelola Ruangan', path: '/admin/ruangan', icon: 'meeting_room' },
    ],
  },
  {
    section: 'Sirkulasi & Layanan',
    items: [
      { label: 'Peminjaman Buku', path: '/admin/pinjam', icon: 'swap_horiz' },
      { label: 'Pengembalian', path: '/admin/kembali', icon: 'assignment_return' },
      { label: 'Booking Ruangan', path: '/admin/booking-ruang', icon: 'event_available' },
      { label: 'Data Denda', path: '/admin/denda', icon: 'payments' },
    ],
  },
];

const ANGGOTA_MENUS = [
  {
    section: 'Eksplorasi',
    items: [
      { label: 'Katalog Buku', path: '/katalog', icon: 'auto_stories' },
      { label: 'Booking Ruangan', path: '/ruangan', icon: 'meeting_room' },
    ],
  },
  {
    section: 'Aktivitas Saya',
    items: [
      { label: 'Pinjaman Saya', path: '/pinjaman', icon: 'bookmark_added' },
      { label: 'Riwayat Booking', path: '/booking', icon: 'calendar_month' },
      { label: 'Tagihan Denda', path: '/denda', icon: 'receipt_long' },
    ],
  },
];

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  const role = String(storedUser.peran || storedUser.role || 'anggota').toLowerCase();
  const namaLengkap =
    storedUser.nama ||
    storedUser.nama_lengkap ||
    (role === 'admin' ? 'Administrator' : 'Anggota Perpus');
  const nomorAnggota = storedUser.nomor_anggota;

  const avatarUrl = storedUser.foto_profil
    ? storedUser.foto_profil.startsWith('http')
      ? storedUser.foto_profil
      : `${IMAGE_URL}${storedUser.foto_profil.startsWith('/') ? '' : '/'}${storedUser.foto_profil}`
    : null;

  const menuGroups = role === 'admin' ? ADMIN_MENUS : ANGGOTA_MENUS;
  const profilePath = role === 'admin' ? '/admin/profil' : '/profil';

  const allItems = menuGroups.flatMap((g) => g.items);
  const currentMenu = allItems.find((item) =>
    location.pathname.startsWith(item.path)
  );
  const pageTitle =
    location.pathname.startsWith('/profil') ||
    location.pathname.startsWith('/admin/profil')
      ? 'Profil Saya'
      : currentMenu
      ? currentMenu.label
      : 'Perpustakaan Digital';

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const initials = namaLengkap
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <div className="app-layout">
      <aside className="app-sidebar">
        <div>
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
              </svg>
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

      <div className="app-main-wrapper">
        <header className="app-navbar">
          <div className="navbar-left">
            <h2 className="navbar-page-title">{pageTitle}</h2>
          </div>

          <div className="navbar-right">
            {role === 'anggota' && nomorAnggota && (
              <span className="badge badge-info">{nomorAnggota}</span>
            )}

            <div
              className="user-pill"
              role="button"
              tabIndex={0}
              title="Lihat Profil Saya"
              onClick={() => navigate(profilePath)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') navigate(profilePath);
              }}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={namaLengkap} className="user-avatar" />
              ) : (
                <div className="user-avatar">{initials}</div>
              )}
              <div className="user-meta">
                <span className="user-name">{namaLengkap}</span>
                <span className="user-role">{role}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}