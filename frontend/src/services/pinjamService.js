import api from './api';

// 1. GET semua peminjaman (Admin: semua data | Anggota: riwayat miliknya)
export const getAllPinjam = async () => {
  const response = await api.get('/pinjam');
  return response.data;
};

// 2. GET detail peminjaman berdasarkan ID
export const getPinjamById = async (idPeminjaman) => {
  const response = await api.get(`/pinjam/${idPeminjaman}`);
  return response.data;
};

// 3. POST buat peminjaman baru (Khusus Anggota)
// payload: { daftar_buku: [{ id_buku: 1, jumlah: 1 }], catatan: "..." }
export const createPinjam = async (payload) => {
  const response = await api.post('/pinjam', payload);
  return response.data;
};

// 4. PUT update status peminjaman (Admin: ubah status/batas_pengambilan | Anggota: batalkan)
// payload: { status, catatan, batas_pengambilan }
export const updatePinjam = async (idPeminjaman, payload) => {
  const response = await api.put(`/pinjam/${idPeminjaman}`, payload);
  return response.data;
};

const pinjamServices = {
  getAllPinjam,
  getPinjamById,
  createPinjam,
  updatePinjam,
};

export default pinjamServices;