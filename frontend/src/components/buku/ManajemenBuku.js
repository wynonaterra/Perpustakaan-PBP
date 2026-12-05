import React, { useState, useEffect, useCallback } from 'react';
import bukuService, { resolveCoverUrl } from '../../services/bukuService';
import BukuDetail from './BukuDetail';
import BukuFormModal from './BukuFormModal';
import TambahEksemplarModal from './TambahEksemplarModal';
import EditEksemplarModal from './EditEksemplarModal';
import '../../css/ManajemenBuku.css';

export default function ManajemenBuku() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notif, setNotif] = useState({ type: '', text: '' });

  // Filter & Pagination
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKategori, setFilterKategori] = useState('');
  const [filterStok, setFilterStok] = useState('semua'); // 'semua' | 'tersedia' | 'menipis' | 'habis'
  const [filterStatus, setFilterStatus] = useState('semua'); // 'semua' | 'aktif' | 'nonaktif'
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Detail Buku (Gambar 2)
  const [detailBook, setDetailBook] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Modal Tambah/Edit Buku
  const [showBookModal, setShowBookModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [submittingBook, setSubmittingBook] = useState(false);

  // Modal Tambah Eksemplar (Gambar 3) & Edit Eksemplar
  const [showEksemplarModal, setShowEksemplarModal] = useState(false);
  const [submittingEksemplar, setSubmittingEksemplar] = useState(false);
  const [editingEksemplar, setEditingEksemplar] = useState(null);

  // Modal Tambah Kategori
  const [showKategoriModal, setShowKategoriModal] = useState(false);
  const [newKategori, setNewKategori] = useState({ nama_kategori: '', deskripsi: '' });

  const fetchCategories = useCallback(async () => {
    try {
      const res = await bukuService.getAllKategori();
      setCategories(res.data?.data || []);
    } catch (err) {
      console.error('Gagal memuat kategori:', err);
    }
  }, []);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (filterKategori) params.id_kategori = filterKategori;

      const res = await bukuService.getAllBuku(params);
      setBooks(res.data?.data || []);
    } catch (err) {
      setNotif({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memuat daftar buku.',
      });
    } finally {
      setLoading(false);
    }
  }, [searchQuery, filterKategori]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  // Buka Detail Buku & Eksemplar
  const handleOpenDetail = async (idBuku) => {
    setLoadingDetail(true);
    setNotif({ type: '', text: '' });
    try {
      const res = await bukuService.getBukuById(idBuku);
      setDetailBook(res.data?.data || null);
    } catch (err) {
      setNotif({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memuat detail buku.',
      });
    } finally {
      setLoadingDetail(false);
    }
  };

  // Simpan Tambah / Edit Buku
  const handleSubmitBook = async (payload) => {
    setSubmittingBook(true);
    setNotif({ type: '', text: '' });
    try {
      if (editingBook) {
        const res = await bukuService.updateBuku(editingBook.id_buku, payload);
        setNotif({ type: 'success', text: res.data?.message || 'Data buku diperbarui.' });
        if (detailBook && detailBook.id_buku === editingBook.id_buku) {
          await handleOpenDetail(editingBook.id_buku);
        }
      } else {
        const res = await bukuService.createBuku(payload);
        setNotif({ type: 'success', text: res.data?.message || 'Buku baru berhasil ditambahkan.' });
      }
      setShowBookModal(false);
      fetchBooks();
    } catch (err) {
      setNotif({
        type: 'error',
        text: err.response?.data?.message || 'Gagal menyimpan data buku.',
      });
    } finally {
      setSubmittingBook(false);
    }
  };

  // Hapus / Nonaktifkan Buku
  const handleDeleteBook = async (book) => {
    if (
      !window.confirm(
        `Hapus buku "${book.judul}"?\n\nCatatan: Jika buku pernah dipinjam, buku akan dinonaktifkan (disembunyikan dari katalog) agar riwayat peminjaman tetap aman.`
      )
    ) {
      return;
    }
    try {
      const res = await bukuService.deleteBuku(book.id_buku);
      setNotif({ type: 'success', text: res.data?.message || 'Buku berhasil dihapus.' });
      if (detailBook && detailBook.id_buku === book.id_buku) {
        if (res.data?.deactivated && res.data?.data) {
          setDetailBook((prev) => ({ ...prev, status: res.data.data.status }));
        } else {
          setDetailBook(null);
        }
      }
      fetchBooks();
    } catch (err) {
      setNotif({
        type: 'error',
        text: err.response?.data?.message || 'Buku gagal dihapus.',
      });
    }
  };

  // Aktifkan / Nonaktifkan Buku
  const handleToggleStatusBuku = async (book, nextStatus) => {
    try {
      const res = await bukuService.updateStatusBuku(book.id_buku, nextStatus);
      setNotif({
        type: 'success',
        text: res.data?.message || `Status buku diubah menjadi ${nextStatus}.`,
      });
      if (detailBook && detailBook.id_buku === book.id_buku) {
        setDetailBook((prev) => ({ ...prev, status: nextStatus }));
      }
      fetchBooks();
    } catch (err) {
      setNotif({
        type: 'error',
        text: err.response?.data?.message || 'Gagal mengubah status buku.',
      });
    }
  };

  // Simpan Tambah Eksemplar Baru (Gambar 3)
  const handleSubmitEksemplar = async ({
    jumlahTambah,
    lokasi_lantai,
    kode_rak,
    kondisi_buku,
  }) => {
    if (!detailBook || jumlahTambah < 1) return;
    setSubmittingEksemplar(true);
    try {
      const newTotal = Number(detailBook.stok_total || 0) + Number(jumlahTambah);
      const res = await bukuService.updateBuku(detailBook.id_buku, {
        stok_total: newTotal,
        lokasi_lantai,
        kode_rak,
        kondisi_buku,
      });
      setNotif({
        type: 'success',
        text: res.data?.message || `Berhasil menambahkan ${jumlahTambah} eksemplar baru.`,
      });
      setShowEksemplarModal(false);
      await handleOpenDetail(detailBook.id_buku);
      fetchBooks();
    } catch (err) {
      setNotif({
        type: 'error',
        text: err.response?.data?.message || 'Gagal menambahkan eksemplar.',
      });
    } finally {
      setSubmittingEksemplar(false);
    }
  };

  // Simpan Edit Eksemplar
  const handleSubmitEditEksemplar = async (idEksemplar, payload) => {
    setSubmittingEksemplar(true);
    try {
      const res = await bukuService.updateEksemplar(idEksemplar, payload);
      setNotif({
        type: 'success',
        text: res.data?.message || 'Data eksemplar berhasil diperbarui.',
      });
      setEditingEksemplar(null);
      if (detailBook) await handleOpenDetail(detailBook.id_buku);
    } catch (err) {
      setNotif({
        type: 'error',
        text: err.response?.data?.message || 'Gagal memperbarui eksemplar.',
      });
    } finally {
      setSubmittingEksemplar(false);
    }
  };

  // Simpan Kategori Baru
  const handleSubmitKategori = async (e) => {
    e.preventDefault();
    try {
      await bukuService.createKategori(newKategori);
      setNewKategori({ nama_kategori: '', deskripsi: '' });
      setShowKategoriModal(false);
      fetchCategories();
      setNotif({ type: 'success', text: 'Kategori baru berhasil ditambahkan.' });
    } catch (err) {
      setNotif({
        type: 'error',
        text: err.response?.data?.message || 'Gagal menambahkan kategori.',
      });
    }
  };

  // Statistik Ringkasan
  const totalJudul = books.length;
  const totalEksemplar = books.reduce((acc, b) => acc + Number(b.stok_total || 0), 0);
  const totalTersedia = books.reduce((acc, b) => acc + Number(b.stok_tersedia || 0), 0);
  const totalDipinjam = Math.max(0, totalEksemplar - totalTersedia);
  const bukuMenipis = books.filter((b) => Number(b.stok_tersedia || 0) <= 1).length;

  // Filter Status Stok, Status Aktif/Nonaktif & Pagination
  const filteredBooks = books.filter((b) => {
    const bookStatus = b.status || 'aktif';
    if (filterStatus !== 'semua' && bookStatus !== filterStatus) return false;

    const avail = Number(b.stok_tersedia || 0);
    if (filterStok === 'tersedia') return avail > 0;
    if (filterStok === 'menipis') return avail > 0 && avail <= 2;
    if (filterStok === 'habis') return avail === 0;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedBooks = filteredBooks.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage
  );

  return (
    <div className="mb-container">
      {notif.text && (
        <div className={`mb-alert ${notif.type}`}>
          <span>{notif.text}</span>
          <button type="button" onClick={() => setNotif({ type: '', text: '' })}>&times;</button>
        </div>
      )}

      {/* JIKA SEDANG BUKA HALAMAN DETAIL BUKU (GAMBAR 2) */}
      {detailBook ? (
        <BukuDetail
          book={detailBook}
          loading={loadingDetail}
          onBack={() => setDetailBook(null)}
          onEdit={() => {
            setEditingBook(detailBook);
            setShowBookModal(true);
          }}
          onOpenAddEksemplar={() => setShowEksemplarModal(true)}
          onEditEksemplar={(eks) => setEditingEksemplar(eks)}
        />
      ) : (
        <>
          {/* HEADER HALAMAN (GAMBAR 1) */}
          <div className="mb-page-header">
            <div>
              <span className="mb-eyebrow">KATALOG PERPUSTAKAAN &bull; KOLEKSI INDUK TERPUSAT</span>
              <h1>Manajemen Koleksi Buku</h1>
              <p className="mb-subtitle">
                Kelola katalog bibliografi, nomor ISBN, eksemplar stok fisik, dan status ketersediaan buku.
              </p>
            </div>

            <div className="mb-header-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowKategoriModal(true)}
              >
                + Tambah Kategori
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingBook(null);
                  setShowBookModal(true);
                }}
              >
                + Tambah Buku Baru
              </button>
            </div>
          </div>

          {/* 4 KARTU STATISTIK */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-info" style={{ flex: 1 }}>
                <span className="stat-label">TOTAL JUDUL</span>
                <span className="stat-value">{totalJudul}</span>
                <span className="mb-stat-sub">Judul Buku Terdaftar</span>
              </div>
              <div className="stat-icon olive">
                <span className="material-symbols-outlined">menu_book</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-info" style={{ flex: 1 }}>
                <span className="stat-label">JUMLAH BUKU</span>
                <span className="stat-value">{totalEksemplar}</span>
                <span className="mb-stat-sub">Eksemplar di Rak &amp; Sirkulasi</span>
              </div>
              <div className="stat-icon sand">
                <span className="material-symbols-outlined">library_books</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-info" style={{ flex: 1 }}>
                <span className="stat-label">BUKU TERPINJAM</span>
                <span className="stat-value">{totalDipinjam}</span>
                <span className="mb-stat-sub">Eksemplar Aktif Dipinjam</span>
              </div>
              <div className="stat-icon ocean">
                <span className="material-symbols-outlined">assignment_return</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-info" style={{ flex: 1 }}>
                <span className="stat-label">STOK MENIPIS / HABIS</span>
                <span className="stat-value" style={{ color: 'var(--color-danger)' }}>
                  {bukuMenipis}
                </span>
                <button
                  type="button"
                  className="mb-link-btn"
                  style={{ textAlign: 'left', marginTop: '2px' }}
                  onClick={() => {
                    setFilterStok('menipis');
                    setCurrentPage(1);
                  }}
                >
                  Butuh Restock &bull; Tinjau
                </button>
              </div>
              <div className="stat-icon danger">
                <span className="material-symbols-outlined">warning</span>
              </div>
            </div>
          </div>

          {/* BAR PENCARIAN & FILTER */}
          <form
            className="card mb-filter-bar"
            onSubmit={(e) => {
              e.preventDefault();
              setSearchQuery(searchInput.trim());
              setCurrentPage(1);
            }}
          >
            <div className="mb-search-wrap">
              <span className="material-symbols-outlined">search</span>
              <input
                type="text"
                className="form-control mb-search-input"
                placeholder="Cari judul buku, pengarang, atau ISBN..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>

            <select
              className="form-control mb-filter-select"
              value={filterKategori}
              onChange={(e) => {
                setFilterKategori(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">Semua Kategori</option>
              {categories.map((k) => (
                <option key={k.id_kategori} value={k.id_kategori}>
                  {k.nama_kategori}
                </option>
              ))}
            </select>

            <select
              className="form-control mb-filter-select"
              value={filterStok}
              onChange={(e) => {
                setFilterStok(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="semua">Semua Status Stok</option>
              <option value="tersedia">Tersedia (&gt; 0)</option>
              <option value="menipis">Menipis (&le; 2)</option>
              <option value="habis">Stok Habis (0)</option>
            </select>

            <select
              className="form-control mb-filter-select"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="semua">Semua Status Buku</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>

            <button type="submit" className="btn btn-primary">Cari</button>
          </form>

          {/* TABEL DAFTAR BUKU */}
          <div className="card">
            <div className="table-wrapper">
              <table className="table-custom">
                <thead>
                  <tr>
                    <th>Cover &amp; Bibliografi</th>
                    <th>Kategori</th>
                    <th>Ketersediaan Stok</th>
                    <th style={{ textAlign: 'right' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>
                        Memuat data buku...
                      </td>
                    </tr>
                  ) : paginatedBooks.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>
                        Tidak ada buku yang ditemukan.
                      </td>
                    </tr>
                  ) : (
                    paginatedBooks.map((book) => {
                      const total = Number(book.stok_total || 0);
                      const avail = Number(book.stok_tersedia || 0);
                      const pct = total > 0 ? Math.round((avail / total) * 100) : 0;

                      return (
                        <tr key={book.id_buku}>
                          <td>
                            <div className="mb-book-cell">
                              <div className="mb-thumb">
                                {book.gambar_sampul ? (
                                  <img src={resolveCoverUrl(book.gambar_sampul)} alt={book.judul} />
                                ) : (
                                  <span className="material-symbols-outlined">menu_book</span>
                                )}
                              </div>
                              <div>
                                <button
                                  type="button"
                                  className="mb-book-title-btn"
                                  onClick={() => handleOpenDetail(book.id_buku)}
                                >
                                  {book.judul}
                                </button>
                                <div className="mb-book-sub">
                                  {book.penulis} &bull; {book.penerbit || '-'} ({book.tahun_terbit || '-'})
                                </div>
                                <div className="mb-book-isbn">ISBN: {book.isbn || '-'}</div>
                              </div>
                            </div>
                          </td>

                          <td>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                              <span className="badge badge-warning">
                                {book.nama_kategori || 'Umum'}
                              </span>
                              {(book.status || 'aktif') === 'nonaktif' && (
                                <span className="badge badge-danger">Nonaktif</span>
                              )}
                            </div>
                          </td>

                          <td>
                            <div className="mb-stock-cell">
                              <span className={avail === 0 ? 'text-danger' : ''}>
                                <strong>{avail}</strong> dari {total} Tersedia
                              </span>
                              <div className="mb-progress">
                                <div
                                  className={`mb-progress-bar ${
                                    avail === 0 ? 'danger' : avail <= 2 ? 'warning' : 'olive'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          <td style={{ textAlign: 'right' }}>
                            <div className="mb-row-actions">
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => handleOpenDetail(book.id_buku)}
                              >
                                Detail
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  setEditingBook(book);
                                  setShowBookModal(true);
                                }}
                              >
                                Edit
                              </button>
                              {(book.status || 'aktif') === 'nonaktif' ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleToggleStatusBuku(book, 'aktif')}
                                >
                                  Aktifkan
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-danger-outline btn-sm"
                                  onClick={() => handleDeleteBook(book)}
                                >
                                  Hapus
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

            {/* PAGINATION */}
            <div className="mb-pagination">
              <span>
                Menampilkan {paginatedBooks.length} dari {filteredBooks.length} entri
              </span>
              <div className="mb-page-btns">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                >
                  &lsaquo;
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    className={`btn btn-sm ${page === safePage ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                >
                  &rsaquo;
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* MODAL TAMBAH / EDIT BUKU */}
      {showBookModal && (
        <BukuFormModal
          editingBook={editingBook}
          categories={categories}
          submitting={submittingBook}
          onClose={() => setShowBookModal(false)}
          onSubmit={handleSubmitBook}
        />
      )}

      {/* MODAL TAMBAH EKSEMPLAR (GAMBAR 3) */}
      {showEksemplarModal && detailBook && (
        <TambahEksemplarModal
          book={detailBook}
          submitting={submittingEksemplar}
          onClose={() => setShowEksemplarModal(false)}
          onSubmit={handleSubmitEksemplar}
        />
      )}

      {/* MODAL EDIT EKSEMPLAR */}
      {editingEksemplar && detailBook && (
        <EditEksemplarModal
          eksemplar={editingEksemplar}
          bookTitle={detailBook.judul}
          submitting={submittingEksemplar}
          onClose={() => setEditingEksemplar(null)}
          onSubmit={handleSubmitEditEksemplar}
        />
      )}

      {/* MODAL TAMBAH KATEGORI */}
      {showKategoriModal && (
        <div className="mb-modal-backdrop" onClick={() => setShowKategoriModal(false)}>
          <div className="mb-modal-box confirm-box" onClick={(e) => e.stopPropagation()}>
            <div className="mb-modal-header">
              <h3 className="mb-modal-title">Tambah Kategori Baru</h3>
              <button
                type="button"
                className="mb-modal-close"
                onClick={() => setShowKategoriModal(false)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmitKategori}>
              <div className="form-group">
                <label className="form-label">Nama Kategori *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={newKategori.nama_kategori}
                  onChange={(e) => setNewKategori({ ...newKategori, nama_kategori: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Deskripsi</label>
                <textarea
                  className="form-control"
                  rows="2"
                  value={newKategori.deskripsi}
                  onChange={(e) => setNewKategori({ ...newKategori, deskripsi: e.target.value })}
                />
              </div>
              <div className="mb-modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowKategoriModal(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn btn-primary">Simpan Kategori</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}