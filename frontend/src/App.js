
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './MainLayout';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';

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