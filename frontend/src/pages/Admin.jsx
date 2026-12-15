import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, titleCase } from '../api';
import { Loading, ErrorBox, Empty } from '../components/States';

function useLoad(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    api(path).then(setData).catch((e) => setError(e.message));
  }, [path]);
  useEffect(reload, [reload]);
  return { data, error, setError, reload };
}

export function AdminNav() {
  return (
    <nav className="admin-nav">
      <Link to="/admin">Dashboard</Link><Link to="/admin/categories">Categories</Link>
      <Link to="/admin/foods">Foods</Link><Link to="/admin/tables">Tables</Link>
      <Link to="/admin/orders">Orders</Link><Link to="/admin/bills">Billing</Link>
      <Link to="/admin/customers">Customers</Link>
    </nav>
  );
}

export function AdminDashboard() {
  const { data, error } = useLoad('/dashboard/');
  if (!data) return <main><AdminNav />{error ? <ErrorBox error={error} /> : <Loading />}</main>;
  const cards = [
    ['Total Food Items', data.total_foods], ['Total Categories', data.total_categories],
    ['Total Customers', data.total_customers], ['Total Orders', data.total_orders],
    ["Today's Orders", data.todays_orders], ['Total Sales (completed)', money(data.total_sales)],
  ];
  return (
    <main><AdminNav /><h1>Admin Dashboard</h1>
      <div className="grid">
        {cards.map(([label, value]) => (
          <article key={label} className="card stat"><p className="muted">{label}</p><h2>{value}</h2></article>
        ))}
      </div>
      <h2>Orders by Status</h2>
      <div className="chips">
        {Object.entries(data.orders_by_status).map(([s, n]) =>
          <span key={s} className="chip">{titleCase(s)}: {n}</span>)}
      </div>
      <h2>Recent Orders</h2>
      <OrderTable orders={data.recent_orders} />
    </main>
  );
}

function OrderTable({ orders, onStatus }) {
  if (!orders.length) return <Empty text="No orders yet." />;
  return (
    <div className="table-wrap"><table>
      <thead><tr><th>Order</th><th>Customer</th><th>Table</th><th>Total</th><th>Status</th>{onStatus && <th>Update</th>}</tr></thead>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id}>
            <td>{o.order_number}</td><td>{o.customer_username}</td>
            <td>{o.table_number || '—'}</td><td>{money(o.total_amount)}</td>
            <td><span className={`badge ${o.status}`}>{titleCase(o.status)}</span></td>
            {onStatus && (
              <td><select value={o.status} onChange={(e) => onStatus(o.id, e.target.value)}>
                {['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled']
                  .map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
              </select></td>
            )}
          </tr>
        ))}
      </tbody>
    </table></div>
  );
}

export function AdminOrders() {
  const { data, error, setError, reload } = useLoad('/orders/');
  async function onStatus(id, status) {
    try { await api(`/orders/${id}/status/`, { method: 'PATCH', body: JSON.stringify({ status }) }); reload(); }
    catch (e) { setError(e.message); }
  }
  return <main><AdminNav /><h1>Order Management</h1><ErrorBox error={error} />
    {!data ? <Loading /> : <OrderTable orders={data} onStatus={onStatus} />}</main>;
}

export function ManageCategories() {
  const { data, error, setError, reload } = useLoad('/categories/');
  const [form, setForm] = useState({ id: null, name: '', description: '' });
  async function submit(e) {
    e.preventDefault();
    try {
      if (form.id) await api(`/categories/${form.id}/`, { method: 'PUT', body: JSON.stringify(form) });
      else await api('/categories/', { method: 'POST', body: JSON.stringify(form) });
      setForm({ id: null, name: '', description: '' }); reload();
    } catch (err) { setError(err.message); }
  }
  async function remove(id) {
    if (!window.confirm('Delete this category and its foods?')) return;
    try { await api(`/categories/${id}/`, { method: 'DELETE' }); reload(); } catch (e) { setError(e.message); }
  }
  return (
    <main><AdminNav /><h1>Category Management</h1><ErrorBox error={error} />
      <form className="form inline" onSubmit={submit}>
        <input required placeholder="Category name" value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="Description" value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button className="btn">{form.id ? 'Update' : 'Add'} Category</button>
      </form>
      {!data ? <Loading /> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Description</th><th>Foods</th><th></th></tr></thead>
          <tbody>{data.map((c) => (
            <tr key={c.id}><td>{c.name}</td><td>{c.description}</td><td>{c.food_count}</td>
              <td><button className="btn small ghost" onClick={() => setForm(c)}>Edit</button>{' '}
                <button className="btn small danger" onClick={() => remove(c.id)}>Delete</button></td></tr>
          ))}</tbody>
        </table></div>
      )}
    </main>
  );
}

export function ManageFoods() {
  const { data, error, setError, reload } = useLoad('/foods/');
  const [categories, setCategories] = useState([]);
  const blank = { id: null, name: '', description: '', category: '', price: '', image_url: '', is_available: true };
  const [form, setForm] = useState(blank);
  useEffect(() => { api('/categories/').then(setCategories).catch((e) => setError(e.message)); }, [setError]);
  async function submit(e) {
    e.preventDefault();
    const payload = { ...form, category: Number(form.category), price: Number(form.price) };
    try {
      if (form.id) await api(`/foods/${form.id}/`, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/foods/', { method: 'POST', body: JSON.stringify(payload) });
      setForm(blank); reload();
    } catch (err) { setError(err.message); }
  }
  async function remove(id) {
    if (!window.confirm('Delete this food item?')) return;
    try { await api(`/foods/${id}/`, { method: 'DELETE' }); reload(); } catch (e) { setError(e.message); }
  }
  async function toggle(food) {
    try {
      await api(`/foods/${food.id}/`, { method: 'PATCH', body: JSON.stringify({ is_available: !food.is_available }) });
      reload();
    } catch (e) { setError(e.message); }
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <main><AdminNav /><h1>Food Management</h1><ErrorBox error={error} />
      <form className="form" onSubmit={submit}>
        <label>Name<input required value={form.name} onChange={set('name')} /></label>
        <label>Description<textarea value={form.description} onChange={set('description')} /></label>
        <label>Category<select required value={form.category} onChange={set('category')}>
          <option value="">Select category</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select></label>
        <label>Price<input required type="number" min="0.01" step="0.01" value={form.price} onChange={set('price')} /></label>
        <label>Image URL (optional)<input value={form.image_url} onChange={set('image_url')} /></label>
        <label className="check"><input type="checkbox" checked={form.is_available} onChange={set('is_available')} /> Available</label>
        <button className="btn">{form.id ? 'Update' : 'Add'} Food</button>
      </form>
      {!data ? <Loading /> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Available</th><th></th></tr></thead>
          <tbody>{data.map((f) => (
            <tr key={f.id}><td>{f.name}</td><td>{f.category_name}</td><td>{money(f.price)}</td>
              <td><button className="btn small ghost" onClick={() => toggle(f)}>{f.is_available ? 'Yes' : 'No'}</button></td>
              <td><button className="btn small ghost" onClick={() => setForm({ ...f, image_url: f.image_url || '' })}>Edit</button>{' '}
                <button className="btn small danger" onClick={() => remove(f.id)}>Delete</button></td></tr>
          ))}</tbody>
        </table></div>
      )}
    </main>
  );
}

export function ManageTables() {
  const { data, error, setError, reload } = useLoad('/tables/');
  const [form, setForm] = useState({ id: null, number: '', capacity: '', status: 'available' });
  async function submit(e) {
    e.preventDefault();
    const payload = { number: Number(form.number), capacity: Number(form.capacity), status: form.status };
    try {
      if (form.id) await api(`/tables/${form.id}/`, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/tables/', { method: 'POST', body: JSON.stringify(payload) });
      setForm({ id: null, number: '', capacity: '', status: 'available' }); reload();
    } catch (err) { setError(err.message); }
  }
  async function remove(id) {
    if (!window.confirm('Delete this table?')) return;
    try { await api(`/tables/${id}/`, { method: 'DELETE' }); reload(); } catch (e) { setError(e.message); }
  }
  return (
    <main><AdminNav /><h1>Table Management</h1><ErrorBox error={error} />
      <form className="form inline" onSubmit={submit}>
        <input required type="number" min="1" placeholder="Table number" value={form.number}
          onChange={(e) => setForm({ ...form, number: e.target.value })} />
        <input required type="number" min="1" placeholder="Capacity" value={form.capacity}
          onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
          <option value="available">Available</option><option value="reserved">Reserved</option>
          <option value="occupied">Occupied</option>
        </select>
        <button className="btn">{form.id ? 'Update' : 'Add'} Table</button>
      </form>
      {!data ? <Loading /> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Number</th><th>Capacity</th><th>Status</th><th></th></tr></thead>
          <tbody>{data.map((t) => (
            <tr key={t.id}><td>{t.number}</td><td>{t.capacity}</td><td>{titleCase(t.status)}</td>
              <td><button className="btn small ghost" onClick={() => setForm(t)}>Edit</button>{' '}
                <button className="btn small danger" onClick={() => remove(t.id)}>Delete</button></td></tr>
          ))}</tbody>
        </table></div>
      )}
    </main>
  );
}

export function ManageBills() {
  const { data, error, setError, reload } = useLoad('/bills/');
  async function update(bill, patch) {
    try { await api(`/bills/${bill.id}/`, { method: 'PATCH', body: JSON.stringify(patch) }); reload(); }
    catch (e) { setError(e.message); }
  }
  const paid = (data || []).filter((b) => b.payment_status === 'paid')
    .reduce((sum, b) => sum + Number(b.total), 0);
  return (
    <main><AdminNav /><h1>Billing &amp; Payment Management</h1><ErrorBox error={error} />
      <p className="price">Collected (paid bills): {money(paid)}</p>
      {!data ? <Loading /> : data.length === 0 ? <Empty text="No bills yet." /> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Method</th><th>Payment</th></tr></thead>
          <tbody>{data.map((b) => (
            <tr key={b.id}><td>{b.order_number}</td><td>{b.customer}</td>
              <td>{b.items.map((i) => `${i.food_name} ×${i.quantity}`).join(', ')}</td>
              <td>{money(b.total)}</td>
              <td><select value={b.payment_method} onChange={(e) => update(b, { payment_method: e.target.value })}>
                <option value="cash">Cash</option><option value="card">Card</option>
                <option value="mobile_banking">Mobile Banking</option></select></td>
              <td><select value={b.payment_status} onChange={(e) => update(b, { payment_status: e.target.value })}>
                <option value="pending">Pending</option><option value="paid">Paid</option></select></td></tr>
          ))}</tbody>
        </table></div>
      )}
    </main>
  );
}

export function ManageCustomers() {
  const { data, error } = useLoad('/customers/');
  return (
    <main><AdminNav /><h1>Customer Management</h1><ErrorBox error={error} />
      {!data ? <Loading /> : data.length === 0 ? <Empty text="No customers yet." /> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Username</th><th>Email</th><th>Name</th><th>Phone</th><th>Orders</th><th>Joined</th></tr></thead>
          <tbody>{data.map((c) => (
            <tr key={c.id}><td>{c.username}</td><td>{c.email}</td>
              <td>{`${c.first_name} ${c.last_name}`.trim()}</td><td>{c.phone}</td>
              <td>{c.order_count}</td><td>{new Date(c.date_joined).toLocaleDateString()}</td></tr>
          ))}</tbody>
        </table></div>
      )}
    </main>
  );
}
