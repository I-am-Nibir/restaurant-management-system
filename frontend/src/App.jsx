import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Menu from './pages/Menu';
import FoodDetails from './pages/FoodDetails';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import OrderDetails from './pages/OrderDetails';
import { Login, Register } from './pages/Auth';
import Profile from './pages/Profile';
import { AdminDashboard, AdminOrders, ManageCategories, ManageFoods, ManageTables, ManageBills, ManageCustomers } from './pages/Admin';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/foods/:id" element={<FoodDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
        <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
        <Route path="/orders/:id" element={<ProtectedRoute><OrderDetails /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/categories" element={<ProtectedRoute roles={['admin']}><ManageCategories /></ProtectedRoute>} />
        <Route path="/admin/foods" element={<ProtectedRoute roles={['admin']}><ManageFoods /></ProtectedRoute>} />
        <Route path="/admin/tables" element={<ProtectedRoute roles={['admin']}><ManageTables /></ProtectedRoute>} />
        <Route path="/admin/orders" element={<ProtectedRoute roles={['admin', 'staff']}><AdminOrders /></ProtectedRoute>} />
        <Route path="/admin/bills" element={<ProtectedRoute roles={['admin']}><ManageBills /></ProtectedRoute>} />
        <Route path="/admin/customers" element={<ProtectedRoute roles={['admin']}><ManageCustomers /></ProtectedRoute>} />
        <Route path="*" element={<main><h1>404</h1><p>Page not found.</p></main>} />
      </Routes>
      <footer>Restaurant Management System — Django REST Framework + React</footer>
    </>
  );
}
