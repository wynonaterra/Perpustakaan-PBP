import React, { useEffect, useMemo, useState } from 'react';
import dendaService from '../../services/dendaService';
import '../../css/Denda.css';

const formatRupiah = (angka) =>
    `Rp ${Number(angka || 0).toLocaleString('id-ID')}`;

const formatTanggalJam = (tgl) => {
    if (!tgl) return { tanggal: '-', jam: '' };
    const dateObj = new Date(tgl);
    const tanggal = dateObj.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
    const jam = dateObj.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
    });
    return { tanggal, jam: `${jam} WIB` };
};

const getInitials = (nama = 'AG') =>
    nama
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
        .toUpperCase();

const formatMetodePembayaran = (metode) => {
    if (metode === 'tunai_kasir') return 'Tunai Kasir';
    if (metode === 'qris') return 'QRIS';
    return '-';
};

export default function Denda() {
    const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
    const isAdmin =
        String(storedUser.peran || storedUser.role || '').toLowerCase() === 'admin';

    // State utama
    const [dendaList, setDendaList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState({ type: '', text: '' });

    // State filter & pencarian
    const [activeTab, setActiveTab] = useState('semua'); // 'semua' | 'belum_bayar' | 'lunas'
    const [searchQuery, setSearchQuery] = useState('');
    const [metodeFilter, setMetodeFilter] = useState('all'); // 'all' | 'tunai_kasir' | 'qris'
    const [showFilterDropdown, setShowFilterDropdown] = useState(false);

    // State paginasi
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

    // State modal detail
    const [selectedDenda, setSelectedDenda] = useState(null);

    const fetchDenda = async () => {
        setLoading(true);
        try {
            const res = await dendaService.getAllDenda();
            const rows = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
            setDendaList(rows);
        } catch (err) {
            setMessage({
                type: 'error',
                text: err.response?.data?.message || 'Gagal memuat data denda perpustakaan.',
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDenda();
    }, []);

    // Statistik 3 kartu atas
    const stats = useMemo(() => {
        let totalTerkumpul = 0;
        let totalTertunda = 0;
        const anggotaTertunda = new Set();
        let kasusTerlambat = 0;
        let kasusFisik = 0;

        dendaList.forEach((item) => {
            const nominal = Number(item.jumlah_denda || 0);
            const isLunas =
                String(item.status_pembayaran || '').toLowerCase() === 'lunas';

            if (isLunas) {
                totalTerkumpul += nominal;
            } else {
                totalTertunda += nominal;
                if (item.id_pengguna) anggotaTertunda.add(item.id_pengguna);
            }

            if (Number(item.denda_keterlambatan || 0) > 0) kasusTerlambat += 1;
            if (Number(item.denda_kondisi || 0) > 0) kasusFisik += 1;
        });

        return {
            totalTerkumpul,
            totalTertunda,
            jumlahAnggotaTertunda: anggotaTertunda.size,
            totalKasus: dendaList.length,
            kasusTerlambat,
            kasusFisik,
        };
    }, [dendaList]);

    // Penyaringan data tabel
    const filteredData = useMemo(() => {
        return dendaList.filter((item) => {
            const status = String(item.status_pembayaran || 'lunas').toLowerCase();

            if (activeTab === 'lunas' && status !== 'lunas') return false;
            if (activeTab === 'belum_bayar' && status === 'lunas') return false;
            if (metodeFilter !== 'all' && (item.metode_pembayaran || '') !== metodeFilter) {
                return false;
            }

            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const kodeTrx = `trx-dnd-${String(item.id_denda).padStart(4, '0')}`;
                const nama = String(item.nama_anggota || '').toLowerCase();
                const nim = String(item.nomor_anggota || '').toLowerCase();
                const judul = String(item.judul || '').toLowerCase();
                const eks = String(item.id_eksemplar || '').toLowerCase();
                if (
                    !kodeTrx.includes(q) &&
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
    }, [dendaList, activeTab, metodeFilter, searchQuery]);

    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab, searchQuery, metodeFilter, pageSize]);

    const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
    const paginatedData = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return filteredData.slice(start, start + pageSize);
    }, [filteredData, currentPage, pageSize]);

    const renderJenisDenda = (item) => {
        const telat = Number(item.denda_keterlambatan || 0);
        const fisik = Number(item.denda_kondisi || 0);
        const kondisi = String(item.kondisi_buku || '').toLowerCase();

        if (telat > 0 && fisik === 0) {
            const hari = Math.max(1, Math.round(telat / 2000));
            return (
                <span className="denda-type-pill">
          <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>
            schedule
          </span>
          Terlambat {hari} Hari
        </span>
            );
        }

        const isHilang = kondisi === 'hilang';
        const labelFisik = isHilang
            ? 'Hilang Buku'
            : kondisi === 'rusak_berat'
                ? 'Rusak Berat'
                : kondisi === 'rusak_ringan'
                    ? 'Rusak Ringan'
                    : item.alasan || 'Denda Kondisi Fisik';

        return (
            <span className="denda-type-pill">
        <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>
          {isHilang ? 'book_2' : 'auto_fix_off'}
        </span>
                {telat > 0 ? `Telat + ${labelFisik}` : labelFisik}
      </span>
        );
    };

    const renderStatusBadge = (item) => {
        const isLunas =
            String(item.status_pembayaran || 'lunas').toLowerCase() === 'lunas';
        const metodeLabel = item.metode_pembayaran === 'qris' ? 'QRIS' : 'Tunai';

        if (isLunas) {
            return (
                <span className="badge badge-success">
          <span className="denda-status-dot" />
          Lunas ({metodeLabel})
        </span>
            );
        }

        return (
            <span className="badge badge-warning">
        <span className="denda-status-dot" />
        Menunggu Pembayaran
      </span>
        );
    };

    return (
        <div className="denda-container">
            {/* HEADER BANNER HIJAU */}
            <div className="denda-header">
                <div>
                    <div className="denda-header-kicker">
                        ADMINISTRASI SIRKULASI • REKAPITULASI DENDA
                    </div>
                    <h1>
                        {isAdmin ? 'Data Denda Perpustakaan' : 'Tagihan & Riwayat Denda Saya'}
                    </h1>
                    <p>
                        Rekapitulasi denda keterlambatan dan kondisi fisik koleksi buku perpustakaan.
                    </p>
                </div>
            </div>

            {/* ALERT NOTIFIKASI */}
            {message.text && (
                <div className={`denda-alert ${message.type}`}>
                    <span>{message.text}</span>
                    <button
                        type="button"
                        className="denda-alert-close"
                        onClick={() => setMessage({ type: '', text: '' })}
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* 3 KARTU STATISTIK */}
            <div className="denda-stats-grid">
                <div className="denda-stat-card">
                    <div className="denda-stat-top">
                        <div>
                            <div className="denda-stat-label">Total Denda Terkumpul</div>
                            <div className="denda-stat-value">
                                {formatRupiah(stats.totalTerkumpul)}
                            </div>
                        </div>
                        <div className="denda-stat-icon olive">
                            <span className="material-symbols-outlined">payments</span>
                        </div>
                    </div>
                    <div className="denda-stat-sub positive">Pembayaran berstatus lunas</div>
                </div>

                <div className="denda-stat-card">
                    <div className="denda-stat-top">
                        <div>
                            <div className="denda-stat-label">Belum Dibayar / Tertunda</div>
                            <div className="denda-stat-value">
                                {formatRupiah(stats.totalTertunda)}
                            </div>
                        </div>
                        <div className="denda-stat-icon sand">
                            <span className="material-symbols-outlined">pending_actions</span>
                        </div>
                    </div>
                    <div className="denda-stat-sub">
                        {stats.jumlahAnggotaTertunda} anggota aktif memiliki tunggakan
                    </div>
                </div>

                <div className="denda-stat-card">
                    <div className="denda-stat-top">
                        <div>
                            <div className="denda-stat-label">Total Kasus Denda</div>
                            <div className="denda-stat-value">
                                {stats.totalKasus}
                                <span className="denda-stat-unit">Transaksi</span>
                            </div>
                        </div>
                        <div className="denda-stat-icon ocean">
                            <span className="material-symbols-outlined">receipt_long</span>
                        </div>
                    </div>
                    <div className="denda-stat-sub">
                        {stats.kasusTerlambat} keterlambatan • {stats.kasusFisik} kondisi fisik
                    </div>
                </div>
            </div>

            {/* BAR FILTER & PENCARIAN */}
            <div className="card denda-filter-bar">
                <div className="denda-tabs">
                    {[
                        { key: 'semua', label: 'Semua Denda' },
                        { key: 'belum_bayar', label: 'Menunggu Pembayaran' },
                        { key: 'lunas', label: 'Lunas' },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            className={`denda-tab-btn ${activeTab === tab.key ? 'active' : ''}`}
                            onClick={() => setActiveTab(tab.key)}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="denda-filter-controls">
                    <div className="denda-search-box">
                        <span className="material-symbols-outlined">search</span>
                        <input
                            type="text"
                            className="form-control denda-search-input"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari ID transaksi, nama anggota, atau judul..."
                        />
                    </div>

                    <div className="denda-metode-wrapper">
                        <button
                            type="button"
                            className={`btn btn-outline denda-filter-icon-btn ${
                                metodeFilter !== 'all' ? 'filtered' : ''
                            }`}
                            title="Filter Metode Pembayaran"
                            onClick={() => setShowFilterDropdown((prev) => !prev)}
                        >
              <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>
                tune
              </span>
                        </button>

                        {showFilterDropdown && (
                            <div className="denda-dropdown-menu">
                                <div className="denda-dropdown-title">Metode Pembayaran</div>
                                {[
                                    { value: 'all', label: 'Semua Metode' },
                                    { value: 'tunai_kasir', label: 'Tunai Kasir' },
                                    { value: 'qris', label: 'QRIS' },
                                ].map((opt) => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        className={`denda-dropdown-item ${
                                            metodeFilter === opt.value ? 'active' : ''
                                        }`}
                                        onClick={() => {
                                            setMetodeFilter(opt.value);
                                            setShowFilterDropdown(false);
                                        }}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* TABEL DATA DENDA */}
            <div className="card denda-table-card">
                <div className="table-wrapper">
                    <table className="table-custom">
                        <thead>
                        <tr>
                            <th style={{ paddingLeft: '24px' }}>ID Transaksi</th>
                            <th>Anggota</th>
                            <th>Koleksi Buku</th>
                            <th>Jenis Denda</th>
                            <th style={{ textAlign: 'right' }}>Total</th>
                            <th style={{ textAlign: 'center' }}>Status</th>
                            <th style={{ textAlign: 'right', paddingRight: '24px' }}>Aksi</th>
                        </tr>
                        </thead>
                        <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="7" style={{ textAlign: 'center', padding: '32px' }}>
                                    Memuat data denda perpustakaan...
                                </td>
                            </tr>
                        ) : paginatedData.length === 0 ? (
                            <tr>
                                <td
                                    colSpan="7"
                                    style={{
                                        textAlign: 'center',
                                        padding: '36px',
                                        color: 'var(--color-walnut-muted)',
                                    }}
                                >
                                    Tidak ada data denda yang sesuai dengan filter saat ini.
                                </td>
                            </tr>
                        ) : (
                            paginatedData.map((item, idx) => {
                                const waktu = formatTanggalJam(
                                    item.tanggal_pembayaran || item.tanggal_pengembalian
                                );
                                return (
                                    <tr key={item.id_denda}>
                                        <td style={{ paddingLeft: '24px' }}>
                                            <div className="denda-trx-code">
                                                TRX-DND-{String(item.id_denda).padStart(4, '0')}
                                            </div>
                                            <div className="denda-sub-text">
                                                {waktu.tanggal} {waktu.jam && `• ${waktu.jam}`}
                                            </div>
                                        </td>

                                        <td>
                                            <div className="denda-member-cell">
                                                <div className={`denda-avatar tone-${idx % 4}`}>
                                                    {getInitials(item.nama_anggota)}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: 600 }}>
                                                        {item.nama_anggota || '-'}
                                                    </div>
                                                    <div className="denda-sub-text">
                                                        {item.nomor_anggota
                                                            ? `NIM: ${item.nomor_anggota}`
                                                            : `ID: ${item.id_pengguna}`}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="denda-book-title" title={item.judul}>
                                                {item.judul || '-'}
                                            </div>
                                            <div className="denda-sub-text">
                                                Koleksi: {item.id_eksemplar || '-'}
                                            </div>
                                        </td>

                                        <td>{renderJenisDenda(item)}</td>

                                        <td style={{ textAlign: 'right' }}>
                                            <strong>{formatRupiah(item.jumlah_denda)}</strong>
                                        </td>

                                        <td style={{ textAlign: 'center' }}>
                                            {renderStatusBadge(item)}
                                        </td>

                                        <td style={{ textAlign: 'right', paddingRight: '24px' }}>
                                            <button
                                                type="button"
                                                className="denda-detail-link"
                                                onClick={() => setSelectedDenda(item)}
                                            >
                                                Detail
                                                <span
                                                    className="material-symbols-outlined"
                                                    style={{ fontSize: '16px' }}
                                                >
                            chevron_right
                          </span>
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                        </tbody>
                    </table>
                </div>

                {/* PAGINASI */}
                <div className="denda-pagination">
                    <div className="denda-page-size">
                        <span>Menampilkan</span>
                        <select
                            className="form-control denda-page-select"
                            value={pageSize}
                            onChange={(e) => setPageSize(Number(e.target.value))}
                        >
                            <option value={5}>5</option>
                            <option value={10}>10</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                        </select>
                        <span>dari total {filteredData.length} data</span>
                    </div>

                    <div className="denda-page-controls">
            <span style={{ marginRight: '6px' }}>
              Halaman {currentPage} dari {totalPages}
            </span>
                        <button
                            type="button"
                            className="denda-page-btn"
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(1)}
                        >
                            «
                        </button>
                        <button
                            type="button"
                            className="denda-page-btn"
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        >
                            ‹
                        </button>

                        {Array.from({ length: totalPages }, (_, i) => i + 1)
                            .filter(
                                (p) =>
                                    p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1
                            )
                            .map((pageNum, idx, arr) => (
                                <React.Fragment key={pageNum}>
                                    {idx > 0 && pageNum - arr[idx - 1] > 1 && <span>...</span>}
                                    <button
                                        type="button"
                                        className={`denda-page-btn ${
                                            currentPage === pageNum ? 'active' : ''
                                        }`}
                                        onClick={() => setCurrentPage(pageNum)}
                                    >
                                        {pageNum}
                                    </button>
                                </React.Fragment>
                            ))}

                        <button
                            type="button"
                            className="denda-page-btn"
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        >
                            ›
                        </button>
                        <button
                            type="button"
                            className="denda-page-btn"
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage(totalPages)}
                        >
                            »
                        </button>
                    </div>
                </div>
            </div>

            {/* MODAL DETAIL DENDA */}
            {selectedDenda && (
                <div
                    className="denda-modal-backdrop"
                    onClick={() => setSelectedDenda(null)}
                >
                    <div
                        className="card denda-modal-card"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="denda-modal-header">
                            <div>
                                <h3>TRX-DND-{String(selectedDenda.id_denda).padStart(4, '0')}</h3>
                                <div className="denda-sub-text">
                                    Ref. Pengembalian #KMB-
                                    {String(selectedDenda.id_pengembalian).padStart(4, '0')}
                                </div>
                            </div>
                            {renderStatusBadge(selectedDenda)}
                        </div>

                        <div className="denda-modal-box">
                            <div>
                                <strong>Anggota:</strong> {selectedDenda.nama_anggota} (
                                {selectedDenda.nomor_anggota ||
                                    `ID-${selectedDenda.id_pengguna}`}
                                )
                            </div>
                            <div>
                                <strong>Buku:</strong> {selectedDenda.judul} (
                                {selectedDenda.id_eksemplar})
                            </div>
                            <div>
                                <strong>Keterangan:</strong> {selectedDenda.alasan || '-'}
                            </div>
                        </div>

                        <div className="denda-breakdown">
                            <div className="denda-breakdown-row">
                                <span>Denda Keterlambatan</span>
                                <strong>{formatRupiah(selectedDenda.denda_keterlambatan)}</strong>
                            </div>
                            <div className="denda-breakdown-row">
                                <span>Denda Kondisi Fisik</span>
                                <strong>{formatRupiah(selectedDenda.denda_kondisi)}</strong>
                            </div>
                            <div className="denda-breakdown-row">
                                <span>Metode Pembayaran</span>
                                <strong>
                                    {formatMetodePembayaran(selectedDenda.metode_pembayaran)}
                                </strong>
                            </div>
                            <div className="denda-breakdown-total">
                                <span>Total Denda</span>
                                <span>{formatRupiah(selectedDenda.jumlah_denda)}</span>
                            </div>
                        </div>

                        <div className="denda-modal-actions">
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={() => setSelectedDenda(null)}
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}