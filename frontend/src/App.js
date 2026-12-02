
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';

import MainLayout from './MainLayout';

// Auth
import Login from './components/auth/Login';
import Register from './components/auth/Register';

// Dashboard dan katalog buku
import Dashboard from './components/dashboard/Dashboard';
import Katalog from './components/katalog/Katalog';
import Buku from './components/buku/ManajemenBuku';

// Peminjaman buku
import PinjamSelect from './components/pinjam/Select';
import PinjamInsert from './components/pinjam/Insert';
import PinjamDetail from './components/pinjam/Detail';

// Pengembalian buku
import KembaliCreate from './components/kembali/Create';
import KembaliDetail from './components/kembali/Detail';
import KembaliSelect from './components/kembali/Select';

// Booking dan ruangan
import RoomBooking from './components/room-bookings/RoomBooking';
import BookingHistory from './components/room-bookings/BookingHistory';
import RoomManagement from './components/rooms/RoomManagement';
import RoomCatalog from './components/rooms/RoomCatalog';

// Profil dan manajemen akun
import Profil from './components/profil/Profil';
import ManajemenAkun from './components/pengguna/ManajemenAkun';

// Penjaga halaman berdasarkan login dan role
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

// Penjaga halaman Login dan Register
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

        {/* HALAMAN PUBLIK */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        {/* HALAMAN KHUSUS ADMIN */}
        <Route element={<ProtectedRoute allowedRole="admin" />}>
          <Route element={<MainLayout />}>
            <Route path="/admin/dashboard" element={<Dashboard />} />

            {/* Manajemen buku */}
            <Route path="/admin/buku" element={<Buku />} />

            {/* Peminjaman buku */}
            <Route path="/admin/pinjam" element={<PinjamSelect />} />
            <Route path="/admin/pinjam/:id" element={<PinjamDetail />} />

            {/* Pengembalian buku */}
            <Route path="/admin/kembali" element={<KembaliSelect />} />
            <Route path="/admin/kembali/create/:id" element={<KembaliCreate />} />
            <Route path="/admin/kembali/detail/:id" element={<KembaliDetail />} />

            {/* Manajemen ruangan dan booking */}
            <Route path="/admin/ruangan" element={<RoomManagement />} />
            <Route path="/admin/booking-ruang" element={<RoomBooking />} />

            {/* Profil dan akun */}
            <Route path="/admin/profil" element={<Profil />} />
            <Route path="/admin/akun" element={<ManajemenAkun />} />
          </Route>
        </Route>

        {/* HALAMAN KHUSUS ANGGOTA */}
        <Route element={<ProtectedRoute allowedRole="anggota" />}>
          <Route element={<MainLayout />}>

            {/* Katalog buku */}
            <Route path="/katalog" element={<Katalog />} />

            {/* Peminjaman buku */}
            <Route path="/pinjaman" element={<PinjamSelect />} />
            <Route path="/pinjaman/tambah" element={<PinjamInsert />} />
            <Route path="/pinjaman/:id" element={<PinjamDetail />} />

            {/* Pengembalian buku */}
            <Route path="/kembali/detail/:id" element={<KembaliDetail />} />

            {/* Booking ruangan */}
            <Route path="/ruangan" element={<RoomCatalog />} />
            <Route path="/booking" element={<BookingHistory />} />

            {/* Profil */}
            <Route path="/profil" element={<Profil />} />
          </Route>
        </Route>

        {/* REDIRECT */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
