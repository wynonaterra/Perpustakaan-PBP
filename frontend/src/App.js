
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './MainLayout';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import Katalog from './components/katalog/Katalog';
import PinjamSelect from './components/pinjam/Select';
import PinjamInsert from './components/pinjam/Insert';
import PinjamDetail from './components/pinjam/Detail';
import RoomBooking from './components/room-bookings/RoomBooking';
import Katalog from './components/katalog/Katalog';

import RoomBooking from './components/room-bookings/RoomBooking';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Halaman Publik */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Halaman Terproteksii */}
        <Route element={<MainLayout />}>
          {/* HALAMAN ADMIN */}
          <Route path="/admin/dashboard" element={<Dashboard />} />
          <Route path="/katalog" element={<Katalog />} />
            {/* HALAMAN LAINNYA MASUKIN SINIIII */}

          <Route path="/admin/pinjam" element={<PinjamSelect />} />
          <Route path="/admin/pinjam/:id" element={<PinjamDetail />} />
          <Route path="/pinjama" element={<PinjamSelect />} />
          <Route path="/pinjaman/tambah" element={<PinjamInsert />} />
          <Route path="/pinjaman/:id" element={<PinjamDetail />} />
          
          <Route path="/admin/booking-ruang" element={<RoomBooking />} />

          {/* HALAMAN ADMIN LAINNYA MENYUSUL */}
          <Route path="/katalog" element={<Katalog />} />
            {/* HALAMAN LAINNYA MASUKIN SINIIII */}

          <Route path="/admin/booking-ruang" element={<RoomBooking />} />

          {/* HALAMAN ADMIN LAINNYA MENYUSUL */}

        </Route>

        {/* Redirect untuk path yang tidak dikenal */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;