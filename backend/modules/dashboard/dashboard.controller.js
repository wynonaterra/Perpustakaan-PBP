const pool = require('../../config/database'); 

const getDashboardData = async (req, res) => {
  try {
    // 1. Statistik Utama (4 Kartu)
    const statsQuery = `
      SELECT
        COALESCE((SELECT SUM(stok_total) FROM public.buku), 0)::int AS total_buku,
        COALESCE((SELECT COUNT(*) FROM public.pengguna WHERE peran = 'anggota' AND status = 'aktif'), 0)::int AS total_anggota,
        COALESCE((SELECT COUNT(*) FROM public.peminjaman WHERE status IN ('dipinjam', 'siap_diambil')), 0)::int AS sedang_dipinjam,
        COALESCE((SELECT SUM(jumlah_denda) FROM public.denda WHERE status_pembayaran = 'belum_bayar'), 0)::numeric AS total_denda_belum_lunas
    `;
    const statsResult = await pool.query(statsQuery);
    const rawStats = statsResult.rows[0];

    const stats = {
      totalBuku: Number(rawStats.total_buku || 0),
      totalAnggota: Number(rawStats.total_anggota || 0),
      sedangDipinjam: Number(rawStats.sedang_dipinjam || 0),
      totalDendaBelumLunas: Number(rawStats.total_denda_belum_lunas || 0),
    };

    // 2. Sirkulasi Peminjaman Terbaru (5 transaksi terakhir + daftar judul buku dari detail_peminjaman)
    const recentLoansQuery = `
      SELECT
        p.id_peminjaman,
        u.nama AS nama_anggota,
        COALESCE(
          STRING_AGG(DISTINCT b.judul, ', '),
          'Koleksi Buku'
        ) AS judul_buku,
        p.tanggal_jatuh_tempo,
        p.status
      FROM public.peminjaman p
      JOIN public.pengguna u ON p.id_pengguna = u.id_pengguna
      LEFT JOIN public.detail_peminjaman dp ON p.id_peminjaman = dp.id_peminjaman
      LEFT JOIN public.eksemplar_buku eb ON dp.id_eksemplar = eb.id_eksemplar
      LEFT JOIN public.buku b ON eb.id_buku = b.id_buku
      GROUP BY p.id_peminjaman, u.nama, p.tanggal_jatuh_tempo, p.status, p.tanggal_peminjaman
      ORDER BY p.tanggal_peminjaman DESC, p.id_peminjaman DESC
      LIMIT 5
    `;
    const recentLoansResult = await pool.query(recentLoansQuery);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const recentLoans = recentLoansResult.rows.map((row) => {
      const due = row.tanggal_jatuh_tempo ? new Date(row.tanggal_jatuh_tempo) : null;
      if (due) due.setHours(0, 0, 0, 0);

      let displayStatus = row.status;
      if (row.status === 'dipinjam' && due && due < today) {
        displayStatus = 'Terlambat';
      } else if (row.status === 'selesai') {
        displayStatus = 'Dikembalikan';
      } else if (row.status === 'dipinjam') {
        displayStatus = 'Dipinjam';
      } else if (row.status === 'siap_diambil') {
        displayStatus = 'Siap Diambil';
      } else if (row.status === 'menunggu') {
        displayStatus = 'Menunggu';
      } else if (row.status === 'disetujui') {
        displayStatus = 'Disetujui';
      }

      return {
        id: `PJM-${String(row.id_peminjaman).padStart(3, '0')}`,
        raw_id: row.id_peminjaman,
        nama_anggota: row.nama_anggota,
        judul_buku: row.judul_buku,
        tgl_kembali: row.tanggal_jatuh_tempo
          ? new Date(row.tanggal_jatuh_tempo).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : '-',
        status: displayStatus,
      };
    });

    // 3. Jadwal Ruangan Hari Ini (atau jadwal terdekat aktif)
    const roomBookingsQuery = `
      SELECT
        pr.id_peminjaman_ruang AS id,
        r.nama_ruang,
        COALESCE(NULLIF(pr.nama_pengguna, ''), u.nama) AS peminjam,
        pr.tanggal_peminjaman,
        pr.jam_mulai,
        pr.jam_selesai,
        pr.status
      FROM public.peminjaman_ruang pr
      JOIN public.ruang r ON pr.id_ruang = r.id_ruang
      LEFT JOIN public.pengguna u ON pr.id_pengguna = u.id_pengguna
      WHERE pr.tanggal_peminjaman >= CURRENT_DATE
        AND pr.status IN ('menunggu', 'disetujui')
      ORDER BY pr.tanggal_peminjaman ASC, pr.jam_mulai ASC
      LIMIT 5
    `;
    const roomBookingsResult = await pool.query(roomBookingsQuery);

    const roomBookings = roomBookingsResult.rows.map((row) => {
      const jamMulai = String(row.jam_mulai || '').slice(0, 5);
      const jamSelesai = String(row.jam_selesai || '').slice(0, 5);
      const tgl = row.tanggal_peminjaman
        ? new Date(row.tanggal_peminjaman).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
          })
        : '';

      return {
        id: row.id,
        nama_ruang: row.nama_ruang,
        peminjam: row.peminjam,
        waktu: `${tgl} • ${jamMulai} - ${jamSelesai} WIB`,
        status: row.status === 'disetujui' ? 'Disetujui' : 'Menunggu',
      };
    });

    return res.json({
      success: true,
      stats,
      recentLoans,
      roomBookings,
    });
  } catch (error) {
    console.error('Error getDashboardData:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat data dashboard dari database.',
      error: error.message,
    });
  }
};

module.exports = { getDashboardData };