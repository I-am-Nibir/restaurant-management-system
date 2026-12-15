import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, titleCase } from '../api';
import { Loading, ErrorBox, Empty } from '../components/States';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/orders/').then(setOrders).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  return (
    <main>
      <h1>My Orders</h1>
      <ErrorBox error={error} />
      {loading ? <Loading /> : orders.length === 0 ? <Empty text="You have not placed any orders yet." /> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.order_number}</td>
                <td>{new Date(o.created_at).toLocaleString()}</td>
                <td>{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
                <td>{money(o.total_amount)}</td>
                <td><span className={`badge ${o.status}`}>{titleCase(o.status)}</span></td>
                <td><Link className="btn small" to={`/orders/${o.id}`}>Track</Link></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </main>
  );
}
