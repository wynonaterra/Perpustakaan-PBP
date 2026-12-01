const kembaliModel = require("./kembali.model");

const ALLOWED_KONDISI = ["baik", "rusak_ringan", "rusak_berat", "hilang"];
const ALLOWED_METODE = ["tunai_kasir", "qris"];

const getUserId = (req) => {
    return req.user?.id_pengguna ?? req.user?.id;
};

const isAdmin = (req) => {
    return String(req.user?.peran || "").toLowerCase() === "admin";
};

// GET PREVIEW RINCIAN TAGIHAN (UNTUK TAMPILAN FORM PENGEMBALIAN ADMIN)
const previewTagihan = async (req, res, next) => {
    try {
        const idDetail = Number(req.params.id_detail_peminjaman);
        const kondisiBuku = req.query.kondisi_buku || "baik";

        if (!Number.isInteger(idDetail)) {
            return res.status(400).json({
                message: "id_detail_peminjaman tidak valid.",
            });
        }

        if (!ALLOWED_KONDISI.includes(kondisiBuku)) {
            return res.status(400).json({
                message:
                    'kondisi_buku harus bernilai "baik", "rusak_ringan", "rusak_berat", atau "hilang".',
            });
        }

        const data = await kembaliModel.getPreviewTagihan(
            idDetail,
            kondisiBuku
        );

        if (!data) {
            return res.status(404).json({
                message: "Detail peminjaman tidak ditemukan.",
            });
        }

        res.status(200).json({
            message: "Rincian tagihan pengembalian berhasil dihitung.",
            data,
        });
    } catch (error) {
        next(error);
    }
};

// GET SEMUA PENGEMBALIAN (ADMIN: SEMUA, ANGGOTA: MILIK SENDIRI)
const getAll = async (req, res, next) => {
    try {
        const userId = getUserId(req);

        if (!userId) {
            return res.status(401).json({
                message: "Data pengguna pada token tidak ditemukan.",
            });
        }

        let data;
        if (isAdmin(req)) {
            data = await kembaliModel.getAllPengembalian();
        } else {
            data = await kembaliModel.getPengembalianByUser(userId);
        }

        res.status(200).json({
            message: "Data pengembalian berhasil diambil.",
            data,
        });
    } catch (error) {
        next(error);
    }
};

// GET PENGEMBALIAN BERDASARKAN ID (ADMIN: SEMUA, ANGGOTA: HANYA MILIK SENDIRI)
const getById = async (req, res, next) => {
    try {
        const idPengembalian = Number(req.params.id);

        if (!Number.isInteger(idPengembalian)) {
            return res.status(400).json({
                message: "ID pengembalian tidak valid.",
            });
        }

        const data = await kembaliModel.getPengembalianById(idPengembalian);

        if (!data) {
            return res.status(404).json({
                message: "Data pengembalian tidak ditemukan.",
            });
        }

        if (
            !isAdmin(req) &&
            Number(data.id_pengguna) !== Number(getUserId(req))
        ) {
            return res.status(403).json({
                message: "Anda tidak memiliki akses ke data pengembalian ini.",
            });
        }

        res.status(200).json({
            message: "Data pengembalian berhasil diambil.",
            data,
        });
    } catch (error) {
        next(error);
    }
};

// CREATE / KONFIRMASI PENGEMBALIAN BUKU (ADMIN)
const create = async (req, res, next) => {
    try {
        const {
            id_detail_peminjaman,
            kondisi_buku,
            catatan,
            metode_pembayaran,
        } = req.body;

        if (!id_detail_peminjaman || !kondisi_buku) {
            return res.status(400).json({
                message: "id_detail_peminjaman dan kondisi_buku wajib diisi.",
            });
        }

        const idDetail = Number(id_detail_peminjaman);
        if (!Number.isInteger(idDetail)) {
            return res.status(400).json({
                message: "id_detail_peminjaman harus berupa angka yang valid.",
            });
        }

        if (!ALLOWED_KONDISI.includes(kondisi_buku)) {
            return res.status(400).json({
                message:
                    'kondisi_buku harus bernilai "baik", "rusak_ringan", "rusak_berat", atau "hilang".',
            });
        }

        if (
            metode_pembayaran !== undefined &&
            metode_pembayaran !== null &&
            !ALLOWED_METODE.includes(metode_pembayaran)
        ) {
            return res.status(400).json({
                message:
                    'metode_pembayaran hanya boleh "tunai_kasir" atau "qris".',
            });
        }

        const data = await kembaliModel.createPengembalian({
            idDetailPeminjaman: idDetail,
            kondisiBuku: kondisi_buku,
            catatan,
            metodePembayaran: metode_pembayaran || null,
        });

        res.status(201).json({
            message: "Pengembalian buku berhasil dikonfirmasi.",
            data,
        });
    } catch (error) {
        if (
            error.message.includes("tidak ditemukan") ||
            error.message.includes("sudah dikembalikan") ||
            error.message.includes("hanya dapat diproses") ||
            error.message.includes("Metode pembayaran wajib")
        ) {
            return res.status(400).json({ message: error.message });
        }
        next(error);
    }
};

module.exports = {
    previewTagihan,
    getAll,
    getById,
    create,
};