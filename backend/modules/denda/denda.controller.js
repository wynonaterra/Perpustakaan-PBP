const dendaModel = require("./denda.model");

const ALLOWED_METODE = ["tunai_kasir", "qris"];

// Helper menentukan id_pengguna filter jika bukan admin
const getFilterUserId = (req) => {
    const user = req.user || {};
    const role = String(user.peran || user.role || req.query.role || "").toLowerCase();

    if (role === "admin") {
        return null; // Admin melihat semua denda
    }

<<<<<<< HEAD
    const idUser = Number(user.id_pengguna || user.id || req.query.id_pengguna);
=======
    const idUser = Number(user.id_pengguna || req.query.id_pengguna);
>>>>>>> 917297be71323bedc81d9b81daf4c7ed44a21374
    return Number.isInteger(idUser) && idUser > 0 ? idUser : -1;
};

// GET SEMUA DENDA
const getAll = async (req, res, next) => {
    try {
        const { metode_pembayaran } = req.query;

        if (
            metode_pembayaran &&
            !ALLOWED_METODE.includes(metode_pembayaran)
        ) {
            return res.status(400).json({
                message:
                    'Filter metode_pembayaran hanya boleh "tunai_kasir" atau "qris".',
            });
        }

        const idPengguna = getFilterUserId(req);
        const data = await dendaModel.getAllDenda({
            metode_pembayaran,
            idPengguna,
        });

        res.status(200).json({
            message: "Data denda berhasil diambil.",
            data,
        });
    } catch (error) {
        next(error);
    }
};

<<<<<<< HEAD
// GET DENDA BERDASARKAN ID 
=======
// GET DENDA BERDASARKAN ID
>>>>>>> 917297be71323bedc81d9b81daf4c7ed44a21374
const getById = async (req, res, next) => {
    try {
        const idDenda = Number(req.params.id);

        if (!Number.isInteger(idDenda)) {
            return res.status(400).json({
                message: "ID denda tidak valid.",
            });
        }

        const idPengguna = getFilterUserId(req);
        const data = await dendaModel.getDendaById(idDenda, idPengguna);

        if (!data) {
            return res.status(404).json({
                message: "Data denda tidak ditemukan.",
            });
        }

        res.status(200).json({
            message: "Data denda berhasil diambil.",
            data,
        });
    } catch (error) {
        next(error);
    }
};

// UPDATE METODE PEMBAYARAN / ALASAN DENDA (ADMIN)
const update = async (req, res, next) => {
    try {
        const idDenda = Number(req.params.id);

        if (!Number.isInteger(idDenda)) {
            return res.status(400).json({
                message: "ID denda tidak valid.",
            });
        }

        const { metode_pembayaran, alasan } = req.body;

        if (
            metode_pembayaran &&
            !ALLOWED_METODE.includes(metode_pembayaran)
        ) {
            return res.status(400).json({
                message:
                    'metode_pembayaran hanya boleh "tunai_kasir" atau "qris".',
            });
        }

        const data = await dendaModel.updateDenda(idDenda, {
            metodePembayaran: metode_pembayaran,
            alasan,
        });

        if (!data) {
            return res.status(404).json({
                message: "Data denda tidak ditemukan.",
            });
        }

        res.status(200).json({
            message: "Data denda berhasil diperbarui.",
            data,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAll,
    getById,
    update,
};