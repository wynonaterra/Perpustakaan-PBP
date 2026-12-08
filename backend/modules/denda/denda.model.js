const pool = require("../../config/database");

// GET SEMUA RIWAYAT PEMBAYARAN DENDA (ADMIN -> All, USER -> Own)
<<<<<<< HEAD
const getAllDenda = async ({ metode_pembayaran, idPengguna = null } = {}) => {
=======
const getAllDenda = async ({ metode_pembayaran } = {}) => {
>>>>>>> 917297be71323bedc81d9b81daf4c7ed44a21374
    const params = [];
    const conditions = [];

    if (metode_pembayaran) {
        params.push(metode_pembayaran);
        conditions.push(`d.metode_pembayaran = $${params.length}`);
    }

<<<<<<< HEAD
    if (idPengguna !== null && idPengguna !== undefined) {
=======
    if (idPengguna) {
>>>>>>> 917297be71323bedc81d9b81daf4c7ed44a21374
        params.push(idPengguna);
        conditions.push(`p.id_pengguna = $${params.length}`);
    }

    const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await pool.query(
        `
            SELECT
                d.id_denda,
                d.id_pengembalian,
                d.denda_keterlambatan,
                d.denda_kondisi,
                d.jumlah_denda,
                d.alasan,
                d.metode_pembayaran,
                d.status_pembayaran,
                d.tanggal_pembayaran,
                pg.tanggal_pengembalian,
                pg.kondisi_buku,
                pg.catatan AS catatan_pengembalian,
                p.id_peminjaman,
                p.tanggal_peminjaman,
                p.tanggal_jatuh_tempo,
                u.id_pengguna,
                u.nomor_anggota,
                u.nama AS nama_anggota,
                eb.id_eksemplar,
                eb.nomor_urut,
                b.id_buku,
                b.judul
            FROM denda d
                     JOIN pengembalian pg ON pg.id_pengembalian = d.id_pengembalian
                     JOIN detail_peminjaman dp ON dp.id_detail_peminjaman = pg.id_detail_peminjaman
                     JOIN peminjaman p ON p.id_peminjaman = dp.id_peminjaman
                     JOIN pengguna u ON u.id_pengguna = p.id_pengguna
                     JOIN eksemplar_buku eb ON eb.id_eksemplar = dp.id_eksemplar
                     JOIN buku b ON b.id_buku = eb.id_buku
                ${whereClause}
            ORDER BY d.id_denda DESC
        `,
        params
    );

    return result.rows;
};

// GET DETAIL DENDA BERDASARKAN ID
const getDendaById = async (idDenda, idPengguna = null) => {
    const params = [idDenda];
<<<<<<< HEAD
    let userCondition = "";

    if (idPengguna !== null && idPengguna !== undefined) {
=======
    const conditions = [];

    if (idPengguna) {
>>>>>>> 917297be71323bedc81d9b81daf4c7ed44a21374
        params.push(idPengguna);
        userCondition = `AND p.id_pengguna = $2`;
    }

    const result = await pool.query(
        `
<<<<<<< HEAD
        SELECT
            d.id_denda,
            d.id_pengembalian,
            d.denda_keterlambatan,
            d.denda_kondisi,
            d.jumlah_denda,
            d.alasan,
            d.metode_pembayaran,
            d.status_pembayaran,
            d.tanggal_pembayaran,
            pg.tanggal_pengembalian,
            pg.kondisi_buku,
            pg.catatan AS catatan_pengembalian,
            p.id_peminjaman,
            p.tanggal_peminjaman,
            p.tanggal_jatuh_tempo,
            u.id_pengguna,
            u.nomor_anggota,
            u.nama AS nama_anggota,
            u.email,
            eb.id_eksemplar,
            eb.nomor_urut,
            b.id_buku,
            b.judul,
            b.penulis
        FROM denda d
        JOIN pengembalian pg ON pg.id_pengembalian = d.id_pengembalian
        JOIN detail_peminjaman dp ON dp.id_detail_peminjaman = pg.id_detail_peminjaman
        JOIN peminjaman p ON p.id_peminjaman = dp.id_peminjaman
        JOIN pengguna u ON u.id_pengguna = p.id_pengguna
        JOIN eksemplar_buku eb ON eb.id_eksemplar = dp.id_eksemplar
        JOIN buku b ON b.id_buku = eb.id_buku
        WHERE d.id_denda = $1
        ${userCondition}
=======
            SELECT
                d.id_denda,
                d.id_pengembalian,
                d.denda_keterlambatan,
                d.denda_kondisi,
                d.jumlah_denda,
                d.alasan,
                d.metode_pembayaran,
                d.status_pembayaran,
                d.tanggal_pembayaran,
                pg.tanggal_pengembalian,
                pg.kondisi_buku,
                pg.catatan AS catatan_pengembalian,
                p.id_peminjaman,
                p.tanggal_peminjaman,
                p.tanggal_jatuh_tempo,
                u.id_pengguna,
                u.nomor_anggota,
                u.nama AS nama_anggota,
                u.email,
                eb.id_eksemplar,
                eb.nomor_urut,
                b.id_buku,
                b.judul,
                b.penulis
            FROM denda d
                     JOIN pengembalian pg ON pg.id_pengembalian = d.id_pengembalian
                     JOIN detail_peminjaman dp ON dp.id_detail_peminjaman = pg.id_detail_peminjaman
                     JOIN peminjaman p ON p.id_peminjaman = dp.id_peminjaman
                     JOIN pengguna u ON u.id_pengguna = p.id_pengguna
                     JOIN eksemplar_buku eb ON eb.id_eksemplar = dp.id_eksemplar
                     JOIN buku b ON b.id_buku = eb.id_buku
            WHERE d.id_denda = $1
>>>>>>> 917297be71323bedc81d9b81daf4c7ed44a21374
        `,
        params
    );

    return result.rows[0] || null;
};

// UPDATE METODE PEMBAYARAN / CATATAN ALASAN DENDA (ADMIN)
const updateDenda = async (idDenda, { metodePembayaran, alasan }) => {
    const currentRes = await pool.query(
        `SELECT * FROM denda WHERE id_denda = $1`,
        [idDenda]
    );

    if (currentRes.rows.length === 0) {
        return null;
    }

    const current = currentRes.rows[0];
    const nextMetode = metodePembayaran || current.metode_pembayaran;
    const nextAlasan = alasan !== undefined ? alasan : current.alasan;

    await pool.query(
        `
            UPDATE denda
            SET
                metode_pembayaran = $1,
                alasan = $2
            WHERE id_denda = $3
        `,
        [nextMetode, nextAlasan, idDenda]
    );

    return await getDendaById(idDenda);
};

module.exports = {
    getAllDenda,
    getDendaById,
    updateDenda,
};