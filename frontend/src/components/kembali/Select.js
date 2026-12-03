import React, { useEffect, useState } from 'react';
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

    return (
        <div className="kembali-page">
            {/* BANNER HIJAU HALAMAN PENGEMBALIAN */}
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
            </div>

            {message.text && (
                <div className={`kembali-alert ${message.type === 'error' ? 'error' : 'success'}`}>
                    {message.text}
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
                            ) : pinjamanAktif.length === 0 ? (
                                <tr>
                                    <td colSpan="5" style={{ color: 'var(--color-walnut-muted)' }}>
                                        Tidak ada buku berstatus dipinjam yang menunggu pengembalian.
                                    </td>
                                </tr>
                            ) : (
                                pinjamanAktif.map((item) => (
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
                        ) : riwayatKembali.length === 0 ? (
                            <tr>
                                <td colSpan={isAdmin ? 7 : 6} style={{ color: 'var(--color-walnut-muted)' }}>
                                    Belum ada riwayat pengembalian buku.
                                </td>
                            </tr>
                        ) : (
                            riwayatKembali.map((row) => (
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