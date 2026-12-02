import React, { useEffect, useState } from 'react';
import '../../css/Profil.css';
import '../../css/ManajemenAkun.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function FormAkun({
  mode, // 'create' | 'edit'
  initialUser,
  defaultRole, // 'anggota' | 'admin'
  currentAdminId,
  onClose,
  onSuccess,
}) {
  const token = localStorage.getItem('token');
  const isCreate = mode === 'create';
  const isSelf = !isCreate && Number(initialUser?.id_pengguna) === Number(currentAdminId);
  const roleTarget = defaultRole === 'admin' ? 'admin' : 'anggota';

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    nama: '',
    email: '',
    no_telepon: '',
    alamat: '',
    status: 'aktif',
    kata_sandi: '',
  });

  useEffect(() => {
    setFormError('');
    if (!isCreate && initialUser) {
      setForm({
        nama: initialUser.nama || '',
        email: initialUser.email || '',
        no_telepon: initialUser.no_telepon || '',
        alamat: initialUser.alamat || '',
        status: initialUser.status || 'aktif',
        kata_sandi: '',
      });
    } else {
      setForm({
        nama: '',
        email: '',
        no_telepon: '',
        alamat: '',
        status: 'aktif',
        kata_sandi: '',
      });
    }
  }, [isCreate, initialUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const url = isCreate
        ? `${API_URL}/auth/users`
        : `${API_URL}/auth/users/${initialUser.id_pengguna}`;
      const method = isCreate ? 'POST' : 'PUT';

      const payload = isCreate
        ? {
            nama: form.nama.trim(),
            email: form.email.trim(),
            no_telepon: form.no_telepon.trim(),
            alamat: form.alamat.trim(),
            peran: roleTarget,
            status: form.status,
            kata_sandi: form.kata_sandi.trim(),
          }
        : {
            status: form.status,
          };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Gagal menyimpan data akun.');

      onSuccess(json.message || 'Data akun berhasil diperbarui.');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-edit-card form-akun-card">
        <div className="modal-top-bar form-akun-header">
          <h3>
            {isCreate
              ? roleTarget === 'admin'
                ? 'Tambah Akun Admin Baru'
                : 'Tambah Akun Anggota Baru'
              : 'Atur Status Akun Pengguna'}
          </h3>
          <button type="button" className="btn-close-icon" onClick={onClose}>
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <p className="form-akun-subtitle">
          {isCreate
            ? roleTarget === 'admin'
              ? 'Daftarkan akun administrator baru untuk mengelola sistem perpustakaan.'
              : 'Daftarkan akun anggota sivitas baru agar dapat meminjam koleksi dan ruang.'
            : 'Biodata pribadi dikelola mandiri oleh pemilik akun. Admin hanya dapat mengubah status aktif atau nonaktif.'}
        </p>

        {formError && (
          <div className="badge badge-danger form-akun-alert">{formError}</div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off">
          {isCreate ? (
            <>
              <div className="form-group">
                <label className="form-label">Nama Lengkap *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Masukkan nama lengkap"
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Akun *</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="contoh@student.uksw.edu"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-akun-grid-2">
                <div className="form-group">
                  <label className="form-label">Nomor Telepon</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="08xxxxxxxxxx"
                    value={form.no_telepon}
                    onChange={(e) => setForm({ ...form, no_telepon: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status Awal</label>
                  <select
                    className="form-control"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Alamat Domisili</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Masukkan alamat domisili"
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Kata Sandi Awal *</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  className="form-control"
                  minLength={6}
                  placeholder="Minimal 6 karakter"
                  value={form.kata_sandi}
                  onChange={(e) => setForm({ ...form, kata_sandi: e.target.value })}
                  required
                />
              </div>
            </>
          ) : (
            <>
              <div className="form-akun-readonly-summary">
                <div className="form-akun-summary-row">
                  <span>Nama Lengkap</span>
                  <strong>{initialUser?.nama || '-'}</strong>
                </div>
                <div className="form-akun-summary-row">
                  <span>Nomor ID</span>
                  <strong>{initialUser?.nomor_anggota || `ID-${initialUser?.id_pengguna}`}</strong>
                </div>
                <div className="form-akun-summary-row">
                  <span>Email Terdaftar</span>
                  <strong>{initialUser?.email || '-'}</strong>
                </div>
                <div className="form-akun-summary-row">
                  <span>Nomor Telepon</span>
                  <strong>{initialUser?.no_telepon || '-'}</strong>
                </div>
                <div className="form-akun-summary-row">
                  <span>Alamat</span>
                  <strong>{initialUser?.alamat || '-'}</strong>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Status Akun *</label>
                <select
                  className="form-control"
                  value={form.status}
                  disabled={isSelf}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="aktif">Aktif (Dapat Login &amp; Bertransaksi)</option>
                  <option value="nonaktif">Nonaktif (Akses Dibekukan)</option>
                </select>
              </div>
            </>
          )}

          <div className="modal-bottom-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || isSelf}
            >
              {submitting ? 'Menyimpan...' : isCreate ? 'Buat Akun' : 'Simpan Status'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}