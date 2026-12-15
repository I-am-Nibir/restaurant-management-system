import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, money } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Loading, ErrorBox } from '../components/States';

export default function FoodDetails() {
  const { id } = useParams();
  const [food, setFood] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const { user } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();
  useEffect(() => { api(`/foods/${id}/`).then(setFood).catch((e) => setError(e.message)); }, [id]);
  if (error) return <main><ErrorBox error={error} /></main>;
  if (!food) return <main><Loading /></main>;
  async function handleAdd() {
    if (!user) { navigate('/login'); return; }
    try { await add(food.id, quantity); setNotice('Added to cart.'); } catch (e) { setError(e.message); }
  }
  return (
    <main>
      <Link to="/menu">← Back to menu</Link>
      <h1>{food.name}</h1>
      {(food.image || food.image_url) && <img className="food-img large" src={food.image || food.image_url} alt={food.name} />}
      <p>{food.description}</p>
      <p className="muted">Category: {food.category_name}</p>
      <p className="price">{money(food.price)}</p>
      <p>{food.is_available ? '✅ Available' : '❌ Not available'}</p>
      <ErrorBox error={error} />{notice && <p className="state success">{notice}</p>}
      <div className="row">
        <label>Quantity <input type="number" min="1" value={quantity}
          onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))} /></label>
        <button className="btn" disabled={!food.is_available} onClick={handleAdd}>Add to Cart</button>
      </div>
    </main>
  );
}
