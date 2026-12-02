const pool = require("../../config/database");

const TARIF_DENDA_HARIAN = 2000;

const TARIF_KONDISI_BUKU = {
    baik: 0,
    rusak_ringan: 15000,
    rusak_berat: 50000,
    hilang: 175000,
};

const LABEL_KONDISI_BUKU = {
    baik: "Baik / Normal",
    rusak_ringan: "Rusak Ringan",
    rusak_berat: "Rusak Berat",
    hilang: "Hilang",
};

// HELPER HITUNG KETERLAMBATAN
const hitungKeterlambatan = (tanggalJatuhTempo, tanggalReferensi = new Date()) => {
    if (!tanggalJatuhTempo) {
        return { hari_terlambat: 0, denda_keterlambatan: 0 };
    }

    const jatuhTempo = new Date(tanggalJatuhTempo);
    jatuhTempo.setHours(0, 0, 0, 0);

    const tglCek = new Date(tanggalReferensi);
    tglCek.setHours(0, 0, 0, 0);

    const selisihMs = tglCek - jatuhTempo;
    const hariTerlambat =
        selisihMs > 0 ? Math.floor(selisihMs / (1000 * 60 * 60 * 24)) : 0;

    return {
        hari_terlambat: hariTerlambat,
        denda_keterlambatan: hariTerlambat * TARIF_DENDA_HARIAN,
    };
};

// PREVIEW RINCIAN TAGIHAN SEBELUM KONFIRMASI PENGEMBALIAN (UNTUK UI ADMIN)
const getPreviewTagihan = async (idDetailPeminjaman, kondisiBuku = "baik") => {
    const detailRes = await pool.query(
        `
            SELECT
                dp.id_detail_peminjaman,
                dp.id_peminjaman,
                dp.id_eksemplar,
                p.tanggal_peminjaman,
                p.tanggal_jatuh_tempo,
                p.status AS status_peminjaman,
                u.id_pengguna,
                u.nomor_anggota,
                u.nama AS nama_anggota,
                u.email,
                eb.nomor_urut,
                b.id_buku,
                b.judul,
                b.penulis,
                b.penerbit
            FROM detail_peminjaman dp
                     JOIN peminjaman p ON p.id_peminjaman = dp.id_peminjaman
                     JOIN pengguna u ON u.id_pengguna = p.id_pengguna
                     JOIN eksemplar_buku eb ON eb.id_eksemplar = dp.id_eksemplar
                     JOIN buku b ON b.id_buku = eb.id_buku
            WHERE dp.id_detail_peminjaman = $1
        `,
        [idDetailPeminjaman]
    );

    if (detailRes.rows.length === 0) {
        return null;
    }

    const detail = detailRes.rows[0];
    const { hari_terlambat, denda_keterlambatan } = hitungKeterlambatan(
        detail.tanggal_jatuh_tempo,
        new Date()
    );

    const dendaKondisi = TARIF_KONDISI_BUKU[kondisiBuku] ?? 0;
    const totalTagihan = denda_keterlambatan + dendaKondisi;

    return {
        ...detail,
        kondisi_buku: kondisiBuku,
        label_kondisi: LABEL_KONDISI_BUKU[kondisiBuku] || kondisiBuku,
        tarif_per_hari: TARIF_DENDA_HARIAN,
        hari_terlambat,
        denda_keterlambatan,
        denda_kondisi: dendaKondisi,
        total_tagihan: totalTagihan,
        wajib_pilih_metode_pembayaran: totalTagihan > 0,
    };
};

// GET SEMUA PENGEMBALIAN (ADMIN)
const getAllPengembalian = async () => {
    const result = await pool.query(`
        SELECT
            pg.id_pengembalian,
            pg.id_detail_peminjaman,
            pg.tanggal_pengembalian,
            pg.kondisi_buku,
            pg.catatan,
            p.id_peminjaman,
            p.tanggal_peminjaman,
            p.tanggal_jatuh_tempo,
            u.id_pengguna,
            u.nomor_anggota,
            u.nama AS nama_anggota,
            eb.id_eksemplar,
            eb.nomor_urut,
            b.id_buku,
            b.judul,
            b.penulis,
            d.id_denda,
            d.denda_keterlambatan,
            d.denda_kondisi,
            d.jumlah_denda,
            d.alasan AS alasan_denda,
            d.metode_pembayaran,
            d.status_pembayaran,
            d.tanggal_pembayaran
        FROM pengembalian pg
                 JOIN detail_peminjaman dp ON dp.id_detail_peminjaman = pg.id_detail_peminjaman
                 JOIN peminjaman p ON p.id_peminjaman = dp.id_peminjaman
                 JOIN pengguna u ON u.id_pengguna = p.id_pengguna
                 JOIN eksemplar_buku eb ON eb.id_eksemplar = dp.id_eksemplar
                 JOIN buku b ON b.id_buku = eb.id_buku
                 LEFT JOIN denda d ON d.id_pengembalian = pg.id_pengembalian
        ORDER BY pg.id_pengembalian DESC
    `);

    return result.rows;
};

// GET RIWAYAT PENGEMBALIAN MILIK PENGGUNA TERTENTU (ANGGOTA)
const getPengembalianByUser = async (idPengguna) => {
    const result = await pool.query(
        `
            SELECT
                pg.id_pengembalian,
                pg.id_detail_peminjaman,
                pg.tanggal_pengembalian,
                pg.kondisi_buku,
                pg.catatan,
                p.id_peminjaman,
                p.tanggal_peminjaman,
                p.tanggal_jatuh_tempo,
                u.id_pengguna,
                u.nomor_anggota,
                u.nama AS nama_anggota,
                eb.id_eksemplar,
                eb.nomor_urut,
                b.id_buku,
                b.judul,
                b.penulis,
                d.id_denda,
                d.denda_keterlambatan,
                d.denda_kondisi,
                d.jumlah_denda,
                d.alasan AS alasan_denda,
                d.metode_pembayaran,
                d.status_pembayaran,
                d.tanggal_pembayaran
            FROM pengembalian pg
                     JOIN detail_peminjaman dp ON dp.id_detail_peminjaman = pg.id_detail_peminjaman
                     JOIN peminjaman p ON p.id_peminjaman = dp.id_peminjaman
                     JOIN pengguna u ON u.id_pengguna = p.id_pengguna
                     JOIN eksemplar_buku eb ON eb.id_eksemplar = dp.id_eksemplar
                     JOIN buku b ON b.id_buku = eb.id_buku
                     LEFT JOIN denda d ON d.id_pengembalian = pg.id_pengembalian
            WHERE p.id_pengguna = $1
            ORDER BY pg.id_pengembalian DESC
        `,
        [idPengguna]
    );

    return result.rows;
};

// GET PENGEMBALIAN BERDASARKAN ID (ADMIN & ANGGOTA PEMILIK TRANSAKSI)
const getPengembalianById = async (idPengembalian) => {
    const result = await pool.query(
        `
        SELECT
            pg.id_pengembalian,
            pg.id_detail_peminjaman,
            pg.tanggal_pengembalian,
            pg.kondisi_buku,
            pg.catatan,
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
            b.penulis,
            d.id_denda,
            d.denda_keterlambatan,
            d.denda_kondisi,
            d.jumlah_denda,
            d.alasan AS alasan_denda,
            d.metode_pembayaran,
            d.status_pembayaran,
            d.tanggal_pembayaran
        FROM pengembalian pg
        JOIN detail_peminjaman dp ON dp.id_detail_peminjaman = pg.id_detail_peminjaman
        JOIN peminjaman p ON p.id_peminjaman = dp.id_peminjaman
        JOIN pengguna u ON u.id_pengguna = p.id_pengguna
        JOIN eksemplar_buku eb ON eb.id_eksemplar = dp.id_eksemplar
        JOIN buku b ON b.id_buku = eb.id_buku
        LEFT JOIN denda d ON d.id_pengembalian = pg.id_pengembalian
        WHERE pg.id_pengembalian = $1
        `,
        [idPengembalian]
    );

    return result.rows[0] || null;
};

// KONFIRMASI PENGEMBALIAN BUKU (ADMIN)
const createPengembalian = async ({
                                      idDetailPeminjaman,
                                      kondisiBuku,
                                      catatan,
                                      metodePembayaran,
                                  }) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. Lock detail peminjaman, header peminjaman, dan eksemplar
        const detailRes = await client.query(
            `
            SELECT
                dp.id_detail_peminjaman,
                dp.id_peminjaman,
                dp.id_eksemplar,
                p.status AS status_peminjaman,
                p.tanggal_jatuh_tempo,
                eb.id_buku,
                eb.status AS status_eksemplar
            FROM detail_peminjaman dp
            JOIN peminjaman p ON p.id_peminjaman = dp.id_peminjaman
            JOIN eksemplar_buku eb ON eb.id_eksemplar = dp.id_eksemplar
            WHERE dp.id_detail_peminjaman = $1
            FOR UPDATE OF dp, p, eb
            `,
            [idDetailPeminjaman]
        );

        if (detailRes.rows.length === 0) {
            throw new Error("Detail peminjaman tidak ditemukan.");
        }

        const detail = detailRes.rows[0];

        if (detail.status_peminjaman !== "dipinjam") {
            throw new Error(
                `Pengembalian hanya dapat diproses untuk peminjaman berstatus "dipinjam" (status saat ini: "${detail.status_peminjaman}").`
            );
        }

        // 2. Pastikan belum pernah dikembalikan
        const existingReturn = await client.query(
            `SELECT id_pengembalian FROM pengembalian WHERE id_detail_peminjaman = $1`,
            [idDetailPeminjaman]
        );

        if (existingReturn.rows.length > 0) {
            throw new Error("Eksemplar buku pada detail peminjaman ini sudah dikembalikan.");
        }

        // 3. Hitung denda keterlambatan & denda kondisi fisik
        const waktuKembali = new Date();
        const { hari_terlambat, denda_keterlambatan } = hitungKeterlambatan(
            detail.tanggal_jatuh_tempo,
            waktuKembali
        );

        const dendaKondisi = TARIF_KONDISI_BUKU[kondisiBuku];
        const totalDenda = denda_keterlambatan + dendaKondisi;

        // Validasi metode pembayaran jika ada denda (> 0)
        if (totalDenda > 0) {
            if (
                !metodePembayaran ||
                !["tunai_kasir", "qris"].includes(metodePembayaran)
            ) {
                throw new Error(
                    'Metode pembayaran wajib dipilih ("tunai_kasir" atau "qris") karena terdapat tagihan denda.'
                );
            }
        }

        // 4. Simpan data pengembalian
        const insertReturn = await client.query(
            `
            INSERT INTO pengembalian (
                id_detail_peminjaman,
                tanggal_pengembalian,
                kondisi_buku,
                catatan
            )
            VALUES ($1, $2, $3, $4)
            RETURNING id_pengembalian
            `,
            [idDetailPeminjaman, waktuKembali, kondisiBuku, catatan || null]
        );

        const idPengembalian = insertReturn.rows[0].id_pengembalian;

        // 5. Update status eksemplar & stok_tersedia buku
        if (kondisiBuku === "baik" || kondisiBuku === "rusak_ringan") {
            await client.query(
                `UPDATE eksemplar_buku SET status = 'tersedia' WHERE id_eksemplar = $1`,
                [detail.id_eksemplar]
            );

            await client.query(
                `
                    UPDATE buku
                    SET stok_tersedia = LEAST(stok_total, stok_tersedia + 1)
                    WHERE id_buku = $1
                `,
                [detail.id_buku]
            );
        } else {
            const statusEksemplar =
                kondisiBuku === "rusak_berat" ? "rusak" : kondisiBuku;

            await client.query(
                `UPDATE eksemplar_buku SET status = $1 WHERE id_eksemplar = $2`,
                [statusEksemplar, detail.id_eksemplar]
            );
        }

        // 6. Catat denda langsung lunas jika totalDenda > 0
        if (totalDenda > 0) {
            const rincianAlasan = [];
            if (hari_terlambat > 0) {
                rincianAlasan.push(
                    `Denda Keterlambatan (${hari_terlambat} hari x Rp 2.000)`
                );
            }
            if (dendaKondisi > 0) {
                rincianAlasan.push(
                    `Denda Kondisi Fisik (${LABEL_KONDISI_BUKU[kondisiBuku]})`
                );
            }

            await client.query(
                `
                INSERT INTO denda (
                    id_pengembalian,
                    denda_keterlambatan,
                    denda_kondisi,
                    jumlah_denda,
                    alasan,
                    metode_pembayaran,
                    status_pembayaran,
                    tanggal_pembayaran
                )
                VALUES ($1, $2, $3, $4, $5, $6, 'lunas', $7)
                `,
                [
                    idPengembalian,
                    denda_keterlambatan,
                    dendaKondisi,
                    totalDenda,
                    rincianAlasan.join(" + "),
                    metodePembayaran,
                    waktuKembali,
                ]
            );
        }

        // 7. Jika semua eksemplar dalam peminjaman sudah kembali, ubah status peminjaman -> 'selesai'
        const sisaBelumKembali = await client.query(
            `
            SELECT COUNT(*)::int AS sisa
            FROM detail_peminjaman dp
            LEFT JOIN pengembalian pg ON pg.id_detail_peminjaman = dp.id_detail_peminjaman
            WHERE dp.id_peminjaman = $1
              AND pg.id_pengembalian IS NULL
            `,
            [detail.id_peminjaman]
        );

        if (sisaBelumKembali.rows[0].sisa === 0) {
            await client.query(
                `UPDATE peminjaman SET status = 'selesai' WHERE id_peminjaman = $1`,
                [detail.id_peminjaman]
            );
        }

        await client.query("COMMIT");

        return await getPengembalianById(idPengembalian);
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

module.exports = {
    TARIF_DENDA_HARIAN,
    TARIF_KONDISI_BUKU,
    getPreviewTagihan,
    getAllPengembalian,
    getPengembalianByUser,
    getPengembalianById,
    createPengembalian,
};