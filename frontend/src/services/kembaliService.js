import api from './api';

const getPreviewTagihan = async (idDetailPeminjaman, kondisiBuku = 'baik') => {
    const response = await api.get(`/kembali/preview/${idDetailPeminjaman}`, {
        params: { kondisi_buku: kondisiBuku },
    });
    return response.data;
};

const getAllPengembalian = async () => {
    const response = await api.get('/kembali');
    return response.data;
};

const getPengembalianById = async (idPengembalian) => {
    const response = await api.get(`/kembali/${idPengembalian}`);
    return response.data;
};

const createPengembalian = async (payload) => {
    const response = await api.post('/kembali', payload);
    return response.data;
};

const getAllPeminjaman = async () => {
    const response = await api.get('/pinjam');
    return response.data;
};

export default {
    getPreviewTagihan,
    getAllPengembalian,
    getPengembalianById,
    createPengembalian,
    getAllPeminjaman,
};