import React, { useEffect, useRef, useState } from 'react';
import DetailAkun from './DetailAkun';
import FormAkun from './FormAkun';
import api, { IMAGE_URL } from '../../services/api';
import '../../css/Profil.css';
import '../../css/ManajemenAkun.css';

const ROWS_PER_PAGE = 10;

const SORT_OPTIONS = [
  { key: 'nomor_anggota', label: 'Nomor Anggota (AGT)' },
  { key: 'nama', label: 'Nama Anggota' },
  { key: 'email', label: 'Email' },
  { key: 'buku_dipinjam', label: 'Jumlah Buku Dipinjam' },
];

export default function ManajemenAkun() {
  const [currentUser, setCurrentUser] = useState(() =>
    JSON.parse(localStorage.getItem('user') || '{}')
  );
  const currentAdminId = Number(currentUser.id_pengguna || currentUser.id);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [brokenImages, setBrokenImages] = useState({});

  // Tab Peran ('anggota' | 'admin')
  const [activeTab, setActiveTab] = useState('anggota');

  // Search & Filter Status ('semua' | 'aktif' | 'nonaktif' | 'terlambat')
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('semua');

  // Sort state khusus tab Anggota
  const [sortBy, setSortBy] = useState('nomor_anggota');
  const [sortOrder, setSortOrder] = useState('asc');
  const [showSortMenu, setShowSortMenu] = useState(false);
  const sortDropdownRef = useRef(null);

  // Pagination Tabel Utama (10 baris per halaman)
  const [mainPage, setMainPage] = useState(1);

  // State Modal Detail & Modal Form (Create / Edit Status)
  const [detailUserId, setDetailUserId] = useState(null);
  const [formState, setFormState] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const fetchUsers = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data?.data || []);
      setBrokenImages({});
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || err.message || 'Gagal memuat daftar pengguna.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();

    const syncUserAndFetch = () => {
      setCurrentUser(JSON.parse(localStorage.getItem('user') || '{}'));
      fetchUsers();
    };

    window.addEventListener('focus', syncUserAndFetch);
    window.addEventListener('storage', syncUserAndFetch);
    return () => {
      window.removeEventListener('focus', syncUserAndFetch);
      window.removeEventListener('storage', syncUserAndFetch);
    };
  }, []);

  // Tutup dropdown sort saat klik di luar area menu
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(e.target)) {
        setShowSortMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMainPage(1);
  }, [activeTab, searchTerm, statusFilter, sortBy, sortOrder]);

  // Hitungan jumlah per Tab & Status (case-insensitive)
  const usersByRole = users.filter(
    (u) => String(u.peran || 'anggota').toLowerCase() === activeTab
  );
  const countAnggota = users.filter(
    (u) => String(u.peran || 'anggota').toLowerCase() === 'anggota'
  ).length;
  const countAdmin = users.filter(
    (u) => String(u.peran || '').toLowerCase() === 'admin'
  ).length;

  const countAllInTab = usersByRole.length;
  const countAktif = usersByRole.filter(
    (u) => String(u.status || '').toLowerCase() === 'aktif'
  ).length;
  const countNonaktif = usersByRole.filter(
    (u) => String(u.status || '').toLowerCase() === 'nonaktif'
  ).length;
  const countTerlambat = usersByRole.filter(
    (u) => Number(u.jumlah_terlambat || 0) > 0
  ).length;

  // Filter Search & Status pada Tab aktif
  const filteredUsers = usersByRole.filter((u) => {
    const q = searchTerm.trim().toLowerCase();
    const matchSearch =
      !q ||
      String(u.nama || '').toLowerCase().includes(q) ||
      String(u.email || '').toLowerCase().includes(q) ||
      String(u.nomor_anggota || '').toLowerCase().includes(q) ||
      String(u.no_telepon || '').toLowerCase().includes(q) ||
      String(u.alamat || '').toLowerCase().includes(q);

    if (!matchSearch) return false;

    const statusLower = String(u.status || '').toLowerCase();
    if (statusFilter === 'aktif') return statusLower === 'aktif';
    if (statusFilter === 'nonaktif') return statusLower === 'nonaktif';
    if (statusFilter === 'terlambat') return Number(u.jumlah_terlambat || 0) > 0;
    return true;
  });

  // Sorting data (diterapkan pada tab anggota)
  const sortedUsers = [...filteredUsers].sort((a, b) => {
    if (activeTab !== 'anggota') return 0;

    let comparison = 0;

    if (sortBy === 'nomor_anggota') {
      const numA = String(a.nomor_anggota || `AGT-${String(a.id_pengguna).padStart(4, '0')}`);
      const numB = String(b.nomor_anggota || `AGT-${String(b.id_pengguna).padStart(4, '0')}`);
      comparison = numA.localeCompare(numB, 'id', { numeric: true, sensitivity: 'base' });
    } else if (sortBy === 'nama') {
      comparison = String(a.nama || '').localeCompare(String(b.nama || ''), 'id', {
        sensitivity: 'base',
      });
    } else if (sortBy === 'email') {
      comparison = String(a.email || '').localeCompare(String(b.email || ''), 'id', {
        sensitivity: 'base',
      });
    } else if (sortBy === 'buku_dipinjam') {
      const totalA = Number(a.total_pinjam ?? a.buku_dipinjam ?? 0);
      const totalB = Number(b.total_pinjam ?? b.buku_dipinjam ?? 0);
      comparison = totalA - totalB;
    }

    return sortOrder === 'asc' ? comparison : -comparison;
  });

  // Pagination Tabel Utama (10 baris)
  const totalMainPages = Math.max(1, Math.ceil(sortedUsers.length / ROWS_PER_PAGE));
  const paginatedUsers = sortedUsers.slice(
    (mainPage - 1) * ROWS_PER_PAGE,
    mainPage * ROWS_PER_PAGE
  );

  const handleSelectSortField = (fieldKey) => {
    if (sortBy === fieldKey) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(fieldKey);
      setSortOrder('asc');
    }
    setShowSortMenu(false);
  };

  const activeSortLabel =
    SORT_OPTIONS.find((opt) => opt.key === sortBy)?.label || 'Nomor Anggota (AGT)';

  const getAvatarUrl = (userObj) => {
    const isSelf = Number(userObj.id_pengguna) === currentAdminId;
    const foto = (isSelf && currentUser?.foto_profil) || userObj.foto_profil;

    if (!foto) return null;
    const baseUrl = foto.startsWith('http')
      ? foto
      : `${IMAGE_URL}${foto.startsWith('/') ? '' : '/'}${foto}`;
    return `${baseUrl}?t=${encodeURIComponent(foto)}`;
  };

  const getInitials = (nama) =>
    (nama || 'U')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((n) => n[0])
      .join('')
      .toUpperCase();

  return (
    <div className="akun-page-container">
      {/* 1. HEADER BANNER HIJAU OLIVE */}
      <section className="akun-hero-banner">
        <div className="akun-hero-top">
          <div>
            <h1>Manajemen Data Pengguna</h1>
            <p>
              Kelola data akun pengguna perpustakaan (anggota sivitas &amp; staf administrator)
              sesuai database Digilib.
            </p>
          </div>

          <button
            type="button"
            className="btn-hero-cream"
            onClick={() => setFormState({ mode: 'create', user: null })}
          >
            <span className="material-symbols-outlined akun-hero-btn-icon">
              person_add
            </span>
            {activeTab === 'admin' ? 'Tambah Admin Baru' : 'Tambah Anggota Baru'}
          </button>
        </div>

        <div className="akun-hero-controls">
          <div className="akun-search-box">
            <span className="material-symbols-outlined akun-search-icon">search</span>
            <input
              type="text"
              className="akun-search-input"
              placeholder="Cari Nama, Nomor Anggota, Email, Alamat..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                className="akun-search-clear"
                title="Hapus pencarian"
                onClick={() => setSearchTerm('')}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            )}
          </div>

          <div className="akun-filter-pills">
            <button
              type="button"
              className={`akun-pill-tab ${statusFilter === 'semua' ? 'active' : ''}`}
              onClick={() => setStatusFilter('semua')}
            >
              Semua ({countAllInTab})
            </button>
            <button
              type="button"
              className={`akun-pill-tab ${statusFilter === 'aktif' ? 'active' : ''}`}
              onClick={() => setStatusFilter('aktif')}
            >
              Aktif ({countAktif})
            </button>
            <button
              type="button"
              className={`akun-pill-tab ${statusFilter === 'nonaktif' ? 'active' : ''}`}
              onClick={() => setStatusFilter('nonaktif')}
            >
              Nonaktif ({countNonaktif})
            </button>
            {activeTab === 'anggota' && (
              <button
                type="button"
                className={`akun-pill-tab ${statusFilter === 'terlambat' ? 'active' : ''}`}
                onClick={() => setStatusFilter('terlambat')}
              >
                Terlambat ({countTerlambat})
              </button>
            )}
          </div>
        </div>
      </section>

      {toastMsg && (
        <div className="badge badge-success akun-toast-banner">{toastMsg}</div>
      )}

      {/* 2. TAB PERAN (ANGGOTA PERPUSTAKAAN vs MANAJEMEN ADMIN & STAF) */}
      <div className="akun-role-tabs">
        <button
          type="button"
          className={`akun-role-tab-btn ${activeTab === 'anggota' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('anggota');
            setStatusFilter('semua');
            setShowSortMenu(false);
          }}
        >
          <span className="material-symbols-outlined akun-tab-icon">group</span>
          Anggota Perpustakaan
          <span className="akun-tab-count">{countAnggota}</span>
        </button>

        <button
          type="button"
          className={`akun-role-tab-btn ${activeTab === 'admin' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('admin');
            setStatusFilter('semua');
            setShowSortMenu(false);
          }}
        >
          <span className="material-symbols-outlined akun-tab-icon">
            admin_panel_settings
          </span>
          Manajemen Admin &amp; Staf
          <span className="akun-tab-count">{countAdmin}</span>
        </button>
      </div>

      {/* 3. TABEL DATA PENGGUNA */}
      <section className="akun-table-card">
        <div className="akun-table-meta-bar">
          <span>
            Menampilkan{' '}
            <strong>
              {sortedUsers.length === 0 ? 0 : (mainPage - 1) * ROWS_PER_PAGE + 1} –{' '}
              {Math.min(mainPage * ROWS_PER_PAGE, sortedUsers.length)}
            </strong>{' '}
            dari <strong>{sortedUsers.length}</strong>{' '}
            {activeTab === 'admin' ? 'Administrator Terdaftar' : 'Anggota Terdaftar'}
          </span>

          {/* KONTROL SORT KHUSUS TAB ANGGOTA */}
          {activeTab === 'anggota' && (
            <div className="akun-sort-wrapper" ref={sortDropdownRef}>
              <button
                type="button"
                className="btn-akun-sort-trigger"
                onClick={() => setShowSortMenu((prev) => !prev)}
                title="Urutkan daftar anggota"
              >
                <span className="material-symbols-outlined">sort</span>
                <span>Urutkan: {activeSortLabel}</span>
                <span className="material-symbols-outlined akun-sort-caret">
                  {showSortMenu ? 'expand_less' : 'expand_more'}
                </span>
              </button>

              <button
                type="button"
                className="btn-akun-sort-dir"
                onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                title={
                  sortOrder === 'asc'
                    ? 'Saat ini Ascending (A-Z / Terkecil). Klik untuk Descending'
                    : 'Saat ini Descending (Z-A / Terbesar). Klik untuk Ascending'
                }
              >
                <span className="material-symbols-outlined">
                  {sortOrder === 'asc' ? 'arrow_upward' : 'arrow_downward'}
                </span>
                <span>{sortOrder === 'asc' ? 'ASC' : 'DESC'}</span>
              </button>

              {showSortMenu && (
                <div className="akun-sort-dropdown">
                  <div className="akun-sort-dropdown-header">
                    <span>Urutkan Berdasarkan</span>
                    <button
                      type="button"
                      className="akun-sort-order-pill"
                      onClick={() =>
                        setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
                      }
                    >
                      {sortOrder === 'asc' ? 'Ascending ↑' : 'Descending ↓'}
                    </button>
                  </div>

                  {SORT_OPTIONS.map((opt) => {
                    const isSelected = sortBy === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        className={`akun-sort-option ${isSelected ? 'selected' : ''}`}
                        onClick={() => handleSelectSortField(opt.key)}
                      >
                        <span>{opt.label}</span>
                        {isSelected && (
                          <span className="akun-sort-check">
                            <span className="material-symbols-outlined">
                              {sortOrder === 'asc' ? 'arrow_upward' : 'arrow_downward'}
                            </span>
                            <span className="material-symbols-outlined">check</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <div className="akun-table-loading">
            Memuat data pengguna dari database...
          </div>
        ) : errorMsg ? (
          <div className="akun-table-error">{errorMsg}</div>
        ) : (
          <div className="table-wrapper">
            <table className="akun-data-table">
              <thead>
                <tr>
                  <th>{activeTab === 'admin' ? 'PROFIL ADMIN' : 'PROFIL ANGGOTA'}</th>
                  <th>KONTAK</th>
                  <th>ALAMAT</th>
                  <th>STATUS AKUN</th>
                  {activeTab === 'anggota' && <th>BUKU DIPINJAM</th>}
                  <th className="akun-th-right">AKSI</th>
                </tr>
              </thead>
              <tbody>
                {paginatedUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={activeTab === 'anggota' ? 6 : 5}
                      className="empty-table-state"
                    >
                      Tidak ada data akun yang cocok dengan pencarian atau filter.
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((u) => {
                    const avatar = getAvatarUrl(u);
                    const isImageBroken = Boolean(brokenImages[u.id_pengguna]);
                    const totalPinjam = Number(u.total_pinjam ?? u.buku_dipinjam ?? 0);
                    const jumlahTelat = Number(u.jumlah_terlambat || 0);
                    const hariTelat = Number(u.hari_terlambat_maks || 0);
                    const isSelf = Number(u.id_pengguna) === currentAdminId;
                    const isAktif = String(u.status || '').toLowerCase() === 'aktif';

                    return (
                      <tr key={u.id_pengguna}>
                        {/* 1. PROFIL ANGGOTA */}
                        <td>
                          <div className="akun-member-cell">
                            {avatar && !isImageBroken ? (
                              <img
                                src={avatar}
                                alt={u.nama}
                                className="akun-member-avatar"
                                onError={() =>
                                  setBrokenImages((prev) => ({
                                    ...prev,
                                    [u.id_pengguna]: true,
                                  }))
                                }
                              />
                            ) : (
                              <div className="akun-member-initials">
                                {getInitials(u.nama)}
                              </div>
                            )}
                            <div>
                              <div className="akun-member-name">
                                <span>{u.nama}</span>
                              </div>
                              <div className="akun-member-id">
                                {u.nomor_anggota || `ID-${u.id_pengguna}`}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 2. KONTAK */}
                        <td>
                          <div className="akun-contact-email">{u.email}</div>
                          <div className="akun-contact-phone">
                            {u.no_telepon || 'Belum ada nomor telepon'}
                          </div>
                        </td>

                        {/* 3. ALAMAT */}
                        <td>
                          <span className="akun-address-text">{u.alamat || '-'}</span>
                        </td>

                        {/* 4. STATUS AKUN */}
                        <td>
                          <span
                            className={`akun-status-pill ${
                              isAktif ? 'aktif' : 'nonaktif'
                            }`}
                          >
                            <span className="akun-status-dot" />
                            {isAktif ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>

                        {/* 5. BUKU DIPINJAM */}
                        {activeTab === 'anggota' && (
                          <td>
                            {jumlahTelat > 0 ? (
                              <span className="akun-loan-pill late">
                                <span className="material-symbols-outlined">warning</span>
                                {totalPinjam} Buku • Terlambat
                                {hariTelat > 0 ? ` ${hariTelat} Hari` : ''}
                              </span>
                            ) : totalPinjam > 0 ? (
                              <span className="akun-loan-pill normal">
                                <span className="material-symbols-outlined">menu_book</span>
                                {totalPinjam} Buku
                              </span>
                            ) : (
                              <span className="akun-loan-pill empty">
                                <span className="material-symbols-outlined">
                                  do_not_disturb_on
                                </span>
                                0 Buku
                              </span>
                            )}
                          </td>
                        )}

                        {/* 6. AKSI (Lihat Detail & Atur Status Akun - Tanpa Hapus) */}
                        <td className="akun-td-right">
                          <div className="akun-action-group">
                            {activeTab === 'anggota' && (
                              <button
                                type="button"
                                className="btn-akun-detail"
                                onClick={() => setDetailUserId(u.id_pengguna)}
                              >
                                Lihat Detail
                              </button>
                            )}

                            {!isSelf && (
                              <button
                                type="button"
                                className="btn-akun-icon"
                                title="Atur Status Akun (Aktif / Nonaktif)"
                                onClick={() => setFormState({ mode: 'edit', user: u })}
                              >
                                <span className="material-symbols-outlined">edit</span>
                              </button>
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
        )}

        {/* PAGINATION TABEL UTAMA */}
        {sortedUsers.length > 0 && (
          <div className="table-pagination-bar">
            <span className="pagination-info">
              Menampilkan Halaman {mainPage} dari {totalMainPages} Halaman
            </span>

            <div className="pagination-controls">
              <button
                type="button"
                className="page-nav-btn"
                disabled={mainPage === 1}
                onClick={() => setMainPage((p) => Math.max(1, p - 1))}
              >
                Sebelumnya
              </button>
              <span className="page-current-pill">{mainPage}</span>
              <button
                type="button"
                className="page-nav-btn"
                disabled={mainPage === totalMainPages}
                onClick={() => setMainPage((p) => Math.min(totalMainPages, p + 1))}
              >
                Selanjutnya
              </button>
            </div>
          </div>
        )}
      </section>

      {/* MODAL DETAIL ANGGOTA */}
      {detailUserId && (
        <DetailAkun
          userId={detailUserId}
          onClose={() => setDetailUserId(null)}
          onEditClick={(userObj) => {
            setDetailUserId(null);
            setFormState({ mode: 'edit', user: userObj });
          }}
        />
      )}

      {/* MODAL TAMBAH / UBAH STATUS AKUN */}
      {formState && (
        <FormAkun
          mode={formState.mode}
          initialUser={formState.user}
          defaultRole={activeTab}
          currentAdminId={currentAdminId}
          onClose={() => setFormState(null)}
          onSuccess={(msg) => {
            setFormState(null);
            showToast(msg);
            fetchUsers();
          }}
        />
      )}
    </div>
  );
}