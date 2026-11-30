import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './MainLayout';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import Katalog from './components/katalog/Katalog';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Halaman Publik (Full Screen Split Panel) */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Halaman Terproteksi (Dengan Sidebar & Navbar Dinamis) */}
        <Route element={<MainLayout />}>
          <Route path="/admin/dashboard" element={<Dashboard />} />
          <Route path="/katalog" element={<Katalog />} />
            {/* HALAMAN LAINNYA MASUKIN SINIIII */}
        </Route>

        {/* Redirect untuk path yang tidak dikenal */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;