const bukuModel = require('./buku.model');

const getAllBuku = async (req, res, next) => {
  try {
    const { search, id_kategori, status } = req.query;
    const data = await bukuModel.getAllBuku({ search, id_kategori, status });
    res.json({ data });
  } catch (err) {
    next(err);
  }
};

const getBukuById = async (req, res, next) => {
  try {
    const data = await bukuModel.getBukuById(req.params.id);
    if (!data) return res.status(404).json({ message: 'Buku tidak ditemukan.' });
    res.json({ data });
  } catch (err) {
    next(err);
  }
};

const createBuku = async (req, res, next) => {
  try {
    const { isbn, judul, penulis, stok_total } = req.body;
    if (!isbn || !judul || !penulis) {
      return res.status(400).json({ message: 'ISBN, judul, dan penulis wajib diisi untuk membuat eksemplar buku.' });
    }
    if (stok_total === undefined || Number(stok_total) < 1) {
      return res.status(400).json({ message: 'Stok total minimal 1 eksemplar.' });
    }

    const payload = { ...req.body };
    if (req.file) {
      payload.gambar_sampul = `/uploads/buku/${req.file.filename}`;
    }

    const data = await bukuModel.createBuku(payload);
    res.status(201).json({
      message: `Buku berhasil ditambahkan beserta ${data.eksemplar.length} eksemplar.`,
      data,
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'ISBN atau ID Eksemplar sudah terdaftar.' });
    }
    next(err);
  }
};

const updateBuku = async (req, res, next) => {
  try {
    const payload = { ...req.body };
    if (req.file) {
      payload.gambar_sampul = `/uploads/buku/${req.file.filename}`;
    }

    const data = await bukuModel.updateBuku(req.params.id, payload);
    if (!data) return res.status(404).json({ message: 'Buku tidak ditemukan.' });
    res.json({ message: 'Data buku dan eksemplar berhasil diperbarui.', data });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

const deleteBuku = async (req, res, next) => {
  try {
    const result = await bukuModel.deleteBuku(req.params.id);
    if (!result) return res.status(404).json({ message: 'Buku tidak ditemukan.' });

    if (result.action === 'deactivated') {
      return res.json({
        message: 'Buku pernah tercatat pada peminjaman, sehingga dinonaktifkan dan disembunyikan dari katalog agar riwayat peminjaman tetap aman.',
        deactivated: true,
        data: result.data,
      });
    }

    res.json({
      message: 'Buku beserta seluruh eksemplarnya berhasil dihapus.',
      deactivated: false,
    });
  } catch (err) {
    if (err.code === '23503') {
      return res.status(409).json({ message: 'Buku tidak dapat dihapus karena salah satu eksemplarnya masih tercatat pada peminjaman.' });
    }
    next(err);
  }
};

const updateStatusBuku = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (status !== 'aktif' && status !== 'nonaktif') {
      return res.status(400).json({ message: "Status buku harus 'aktif' atau 'nonaktif'." });
    }
    const data = await bukuModel.updateStatusBuku(req.params.id, status);
    if (!data) return res.status(404).json({ message: 'Buku tidak ditemukan.' });
    res.json({
      message: status === 'aktif'
        ? 'Buku berhasil diaktifkan kembali dan tampil di katalog.'
        : 'Buku berhasil dinonaktifkan dan disembunyikan dari katalog.',
      data,
    });
  } catch (err) {
    next(err);
  }
};

const getAllKategori = async (req, res, next) => {
  try {
    const data = await bukuModel.getAllKategori();
    res.json({ data });
  } catch (err) {
    next(err);
  }
};

const createKategori = async (req, res, next) => {
  try {
    const { nama_kategori, deskripsi } = req.body;
    if (!nama_kategori) return res.status(400).json({ message: 'Nama kategori wajib diisi.' });
    const data = await bukuModel.createKategori({ nama_kategori, deskripsi });
    res.status(201).json({ message: 'Kategori berhasil ditambahkan.', data });
  } catch (err) {
    next(err);
  }
};

const updateEksemplar = async (req, res, next) => {
  try {
    const data = await bukuModel.updateEksemplar(req.params.id_eksemplar, req.body);
    if (!data) return res.status(404).json({ message: 'Eksemplar tidak ditemukan.' });
    res.json({ message: 'Data eksemplar berhasil diperbarui.', data });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

module.exports = {
  getAllBuku,
  getBukuById,
  createBuku,
  updateBuku,
  deleteBuku,
  updateStatusBuku,
  updateEksemplar,
  getAllKategori,
  createKategori,
};