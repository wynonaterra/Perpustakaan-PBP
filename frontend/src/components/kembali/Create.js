import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { getCurrentUser } from '../../services/auth';
import '../../css/Pinjam.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:5001/api';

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

const getAuthConfig = () => {
    const token = localStorage.getItem('token');
    return {
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    };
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
    const backPath = '/admin/pengembalian';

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
            const res = await axios.get(`${API_URL}/kembali/preview/${id}`, {
                ...getAuthConfig(),
                params: { kondisi_buku: kondisiBuku },
            });
            setPreview(res.data.data);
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
            navigate('/pengembalian');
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

            const res = await axios.post(`${API_URL}/kembali`, payload, getAuthConfig());
            navigate(backPath, {
                state: {
                    successMessage: res.data.message || 'Pengembalian buku berhasil dikonfirmasi.',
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
            <div className="card">
                <div className="alert alert-error">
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
        <form onSubmit={handleKonfirmasi}>
            {/* Breadcrumb */}
            <div className="detail-breadcrumb" onClick={() => navigate(backPath)}>
                <span>← Kembali ke Daftar Pengembalian</span>
                <span>•</span>
                <strong style={{ color: 'var(--text-primary)' }}>SIRKULASI</strong>
            </div>

            {/* Header Transaksi & Badge Keterlambatan */}
            <div className="detail-header-row">
                <h1 style={{ fontSize: '26px' }}>Pengembalian Buku</h1>
                <span
                    style={{
                        padding: '5px 14px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: 700,
                        background: 'var(--color-sand-soft)',
                        color: 'var(--color-walnut)',
                    }}
                >
          TRX-PIN-{String(preview.id_peminjaman).padStart(4, '0')}
        </span>
                {preview.hari_terlambat > 0 && (
                    <span
                        style={{
                            padding: '5px 14px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: 700,
                            background: 'var(--color-danger-soft)',
                            color: 'var(--color-danger)',
                        }}
                    >
            • Terlambat {preview.hari_terlambat} Hari
          </span>
                )}
            </div>

            {message.text && (
                <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
                    {message.text}
                </div>
            )}

            {/* Kartu 1: Informasi Peminjam & Buku */}
            <div className="detail-grid-2">
                <div className="card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div
                            className="avatar-circle"
                            style={{ width: '56px', height: '56px', fontSize: '18px' }}
                        >
                            {initials}
                        </div>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                                <h3 style={{ fontSize: '18px' }}>{preview.nama_anggota}</h3>
                                <span className="badge badge-success">Aktif</span>
                            </div>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                                {preview.nomor_anggota || `ID-${preview.id_pengguna}`}
                            </p>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '12.5px' }}>
                                {preview.email}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="card">
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div className="book-thumb-mini" style={{ width: '46px', height: '62px' }}>
                                <span className="material-symbols-outlined">menu_book</span>
                            </div>
                            <div>
                                <h3 style={{ fontSize: '16px', marginBottom: '3px' }}>{preview.judul}</h3>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '12.5px' }}>
                                    {preview.penulis}
                                </p>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px' }}>
                                    Pinjam: {formatTanggal(preview.tanggal_peminjaman)} • Jatuh Tempo:{' '}
                                    {formatTanggal(preview.tanggal_jatuh_tempo)} •{' '}
                                    <strong style={{ color: 'var(--color-danger)' }}>Kembali: Hari Ini</strong>
                                </p>
                            </div>
                        </div>
                        <span className="eks-code">{preview.id_eksemplar}</span>
                    </div>
                </div>
            </div>

            {/* Kartu 2: Kondisi Fisik Koleksi */}
            <div className="card" style={{ marginBottom: '20px' }}>
                <div className="info-card-label">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              fact_check
            </span>
            KONDISI FISIK KOLEKSI
          </span>
                    <span style={{ fontWeight: 400 }}>Pilih kondisi saat diterima</span>
                </div>

                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                        gap: '12px',
                        marginBottom: '14px',
                    }}
                >
                    {KONDISI_OPTIONS.map((opt) => {
                        const selected = kondisiBuku === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => setKondisiBuku(opt.value)}
                                style={{
                                    padding: '16px',
                                    borderRadius: '12px',
                                    border: selected
                                        ? '2px solid var(--color-olive-dark)'
                                        : '1px solid var(--border-light)',
                                    background: selected ? 'var(--color-olive-soft)' : 'var(--bg-surface)',
                                    textAlign: 'left',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease',
                                }}
                            >
                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        marginBottom: '8px',
                                    }}
                                >
                                    <strong style={{ fontSize: '14px', color: 'var(--color-walnut)' }}>
                                        {opt.label}
                                    </strong>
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
                                <div
                                    style={{
                                        fontSize: '12.5px',
                                        fontWeight: 700,
                                        color: opt.isFree ? 'var(--color-walnut-muted)' : 'var(--color-danger)',
                                    }}
                                >
                                    {opt.feeText}
                                </div>
                            </button>
                        );
                    })}
                </div>

                <input
                    type="text"
                    className="form-control"
                    style={{ background: 'var(--color-white-stone)' }}
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Catatan kondisi fisik buku (contoh: Ditemukan lipatan sudut cover dan coretan stabilo di bab 4...)"
                />
            </div>

            {/* Kartu 3: Rincian Tagihan & Metode Pembayaran */}
            <div className="card" style={{ marginBottom: '20px' }}>
                <div className="detail-grid-2" style={{ marginBottom: 0 }}>
                    {/* Kiri: Rincian Tagihan */}
                    <div>
                        <div className="info-card-label">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                  receipt_long
                </span>
                RINCIAN TAGIHAN
              </span>
                        </div>

                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: '8px 0',
                                fontSize: '13.5px',
                            }}
                        >
              <span>
                Denda Keterlambatan{' '}
                  <small style={{ color: 'var(--text-secondary)' }}>
                  ({preview.hari_terlambat || 0} hari × Rp 2.000)
                </small>
              </span>
                            <strong>{formatRupiah(preview.denda_keterlambatan)}</strong>
                        </div>

                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: '8px 0',
                                fontSize: '13.5px',
                            }}
                        >
              <span>
                Denda Kondisi Fisik{' '}
                  <small style={{ color: 'var(--text-secondary)' }}>
                  ({LABEL_KONDISI[kondisiBuku]})
                </small>
              </span>
                            <strong>{formatRupiah(preview.denda_kondisi)}</strong>
                        </div>

                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginTop: '12px',
                                paddingTop: '12px',
                                borderTop: '1px solid var(--border-light)',
                            }}
                        >
                            <strong style={{ fontSize: '15px' }}>Total Tagihan</strong>
                            <span
                                style={{
                                    fontSize: '24px',
                                    fontWeight: 700,
                                    color: adaTagihan ? 'var(--color-danger)' : 'var(--color-olive-dark)',
                                }}
                            >
                {formatRupiah(preview.total_tagihan)}
              </span>
                        </div>
                    </div>

                    {/* Kanan: Metode Pembayaran */}
                    <div>
                        <div className="info-card-label">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                  payments
                </span>
                METODE PEMBAYARAN
              </span>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <button
                                type="button"
                                disabled={!adaTagihan}
                                onClick={() => setMetodePembayaran('tunai_kasir')}
                                style={{
                                    padding: '18px 12px',
                                    borderRadius: '12px',
                                    border:
                                        adaTagihan && metodePembayaran === 'tunai_kasir'
                                            ? '2px solid var(--color-olive-dark)'
                                            : '1px solid var(--border-light)',
                                    background:
                                        adaTagihan && metodePembayaran === 'tunai_kasir'
                                            ? 'var(--bg-surface)'
                                            : 'var(--color-white-stone)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '6px',
                                    cursor: adaTagihan ? 'pointer' : 'not-allowed',
                                    opacity: adaTagihan ? 1 : 0.45,
                                    fontWeight: 600,
                                    color: 'var(--color-walnut)',
                                }}
                            >
                                <span className="material-symbols-outlined">point_of_sale</span>
                                <span>Tunai Kasir</span>
                            </button>

                            <button
                                type="button"
                                disabled={!adaTagihan}
                                onClick={() => setMetodePembayaran('qris')}
                                style={{
                                    padding: '18px 12px',
                                    borderRadius: '12px',
                                    border:
                                        adaTagihan && metodePembayaran === 'qris'
                                            ? '2px solid var(--color-olive-dark)'
                                            : '1px solid var(--border-light)',
                                    background:
                                        adaTagihan && metodePembayaran === 'qris'
                                            ? 'var(--bg-surface)'
                                            : 'var(--color-white-stone)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '6px',
                                    cursor: adaTagihan ? 'pointer' : 'not-allowed',
                                    opacity: adaTagihan ? 1 : 0.45,
                                    fontWeight: 600,
                                    color: 'var(--color-walnut)',
                                }}
                            >
                                <span className="material-symbols-outlined">qr_code_2</span>
                                <span>QRIS</span>
                            </button>
                        </div>

                        {!adaTagihan && (
                            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '10px' }}>
                                Tidak ada denda. Pengembalian dapat langsung dikonfirmasi.
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="detail-action-bar">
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
                    className="btn btn-primary"
                    style={{ background: 'var(--color-olive-dark)' }}
                    disabled={submitting}
                >
                    ✓ {submitting ? 'Memproses...' : 'Konfirmasi Pengembalian Buku'}
                </button>
            </div>
        </form>
    );
};

export default Create;