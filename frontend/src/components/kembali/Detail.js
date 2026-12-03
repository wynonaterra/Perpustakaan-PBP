import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getCurrentUser } from '../../services/auth';
import kembaliService from '../../services/kembaliService';
import '../../css/Kembali.css';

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

const Detail = () => {
    const { id } = useParams(); // id_pengembalian
    const navigate = useNavigate();
    const user = getCurrentUser();
    const isAdmin = String(user?.peran || user?.role || '').toLowerCase() === 'admin';
    const backPath = isAdmin ? '/admin/kembali' : '/kembali';

    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState({ type: '', text: '' });

    const fetchDetail = async () => {
        setLoading(true);
        try {
            const res = await kembaliService.getPengembalianById(id);
            setDetail(res.data);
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
            <div className="kembali-card">
                <div className="kembali-alert error" style={{ marginBottom: '16px' }}>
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
    const badgeVariant =
        detail.kondisi_buku === 'baik'
            ? 'success'
            : detail.kondisi_buku === 'rusak_ringan'
                ? 'sand'
                : 'danger';

    return (
        <div className="kembali-page">
            {/* BANNER HIJAU DETAIL PENGEMBALIAN */}
            <div className="kembali-banner">
                <div className="kembali-banner-main">
                    <div className="kembali-banner-kicker">
                        SIRKULASI • DETAIL PENGEMBALIAN KOLEKSI
                    </div>
                    <div className="kembali-banner-title-row">
                        <h1 className="kembali-banner-title">
                            TRX-KMB-{String(detail.id_pengembalian).padStart(4, '0')}
                        </h1>
                        <span
                            className={`kembali-banner-pill ${badgeVariant}`}
                            style={{ textTransform: 'uppercase' }}
                        >
              {LABEL_KONDISI[detail.kondisi_buku] || detail.kondisi_buku}
            </span>
                    </div>
                    <p className="kembali-banner-sub">
            <span>
              Ref. Peminjaman:{' '}
                <strong>TRX-PIN-{String(detail.id_peminjaman).padStart(4, '0')}</strong>
            </span>
                        <span>•</span>
                        <span>Dikembalikan pada {formatTanggal(detail.tanggal_pengembalian)}</span>
                    </p>
                </div>

                <div className="kembali-banner-actions">
                    <button
                        type="button"
                        className="btn-kembali-back"
                        onClick={() => navigate(backPath)}
                    >
                        ← Kembali ke Daftar
                    </button>
                </div>
            </div>

            {/* Kartu 1 & 2: Informasi Peminjam & Buku */}
            <div className="kembali-grid-2">
                <div className="kembali-card">
                    <div className="kembali-card-header">
                        <h3 className="kembali-card-title">
              <span className="kembali-card-icon">
                <span className="material-symbols-outlined">person</span>
              </span>
                            Informasi Anggota
                        </h3>
                        <span className="badge badge-success">Selesai</span>
                    </div>

                    <div className="kembali-member-info">
                        <div className="kembali-avatar">{initials}</div>
                        <div>
                            <h3 style={{ fontSize: '17px', marginBottom: '2px' }}>{detail.nama_anggota}</h3>
                            <div className="kembali-sub-text">
                                {detail.nomor_anggota || `ID-${detail.id_pengguna}`}
                            </div>
                            {detail.email && <div className="kembali-sub-text">✉ {detail.email}</div>}
                        </div>
                    </div>
                </div>

                <div className="kembali-card">
                    <div className="kembali-card-header">
                        <h3 className="kembali-card-title">
              <span className="kembali-card-icon">
                <span className="material-symbols-outlined">menu_book</span>
              </span>
                            Buku Dikembalikan
                        </h3>
                        <span className="kembali-eks-code">{detail.id_eksemplar}</span>
                    </div>

                    <div className="kembali-book-info">
                        <div className="kembali-book-thumb">
                            <span className="material-symbols-outlined">menu_book</span>
                        </div>
                        <div>
                            <h3 style={{ fontSize: '16px', marginBottom: '3px' }}>{detail.judul}</h3>
                            <div className="kembali-sub-text">
                                {detail.penulis} • Eksemplar #{detail.nomor_urut}
                            </div>
                            <div className="kembali-sub-text" style={{ marginTop: '4px' }}>
                                Kode Peminjaman: TRX-PIN-{String(detail.id_peminjaman).padStart(4, '0')}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 3 Kartu Waktu & Kondisi */}
            <div className="kembali-grid-3">
                <div className="kembali-card">
                    <div className="kembali-meta-label">📅 TANGGAL PINJAM & JATUH TEMPO</div>
                    <div className="kembali-meta-value">
                        Pinjam: {formatTanggal(detail.tanggal_peminjaman)}
                    </div>
                    <div className="kembali-sub-text">
                        Jatuh Tempo: {formatTanggal(detail.tanggal_jatuh_tempo)}
                    </div>
                </div>

                <div className="kembali-card">
                    <div className="kembali-meta-label">✅ TANGGAL DIKEMBALIKAN</div>
                    <div className="kembali-meta-value">
                        {formatTanggal(detail.tanggal_pengembalian)}
                    </div>
                    <div className="kembali-sub-text">
                        {new Date(detail.tanggal_pengembalian).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                        })}{' '}
                        WIB
                    </div>
                </div>

                <div className="kembali-card">
                    <div className="kembali-meta-label">📝 CATATAN PENGEMBALIAN</div>
                    <div className="kembali-meta-value">
                        {detail.catatan || 'Tidak ada catatan khusus'}
                    </div>
                    <div className="kembali-sub-text">
                        Kondisi: {LABEL_KONDISI[detail.kondisi_buku] || detail.kondisi_buku}
                    </div>
                </div>
            </div>

            {/* Kartu Rincian Denda & Status Pembayaran */}
            <div className="kembali-card">
                <div className="kembali-card-header">
                    <h3 className="kembali-card-title">
            <span className="kembali-card-icon">
              <span className="material-symbols-outlined">receipt_long</span>
            </span>
                        Rincian Denda & Pembayaran
                    </h3>
                    {totalDenda > 0 ? (
                        <span className="badge badge-success">Lunas</span>
                    ) : (
                        <span className="badge badge-info">Bebas Denda</span>
                    )}
                </div>

                <div className="kembali-bill-list">
                    <div className="kembali-bill-row">
                        <span>Denda Keterlambatan</span>
                        <strong>{formatRupiah(detail.denda_keterlambatan)}</strong>
                    </div>

                    <div className="kembali-bill-row">
                        <span>Denda Kondisi Fisik</span>
                        <strong>{formatRupiah(detail.denda_kondisi)}</strong>
                    </div>

                    {totalDenda > 0 && (
                        <>
                            <div className="kembali-bill-row">
                                <span>Keterangan Denda</span>
                                <span>{detail.alasan_denda || '-'}</span>
                            </div>
                            <div className="kembali-bill-row">
                                <span>Metode Pembayaran</span>
                                <strong>
                                    {detail.metode_pembayaran === 'tunai_kasir' ? 'Tunai Kasir' : 'QRIS'}
                                </strong>
                            </div>
                        </>
                    )}

                    <div className="kembali-bill-total">
                        <span>Total Denda Dibayarkan</span>
                        <span className={`kembali-total-amount ${totalDenda > 0 ? 'has-fine' : ''}`}>
              {formatRupiah(totalDenda)}
            </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Detail;