
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import MainLayout from './MainLayout';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import Katalog from './components/katalog/Katalog';

import RoomBooking from './components/room-bookings/RoomBooking';
import ManajemenBuku from './components/buku/ManajemenBuku';



import PinjamSelect from './components/pinjam/Select';
import PinjamInsert from './components/pinjam/Insert';
import PinjamDetail from './components/pinjam/Detail';


import RoomManagement from './components/rooms/RoomManagement';


function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Halaman Publik */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Halaman Terproteksi */}
        <Route element={<MainLayout />}>
          {/* HALAMAN ADMIN */}
          <Route path="/admin/dashboard" element={<Dashboard />} />

          <Route path="/admin/buku" element={<ManajemenBuku />} />
          <Route path="/admin/booking-ruang" element={<RoomBooking />} />

          {/* HALAMAN ANGGOTA */}
          <Route path="/katalog" element={<Katalog />} />

          {/* HALAMAN PEMINJAMAN */}
          <Route path="/admin/pinjam" element={<PinjamSelect />} />
          <Route path="/admin/pinjam/:id" element={<PinjamDetail />} />
          <Route path="/pinjama" element={<PinjamSelect />} />
          <Route path="/pinjaman/tambah" element={<PinjamInsert />} />
          <Route path="/pinjaman/:id" element={<PinjamDetail />} />

          {/* HALAMAN KELOLA RUANGAN */}
          <Route path="/admin/ruangan" element={<RoomManagement />} />

          {/* HALAMAN BOOKING RUANGAN */}
          <Route path="/admin/booking-ruang" element={<RoomBooking />} />

        </Route>

        {/* Redirect */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
