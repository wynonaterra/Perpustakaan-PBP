
const pinjamModel = require("./pinjam.model");

// AMBIL ID USER DARI TOKEN
const getUserId = (req) => {
    return req.user?.id_pengguna || req.user?.id;
};

// GET SEMUA PEMINJAMAN
const getAll = async (req, res, next) => {
    try {
        const userId = getUserId(req);

        if (!userId) {
            return res.status(401).json({
                message: "Data pengguna pada token tidak ditemukan.",
            });
        }

        let data;

        if (req.user.peran === "admin") {
            data = await pinjamModel.getAllPeminjaman();
        } else if (req.user.peran === "anggota") {
            data = await pinjamModel.getPeminjamanByUser(userId);
        } else {
            return res.status(403).json({
                message: "Role pengguna tidak valid.",
            });
        }

        return res.status(200).json({
            message: "Data peminjaman berhasil diambil.",
            data,
        });
    } catch (error) {
        next(error);
    }
};

// GET PEMINJAMAN BERDASARKAN ID
const getById = async (req, res, next) => {
    try {
        const idPeminjaman = Number(req.params.id);

        if (!Number.isInteger(idPeminjaman) || idPeminjaman <= 0) {
            return res.status(400).json({
                message: "ID peminjaman tidak valid.",
            });
        }

        const data = await pinjamModel.getPeminjamanById(idPeminjaman);

        if (!data) {
            return res.status(404).json({
                message: "Data peminjaman tidak ditemukan.",
            });
        }

        if (req.user.peran === "admin") {
            return res.status(200).json({
                message: "Data peminjaman berhasil diambil.",
                data,
            });
        }

        if (req.user.peran !== "anggota") {
            return res.status(403).json({
                message: "Role pengguna tidak valid.",
            });
        }

        if (Number(data.id_pengguna) !== Number(getUserId(req))) {
            return res.status(403).json({
                message: "Anda tidak memiliki akses ke peminjaman ini.",
            });
        }

        return res.status(200).json({
            message: "Data peminjaman berhasil diambil.",
            data,
        });
    } catch (error) {
        next(error);
    }
};

// CREATE PEMINJAMAN
// Anggota membuat peminjaman sendiri.
// Admin dapat membuat peminjaman melalui email anggota.
const create = async (req, res, next) => {
    try {
        const userId = getUserId(req);
        const peran = req.user?.peran;
        const { daftar_buku, catatan, email_anggota } = req.body;

        if (!["anggota", "admin"].includes(peran)) {
            return res.status(403).json({
                success: false,
                message: "Anda tidak memiliki akses untuk membuat peminjaman.",
            });
        }

        let targetUserId = userId;

        // ADMIN MEMBUAT PEMINJAMAN UNTUK ANGGOTA
        if (peran === "admin") {
            if (
                typeof email_anggota !== "string" ||
                !email_anggota.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Email anggota wajib diisi oleh admin.",
                });
            }

            const anggota = await pinjamModel.getAnggotaByEmail(
                email_anggota.trim()
            );

            if (!anggota) {
                return res.status(404).json({
                    success: false,
                    message: "Anggota dengan email tersebut tidak ditemukan.",
                });
            }

            targetUserId = anggota.id_pengguna;
        }

        if (!targetUserId) {
            return res.status(401).json({
                success: false,
                message: "Data pengguna pada token tidak ditemukan.",
            });
        }

        // VALIDASI DAFTAR BUKU
        if (!Array.isArray(daftar_buku) || daftar_buku.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Minimal satu buku harus dipilih untuk dipinjam.",
            });
        }

        // SATU TRANSAKSI HANYA UNTUK SATU EKSEMPLAR BUKU
        if (
            daftar_buku.length > 1 ||
            Number(daftar_buku[0]?.jumlah) !== 1
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Setiap transaksi hanya diperbolehkan meminjam 1 buku (1 eksemplar).",
            });
        }

        const hasil = await pinjamModel.createPeminjaman({
            idPengguna: targetUserId,
            daftarBuku: daftar_buku,
            catatan: catatan || null,
        });

        return res.status(201).json({
            success: true,
            message: "Pengajuan peminjaman berhasil dibuat.",
            data: hasil,
        });
    } catch (error) {
        console.error("Error createPeminjaman:", error);

        if (!error.code) {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server saat membuat peminjaman.",
        });
    }
};

// UPDATE STATUS PEMINJAMAN
const update = async (req, res, next) => {
    try {
        const idPeminjaman = Number(req.params.id);

        if (!Number.isInteger(idPeminjaman) || idPeminjaman <= 0) {
            return res.status(400).json({
                message: "ID peminjaman tidak valid.",
            });
        }

        const { status, catatan } = req.body;
        const peran = req.user?.peran;

        if (!status || typeof status !== "string") {
            return res.status(400).json({
                message: "Status peminjaman wajib diisi.",
            });
        }

        if (!["admin", "anggota"].includes(peran)) {
            return res.status(403).json({
                message: "Role pengguna tidak valid.",
            });
        }

        // CEK DATA PEMINJAMAN
        const peminjaman = await pinjamModel.getPeminjamanById(idPeminjaman);

        if (!peminjaman) {
            return res.status(404).json({
                message: "Data peminjaman tidak ditemukan.",
            });
        }

        // HAK AKSES ANGGOTA
        if (peran === "anggota") {
            // Anggota hanya boleh membatalkan peminjaman.
            if (status !== "dibatalkan") {
                return res.status(403).json({
                    message: "Anggota hanya dapat membatalkan peminjaman.",
                });
            }

            // Anggota hanya boleh membatalkan peminjaman miliknya.
            if (Number(peminjaman.id_pengguna) !== Number(getUserId(req))) {
                return res.status(403).json({
                    message: "Anda tidak memiliki akses ke peminjaman ini.",
                });
            }

            // Pembatalan hanya diperbolehkan sebelum buku dipinjam.
            if (
                !["menunggu", "disetujui", "siap_diambil"].includes(
                    peminjaman.status
                )
            ) {
                return res.status(400).json({
                    message: `Peminjaman dengan status "${peminjaman.status}" tidak dapat dibatalkan.`,
                });
            }
        }

        // VALIDASI STATUS UNTUK ADMIN
        if (peran === "admin") {
            const allowedStatuses = [
                "disetujui",
                "ditolak",
                "siap_diambil",
                "dipinjam",
                "selesai",
                "dibatalkan",
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Status yang dikirim tidak valid.",
                });
            }
        }

        // UPDATE STATUS
        // Validasi perpindahan status tetap dilakukan oleh model.
        const data = await pinjamModel.updatePeminjaman(idPeminjaman, {
            status,
            catatan,
        });

        return res.status(200).json({
            message: "Status peminjaman berhasil diperbarui.",
            data,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAll,
    getById,
    create,
    update,
};
