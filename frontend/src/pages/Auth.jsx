import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorBox } from '../components/States';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault(); setError('');
    try { await login(form.username, form.password); navigate('/menu'); }
    catch (err) { setError(err.message); }
  }
  return (
    <main><h1>Login</h1><ErrorBox error={error} />
      <form className="form" onSubmit={submit}>
        <label>Username or email<input required value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })} /></label>
        <label>Password<input required type="password" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
        <button className="btn">Login</button>
        <p>No account? <Link to="/register">Register</Link></p>
      </form>
    </main>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', first_name: '', last_name: '', phone: '', address: '', password: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setError('');
    try { await register(form); navigate('/menu'); } catch (err) { setError(err.message); }
  }
  return (
    <main><h1>Register</h1><ErrorBox error={error} />
      <form className="form" onSubmit={submit}>
        <label>Username<input required value={form.username} onChange={set('username')} /></label>
        <label>Email<input required type="email" value={form.email} onChange={set('email')} /></label>
        <label>First name<input value={form.first_name} onChange={set('first_name')} /></label>
        <label>Last name<input value={form.last_name} onChange={set('last_name')} /></label>
        <label>Phone<input value={form.phone} onChange={set('phone')} /></label>
        <label>Address<textarea value={form.address} onChange={set('address')} /></label>
        <label>Password<input required type="password" value={form.password} onChange={set('password')} /></label>
        <button className="btn">Create Account</button>
        <p>Already registered? <Link to="/login">Login</Link></p>
      </form>
    </main>
  );
}
