import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllPinjam, updatePinjam } from '../../services/pinjamService';
import { getCurrentUser } from '../../services/auth';
import InsertModal from './InsertModal';
import '../../css/Pinjam.css';

const Select = () => {
  const [peminjamanList, setPeminjamanList] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('semua');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [isModalOpen, setIsModalOpen] = useState(false);

  const user = getCurrentUser();
  const isAdmin = user?.peran === 'admin';
  const basePath = isAdmin ? '/admin/pinjam' : '/pinjaman';
  const navigate = useNavigate();

  const fetchPeminjaman = async () => {
    setLoading(true);
    try {
      const res = await getAllPinjam();
      setPeminjamanList(res.data || []);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memuat data peminjaman.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPeminjaman();
  }, []);

  const handleUpdateStatus = async (idPeminjaman, newStatus) => {
    if (!newStatus) return;
    if (!window.confirm(`Ubah status transaksi #${idPeminjaman} menjadi "${newStatus.replace('_', ' ')}"?`)) {
      return;
    }

    try {
      const res = await updatePinjam(idPeminjaman, { status: newStatus });
      setMessage({ type: 'success', text: res.message });
      fetchPeminjaman();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memperbarui status.',
      });
    }
  };

  const getOverdueDays = (item) => {
    if (item.status !== 'dipinjam' || !item.tanggal_jatuh_tempo) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(item.tanggal_jatuh_tempo);
    due.setHours(0, 0, 0, 0);
    const diff = Math.floor((today - due) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

const getStatusBadgeStyle = (status, overdueDays) => {
  if (overdueDays > 0) {
    return {
      label: `Terlambat ${overdueDays} Hari`,
      bg: '#FDECEC',
      color: '#B42318',
    };
  }

  const map = {
    menunggu: {
      label: 'Menunggu',
      bg: '#FCE8E8',
      color: '#B85C68',
    },
    disetujui: {
      label: 'Disetujui',
      bg: '#E2ECF3',
      color: '#3F6077',
    },
    siap_diambil: {
      label: 'Siap Diambil',
      bg: '#F4ECE0',
      color: '#856E63',
    },
    dipinjam: {
      label: 'Dipinjam',
      bg: '#E2ECF3',
      color: '#3F6077',
    },
    selesai: {
      label: 'Selesai',
      bg: '#E9EFE2',
      color: '#526141',
    },
    ditolak: {
      label: 'Ditolak',
      bg: '#EEEEEE',
      color: '#666666',
    },
    dibatalkan: {
      label: 'Dibatalkan',
      bg: '#EEEEEE',
      color: '#666666',
    },
    kedaluwarsa: {
      label: 'Kedaluwarsa',
      bg: '#EEEEEE',
      color: '#666666',
    },
  };

  return map[status] || {
    label: status.replace('_', ' '),
    bg: '#EEEEEE',
    color: '#666666',
  };
};

  const filteredData = peminjamanList.filter((item) => {
    const overdueDays = getOverdueDays(item);

    if (activeTab === 'menunggu' && item.status !== 'menunggu') return false;
    if (activeTab === 'proses' && !['disetujui', 'siap_diambil'].includes(item.status)) return false;
    if (activeTab === 'dipinjam' && (item.status !== 'dipinjam' || overdueDays > 0)) return false;
    if (activeTab === 'terlambat' && overdueDays === 0) return false;
    if (activeTab === 'riwayat' && !['selesai', 'ditolak', 'dibatalkan', 'kedaluwarsa'].includes(item.status)) {
      return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const trxCode = `trx-pin-${String(item.id_peminjaman).padStart(4, '0')}`;
    const namaMatch = item.nama_anggota?.toLowerCase().includes(q);
    const nomorMatch = item.nomor_anggota?.toLowerCase().includes(q);
    const bukuMatch = item.daftar_buku?.some(
      (b) =>
        b.judul?.toLowerCase().includes(q) ||
        String(b.id_eksemplar).toLowerCase().includes(q)
    );

    return trxCode.includes(q) || namaMatch || nomorMatch || bukuMatch;
  });

  const countAll = peminjamanList.length;
  const countMenunggu = peminjamanList.filter((i) => i.status === 'menunggu').length;
  const countProses = peminjamanList.filter((i) => ['disetujui', 'siap_diambil'].includes(i.status)).length;
  const countDipinjam = peminjamanList.filter((i) => i.status === 'dipinjam' && getOverdueDays(i) === 0).length;
  const countTerlambat = peminjamanList.filter((i) => getOverdueDays(i) > 0).length;

  const totalPages = Math.max(1, Math.ceil(filteredData.length / rowsPerPage));
  const paginatedData = filteredData.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  const getInitials = (name = '') =>
    name
      .split(' ')
      .slice(0, 2)
      .map((n) => n[0])
      .join('')
      .toUpperCase() || 'AG';

  return (
    <div className="pinjam-page">
      {/* 1. BANNER & TOOLBAR GABUNGAN (2 Baris Terpisah) */}
      <div className="pinjam-toolbar">
        {/* BARIS ATAS: Judul di Kiri, Tombol di Pojok Kanan */}
        <div className="pinjam-banner-top">
          <div className="pinjam-banner-text">
            <h1>{isAdmin ? 'Manajemen Peminjaman Buku' : 'Pinjaman & Sirkulasi Saya'}</h1>
            <p>
              {isAdmin
                ? 'Kelola peminjaman keluar, validasi batas peminjaman anggota, dan pantau status buku hari ini.'
                : 'Ringkasan pengajuan peminjaman buku, jadwal pengambilan, dan batas waktu pengembalian.'}
            </p>
          </div>

          <div className="pinjam-banner-actions">

            <button
              type="button"
              className="btn-banner-outline"
              onClick={() => {
                setActiveTab(activeTab === 'riwayat' ? 'semua' : 'riwayat');
                setCurrentPage(1);
              }}
            >
              <span className="material-symbols-outlined">history</span>
              <span>{activeTab === 'riwayat' ? 'Semua Transaksi' : 'Riwayat Aktivitas'}</span>
            </button>
            <button
              type="button"
              className="btn-banner-cream"
              onClick={() => setIsModalOpen(true)}
            >
              <span className="material-symbols-outlined">add_circle</span>
              <span>{isAdmin ? 'Catat Peminjaman' : 'Ajukan Peminjaman'}</span>
            </button>
          </div>
        </div>

        {/* BARIS BAWAH: Search Bar & Tab Filter */}
        <div className="pinjam-banner-bottom">
          <div className="search-box-wrap">
            <span className="material-symbols-outlined search-icon">search</span>
            <input
              type="text"
              placeholder="Cari No. Transaksi, ID Anggota, Nama, Judul..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <div className="filter-pill-group">
            <button
              className={`filter-pill-btn ${activeTab === 'semua' ? 'active' : ''}`}
              onClick={() => { setActiveTab('semua'); setCurrentPage(1); }}
            >
              Semua ({countAll})
            </button>
            <button
              className={`filter-pill-btn ${activeTab === 'menunggu' ? 'active' : ''}`}
              onClick={() => { setActiveTab('menunggu'); setCurrentPage(1); }}
            >
              Menunggu ({countMenunggu})
            </button>
            <button
              className={`filter-pill-btn ${activeTab === 'proses' ? 'active' : ''}`}
              onClick={() => { setActiveTab('proses'); setCurrentPage(1); }}
            >
              Siap Ambil ({countProses})
            </button>
            <button
              className={`filter-pill-btn ${activeTab === 'dipinjam' ? 'active' : ''}`}
              onClick={() => { setActiveTab('dipinjam'); setCurrentPage(1); }}
            >
              Dipinjam ({countDipinjam})
            </button>
            <button
              className={`filter-pill-btn ${activeTab === 'terlambat' ? 'active' : ''}`}
              onClick={() => { setActiveTab('terlambat'); setCurrentPage(1); }}
            >
              Terlambat ({countTerlambat})
            </button>
          </div>
        </div>
      </div>

      {message.text && (
        <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {message.text}
        </div>
      )}

      {/* 2. CARD TABEL DAFTAR PEMINJAMAN */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
          <h3 style={{ margin: 0 }}>
            {activeTab === 'riwayat'
              ? 'Riwayat Peminjaman Selesai'
              : isAdmin
              ? 'Daftar Peminjaman Aktif'
              : 'Daftar Peminjaman Saya'}
          </h3>
        </div>

        {loading ? (
          <p>Memuat data peminjaman...</p>
        ) : paginatedData.length === 0 ? (
          <p style={{ color: '#8C7A6B', padding: '24px 0', textAlign: 'center' }}>
            Tidak ada transaksi peminjaman yang sesuai.
          </p>
        ) : (
          <div className="pinjam-table-wrapper">
            <table className={`pinjam-table ${!isAdmin ? 'user-view' : ''}`}>
              <thead>
                <tr>
                  <th className="col-trx">NO. TRANSAKSI</th>
                  {isAdmin && <th className="col-user">NAMA USER / PEMINJAM</th>}
                  <th className="col-book">JUDUL BUKU</th>
                  <th className="col-date">TANGGAL PINJAM</th>
                  <th className="col-due">TANGGAL TENGGAT</th>
                  <th className="col-status">STATUS</th>
                  <th className="col-aksi">AKSI</th>
                </tr>
              </thead>
              <tbody>
                {paginatedData.map((item) => {
                  const overdueDays = getOverdueDays(item);
                  const firstBook = item.daftar_buku?.[0];
                  const extraBooksCount = (item.daftar_buku?.length || 0) - 1;
                  const badge = getStatusBadgeStyle(item.status, overdueDays);
                  const canCancel =
                    !isAdmin && ['menunggu', 'siap_diambil'].includes(item.status);

                  return (
                    <tr key={item.id_peminjaman}>
                      {/* Kolom 1: No Transaksi */}
                      <td className="col-trx">
                        <div className="trx-id">
                          TRX-PIN-{String(item.id_peminjaman).padStart(4, '0')}
                        </div>
                      </td>

                      {/* Kolom 2: Nama User / Peminjam (Hanya Tampil untuk Admin) */}
                      {isAdmin && (
                        <td className="col-user">
                          <div className="user-cell">
                            <div className="avatar-circle">{getInitials(item.nama_anggota)}</div>
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontWeight: 700,
                                  color: '#3D2E27',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {item.nama_anggota}
                              </div>
                              <div className="trx-sub">
                                ID: {item.nomor_anggota || `USR-${item.id_pengguna}`}
                              </div>
                            </div>
                          </div>
                        </td>
                      )}

                      {/* Kolom 3: Judul Buku & Kode Eksemplar */}
                      <td className="col-book">
                        {firstBook ? (
                          <div className="book-cell">
                            <div
                              style={{
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                              title={firstBook.judul}
                            >
                              {firstBook.judul}
                              {extraBooksCount > 0 && (
                                <span style={{ color: '#7D8D6A', marginLeft: '5px' }}>
                                  (+{extraBooksCount})
                                </span>
                              )}
                            </div>
                            <div className="trx-sub">{firstBook.penulis}</div>
                            <div className="eks-code">{firstBook.id_eksemplar}</div>
                          </div>
                        ) : (
                          '-'
                        )}
                      </td>

                      {/* Kolom 4: Tanggal Pinjam */}
                      <td className="col-date">
                        <div style={{ fontWeight: 700 }}>
                          {new Date(item.tanggal_peminjaman).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                        <div className="trx-sub">
                          {new Date(item.tanggal_peminjaman).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          WIB
                        </div>
                      </td>

                      {/* Kolom 5: Tanggal Tenggat */}
                      <td className="col-due">
                        {item.tanggal_jatuh_tempo ? (
                          <>
                            <div
                              style={{
                                fontWeight: 700,
                                color: overdueDays > 0 ? '#A63A32' : '#3D2E27',
                              }}
                            >
                              {new Date(item.tanggal_jatuh_tempo).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                            <div className="trx-sub">Batas Kembali</div>
                          </>
                        ) : (
                          <span style={{ color: '#8C7A6B', fontSize: '12.5px' }}>—</span>
                        )}
                      </td>

                      {/* Kolom 6: Status */}
                      <td className="col-status">
                        <span
                          className="status-pill-badge"
                          style={{
                            backgroundColor: badge.bg,
                            color: badge.color,
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>

                      {/* Kolom 7: Aksi (Rata Tengah) */}
                      {/* Kolom 7: Aksi (Rata Tengah) */}
                      <td className="col-aksi">
                        <div
                          style={{
                            display: 'inline-flex',
                            gap: '6px',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {canCancel && (
                            <button
                              type="button"
                              className="btn-batal-mini"
                              onClick={() => handleUpdateStatus(item.id_peminjaman, 'dibatalkan')}
                            >
                              Batal
                            </button>
                          )}

                          <button
                            type="button"
                            className="btn-detail-mini"
                            onClick={() => navigate(`${basePath}/${item.id_peminjaman}`)}
                          >
                            Detail
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* FOOTER PAGINATION */}
        <div className="pagination-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>Baris per halaman:</span>
            <select
              className="input-field"
              style={{ width: 'auto', padding: '4px 8px', fontSize: '12px' }}
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
            </select>
            <span>
              Halaman {currentPage} dari {totalPages}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              className="page-btn"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                className={`page-btn ${currentPage === page ? 'active' : ''}`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}
            <button
              className="page-btn"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* MODAL POPUP FORM PEMINJAMAN BARU */}
      <InsertModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={(msg) => {
          setMessage({ type: 'success', text: msg });
          fetchPeminjaman();
        }}
      />
    </div>
  );
};

export default Select;