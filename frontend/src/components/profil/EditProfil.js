import React, { useState, useEffect, useRef } from 'react';
import '../../css/Profil.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';
const SERVER_URL = API_URL.replace(/\/api$/, '');

export default function EditProfil({ profile, onClose, onSuccess }) {
  const token = localStorage.getItem('token');
  const fileInputRef = useRef(null);
  const imgRef = useRef(null);

  // Otomatis terisi (prefill) dari data asli database user yang login
  const [form, setForm] = useState({
    nama: '',
    email: '',
    no_telepon: '',
    alamat: '',
    kata_sandi: '',
    konfirmasi_sandi: '',
  });

  const [ubahSandi, setUbahSandi] = useState(false);

  const [previewSrc, setPreviewSrc] = useState(null);
  const [hasNewFile, setHasNewFile] = useState(false);
  const [hapusFoto, setHapusFoto] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [naturalSize, setNaturalSize] = useState({ w: 200, h: 200 });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sinkronkan isi form langsung dengan data database saat modal dibuka
  useEffect(() => {
    if (profile) {
      setForm({
        nama: profile.nama || '',
        email: profile.email || '',
        no_telepon: profile.no_telepon || '',
        alamat: profile.alamat || '',
        kata_sandi: '',
        konfirmasi_sandi: '',
      });

      const fotoUrl = profile.foto_profil
        ? profile.foto_profil.startsWith('http')
          ? profile.foto_profil
          : `${SERVER_URL}${profile.foto_profil.startsWith('/') ? '' : '/'}${profile.foto_profil}`
        : null;
      setPreviewSrc(fotoUrl);
    }
  }, [profile]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('File harus berupa gambar (JPG, PNG, atau WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran gambar maksimal 5 MB.');
      return;
    }

    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewSrc(reader.result);
      setHasNewFile(true);
      setHapusFoto(false);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    reader.readAsDataURL(file);
  };

  const handleImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.target;
    setNaturalSize({ w: naturalWidth, h: naturalHeight });
  };

  const VIEWPORT_SIZE = 170;
  const baseScale = Math.max(
    VIEWPORT_SIZE / (naturalSize.w || 1),
    VIEWPORT_SIZE / (naturalSize.h || 1)
  );
  const displayWidth = naturalSize.w * baseScale * zoom;
  const displayHeight = naturalSize.h * baseScale * zoom;

  const handlePointerDown = (e) => {
    if (!previewSrc) return;
    setDragging(true);
    setDragStart({
      x: e.clientX - offset.x,
      y: e.clientY - offset.y,
    });
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const maxOffsetX = Math.max(0, (displayWidth - VIEWPORT_SIZE) / 2);
    const maxOffsetY = Math.max(0, (displayHeight - VIEWPORT_SIZE) / 2);

    const nextX = Math.min(maxOffsetX, Math.max(-maxOffsetX, e.clientX - dragStart.x));
    const nextY = Math.min(maxOffsetY, Math.max(-maxOffsetY, e.clientY - dragStart.y));
    setOffset({ x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const generateCroppedBlob = () => {
    return new Promise((resolve) => {
      const imgEl = imgRef.current;
      if (!imgEl) return resolve(null);

      const OUTPUT_SIZE = 400;
      const ratio = OUTPUT_SIZE / VIEWPORT_SIZE;
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;

      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

      const drawW = displayWidth * ratio;
      const drawH = displayHeight * ratio;
      const drawX = (OUTPUT_SIZE - drawW) / 2 + offset.x * ratio;
      const drawY = (OUTPUT_SIZE - drawH) / 2 + offset.y * ratio;

      ctx.drawImage(imgEl, drawX, drawY, drawW, drawH);
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9);
    });
  };

  const handleHapusFoto = () => {
    setPreviewSrc(null);
    setHasNewFile(false);
    setHapusFoto(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (ubahSandi) {
      if (form.kata_sandi.trim().length < 6) {
        setErrorMsg('Kata sandi baru minimal 6 karakter.');
        return;
      }
      if (form.kata_sandi.trim() !== form.konfirmasi_sandi.trim()) {
        setErrorMsg('Konfirmasi kata sandi baru tidak cocok.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      // Tetap kirim nilai yang sudah terisi dari DB jika tidak diubah user
      formData.append('nama', (form.nama || profile?.nama || '').trim());
      formData.append('no_telepon', (form.no_telepon ?? '').trim());
      formData.append('alamat', (form.alamat ?? '').trim());

      if (ubahSandi && form.kata_sandi.trim()) {
        formData.append('kata_sandi', form.kata_sandi.trim());
      }

      if (hasNewFile && previewSrc) {
        const croppedBlob = await generateCroppedBlob();
        if (croppedBlob) {
          formData.append('foto_profil', croppedBlob, `profil_${Date.now()}.jpg`);
        }
      } else if (hapusFoto) {
        formData.append('hapus_foto', 'true');
      }

      const res = await fetch(`${API_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.message || 'Gagal memperbarui profil.');
      }

      onSuccess(result.data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const initials = (form.nama || profile?.nama || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <div className="modal-overlay">
      <div className="modal-edit-card">
        <div className="modal-top-bar">
          <h3>Edit Profil</h3>
          <button type="button" className="btn-close-icon" onClick={onClose}>
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {errorMsg && (
          <div
            className="badge badge-danger"
            style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', marginBottom: '14px' }}
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off">
          {/* AREA PILIH & ADJUST FOTO PROFIL */}
          <div className="photo-editor-section">
            <div
              className="crop-circle-viewport"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              title={previewSrc ? 'Geser foto untuk mengatur posisi' : ''}
            >
              {previewSrc ? (
                <img
                  ref={imgRef}
                  src={previewSrc}
                  alt="Preview Profil"
                  crossOrigin="anonymous"
                  onLoad={handleImageLoad}
                  style={{
                    width: `${displayWidth}px`,
                    height: `${displayHeight}px`,
                    transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                  }}
                />
              ) : (
                <div className="crop-placeholder-initials">{initials}</div>
              )}
            </div>

            {previewSrc && (
              <>
                <div className="crop-controls">
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                    zoom_out
                  </span>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => {
                      setZoom(parseFloat(e.target.value));
                      setOffset({ x: 0, y: 0 });
                    }}
                  />
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                    zoom_in
                  </span>
                </div>
                <span style={{ fontSize: '11.5px', color: 'var(--color-walnut-muted)' }}>
                  Geser foto di dalam lingkaran &amp; atur slider untuk menyesuaikan posisi
                </span>
              </>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />

            <div className="photo-action-btns">
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '7px 14px', fontSize: '12.5px' }}
                onClick={() => fileInputRef.current?.click()}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                  upload_file
                </span>
                Pilih Foto dari Perangkat
              </button>

              {previewSrc && (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: '7px 12px', fontSize: '12.5px', color: 'var(--color-danger)' }}
                  onClick={handleHapusFoto}
                >
                  Hapus Foto
                </button>
              )}
            </div>
          </div>

          {/* DATA OTOMATIS TERISI DARI DATABASE */}
          <div className="form-group">
            <label className="form-label">Email Akun (Sesuai Database)</label>
            <input
              type="text"
              className="form-control"
              value={form.email}
              disabled
              style={{ opacity: 0.75, cursor: 'not-allowed' }}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Nama Lengkap</label>
            <input
              type="text"
              name="edit_nama_lengkap"
              autoComplete="off"
              className="form-control"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Nomor Telepon / WhatsApp</label>
            <input
              type="text"
              name="edit_no_telepon"
              autoComplete="off"
              className="form-control"
              placeholder="Belum diisi"
              value={form.no_telepon}
              onChange={(e) => setForm({ ...form, no_telepon: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Alamat Domisili</label>
            <input
              type="text"
              name="edit_alamat"
              autoComplete="off"
              className="form-control"
              placeholder="Belum diisi"
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
            />
          </div>

          {/* TOGGLE GANTI SANDI (TERSEMBUNYI JIKA TIDAK DIKLIK) */}
          <div style={{ marginTop: '6px' }}>
            {!ubahSandi ? (
              <button
                type="button"
                className="btn btn-outline"
                style={{ fontSize: '12.5px', padding: '7px 12px' }}
                onClick={() => setUbahSandi(true)}
              >
                <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>
                  lock_reset
                </span>
                Ganti Kata Sandi
              </button>
            ) : (
              <div
                style={{
                  backgroundColor: 'var(--color-white-stone)',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-md)',
                  padding: '14px',
                  marginTop: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span className="form-label" style={{ marginBottom: 0 }}>Ubah Kata Sandi</span>
                  <button
                    type="button"
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '12px',
                      color: 'var(--color-danger)',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                    onClick={() => {
                      setUbahSandi(false);
                      setForm({ ...form, kata_sandi: '', konfirmasi_sandi: '' });
                    }}
                  >
                    Batal Ganti Sandi
                  </button>
                </div>

                <div className="form-group">
                  <label className="form-label">Kata Sandi Baru</label>
                  <input
                    type="password"
                    name="edit_kata_sandi"
                    autoComplete="new-password"
                    className="form-control"
                    placeholder="Minimal 6 karakter"
                    value={form.kata_sandi}
                    onChange={(e) => setForm({ ...form, kata_sandi: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Konfirmasi Kata Sandi Baru</label>
                  <input
                    type="password"
                    name="edit_konfirmasi_sandi"
                    autoComplete="new-password"
                    className="form-control"
                    placeholder="Ketik ulang kata sandi baru"
                    value={form.konfirmasi_sandi}
                    onChange={(e) => setForm({ ...form, konfirmasi_sandi: e.target.value })}
                    required
                  />
                </div>
              </div>
            )}
          </div>

          <div className="modal-bottom-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}