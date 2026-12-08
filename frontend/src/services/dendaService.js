import api from './api';

const getAllDenda = async () => {
    const response = await api.get('/denda');
    return response.data;
};

const getDendaById = async (idDenda) => {
    const response = await api.get(`/denda/${idDenda}`);
    return response.data;
};

const updateMetodeDenda = async (idDenda, metodePembayaran) => {
    const response = await api.put(`/denda/${idDenda}`, {
        metode_pembayaran: metodePembayaran,
    });
    return response.data;
};

const createDendaManual = async (payload) => {
    const response = await api.post('/denda', payload);
    return response.data;
};

const getPengembalianList = async () => {
    const response = await api.get('/kembali');
    return response.data;
};

export default {
    getAllDenda,
    getDendaById,
    getPengembalianList,
};