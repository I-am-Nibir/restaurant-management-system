import { useState } from 'react';
import { Link } from 'react-router-dom';
import { money } from '../api';
import { useCart } from '../context/CartContext';
import { ErrorBox, Empty } from '../components/States';

export default function Cart() {
  const { cart, update, remove, clear } = useCart();
  const [error, setError] = useState('');
  async function guard(fn) { try { await fn(); } catch (e) { setError(e.message); } }
  return (
    <main>
      <h1>Shopping Cart</h1>
      <ErrorBox error={error} />
      {cart.items.length === 0 ? <Empty text="Your cart is empty." /> : (
        <>
          <div className="table-wrap"><table>
            <thead><tr><th>Food</th><th>Unit Price</th><th>Quantity</th><th>Subtotal</th><th></th></tr></thead>
            <tbody>
              {cart.items.map((i) => (
                <tr key={i.id}>
                  <td>{i.food_name}{!i.is_available && ' (unavailable)'}</td>
                  <td>{money(i.unit_price)}</td>
                  <td>
                    <button className="btn small ghost" onClick={() => guard(() => update(i.id, i.quantity - 1))}>−</button>
                    <span className="qty">{i.quantity}</span>
                    <button className="btn small ghost" onClick={() => guard(() => update(i.id, i.quantity + 1))}>+</button>
                  </td>
                  <td>{money(i.subtotal)}</td>
                  <td><button className="btn small danger" onClick={() => guard(() => remove(i.id))}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <p className="price">Total (calculated by backend): {money(cart.total)}</p>
          <div className="row">
            <Link className="btn" to="/checkout">Proceed to Checkout</Link>
            <button className="btn ghost" onClick={() => guard(clear)}>Clear Cart</button>
          </div>
        </>
      )}
    </main>
  );
}
