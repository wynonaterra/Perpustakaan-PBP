import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import '../../css/Katalog.css';

export default function Katalog() {
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  const token = localStorage.getItem('token');

  // State daftar buku & kategori
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // State filter & tampilan
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKategori, setSelectedKategori] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState('terbaru');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  // State Pop-up 1 (Detail Buku) & Pop-up 2 (Konfirmasi Reservasi)
  const [selectedBook, setSelectedBook] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [submittingPinjam, setSubmittingPinjam] = useState(false);
  const [notifMsg, setNotifMsg] = useState({ type: '', text: '' });

  // Ambil daftar kategori dari backend
  useEffect(() => {
    const fetchKategori = async () => {
      try {
        // Ubah dari '/pengguna/katalog/kategori' menjadi:
const res = await api.get('/katalog/kategori', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCategories(res.data?.data || []);
      } catch (err) {
        console.error('Gagal memuat kategori:', err);
      }
    };
    if (token) fetchKategori();
  }, [token]);

  // Ambil daftar buku sesuai pencarian & kategori
  const fetchKatalog = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (selectedKategori) params.id_kategori = selectedKategori;

      // Ubah dari '/pengguna/katalog' menjadi:
const res = await api.get('/katalog', {
        params,
        headers: { Authorization: `Bearer ${token}` },
      });
      setBooks(res.data?.data || []);
    } catch (err) {
      console.error('Gagal memuat katalog buku:', err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedKategori, token]);

  useEffect(() => {
    if (token) fetchKatalog();
  }, [fetchKatalog, token]);

  // Handler submit pencarian
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  // Handler buka Pop-up 1 (Detail Buku)
  const handleOpenDetail = async (bookItem) => {
    setSelectedBook(bookItem);
    setNotifMsg({ type: '', text: '' });
    setLoadingDetail(true);

    try {
      // Ubah dari `/pengguna/katalog/${bookItem.id_buku}` menjadi:
const res = await api.get(`/katalog/${bookItem.id_buku}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data?.data) {
        setSelectedBook(res.data.data);
      }
    } catch (err) {
      console.error('Gagal memuat detail buku:', err);
    } finally {
      setLoadingDetail(false);
    }
  };

  // Handler Konfirmasi Pinjam pada Pop-up 2
  const handleConfirmPinjam = async () => {
    if (!selectedBook) return;
    setSubmittingPinjam(true);
    setNotifMsg({ type: '', text: '' });

    try {
      // Ubah dari '/peminjaman' menjadi:
const res = await api.post(
  '/pinjam',
        {
          jenis_peminjaman: 'online',
          daftar_buku: [
            {
              id_buku: selectedBook.id_buku,
              jumlah: 1,
            },
          ],
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setShowConfirmModal(false);
      setSelectedBook(null);
      setNotifMsg({
        type: 'success',
        text:
          res.data?.message ||
          `Reservasi buku "${selectedBook.judul}" berhasil diajukan!`,
      });
      fetchKatalog(); // Refresh stok buku terbaru
    } catch (err) {
      setNotifMsg({
        type: 'error',
        text:
          err.response?.data?.message ||
          'Terjadi kesalahan saat memproses peminjaman.',
      });
      setShowConfirmModal(false);
    } finally {
      setSubmittingPinjam(false);
    }
  };

  // Filter stok > 0 & pengurutan di client
  const processedBooks = books
    .filter((b) => (onlyAvailable ? Number(b.stok_tersedia) > 0 : true))
    .sort((a, b) => {
      if (sortBy === 'judul_asc') return (a.judul || '').localeCompare(b.judul || '');
      if (sortBy === 'tahun_desc') return Number(b.tahun_terbit || 0) - Number(a.tahun_terbit || 0);
      return Number(b.id_buku || 0) - Number(a.id_buku || 0);
    });

  // Buku terkait dalam kategori yang sama (ditampilkan di bawah modal detail)
  const relatedBooks = selectedBook
    ? books
        .filter(
          (b) =>
            b.id_buku !== selectedBook.id_buku &&
            (b.id_kategori === selectedBook.id_kategori ||
              b.nama_kategori === selectedBook.nama_kategori)
        )
        .slice(0, 3)
    : [];

  // Helper Badge Stok
  const renderStockBadge = (tersedia, total) => {
    const avail = Number(tersedia || 0);
    const tot = Number(total || 0);
    if (avail <= 0) {
      return <span className="badge badge-danger">Stok Habis (0 dari {tot})</span>;
    }
    if (avail === 1) {
      return <span className="badge badge-warning">Sisa 1 dari {tot}</span>;
    }
    return <span className="badge badge-success">Tersedia: {avail} dari {tot}</span>;
  };

  // Estimasi tanggal jatuh tempo (+7 hari sesuai BATAS_HARI_PINJAM backend)
  const previewDueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="katalog-container">
      {/* NOTIFIKASI STATUS PEMINJAMAN */}
      {notifMsg.text && (
        <div className={`katalog-alert ${notifMsg.type === 'success' ? 'success' : 'error'}`}>
          <span>{notifMsg.text}</span>
          <button
            type="button"
            className="katalog-alert-close"
            onClick={() => setNotifMsg({ type: '', text: '' })}
          >
            &times;
          </button>
        </div>
      )}

      {/* HERO BANNER SAMBUTAN (Tanpa ringkasan data status anggota) */}
      <section className="katalog-hero">
        <div>
          <div className="katalog-hero-eyebrow">
            <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
              auto_stories
            </span>
            <span>Portal Sirkulasi Mandiri Anggota</span>
          </div>
          <h1>Selamat Datang Kembali, {storedUser.nama || 'Anggota'}</h1>
          <p className="katalog-hero-quote">
            &ldquo;Membaca adalah jendela dunia dan kunci pembuka cakrawala pemikiran kritis.&rdquo;
          </p>
          <div className="katalog-hero-meta">
            {storedUser.nomor_anggota && (
              <span className="badge badge-info">No. Anggota: {storedUser.nomor_anggota}</span>
            )}
            {storedUser.email && <span>{storedUser.email}</span>}
          </div>
        </div>
      </section>

      {/* PANEL PENCARIAN & FILTER KATEGORI */}
      <section className="katalog-filter-card">
        <form className="katalog-search-row" onSubmit={handleSearchSubmit}>
          <div className="katalog-search-input-wrap">
            <span className="katalog-search-icon">
              <span className="material-symbols-outlined" style={{ fontSize: '19px' }}>
                search
              </span>
            </span>
            <input
              type="text"
              className="form-control katalog-search-input"
              placeholder="Cari berdasarkan judul, penulis, atau ISBN..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <select
            className="form-control katalog-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="terbaru">Urutkan: Terbaru</option>
            <option value="judul_asc">Judul (A - Z)</option>
            <option value="tahun_desc">Tahun Terbit Terbaru</option>
          </select>

          <button type="submit" className="btn btn-primary">
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              search
            </span>
            Cari Buku
          </button>
        </form>

        <div className="katalog-filter-bottom">
          <div className="katalog-category-pills">
            <span className="category-label">Kategori:</span>
            <button
              type="button"
              className={`pill-btn ${selectedKategori === '' ? 'active' : ''}`}
              onClick={() => setSelectedKategori('')}
            >
              Semua
            </button>
            {categories.map((kat) => (
              <button
                key={kat.id_kategori}
                type="button"
                className={`pill-btn ${String(selectedKategori) === String(kat.id_kategori) ? 'active' : ''}`}
                onClick={() => setSelectedKategori(String(kat.id_kategori))}
              >
                {kat.nama_kategori}
              </button>
            ))}
          </div>

          <label className="stock-checkbox-label">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
            />
            <span>Hanya tampilkan yang tersedia (stok &gt; 0)</span>
          </label>
        </div>
      </section>

      {/* DAFTAR SEMUA KOLEKSI BUKU */}
      <section>
        <div className="katalog-section-header">
          <div>
            <h2>Daftar Semua Koleksi Buku</h2>
            <p className="katalog-section-sub">
              Menampilkan {processedBooks.length} koleksi buku fisik perpustakaan
            </p>
          </div>

          <div className="view-toggle-group">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Tampilan Grid"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                grid_view
              </span>
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="Tampilan Daftar"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                view_list
              </span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <p>Memuat koleksi buku...</p>
          </div>
        ) : processedBooks.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <p>Tidak ada buku yang sesuai dengan filter pencarian Anda.</p>
          </div>
        ) : (
          <div className={viewMode === 'grid' ? 'books-grid' : 'books-list-view'}>
            {processedBooks.map((book) => {
              const isOutOfStock = Number(book.stok_tersedia) <= 0;
              return (
                <article key={book.id_buku} className="book-card">
                  <div className="book-cover-wrap">
                    {book.gambar_sampul ? (
                      <img
                        src={book.gambar_sampul}
                        alt={book.judul}
                        className="book-cover-img"
                      />
                    ) : (
                      <div className="book-cover-placeholder">
                        <span className="material-symbols-outlined" style={{ fontSize: '36px' }}>
                          menu_book
                        </span>
                        <span>Sampul Tidak Tersedia</span>
                      </div>
                    )}

                    {book.nama_kategori && (
                      <span className="book-category-tag">{book.nama_kategori}</span>
                    )}

                    {isOutOfStock && (
                      <div className="book-empty-overlay">
                        <span className="book-empty-pill">Dipinjam Semua</span>
                      </div>
                    )}
                  </div>

                  <div className="book-body">
                    <div>
                      <div className="book-meta-top">
                        <span className="book-isbn">ISBN: {book.isbn || '-'}</span>
                        {renderStockBadge(book.stok_tersedia, book.stok_total)}
                      </div>

                      <h3 className="book-title">{book.judul}</h3>
                      <p className="book-author">{book.penulis}</p>
                      <p className="book-publisher-year">
                        {book.penerbit || 'Penerbit Umum'} &bull; {book.tahun_terbit || '-'}
                      </p>
                      {viewMode === 'list' && book.deskripsi && (
                        <p className="book-list-desc">{book.deskripsi}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      className={`btn ${isOutOfStock ? 'btn-outline' : 'btn-primary'} book-detail-btn`}
                      onClick={() => handleOpenDetail(book)}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>
                        visibility
                      </span>
                      Lihat Detail Buku
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ====================================================================
          POP-UP 1: MODAL DETAIL BUKU
          ==================================================================== */}
      {selectedBook && (
        <div className="modal-backdrop" onClick={() => setSelectedBook(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-left">
                <div className="modal-header-icon">
                  <span className="material-symbols-outlined">menu_book</span>
                </div>
                <div>
                  <span className="modal-category-pill">
                    {selectedBook.nama_kategori || 'Koleksi Umum'}
                  </span>
                  <h2 className="modal-title">{selectedBook.judul}</h2>
                  <p className="modal-subtitle">Penulis: {selectedBook.penulis}</p>
                </div>
              </div>

              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedBook(null)}
                aria-label="Tutup modal"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                  close
                </span>
              </button>
            </div>

            {loadingDetail ? (
              <p style={{ textAlign: 'center', padding: '24px' }}>Memuat detail buku...</p>
            ) : (
              <>
                <div className="detail-grid">
                  {/* Kolom Kiri: Sampul & Ringkasan Stok */}
                  <div className="detail-left-col">
                    <div className="detail-cover-box">
                      {selectedBook.gambar_sampul ? (
                        <img src={selectedBook.gambar_sampul} alt={selectedBook.judul} />
                      ) : (
                        <div className="book-cover-placeholder">
                          <span className="material-symbols-outlined" style={{ fontSize: '40px' }}>
                            menu_book
                          </span>
                          <span>Tidak ada sampul</span>
                        </div>
                      )}
                    </div>

                    <div className="detail-stock-summary">
                      <div className="detail-stock-row">
                        <span>Stok Total:</span>
                        <strong>{selectedBook.stok_total ?? 0} Eksemplar</strong>
                      </div>
                      <div className="detail-stock-row">
                        <span>Tersedia:</span>
                        <strong>
                          {selectedBook.stok_tersedia ?? 0} dari {selectedBook.stok_total ?? 0}
                        </strong>
                      </div>
                      <div className="detail-stock-row">
                        <span>Batas Pinjam:</span>
                        <strong>7 Hari</strong>
                      </div>
                    </div>
                  </div>

                  {/* Kolom Kanan: Metadata & Deskripsi */}
                  <div className="detail-right-col">
                    <div className="detail-meta-grid">
                      <div className="detail-meta-box">
                        <div className="detail-meta-label">Nomor ISBN</div>
                        <div className="detail-meta-value">{selectedBook.isbn || '-'}</div>
                      </div>
                      <div className="detail-meta-box">
                        <div className="detail-meta-label">Penerbit</div>
                        <div className="detail-meta-value">{selectedBook.penerbit || '-'}</div>
                      </div>
                      <div className="detail-meta-box">
                        <div className="detail-meta-label">Tahun Terbit</div>
                        <div className="detail-meta-value">{selectedBook.tahun_terbit || '-'}</div>
                      </div>
                      <div className="detail-meta-box">
                        <div className="detail-meta-label">Kategori</div>
                        <div className="detail-meta-value">{selectedBook.nama_kategori || '-'}</div>
                      </div>
                    </div>

                    <div className="detail-desc-section">
                      <h4>Sinopsis &amp; Deskripsi Buku</h4>
                      <p>
                        {selectedBook.deskripsi ||
                          'Belum ada deskripsi rincian untuk koleksi buku ini.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Buku Terkait dalam Kategori yang Sama */}
                {relatedBooks.length > 0 && (
                  <div className="related-books-section">
                    <div className="related-books-title">
                      Buku Terkait dalam Kategori yang Sama
                    </div>
                    <div className="related-books-grid">
                      {relatedBooks.map((rel) => (
                        <button
                          key={rel.id_buku}
                          type="button"
                          className="related-book-item"
                          onClick={() => handleOpenDetail(rel)}
                        >
                          {rel.gambar_sampul ? (
                            <img
                              src={rel.gambar_sampul}
                              alt={rel.judul}
                              className="related-book-thumb"
                            />
                          ) : (
                            <div className="related-book-thumb" />
                          )}
                          <div className="related-book-info">
                            <h5>{rel.judul}</h5>
                            <p>{rel.penulis}</p>
                            <p style={{ fontWeight: 600, marginTop: '2px' }}>
                              {rel.stok_tersedia} Tersedia
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setSelectedBook(null)}
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={Number(selectedBook.stok_tersedia) <= 0}
                    onClick={() => setShowConfirmModal(true)}
                  >
                    {Number(selectedBook.stok_tersedia) <= 0 ? 'Stok Habis' : 'Pinjam Buku Ini'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          POP-UP 2: MODAL KONFIRMASI RESERVASI / PEMINJAMAN
          ==================================================================== */}
      {showConfirmModal && selectedBook && (
        <div className="modal-backdrop nested" onClick={() => setShowConfirmModal(false)}>
          <div className="modal-box confirm-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ marginBottom: '16px', paddingBottom: '14px' }}>
              <div className="modal-header-left">
                <div className="modal-header-icon">
                  <span className="material-symbols-outlined">assignment_turned_in</span>
                </div>
                <div>
                  <h3 className="modal-title" style={{ fontSize: '18px' }}>
                    Konfirmasi Reservasi
                  </h3>
                  <p className="modal-subtitle">Layanan Sirkulasi Mandiri Digilib</p>
                </div>
              </div>

              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowConfirmModal(false)}
                aria-label="Tutup konfirmasi"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                  close
                </span>
              </button>
            </div>

            <div className="confirm-summary-card">
              <div className="confirm-row">
                <span>Judul:</span>
                <strong>{selectedBook.judul}</strong>
              </div>
              <div className="confirm-row">
                <span>Penulis:</span>
                <strong>{selectedBook.penulis}</strong>
              </div>
              <div className="confirm-row">
                <span>ISBN:</span>
                <strong>{selectedBook.isbn || '-'}</strong>
              </div>
              <div className="confirm-row">
                <span>Durasi Pinjam:</span>
                <strong>7 Hari (s.d {previewDueDate})</strong>
              </div>
            </div>

            <p className="confirm-note">
              *Ambil eksemplar fisik di meja konter sirkulasi perpustakaan setelah pengajuan
              reservasi disetujui petugas.
            </p>

            <div className="confirm-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowConfirmModal(false)}
                disabled={submittingPinjam}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmPinjam}
                disabled={submittingPinjam}
              >
                {submittingPinjam ? 'Memproses...' : 'Konfirmasi Pinjam'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}