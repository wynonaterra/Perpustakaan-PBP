import api from './api';

const BACKEND_ORIGIN = 'http://127.0.0.1:5001';

export const resolveCoverUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('/uploads/')) return `${BACKEND_ORIGIN}${url}`;
  return url;
};

const bukuService = {
  // ============================
  // ADMIN: MANAJEMEN BUKU
  // ============================
  getAllBuku: (params = {}) => api.get('/admin/buku', { params }),

  getBukuById: (id) => api.get(`/admin/buku/${id}`),

      createBuku: (data) => {
    if (data instanceof FormData) {
      return api.post('/admin/buku', data, {
        headers: { 'Content-Type': undefined },
      });
    }
    return api.post('/admin/buku', data);
  },

  updateBuku: (id, data) => {
    if (data instanceof FormData) {
      return api.put(`/admin/buku/${id}`, data, {
        headers: { 'Content-Type': undefined },
      });
    }
    return api.put(`/admin/buku/${id}`, data);
  },

  deleteBuku: (id) => api.delete(`/admin/buku/${id}`),

  updateStatusBuku: (id, status) => api.patch(`/admin/buku/${id}/status`, { status }),

  updateEksemplar: (idEksemplar, data) =>
    api.put(`/admin/buku/eksemplar/${encodeURIComponent(idEksemplar)}`, data),

  getAllKategori: () => api.get('/admin/buku/kategori'),

  createKategori: (data) => api.post('/admin/buku/kategori', data),

  // ============================
  // ANGGOTA: KATALOG & PINJAM
  // ============================
  getKatalogKategori: () => api.get('/katalog/kategori'),

  getKatalogBuku: (params = {}) => api.get('/katalog', { params }),

  getDetailKatalog: (id) => api.get(`/katalog/${id}`),

  pinjamBuku: (payload) => api.post('/pinjam', payload),
};

export default bukuService;
