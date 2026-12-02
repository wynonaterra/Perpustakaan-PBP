import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { getCurrentUser } from '../../services/auth';
import '../../css/Pinjam.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:5001/api';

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

const Detail = () => {
    const { id } = useParams(); // id_pengembalian
    const navigate = useNavigate();
    const user = getCurrentUser();
    const isAdmin = String(user?.peran || user?.role || '').toLowerCase() === 'admin';
    const backPath = isAdmin ? '/admin/pengembalian' : '/pengembalian';
    const backPath = isAdmin ? '/admin/kembali' : '/kembali';

    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState({ type: '', text: '' });

    const fetchDetail = async () => {
        setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/kembali/${id}`, getAuthConfig());
            setDetail(res.data.data);
        } catch (err) {
            setMessage({
                type: 'error',
                text: err.response?.data?.message || 'Gagal memuat detail pengembalian.',
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (id) {
            fetchDetail();
        }
    }, [id]);

    if (loading) return <p>Memuat detail pengembalian...</p>;

    if (!detail) {
        return (
            <div className="card">
                <div className="alert alert-error">
                    {message.text || 'Data pengembalian tidak ditemukan.'}
                </div>
                <button className="btn btn-primary" onClick={() => navigate(backPath)}>
                    ← Kembali ke Daftar
                </button>
            </div>
        );
    }

    const initials = (detail.nama_anggota || 'AG')
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
        .toUpperCase();

    const totalDenda = Number(detail.jumlah_denda || 0);

    return (
        <div>
            {/* Breadcrumb */}
            <div className="detail-breadcrumb" onClick={() => navigate(backPath)}>
                <span>← Daftar Pengembalian</span>
                <span>/</span>
                <strong style={{ color: 'var(--text-primary)' }}>Detail Pengembalian</strong>
            </div>

            {/* Header Transaksi & Status */}
            <div className="detail-header-row">
                <h1 style={{ fontSize: '26px' }}>
                    TRX-KMB-{String(detail.id_pengembalian).padStart(4, '0')}
                </h1>
                <span
                    className={`badge ${
                        detail.kondisi_buku === 'baik'
                            ? 'badge-success'
                            : detail.kondisi_buku === 'rusak_ringan'
                                ? 'badge-warning'
                                : 'badge-danger'
                    }`}
                    style={{ padding: '6px 14px', fontSize: '12px', textTransform: 'uppercase' }}
                >
          {LABEL_KONDISI[detail.kondisi_buku] || detail.kondisi_buku}
        </span>
            </div>

            {/* Kartu 1 & 2: Informasi Peminjam & Buku */}
            <div className="detail-grid-2">
                <div className="card">
                    <div className="info-card-label">
                        <span>INFORMASI ANGGOTA</span>
                        <span className="badge badge-success">Selesai</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div
                            className="avatar-circle"
                            style={{ width: '56px', height: '56px', fontSize: '18px' }}
                        >
                            {initials}
                        </div>
                        <div>
                            <h3 style={{ fontSize: '18px', marginBottom: '2px' }}>{detail.nama_anggota}</h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '6px' }}>
                                {detail.nomor_anggota || `ID-${detail.id_pengguna}`}
                            </p>
                            {detail.email && (
                                <p style={{ color: 'var(--text-secondary)', fontSize: '12.5px' }}>
                                    ✉ {detail.email}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="card">
                    <div className="info-card-label">
                        <span>BUKU DIKEMBALIKAN</span>
                        <span className="eks-code">{detail.id_eksemplar}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div className="book-thumb-mini" style={{ width: '46px', height: '62px' }}>
                            <span className="material-symbols-outlined">menu_book</span>
                        </div>
                        <div>
                            <h3 style={{ fontSize: '16px', marginBottom: '3px' }}>{detail.judul}</h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '12.5px' }}>
                                {detail.penulis} • Eksemplar #{detail.nomor_urut}
                            </p>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px' }}>
                                Kode Peminjaman: TRX-PIN-{String(detail.id_peminjaman).padStart(4, '0')}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* 3 Kartu Waktu & Kondisi */}
            <div className="detail-grid-3">
                <div className="card">
                    <div className="info-card-label">📅 TANGGAL PINJAM & JATUH TEMPO</div>
                    <div style={{ fontSize: '15px', fontWeight: 700 }}>
                        Pinjam: {formatTanggal(detail.tanggal_peminjaman)}
                    </div>
                    <div className="trx-sub">
                        Jatuh Tempo: {formatTanggal(detail.tanggal_jatuh_tempo)}
                    </div>
                </div>

                <div className="card">
                    <div className="info-card-label">✅ TANGGAL DIKEMBALIKAN</div>
                    <div style={{ fontSize: '17px', fontWeight: 700 }}>
                        {formatTanggal(detail.tanggal_pengembalian)}
                    </div>
                    <div className="trx-sub">
                        {new Date(detail.tanggal_pengembalian).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                        })}{' '}
                        WIB
                    </div>
                </div>

                <div className="card">
                    <div className="info-card-label">📝 CATATAN PENGEMBALIAN</div>
                    <div style={{ fontSize: '15px', fontWeight: 600 }}>
                        {detail.catatan || 'Tidak ada catatan khusus'}
                    </div>
                    <div className="trx-sub">
                        Kondisi: {LABEL_KONDISI[detail.kondisi_buku] || detail.kondisi_buku}
                    </div>
                </div>
            </div>

            {/* Kartu Rincian Denda & Status Pembayaran */}
            <div className="card" style={{ marginBottom: '20px' }}>
                <div className="info-card-label">
                    <span>RINCIAN DENDA & PEMBAYARAN</span>
                    {totalDenda > 0 ? (
                        <span className="badge badge-success">Lunas</span>
                    ) : (
                        <span className="badge badge-info">Bebas Denda</span>
                    )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Denda Keterlambatan</span>
                        <strong>{formatRupiah(detail.denda_keterlambatan)}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Denda Kondisi Fisik</span>
                        <strong>{formatRupiah(detail.denda_kondisi)}</strong>
                    </div>

                    {totalDenda > 0 && (
                        <>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Keterangan Denda</span>
                                <span>{detail.alasan_denda || '-'}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Metode Pembayaran</span>
                                <strong>
                                    {detail.metode_pembayaran === 'tunai_kasir' ? 'Tunai Kasir' : 'QRIS'}
                                </strong>
                            </div>
                        </>
                    )}

                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            paddingTop: '12px',
                            borderTop: '1px solid var(--border-light)',
                        }}
                    >
                        <strong>Total Denda Dibayarkan</strong>
                        <span
                            style={{
                                fontSize: '22px',
                                fontWeight: 700,
                                color: totalDenda > 0 ? 'var(--color-danger)' : 'var(--color-olive-dark)',
                            }}
                        >
              {formatRupiah(totalDenda)}
            </span>
                    </div>
                </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="detail-action-bar">
                <button
                    type="button"
                    className="btn"
                    style={{ background: 'var(--bg-main)', color: 'var(--text-primary)' }}
                    onClick={() => navigate(backPath)}
                >
                    ← Kembali ke Daftar
                </button>
            </div>
        </div>
    );
};

export default Detail;