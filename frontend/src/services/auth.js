import api from './api';

export const loginAccount = async (role, email, kata_sandi) => {
  const endpoint = role === 'admin' ? '/auth/admin/login' : '/auth/pengguna/login';
  const response = await api.post(endpoint, { email, kata_sandi });

  if (response.data.token) {
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const registerAccount = async (role, payload) => {
  const endpoint = role === 'admin' ? '/auth/admin/register' : '/auth/pengguna/register';
  const response = await api.post(endpoint, payload);
  return response.data;
};

export const logoutUser = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export const getCurrentUser = () => {
  // 1. Cek dari localStorage ('user' atau 'pengguna')
  const userStr = localStorage.getItem('user') || localStorage.getItem('pengguna');
  if (userStr) {
    try {
      return JSON.parse(userStr);
    } catch {
      // lanjut decode dari token jika JSON rusak
    }
  }

  // 2. Fallback: ambil payload langsung dari JWT token di localStorage
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const base64Payload = token.split('.')[1];
    const decodedPayload = JSON.parse(atob(base64Payload));
    return decodedPayload; // Berisi { id_pengguna, id_anggota, email, peran }
  } catch {
    return null;
  }
};