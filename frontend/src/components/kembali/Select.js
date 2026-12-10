import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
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

const Select = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const user = getCurrentUser();
    const isAdmin = String(user?.peran || user?.role || '').toLowerCase() === 'admin';

    const [riwayatKembali, setRiwayatKembali] = useState([]);
    const [pinjamanAktif, setPinjamanAktif] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState({
        type: location.state?.successMessage ? 'success' : '',
        text: location.state?.successMessage || '',
    });

    // State pencarian & filter kondisi buku
    const [searchQuery, setSearchQuery] = useState('');
    const [kondisiFilter, setKondisiFilter] = useState('all');

    const fetchListData = async () => {
        setLoading(true);
        try {
            const resKembali = await kembaliService.getAllPengembalian();
            const daftarKembali = resKembali.data || [];
            setRiwayatKembali(daftarKembali);

            if (isAdmin) {
                const resPinjam = await kembaliService.getAllPeminjaman();
                const sudahKembaliSet = new Set(
                    daftarKembali.map((item) => Number(item.id_detail_peminjaman))
                );

                const aktifList = [];
                (resPinjam.data || []).forEach((pinjam) => {
                    if (pinjam.status === 'dipinjam' && Array.isArray(pinjam.daftar_buku)) {
                        pinjam.daftar_buku.forEach((buku) => {
                            if (!sudahKembaliSet.has(Number(buku.id_detail_peminjaman))) {
                                aktifList.push({
                                    ...buku,
                                    id_peminjaman: pinjam.id_peminjaman,
                                    nama_anggota: pinjam.nama_anggota,
                                    nomor_anggota: pinjam.nomor_anggota,
                                    tanggal_jatuh_tempo: pinjam.tanggal_jatuh_tempo,
                                });
                            }
                        });
                    }
                });
                setPinjamanAktif(aktifList);
            }
        } catch (err) {
            setMessage({
                type: 'error',
                text: err.response?.data?.message || 'Gagal memuat data pengembalian.',
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchListData();
    }, [isAdmin]);

    // Hitung jumlah riwayat pengembalian berdasarkan kondisi buku
    const kondisiCounts = useMemo(() => {
        const counts = {
            all: riwayatKembali.length,
            baik: 0,
            rusak_ringan: 0,
            rusak_berat: 0,
            hilang: 0,
        };

        riwayatKembali.forEach((row) => {
            const k = String(row.kondisi_buku || 'baik').toLowerCase();
            if (Object.prototype.hasOwnProperty.call(counts, k)) {
                counts[k] += 1;
            }
        });

        return counts;
    }, [riwayatKembali]);

    // Filter Buku Aktif Dipinjam (berdasarkan kata kunci)
    const filteredPinjamanAktif = useMemo(() => {
        if (!searchQuery.trim()) return pinjamanAktif;
        const q = searchQuery.toLowerCase();

        return pinjamanAktif.filter((item) => {
            const kodeTrx = `trx-pin-${String(item.id_peminjaman).padStart(4, '0')}`;
            const nama = String(item.nama_anggota || '').toLowerCase();
            const nim = String(item.nomor_anggota || '').toLowerCase();
            const judul = String(item.judul || '').toLowerCase();
            const eks = String(item.id_eksemplar || '').toLowerCase();

            return (
                kodeTrx.includes(q) ||
                nama.includes(q) ||
                nim.includes(q) ||
                judul.includes(q) ||
                eks.includes(q)
            );
        });
    }, [pinjamanAktif, searchQuery]);

    // Filter Riwayat Pengembalian (berdasarkan kata kunci + kondisi buku)
    const filteredRiwayatKembali = useMemo(() => {
        return riwayatKembali.filter((row) => {
            const kondisi = String(row.kondisi_buku || 'baik').toLowerCase();
            if (kondisiFilter !== 'all' && kondisi !== kondisiFilter) {
                return false;
            }

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const idKmb = `#${row.id_pengembalian}`;
                const kodeKmb = `trx-kmb-${String(row.id_pengembalian).padStart(4, '0')}`;
                const nama = String(row.nama_anggota || '').toLowerCase();
                const nim = String(row.nomor_anggota || '').toLowerCase();
                const judul = String(row.judul || '').toLowerCase();
                const eks = String(row.id_eksemplar || '').toLowerCase();

                if (
                    !idKmb.includes(q) &&
                    !kodeKmb.includes(q) &&
                    !nama.includes(q) &&
                    !nim.includes(q) &&
                    !judul.includes(q) &&
                    !eks.includes(q)
                ) {
                    return false;
                }
            }

            return true;
        });
    }, [riwayatKembali, kondisiFilter, searchQuery]);

    return (
        <div className="kembali-page">
            {/* BANNER HIJAU + SEARCH & FILTER KONDISI */}
            <div className="kembali-banner">
                <div className="kembali-banner-main">
                    <div className="kembali-banner-kicker">
                        SIRKULASI PERPUSTAKAAN • PENGEMBALIAN KOLEKSI
                    </div>
                    <h1 className="kembali-banner-title">
                        {isAdmin ? 'Pengembalian Buku' : 'Riwayat Pengembalian Buku Saya'}
                    </h1>
                    <p className="kembali-banner-sub">
                        {isAdmin
                            ? 'Verifikasi kondisi fisik koleksi yang dikembalikan, hitung denda keterlambatan, dan selesaikan transaksi sirkulasi.'
                            : 'Pantau riwayat pengembalian buku dan status kondisi koleksi yang pernah Anda pinjam.'}
                    </p>
                </div>

                {/* SEARCH BAR DI ATAS + PILL FILTER KONDISI DI BAWAHNYA */}
                <div className="kembali-banner-controls">
                    <div className="kembali-search-box">
                        <span className="material-symbols-outlined">search</span>
                        <input
                            type="text"
                            className="kembali-search-input"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari kode transaksi, anggota, judul buku, atau eksemplar..."
                        />
                    </div>

                    <div className="kembali-pill-group">
                        {[
                            { value: 'all', label: `Semua (${kondisiCounts.all})` },
                            { value: 'baik', label: `Baik (${kondisiCounts.baik})` },
                            { value: 'rusak_ringan', label: `Rusak Ringan (${kondisiCounts.rusak_ringan})` },
                            { value: 'rusak_berat', label: `Rusak Berat (${kondisiCounts.rusak_berat})` },
                            { value: 'hilang', label: `Hilang (${kondisiCounts.hilang})` },
                        ].map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                className={`kembali-pill-btn ${
                                    kondisiFilter === opt.value ? 'active' : ''
                                }`}
                                onClick={() => setKondisiFilter(opt.value)}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {message.text && (
                <div className={`kembali-alert ${message.type === 'error' ? 'error' : 'success'}`}>
                    <span>{message.text}</span>
                    <button
                        type="button"
                        className="kembali-alert-close"
                        onClick={() => setMessage({ type: '', text: '' })}
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* Daftar Buku Aktif Dipinjam (Khusus Admin) */}
            {isAdmin && (
                <div className="kembali-card">
                    <div className="kembali-card-header">
                        <h3 className="kembali-card-title">
                            <span className="kembali-card-icon">
                                <span className="material-symbols-outlined">assignment_return</span>
                            </span>
                            Buku Aktif Dipinjam (Siap Dikembalikan)
                        </h3>
                    </div>

                    <div className="table-wrapper">
                        <table className="table-custom">
                            <thead>
                            <tr>
                                <th>Kode Transaksi</th>
                                <th>Peminjam</th>
                                <th>Judul Buku & Eksemplar</th>
                                <th>Jatuh Tempo</th>
                                <th>Aksi</th>
                            </tr>
                            </thead>
                            <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="5">Memuat data peminjaman aktif...</td>
                                </tr>
                            ) : filteredPinjamanAktif.length === 0 ? (
                                <tr>
                                    <td colSpan="5" style={{ color: 'var(--color-walnut-muted)' }}>
                                        {searchQuery.trim()
                                            ? 'Tidak ada buku aktif dipinjam yang sesuai dengan pencarian.'
                                            : 'Tidak ada buku berstatus dipinjam yang menunggu pengembalian.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredPinjamanAktif.map((item) => (
                                    <tr key={item.id_detail_peminjaman}>
                                        <td>
                                            <span className="kembali-trx-id">
                                                TRX-PIN-{String(item.id_peminjaman).padStart(4, '0')}
                                            </span>
                                        </td>
                                        <td>
                                            <div>{item.nama_anggota}</div>
                                            <div className="kembali-sub-text">{item.nomor_anggota}</div>
                                        </td>
                                        <td>
                                            <div>{item.judul}</div>
                                            <div className="kembali-sub-text">{item.id_eksemplar}</div>
                                        </td>
                                        <td>{formatTanggal(item.tanggal_jatuh_tempo)}</td>
                                        <td>
                                            <button
                                                type="button"
                                                className="btn btn-kembali-confirm"
                                                onClick={() =>
                                                    navigate(`/admin/kembali/create/${item.id_detail_peminjaman}`)
                                                }
                                            >
                                                ✓ Proses Pengembalian Buku
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Tabel Riwayat Pengembalian */}
            <div className="kembali-card">
                <div className="kembali-card-header">
                    <h3 className="kembali-card-title">
                        <span className="kembali-card-icon">
                            <span className="material-symbols-outlined">history</span>
                        </span>
                        {isAdmin ? 'Riwayat Pengembalian Buku' : 'Riwayat Pengembalian Saya'}
                    </h3>
                </div>

                <div className="table-wrapper">
                    <table className="table-custom">
                        <thead>
                        <tr>
                            <th>ID</th>
                            {isAdmin && <th>Anggota</th>}
                            <th>Buku & Eksemplar</th>
                            <th>Tgl Kembali</th>
                            <th>Kondisi</th>
                            <th>Total Denda</th>
                            <th>Aksi</th>
                        </tr>
                        </thead>
                        <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={isAdmin ? 7 : 6}>Memuat riwayat pengembalian...</td>
                            </tr>
                        ) : filteredRiwayatKembali.length === 0 ? (
                            <tr>
                                <td colSpan={isAdmin ? 7 : 6} style={{ color: 'var(--color-walnut-muted)' }}>
                                    {searchQuery.trim() || kondisiFilter !== 'all'
                                        ? 'Tidak ada riwayat pengembalian yang sesuai dengan filter saat ini.'
                                        : 'Belum ada riwayat pengembalian buku.'}
                                </td>
                            </tr>
                        ) : (
                            filteredRiwayatKembali.map((row) => (
                                <tr key={row.id_pengembalian}>
                                    <td>
                                        <span className="kembali-trx-id">#{row.id_pengembalian}</span>
                                    </td>
                                    {isAdmin && (
                                        <td>
                                            <div>{row.nama_anggota}</div>
                                            <div className="kembali-sub-text">{row.nomor_anggota}</div>
                                        </td>
                                    )}
                                    <td>
                                        <div>{row.judul}</div>
                                        <div className="kembali-sub-text">{row.id_eksemplar}</div>
                                    </td>
                                    <td>{formatTanggal(row.tanggal_pengembalian)}</td>
                                    <td>
                                        <span
                                            className={`badge ${
                                                row.kondisi_buku === 'baik'
                                                    ? 'badge-success'
                                                    : row.kondisi_buku === 'rusak_ringan'
                                                        ? 'badge-warning'
                                                        : 'badge-danger'
                                            }`}
                                        >
                                            {LABEL_KONDISI[row.kondisi_buku] || row.kondisi_buku}
                                        </span>
                                    </td>
                                    <td>
                                        <strong>{formatRupiah(row.jumlah_denda)}</strong>
                                    </td>
                                    <td>
                                        <button
                                            type="button"
                                            className="btn-kembali-detail"
                                            onClick={() =>
                                                navigate(
                                                    isAdmin
                                                        ? `/admin/kembali/detail/${row.id_pengembalian}`
                                                        : `/kembali/detail/${row.id_pengembalian}`
                                                )
                                            }
                                        >
                                            Detail
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Select;