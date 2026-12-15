import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, money, titleCase } from '../api';
import { useAuth } from '../context/AuthContext';
import { Loading, ErrorBox } from '../components/States';

const FLOW = ['pending', 'confirmed', 'preparing', 'ready', 'completed'];

export default function OrderDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api(`/orders/${id}/`).then(setOrder).catch((e) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);
  if (error) return <main><ErrorBox error={error} /></main>;
  if (!order) return <main><Loading /></main>;
  async function cancel() {
    try { setOrder(await api(`/orders/${id}/cancel/`, { method: 'POST' })); }
    catch (e) { setError(e.message); }
  }
  const step = FLOW.indexOf(order.status);
  return (
    <main>
      <Link to="/orders">← My orders</Link>
      <h1>{order.order_number}</h1>
      <ErrorBox error={error} />
      <p>Status: <span className={`badge ${order.status}`}>{titleCase(order.status)}</span></p>
      {order.status !== 'cancelled' && (
        <ol className="steps">
          {FLOW.map((s, i) => <li key={s} className={i <= step ? 'done' : ''}>{titleCase(s)}</li>)}
        </ol>
      )}
      <p>Placed: {new Date(order.created_at).toLocaleString()}
        {order.table_number && <> · Table {order.table_number}</>}</p>
      <div className="table-wrap"><table>
        <thead><tr><th>Food</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr></thead>
        <tbody>
          {order.items.map((i) => (
            <tr key={i.id}><td>{i.food_name}</td><td>{i.quantity}</td>
              <td>{money(i.unit_price)}</td><td>{money(i.subtotal)}</td></tr>
          ))}
        </tbody>
      </table></div>
      <p className="price">Total: {money(order.total_amount)}</p>
      {order.bill && (
        <section className="card">
          <h2>Bill</h2>
          <p>Subtotal: {money(order.bill.subtotal)} · Total: {money(order.bill.total)}</p>
          <p>Payment method: {titleCase(order.bill.payment_method)} ·
             Payment status: <strong>{titleCase(order.bill.payment_status)}</strong></p>
        </section>
      )}
      {user?.role === 'customer' && order.status === 'pending' && (
        <button className="btn danger" onClick={cancel}>Cancel Order</button>
      )}
      <button className="btn ghost" onClick={load}>Refresh Status</button>
    </main>
  );
}
