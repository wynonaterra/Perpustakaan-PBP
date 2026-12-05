import React from 'react';
import { resolveCoverUrl } from '../../services/bukuService';

export default function BukuDetail({
  book,
  loading,
  onBack,
  onEdit,
  onOpenAddEksemplar,
  onEditEksemplar,
}) {
  const eksList = book.eksemplar || [];
  const eksTersedia = eksList.filter((e) => e.status === 'tersedia').length;
  const eksDipinjam = eksList.filter(
    (e) => e.status === 'dipinjam' || e.status === 'dipesan'
  ).length;
  const eksRusakHilang = eksList.filter(
    (e) => e.status === 'rusak' || e.status === 'hilang'
  ).length;

  const renderEksemplarStatus = (status) => {
    if (status === 'tersedia') return <span className="badge badge-success">Tersedia di Rak</span>;
    if (status === 'dipinjam') return <span className="badge badge-warning">Sedang Dipinjam</span>;
    if (status === 'dipesan') return <span className="badge badge-info">Dipesan</span>;
    return <span className="badge badge-danger">{status}</span>;
  };

  return (
    <>
      <div className="mb-breadcrumb">
        <button type="button" className="mb-link-btn" onClick={onBack}>
          Manajemen Buku
        </button>
        <span>&rsaquo;</span>
        <span>Detail Koleksi</span>
        <span>&rsaquo;</span>
        <strong>{book.judul}</strong>
      </div>

      <div>
        <div className="mb-detail-title-row">
          <h1>Detail Informasi &amp; Sirkulasi Koleksi</h1>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {(book.status || 'aktif') === 'nonaktif' && (
              <span className="badge badge-danger">Nonaktif (Tidak Tampil di Katalog)</span>
            )}
            <span className={`badge ${book.stok_tersedia > 0 ? 'badge-success' : 'badge-danger'}`}>
              Tersedia ({book.stok_tersedia} dari {book.stok_total} Eksemplar)
            </span>
          </div>
        </div>
        <p className="mb-subtitle">
          Metadata bibliografi lengkap, pelacakan ID eksemplar fisik, dan penambahan stok unit.
        </p>
      </div>

      <section className="card mb-detail-card">
        {loading ? (
          <p>Memuat detail buku...</p>
        ) : (
          <>
            <div className="mb-detail-top">
              <div className="mb-detail-cover">
                {book.gambar_sampul ? (
                  <img src={resolveCoverUrl(book.gambar_sampul)} alt={book.judul} />
                ) : (
                  <span className="material-symbols-outlined">menu_book</span>
                )}
              </div>

              <div className="mb-detail-info">
                <div className="mb-detail-info-head">
                  <div>
                    <span className="mb-eyebrow">BIBLIOGRAFI &amp; KATALOG UTAMA</span>
                    <h2>{book.judul}</h2>
                    <p className="mb-author-line">
                      Oleh: <strong>{book.penulis}</strong> &bull;{' '}
                      {book.penerbit || 'Penerbit Umum'} ({book.tahun_terbit || '-'})
                    </p>
                  </div>
                  <button type="button" className="btn btn-primary" onClick={onEdit}>
                    <span className="material-symbols-outlined" style={{ fontSize: '17px' }}>
                      edit
                    </span>
                    Edit Data Buku
                  </button>
                </div>

                <div className="mb-meta-strip">
                  <div>
                    <span className="mb-meta-label">Nomor ISBN</span>
                    <strong>{book.isbn || '-'}</strong>
                  </div>
                  <div>
                    <span className="mb-meta-label">Kategori / Bidang</span>
                    <strong>{book.nama_kategori || 'Umum'}</strong>
                  </div>
                  <div>
                    <span className="mb-meta-label">Total Eksemplar</span>
                    <strong>{book.stok_total} Unit</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-sinopsis">
              <h4>Sinopsis &amp; Ikhtisar Isi</h4>
              <p>{book.deskripsi || 'Belum ada sinopsis atau deskripsi untuk buku ini.'}</p>
            </div>
          </>
        )}
      </section>

      <section className="card">
        <div className="mb-eks-header">
          <div>
            <h3>Manajemen Eksemplar Fisik ({eksList.length} Eksemplar)</h3>
            <div className="mb-eks-summary">
              <span><i className="dot olive" /> {eksTersedia} Tersedia di Rak</span>
              <span><i className="dot sand" /> {eksDipinjam} Sedang Dipinjam/Dipesan</span>
              <span><i className="dot danger" /> {eksRusakHilang} Rusak / Hilang</span>
            </div>
          </div>

          <button type="button" className="btn btn-primary" onClick={onOpenAddEksemplar}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>add</span>
            Tambah Eksemplar
          </button>
        </div>

        <div className="table-wrapper">
          <table className="table-custom">
            <thead>
              <tr>
                <th>No. Eks</th>
                <th>ID Eksemplar</th>
                <th>Lokasi Rak</th>
                <th>Kondisi</th>
                <th>Status Sirkulasi</th>
                <th>Tgl Registrasi</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {eksList.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '24px' }}>
                    Belum ada eksemplar terdaftar.
                  </td>
                </tr>
              ) : (
                eksList.map((eks) => (
                  <tr key={eks.id_eksemplar}>
                    <td><strong>#{String(eks.nomor_urut).padStart(2, '0')}</strong></td>
                    <td><code>{eks.id_eksemplar}</code></td>
                    <td>
                      {eks.lokasi_lantai || eks.kode_rak ? (
                        <span>
                          {eks.lokasi_lantai || '-'} &bull; {eks.kode_rak || '-'}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--color-walnut-muted)' }}>Belum diatur</span>
                      )}
                    </td>
                    <td>
                      <span className="badge badge-warning">
                        {eks.kondisi_buku || 'Mulus / Prima (Baru)'}
                      </span>
                    </td>
                    <td>{renderEksemplarStatus(eks.status)}</td>
                    <td>
                      {eks.tanggal_masuk
                        ? new Date(eks.tanggal_masuk).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '-'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onEditEksemplar(eks)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          &larr; Kembali ke Manajemen Buku
        </button>
      </div>
    </>
  );
}