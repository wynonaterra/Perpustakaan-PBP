import React from 'react';
import AdminProfil from './AdminProfil';
import UserProfil from './UserProfil';

export default function Profil() {
  const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
  const role = storedUser.peran || storedUser.role || 'anggota';

  return role === 'admin' ? <AdminProfil /> : <UserProfil />;
}