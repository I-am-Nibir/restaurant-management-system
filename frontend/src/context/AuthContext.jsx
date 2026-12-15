import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  });
  const [loading, setLoading] = useState(!!localStorage.getItem('token'));

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api('/profile/').then(setUser).catch(() => logout(false)).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function save(data) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
  }
  async function login(username, password) { save(await api('/login/', { method: 'POST', body: JSON.stringify({ username, password }) })); }
  async function register(payload) { save(await api('/register/', { method: 'POST', body: JSON.stringify(payload) })); }
  async function logout(callApi = true) {
    if (callApi && localStorage.getItem('token')) { try { await api('/logout/', { method: 'POST' }); } catch { /* ignore */ } }
    localStorage.removeItem('token'); localStorage.removeItem('user'); setUser(null);
  }
  return <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
