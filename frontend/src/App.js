import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import MainLayout from './MainLayout';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import Katalog from './components/katalog/Katalog';
import Buku from './components/buku/ManajemenBuku';
import PinjamSelect from './components/pinjam/Select';
import PinjamInsert from './components/pinjam/Insert';
import PinjamDetail from './components/pinjam/Detail';
import KembaliCreate from './components/kembali/Create';
import KembaliDetail from './components/kembali/Detail';
import KembaliSelect from './components/kembali/Select';
import RoomBooking from './components/room-bookings/RoomBooking';
import Profil from './components/profil/Profil';
import ManajemenAkun from './components/pengguna/ManajemenAkun';
import KembaliCreate from './components/kembali/Create';
import KembaliDetail from './components/kembali/Detail';
import KembaliSelect from './components/kembali/Select';

// Penjaga halaman yang wajib login + cek role
function ProtectedRoute({ allowedRole }) {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  const userRole = user.peran || user.role;

  if (allowedRole && userRole !== allowedRole) {
    return (
      <Navigate
        to={userRole === 'admin' ? '/admin/dashboard' : '/katalog'}
        replace
      />
    );
  }

  return <Outlet />;
}

// Penjaga halaman publik (Login & Register) agar tidak bisa dibuka lagi jika sudah login
function PublicRoute() {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  if (token && user) {
    const userRole = user.peran || user.role;
    return (
      <Navigate
        to={userRole === 'admin' ? '/admin/dashboard' : '/katalog'}
        replace
      />
    );
  }

  return <Outlet />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Halaman Publik */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* Halaman Khusus Admin */}
        <Route element={<ProtectedRoute allowedRole="admin" />}>
          <Route element={<MainLayout />}>
            <Route path="/admin/dashboard" element={<Dashboard />} />
            <Route path="/admin/buku" element={<Buku />} />
            <Route path="/admin/pinjam" element={<PinjamSelect />} />
            <Route path="/admin/pinjam/:id" element={<PinjamDetail />} />
            <Route path="/admin/kembali/create/:id" element={<KembaliCreate />} />
            <Route path="/admin/kembali" element={<KembaliSelect />} />
            <Route path="/admin/kembali/detail/:id" element={<KembaliDetail />} />
            <Route path="/admin/booking-ruang" element={<RoomBooking />} />
            <Route path="/admin/profil" element={<Profil />} />
            <Route path="/admin/akun" element={<ManajemenAkun />} />
            <Route path="/admin/kembali/create/:id" element={<KembaliCreate />} />
            <Route path="/admin/kembali" element={<KembaliSelect />} />
            <Route path="/admin/kembali/detail/:id" element={<KembaliDetail />} />
          </Route>
        </Route>

        {/* Halaman Khusus Anggota */}
        <Route element={<ProtectedRoute allowedRole="anggota" />}>
          <Route element={<MainLayout />}>
            <Route path="/katalog" element={<Katalog />} />
            <Route path="/pinjaman" element={<PinjamSelect />} />
            <Route path="/pinjaman/tambah" element={<PinjamInsert />} />
            <Route path="/pinjaman/:id" element={<PinjamDetail />} />
            <Route path="/kembali/detail/:id" element={<KembaliDetail />} />
            <Route path="/profil" element={<Profil />} />
            <Route path="/kembali/detail/:id" element={<KembaliDetail />} />
          </Route>
        </Route>

        {/* Redirect untuk path yang tidak dikenal */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;