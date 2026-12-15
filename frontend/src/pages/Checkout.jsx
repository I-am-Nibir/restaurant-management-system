import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, money } from '../api';
import { useCart } from '../context/CartContext';
import { ErrorBox } from '../components/States';

export default function Checkout() {
  const { cart, refresh } = useCart();
  const [tables, setTables] = useState([]);
  const [table, setTable] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);
  const navigate = useNavigate();
  useEffect(() => { api('/tables/').then(setTables).catch((e) => setError(e.message)); }, []);

  async function placeOrder(e) {
    e.preventDefault(); setPlacing(true); setError('');
    try {
      const order = await api('/orders/', { method: 'POST',
        body: JSON.stringify({ table: table ? Number(table) : null, notes }) });
      await refresh();
      navigate(`/orders/${order.id}`);
    } catch (err) { setError(err.message); } finally { setPlacing(false); }
  }
  return (
    <main>
      <h1>Checkout</h1>
      <ErrorBox error={error} />
      {cart.items.length === 0 ? <p className="state">Your cart is empty — add items from the menu first.</p> : (
        <form className="form" onSubmit={placeOrder}>
          <ul>
            {cart.items.map((i) => <li key={i.id}>{i.food_name} × {i.quantity} — {money(i.subtotal)}</li>)}
          </ul>
          <p className="price">Total: {money(cart.total)}</p>
          <label>Table (optional)
            <select value={table} onChange={(e) => setTable(e.target.value)}>
              <option value="">Takeaway / no table</option>
              {tables.map((t) => (
                <option key={t.id} value={t.id} disabled={t.status === 'occupied'}>
                  Table {t.number} (seats {t.capacity}) — {t.status}
                </option>
              ))}
            </select>
          </label>
          <label>Notes<textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
          <button className="btn" disabled={placing}>{placing ? 'Placing…' : 'Place Order'}</button>
        </form>
      )}
    </main>
  );
}
