import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], subtotal: '0.00', total: '0.00', item_count: 0 });

  const refresh = useCallback(async () => {
    if (!user) { setCart({ items: [], subtotal: '0.00', total: '0.00', item_count: 0 }); return; }
    try { setCart(await api('/cart/')); } catch { /* keep previous cart on error */ }
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  async function add(foodId, quantity = 1) {
    setCart(await api('/cart/', { method: 'POST', body: JSON.stringify({ food: foodId, quantity }) }));
  }
  async function update(itemId, quantity) {
    await api(`/cart/items/${itemId}/`, { method: 'PATCH', body: JSON.stringify({ quantity }) });
    await refresh();
  }
  async function remove(itemId) { await api(`/cart/items/${itemId}/`, { method: 'DELETE' }); await refresh(); }
  async function clear() { setCart(await api('/cart/', { method: 'DELETE' })); }

  return <CartContext.Provider value={{ cart, refresh, add, update, remove, clear }}>{children}</CartContext.Provider>;
}
