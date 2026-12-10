import { Link, Route, Routes } from 'react-router';
import RequireAuth from './auth/RequireAuth.jsx';
import Layout from './components/Layout.jsx';
import BillingDetailPage from './pages/BillingDetailPage.jsx';
import BillingPage from './pages/BillingPage.jsx';
import CustomerDetailPage from './pages/CustomerDetailPage.jsx';
import CustomersPage from './pages/CustomersPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NewOrderPage from './pages/NewOrderPage.jsx';
import OrderDetailPage from './pages/OrderDetailPage.jsx';
import OrderEditPage from './pages/OrderEditPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import PublicTrackingPage from './pages/PublicTrackingPage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import TodayWorkPage from './pages/TodayWorkPage.jsx';
import UsersPage from './pages/UsersPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/t/:token" element={<PublicTrackingPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<TodayWorkPage />} />
          <Route path="nota" element={<OrdersPage />} />
          <Route path="nota/baru" element={<NewOrderPage />} />
          <Route path="nota/:id" element={<OrderDetailPage />} />
          <Route path="nota/:id/ubah" element={<OrderEditPage />} />
          <Route path="pelanggan" element={<CustomersPage />} />
          <Route path="pelanggan/:id" element={<CustomerDetailPage />} />
          <Route path="dashboard" element={<DashboardPage />} />

          <Route element={<RequireAuth role="OWNER" />}>
            <Route path="layanan" element={<ServicesPage />} />
            <Route path="tagihan" element={<BillingPage />} />
            <Route path="tagihan/:customerId" element={<BillingDetailPage />} />
            <Route path="pengguna" element={<UsersPage />} />
          </Route>

          <Route
            path="*"
            element={
              <section className="panel mx-auto max-w-md space-y-4 p-6 text-center">
                <h1 className="mx-auto text-xl">Halaman tidak ditemukan</h1>
                <p className="text-ink-2">Periksa alamat tautan atau kembali ke daftar kerja hari ini.</p>
                <Link to="/" className="key key-quiet">
                  Kembali ke Kerja Hari Ini
                </Link>
              </section>
            }
          />
        </Route>
      </Route>
    </Routes>
  );
}
