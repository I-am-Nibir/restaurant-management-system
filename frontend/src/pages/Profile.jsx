import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { ErrorBox, Loading } from '../components/States';

export default function Profile() {
  const { setUser } = useAuth();
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => { api('/profile/').then(setForm).catch((e) => setError(e.message)); }, []);
  if (!form) return <main>{error ? <ErrorBox error={error} /> : <Loading />}</main>;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setError(''); setNotice('');
    try {
      const updated = await api('/profile/', { method: 'PATCH', body: JSON.stringify({
        email: form.email, first_name: form.first_name, last_name: form.last_name,
        phone: form.phone, address: form.address }) });
      setForm(updated); setUser(updated);
      localStorage.setItem('user', JSON.stringify(updated));
      setNotice('Profile updated.');
    } catch (err) { setError(err.message); }
  }
  return (
    <main><h1>Customer Profile</h1>
      <p className="muted">Username: {form.username} · Role: {form.role}</p>
      <ErrorBox error={error} />{notice && <p className="state success">{notice}</p>}
      <form className="form" onSubmit={submit}>
        <label>Email<input type="email" value={form.email || ''} onChange={set('email')} /></label>
        <label>First name<input value={form.first_name || ''} onChange={set('first_name')} /></label>
        <label>Last name<input value={form.last_name || ''} onChange={set('last_name')} /></label>
        <label>Phone<input value={form.phone || ''} onChange={set('phone')} /></label>
        <label>Address<textarea value={form.address || ''} onChange={set('address')} /></label>
        <button className="btn">Save Profile</button>
      </form>
    </main>
  );
}
