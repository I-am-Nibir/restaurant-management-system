import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  async function handleLogout() { await logout(); navigate('/login'); }
  return (
    <header className="navbar">
      <Link to="/" className="brand">🍽️ Restaurant</Link>
      <nav>
        <NavLink to="/">Home</NavLink>
        <NavLink to="/menu">Menu</NavLink>
        {user && <NavLink to="/cart">Cart ({cart.item_count})</NavLink>}
        {user && <NavLink to="/orders">My Orders</NavLink>}
        {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
        {user?.role === 'staff' && <NavLink to="/admin/orders">Orders Board</NavLink>}
        {user ? (
          <>
            <NavLink to="/profile">{user.username} ({user.role})</NavLink>
            <button className="btn small" onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <NavLink to="/register">Register</NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
