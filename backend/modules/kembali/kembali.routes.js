const express = require("express");
const router = express.Router();

const kembaliController = require("./kembali.controller");
const verifyToken = require("../../middleware/authMiddleware");
const authorizeRoles = require("../../middleware/roleMiddleware");

// HANYA ADMIN:
router.get(
    "/preview/:id_detail_peminjaman",
    verifyToken,
    authorizeRoles("admin"),
    kembaliController.previewTagihan
);

router.post(
    "/",
    verifyToken,
    authorizeRoles("admin"),
    kembaliController.create
);

// ADMIN & ANGGOTA (tanpa authorizeRoles):
router.get("/", verifyToken, kembaliController.getAll);
router.get("/:id", verifyToken, kembaliController.getById);

module.exports = router;