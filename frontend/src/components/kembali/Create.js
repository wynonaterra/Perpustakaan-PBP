import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getCurrentUser } from '../../services/auth';
import kembaliService from '../../services/kembaliService';
import '../../css/Kembali.css';

const KONDISI_OPTIONS = [
    { value: 'baik', label: 'Baik / Normal', feeText: 'Rp 0', isFree: true },
    { value: 'rusak_ringan', label: 'Rusak Ringan', feeText: 'Denda Rp 15.000', isFree: false },
    { value: 'rusak_berat', label: 'Rusak Berat', feeText: 'Denda Rp 50.000', isFree: false },
    { value: 'hilang', label: 'Hilang', feeText: 'Ganti Rp 175.000', isFree: false },
];

const LABEL_KONDISI = {
    baik: 'Baik / Normal',
    rusak_ringan: 'Rusak Ringan',
    rusak_berat: 'Rusak Berat',
    hilang: 'Hilang',
};

const formatRupiah = (angka) => `Rp ${Number(angka || 0).toLocaleString('id-ID')}`;

const formatTanggal = (tgl) => {
    if (!tgl) return '-';
    return new Date(tgl).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

const Create = () => {
    const { id } = useParams(); // id_detail_peminjaman
    const navigate = useNavigate();
    const user = getCurrentUser();
    const isAdmin = String(user?.peran || user?.role || '').toLowerCase() === 'admin';
    const backPath = '/admin/kembali';

    const [preview, setPreview] = useState(null);
    const [kondisiBuku, setKondisiBuku] = useState('baik');
    const [catatan, setCatatan] = useState('');
    const [metodePembayaran, setMetodePembayaran] = useState('tunai_kasir');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const fetchPreview = async () => {
        setLoading(true);
        try {
            const res = await kembaliService.getPreviewTagihan(id, kondisiBuku);
            setPreview(res.data);
        } catch (err) {
            setMessage({
                type: 'error',
                text: err.response?.data?.message || 'Gagal memuat rincian tagihan pengembalian.',
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!isAdmin) {
            navigate('/kembali');
            return;
        }
        if (id) {
            setMessage({ type: '', text: '' });
            fetchPreview();
        }
    }, [id, kondisiBuku, isAdmin]);

    const handleKonfirmasi = async (e) => {
        e.preventDefault();
        if (!preview) return;

        const adaTagihan = Number(preview.total_tagihan || 0) > 0;
        if (adaTagihan && !metodePembayaran) {
            setMessage({
                type: 'error',
                text: 'Silakan pilih metode pembayaran (Tunai Kasir atau QRIS).',
            });
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                id_detail_peminjaman: Number(id),
                kondisi_buku: kondisiBuku,
                catatan: catatan.trim() || null,
                metode_pembayaran: adaTagihan ? metodePembayaran : null,
            };

            const res = await kembaliService.createPengembalian(payload);
            navigate(backPath, {
                state: {
                    successMessage: res.message || 'Pengembalian buku berhasil dikonfirmasi.',
                },
            });
        } catch (err) {
            setMessage({
                type: 'error',
                text: err.response?.data?.message || 'Gagal memproses pengembalian buku.',
            });
        } finally {
            setSubmitting(false);
        }
    };

    if (loading && !preview) return <p>Memuat rincian transaksi pengembalian...</p>;

    if (!preview) {
        return (
            <div className="kembali-card">
                <div className="kembali-alert error" style={{ marginBottom: '16px' }}>
                    {message.text || 'Detail transaksi peminjaman tidak ditemukan.'}
                </div>
                <button className="btn btn-primary" onClick={() => navigate(backPath)}>
                    ← Kembali ke Daftar Pengembalian
                </button>
            </div>
        );
    }

    const initials = (preview.nama_anggota || 'AG')
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
        .toUpperCase();

    const adaTagihan = Number(preview.total_tagihan || 0) > 0;

    return (
        <form onSubmit={handleKonfirmasi} className="kembali-page">
            {/* BANNER HIJAU PROSES PENGEMBALIAN */}
            <div className="kembali-banner">
                <div className="kembali-banner-main">
                    <div className="kembali-banner-kicker">
                        SIRKULASI • PROSES PENGEMBALIAN KOLEKSI
                    </div>
                    <div className="kembali-banner-title-row">
                        <h1 className="kembali-banner-title">Pengembalian Buku</h1>
                        <span className="kembali-banner-pill sand">
              TRX-PIN-{String(preview.id_peminjaman).padStart(4, '0')}
            </span>
                        {preview.hari_terlambat > 0 && (
                            <span className="kembali-banner-pill danger">
                • Terlambat {preview.hari_terlambat} Hari
              </span>
                        )}
                    </div>
                    <p className="kembali-banner-sub">
            <span>
              Jatuh Tempo: <strong>{formatTanggal(preview.tanggal_jatuh_tempo)}</strong>
            </span>
                        <span>•</span>
                        <span>Periksa kondisi fisik buku dan konfirmasi penyelesaian transaksi.</span>
                    </p>
                </div>

                <div className="kembali-banner-actions">
                    <button
                        type="button"
                        className="btn-kembali-back"
                        onClick={() => navigate(backPath)}
                        disabled={submitting}
                    >
                        ← Kembali ke Daftar
                    </button>
                </div>
            </div>

            {message.text && (
                <div className={`kembali-alert ${message.type === 'error' ? 'error' : 'success'}`}>
                    {message.text}
                </div>
            )}

            {/* Kartu 1: Informasi Peminjam & Buku */}
            <div className="kembali-grid-2">
                <div className="kembali-card">
                    <div className="kembali-card-header">
                        <h3 className="kembali-card-title">
              <span className="kembali-card-icon">
                <span className="material-symbols-outlined">person</span>
              </span>
                            Informasi Peminjam
                        </h3>
                        <span className="badge badge-success">Aktif</span>
                    </div>

                    <div className="kembali-member-info">
                        <div className="kembali-avatar">{initials}</div>
                        <div>
                            <h3 style={{ fontSize: '17px', marginBottom: '2px' }}>{preview.nama_anggota}</h3>
                            <div className="kembali-sub-text">
                                {preview.nomor_anggota || `ID-${preview.id_pengguna}`}
                            </div>
                            <div className="kembali-sub-text">{preview.email}</div>
                        </div>
                    </div>
                </div>

                <div className="kembali-card">
                    <div className="kembali-card-header">
                        <h3 className="kembali-card-title">
              <span className="kembali-card-icon">
                <span className="material-symbols-outlined">menu_book</span>
              </span>
                            Koleksi Dikembalikan
                        </h3>
                        <span className="kembali-eks-code">{preview.id_eksemplar}</span>
                    </div>

                    <div className="kembali-book-info">
                        <div className="kembali-book-thumb">
                            <span className="material-symbols-outlined">menu_book</span>
                        </div>
                        <div>
                            <h3 style={{ fontSize: '16px', marginBottom: '3px' }}>{preview.judul}</h3>
                            <div className="kembali-sub-text">{preview.penulis}</div>
                            <div className="kembali-sub-text" style={{ marginTop: '4px' }}>
                                Pinjam: {formatTanggal(preview.tanggal_peminjaman)} • Jatuh Tempo:{' '}
                                {formatTanggal(preview.tanggal_jatuh_tempo)} •{' '}
                                <strong style={{ color: 'var(--color-danger)' }}>Kembali: Hari Ini</strong>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Kartu 2: Kondisi Fisik Koleksi */}
            <div className="kembali-card">
                <div className="kembali-card-header">
                    <h3 className="kembali-card-title">
            <span className="kembali-card-icon">
              <span className="material-symbols-outlined">fact_check</span>
            </span>
                        Kondisi Fisik Koleksi
                    </h3>
                    <span className="kembali-card-hint">Pilih kondisi saat diterima</span>
                </div>

                <div className="kembali-kondisi-grid">
                    {KONDISI_OPTIONS.map((opt) => {
                        const selected = kondisiBuku === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                className={`kembali-kondisi-btn ${selected ? 'selected' : ''}`}
                                onClick={() => setKondisiBuku(opt.value)}
                            >
                                <div className="kembali-kondisi-top">
                                    <span>{opt.label}</span>
                                    <span
                                        className="material-symbols-outlined"
                                        style={{
                                            fontSize: '20px',
                                            color: selected ? 'var(--color-olive-dark)' : 'var(--color-walnut-muted)',
                                        }}
                                    >
                    {selected ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                                </div>
                                <div className={`kembali-kondisi-fee ${opt.isFree ? 'free' : ''}`}>
                                    {opt.feeText}
                                </div>
                            </button>
                        );
                    })}
                </div>

                <input
                    type="text"
                    className="form-control"
                    style={{ backgroundColor: 'var(--color-white-stone)' }}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Catatan kondisi fisik buku (contoh: Ditemukan lipatan sudut cover dan coretan stabilo di bab 4...)"
                />
            </div>

            {/* Kartu 3: Rincian Tagihan & Metode Pembayaran */}
            <div className="kembali-card">
                <div className="kembali-grid-2">
                    <div>
                        <div className="kembali-card-header">
                            <h3 className="kembali-card-title">
                <span className="kembali-card-icon">
                  <span className="material-symbols-outlined">receipt_long</span>
                </span>
                                Rincian Tagihan
                            </h3>
                        </div>

                        <div className="kembali-bill-list">
                            <div className="kembali-bill-row">
                <span>
                  Denda Keterlambatan{' '}
                    <small className="kembali-sub-text">
                    ({preview.hari_terlambat || 0} hari × Rp 2.000)
                  </small>
                </span>
                                <strong>{formatRupiah(preview.denda_keterlambatan)}</strong>
                            </div>

                            <div className="kembali-bill-row">
                <span>
                  Denda Kondisi Fisik{' '}
                    <small className="kembali-sub-text">({LABEL_KONDISI[kondisiBuku]})</small>
                </span>
                                <strong>{formatRupiah(preview.denda_kondisi)}</strong>
                            </div>

                            <div className="kembali-bill-total">
                                <span>Total Tagihan</span>
                                <span className={`kembali-total-amount ${adaTagihan ? 'has-fine' : ''}`}>
                  {formatRupiah(preview.total_tagihan)}
                </span>
                            </div>
                        </div>
                    </div>

                    <div>
                        <div className="kembali-card-header">
                            <h3 className="kembali-card-title">
                <span className="kembali-card-icon">
                  <span className="material-symbols-outlined">payments</span>
                </span>
                                Metode Pembayaran
                            </h3>
                        </div>

                        <div className="kembali-metode-grid">
                            <button
                                type="button"
                                disabled={!adaTagihan}
                                className={`kembali-metode-btn ${
                                    adaTagihan && metodePembayaran === 'tunai_kasir' ? 'selected' : ''
                                }`}
                                onClick={() => setMetodePembayaran('tunai_kasir')}
                            >
                                <span className="material-symbols-outlined">point_of_sale</span>
                                <span>Tunai Kasir</span>
                            </button>

                            <button
                                type="button"
                                disabled={!adaTagihan}
                                className={`kembali-metode-btn ${
                                    adaTagihan && metodePembayaran === 'qris' ? 'selected' : ''
                                }`}
                                onClick={() => setMetodePembayaran('qris')}
                            >
                                <span className="material-symbols-outlined">qr_code_2</span>
                                <span>QRIS</span>
                            </button>
                        </div>

                        {!adaTagihan && (
                            <p className="kembali-sub-text" style={{ marginTop: '10px' }}>
                                Tidak ada denda. Pengembalian dapat langsung dikonfirmasi.
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="kembali-action-bar">
                <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => navigate(backPath)}
                    disabled={submitting}
                >
                    ✕ Batal
                </button>

                <button
                    type="submit"
                    className="btn btn-kembali-confirm"
                    disabled={submitting}
                >
                    ✓ {submitting ? 'Memproses...' : 'Konfirmasi Pengembalian Buku'}
                </button>
            </div>
        </form>
    );
};

export default Create;