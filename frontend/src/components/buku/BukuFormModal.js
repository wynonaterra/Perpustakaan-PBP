import React, { useState, useEffect } from 'react';
import { resolveCoverUrl } from '../../services/bukuService';

const EMPTY_FORM = {
  isbn: '',
  judul: '',
  penulis: '',
  penerbit: '',
  tahun_terbit: '',
  id_kategori: '',
  stok_total: 1,
  gambar_sampul: '',
  deskripsi: '',
};

export default function BukuFormModal({
  editingBook,
  categories,
  submitting,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [coverMode, setCoverMode] = useState('upload'); // 'upload' | 'url'
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (editingBook) {
      setFormData({
        isbn: editingBook.isbn || '',
        judul: editingBook.judul || '',
        penulis: editingBook.penulis || '',
        penerbit: editingBook.penerbit || '',
        tahun_terbit: editingBook.tahun_terbit || '',
        id_kategori: editingBook.id_kategori || '',
        stok_total: editingBook.stok_total ?? 1,
        gambar_sampul: editingBook.gambar_sampul || '',
        deskripsi: editingBook.deskripsi || '',
      });
      setCoverMode(editingBook.gambar_sampul?.startsWith('http') ? 'url' : 'upload');
      setSelectedFile(null);
      setPreviewUrl(resolveCoverUrl(editingBook.gambar_sampul || ''));
    } else {
      setFormData(EMPTY_FORM);
      setCoverMode('upload');
      setSelectedFile(null);
      setPreviewUrl('');
    }
  }, [editingBook]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUrlChange = (val) => {
    setFormData({ ...formData, gambar_sampul: val });
    setSelectedFile(null);
    setPreviewUrl(resolveCoverUrl(val));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (coverMode === 'upload' && selectedFile) {
      const fd = new FormData();
      fd.append('isbn', formData.isbn);
      fd.append('judul', formData.judul);
      fd.append('penulis', formData.penulis);
      if (formData.penerbit) fd.append('penerbit', formData.penerbit);
      if (formData.tahun_terbit) fd.append('tahun_terbit', String(formData.tahun_terbit));
      if (formData.id_kategori) fd.append('id_kategori', String(formData.id_kategori));
      fd.append('stok_total', String(formData.stok_total));
      if (formData.deskripsi) fd.append('deskripsi', formData.deskripsi);
      fd.append('gambar_sampul_file', selectedFile);
      onSubmit(fd);
      return;
    }

    onSubmit({
      ...formData,
      id_kategori: formData.id_kategori ? Number(formData.id_kategori) : null,
      tahun_terbit: formData.tahun_terbit ? Number(formData.tahun_terbit) : null,
      stok_total: Number(formData.stok_total),
    });
  };

  return (
    <div className="mb-modal-backdrop" onClick={onClose}>
      <div className="mb-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="mb-modal-header">
          <div>
            <h3 className="mb-modal-title">
              {editingBook ? 'Edit Data Buku' : 'Tambah Buku Baru'}
            </h3>
            <p className="mb-modal-subtitle">
              Lengkapi informasi bibliografi dan stok eksemplar fisik.
            </p>
          </div>
          <button type="button" className="mb-modal-close" onClick={onClose}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-form-grid">
            <div className="form-group">
              <label className="form-label">Judul Buku *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.judul}
                onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">ISBN *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.isbn}
                onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Penulis *</label>
              <input
                type="text"
                className="form-control"
                required
                value={formData.penulis}
                onChange={(e) => setFormData({ ...formData, penulis: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Penerbit</label>
              <input
                type="text"
                className="form-control"
                value={formData.penerbit}
                onChange={(e) => setFormData({ ...formData, penerbit: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Kategori</label>
              <select
                className="form-control"
                value={formData.id_kategori}
                onChange={(e) => setFormData({ ...formData, id_kategori: e.target.value })}
              >
                <option value="">-- Pilih Kategori --</option>
                {categories.map((k) => (
                  <option key={k.id_kategori} value={k.id_kategori}>
                    {k.nama_kategori}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Tahun Terbit</label>
              <input
                type="number"
                className="form-control"
                min="1000"
                max="9999"
                value={formData.tahun_terbit}
                onChange={(e) => setFormData({ ...formData, tahun_terbit: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Stok Total (Eksemplar) *
                {editingBook && <small> (Min: {editingBook.stok_total})</small>}
              </label>
              <input
                type="number"
                className="form-control"
                required
                min={editingBook ? editingBook.stok_total : 1}
                value={formData.stok_total}
                onChange={(e) => setFormData({ ...formData, stok_total: e.target.value })}
              />
            </div>
          </div>

          {/* Pilih Sampul: Upload dari Folder atau URL */}
          <div className="form-group">
            <div className="mb-cover-label-row">
              <label className="form-label" style={{ marginBottom: 0 }}>
                Gambar Sampul Buku
              </label>
              <div className="mb-cover-tabs">
                <button
                  type="button"
                  className={`mb-cover-tab ${coverMode === 'upload' ? 'active' : ''}`}
                  onClick={() => setCoverMode('upload')}
                >
                  Upload dari Folder
                </button>
                <button
                  type="button"
                  className={`mb-cover-tab ${coverMode === 'url' ? 'active' : ''}`}
                  onClick={() => {
                    setCoverMode('url');
                    setSelectedFile(null);
                    if (formData.gambar_sampul?.startsWith('/uploads/')) {
                      setFormData((prev) => ({ ...prev, gambar_sampul: '' }));
                      setPreviewUrl('');
                    }
                  }}
                >
                  Pakai Link URL
                </button>
              </div>
            </div>

            <div className="mb-cover-input-row">
              {coverMode === 'upload' ? (
                <label className="mb-file-drop">
                  <span className="material-symbols-outlined">upload_file</span>
                  <span>
                    {selectedFile ? selectedFile.name : 'Pilih file gambar dari folder (JPG, PNG, WEBP)...'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                </label>
              ) : (
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="https://contoh.com/gambar-sampul.jpg"
                    value={formData.gambar_sampul}
                    onChange={(e) => handleUrlChange(e.target.value)}
                  />
                  <small style={{ color: 'var(--color-walnut-muted)', fontSize: '11.5px' }}>
                    Gunakan link langsung ke file gambar (klik kanan gambar &rarr; Copy Image Address).
                  </small>
                </div>
              )}

              {previewUrl && (
                <div className="mb-cover-preview">
                  <img src={previewUrl} alt="Preview sampul" />
                </div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Deskripsi / Sinopsis</label>
            <textarea
              className="form-control"
              rows="3"
              value={formData.deskripsi}
              onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
            />
          </div>

          <div className="mb-modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Menyimpan...' : editingBook ? 'Simpan Perubahan' : 'Simpan Buku'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
