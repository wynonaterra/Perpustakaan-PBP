
const roomModel = require("./room.model");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// Folder penyimpanan foto
const uploadDir = path.join(
  __dirname,
  "../../uploads/rooms"
);

// Menyimpan foto Base64 ke folder backend/uploads/rooms
const saveRoomPhoto = async (photo) => {
  if (!photo) return null;

  // Jika bukan Base64, anggap sebagai path foto lama
  if (!photo.startsWith("data:image/")) {
    return photo;
  }

  const matches = photo.match(
    /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/
  );

  if (!matches) {
    const error = new Error(
      "Format foto harus JPG, JPEG, PNG, atau WEBP."
    );
    error.statusCode = 400;
    throw error;
  }

  const extension =
    matches[1] === "jpeg" ? "jpg" : matches[1];

  const imageBuffer = Buffer.from(
    matches[2],
    "base64"
  );

  // Maksimal ukuran foto 5 MB
  if (imageBuffer.length > 5 * 1024 * 1024) {
    const error = new Error(
      "Ukuran foto maksimal 5 MB."
    );
    error.statusCode = 400;
    throw error;
  }

  // Membuat folder jika belum tersedia
  await fs.promises.mkdir(uploadDir, {
    recursive: true,
  });

  // Nama file dibuat unik
  const fileName = `${crypto.randomUUID()}.${extension}`;

  const filePath = path.join(uploadDir, fileName);

  await fs.promises.writeFile(
    filePath,
    imageBuffer
  );

  // Path yang disimpan ke database
  return `uploads/rooms/${fileName}`;
};

// Menampilkan semua ruangan
const getAllRooms = async (req, res, next) => {
  try {
    const activeOnly = req.user.peran === "anggota";

    const rooms = await roomModel.getAllRooms(activeOnly);

    return res.status(200).json({
      message: "Data ruangan berhasil diambil.",
      data: rooms,
    });
  } catch (error) {
    next(error);
  }
};

// Menampilkan detail ruangan
const getRoomById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        message: "ID ruangan tidak valid.",
      });
    }

    const activeOnly = req.user.peran === "anggota";

    const room = await roomModel.getRoomById(
      id,
      activeOnly
    );

    if (!room) {
      return res.status(404).json({
        message: "Ruangan tidak ditemukan.",
      });
    }

    return res.status(200).json({
      message: "Detail ruangan berhasil diambil.",
      data: room,
    });
  } catch (error) {
    next(error);
  }
};

// Menambahkan ruangan
const createRoom = async (req, res, next) => {
  try {
    const foto = await saveRoomPhoto(req.body.foto);

    const room = await roomModel.createRoom({
      ...req.body,
      foto,
    });

    return res.status(201).json({
      message: "Ruangan berhasil ditambahkan.",
      data: room,
    });
  } catch (error) {
    next(error);
  }
};

// Mengubah ruangan
const updateRoom = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        message: "ID ruangan tidak valid.",
      });
    }

    const existingRoom = await roomModel.getRoomById(id);

    if (!existingRoom) {
      return res.status(404).json({
        message: "Ruangan tidak ditemukan.",
      });
    }

    // Jika foto baru dipilih, simpan foto baru.
    // Jika tidak, pertahankan foto lama.
    let foto = req.body.foto;

    if (foto && foto.startsWith("data:image/")) {
      foto = await saveRoomPhoto(foto);
    }

    const room = await roomModel.updateRoom(id, {
      ...req.body,
      foto,
    });

    return res.status(200).json({
      message: "Ruangan berhasil diperbarui.",
      data: room,
    });
  } catch (error) {
    next(error);
  }
};

// Menonaktifkan ruangan
const deactivateRoom = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        message: "ID ruangan tidak valid.",
      });
    }

    const existingRoom = await roomModel.getRoomById(id);

    if (!existingRoom) {
      return res.status(404).json({
        message: "Ruangan tidak ditemukan.",
      });
    }

    const room = await roomModel.deactivateRoom(id);

    return res.status(200).json({
      message: "Ruangan berhasil dinonaktifkan.",
      data: room,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deactivateRoom,
};
