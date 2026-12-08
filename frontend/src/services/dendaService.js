import api from './api';

const getAllDenda = async () => {
    const response = await api.get('/denda');
    return response.data;
};

const getDendaById = async (idDenda) => {
    const response = await api.get(`/denda/${idDenda}`);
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