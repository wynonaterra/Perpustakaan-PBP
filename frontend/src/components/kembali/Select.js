import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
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
            const resKembali = await axios.get(`${API_URL}/kembali`, getAuthConfig());
            const daftarKembali = resKembali.data.data || [];
            setRiwayatKembali(daftarKembali);

            if (isAdmin) {
                const resPinjam = await axios.get(`${API_URL}/pinjam`, getAuthConfig());
                const sudahKembaliSet = new Set(
                    daftarKembali.map((item) => Number(item.id_detail_peminjaman))
                );

                const aktifList = [];
                (resPinjam.data.data || []).forEach((pinjam) => {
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
        <div>
            {message.text && (
                <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
                    {message.text}
                </div>
            )}

            {/* Daftar Buku Aktif Dipinjam (Khusus Admin -> navigasi ke Create.js) */}
            {isAdmin && (
                <div className="card" style={{ marginBottom: '20px' }}>
                    <div className="info-card-label">
                        <span>BUKU AKTIF DIPINJAM (SIAP DIKEMBALIKAN)</span>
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
                                    <td colSpan="5" style={{ color: 'var(--text-secondary)' }}>
                                        Tidak ada buku berstatus dipinjam yang menunggu pengembalian.
                                    </td>
                                </tr>
                            ) : (
                                pinjamanAktif.map((item) => (
                                    <tr key={item.id_detail_peminjaman}>
                                        <td>
                                            <strong>TRX-PIN-{String(item.id_peminjaman).padStart(4, '0')}</strong>
                                        </td>
                                        <td>
                                            <div>{item.nama_anggota}</div>
                                            <small style={{ color: 'var(--text-secondary)' }}>
                                                {item.nomor_anggota}
                                            </small>
                                        </td>
                                        <td>
                                            <div>{item.judul}</div>
                                            <small style={{ color: 'var(--text-secondary)' }}>
                                                {item.id_eksemplar}
                                            </small>
                                        </td>
                                        <td>{formatTanggal(item.tanggal_jatuh_tempo)}</td>
                                        <td>
                                            <button
                                                type="button"
                                                className="btn btn-primary"
                                                onClick={() =>
                                                    navigate(`/admin/pengembalian/create/${item.id_detail_peminjaman}`)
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

            {/* Tabel Riwayat Pengembalian (Admin & Anggota -> tombol Detail ke Detail.js) */}
            <div className="card">
                <div className="info-card-label">
                    <span>{isAdmin ? 'RIWAYAT PENGEMBALIAN BUKU' : 'RIWAYAT PENGEMBALIAN SAYA'}</span>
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
                                <td colSpan={isAdmin ? 7 : 6} style={{ color: 'var(--text-secondary)' }}>
                                    Belum ada riwayat pengembalian buku.
                                </td>
                            </tr>
                        ) : (
                            riwayatKembali.map((row) => (
                                <tr key={row.id_pengembalian}>
                                    <td>#{row.id_pengembalian}</td>
                                    {isAdmin && (
                                        <td>
                                            <div>{row.nama_anggota}</div>
                                            <small style={{ color: 'var(--text-secondary)' }}>
                                                {row.nomor_anggota}
                                            </small>
                                        </td>
                                    )}
                                    <td>
                                        <div>{row.judul}</div>
                                        <small style={{ color: 'var(--text-secondary)' }}>{row.id_eksemplar}</small>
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
                                            className="btn btn-outline"
                                            style={{ padding: '6px 12px', fontSize: '12px' }}
                                            onClick={() =>
                                                navigate(
                                                    isAdmin
                                                        ? `/admin/pengembalian/detail/${row.id_pengembalian}`
                                                        : `/pengembalian/detail/${row.id_pengembalian}`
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