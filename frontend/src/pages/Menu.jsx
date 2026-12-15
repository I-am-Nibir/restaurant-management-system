import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, money } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Loading, ErrorBox, Empty } from '../components/States';

export default function Menu() {
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const { user } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();

  useEffect(() => { api('/categories/').then(setCategories).catch((e) => setError(e.message)); }, []);
  useEffect(() => {
    setLoading(true);
    const q = new URLSearchParams();
    if (search) q.set('search', search);
    if (category) q.set('category', category);
    api(`/foods/?${q}`).then(setFoods).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [search, category]);

  async function handleAdd(food) {
    if (!user) { navigate('/login'); return; }
    try { await add(food.id); setNotice(`${food.name} added to cart.`); }
    catch (e) { setError(e.message); }
  }
  return (
    <main>
      <h1>Food Menu</h1>
      <div className="filters">
        <input placeholder="Search food…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <ErrorBox error={error} />
      {notice && <p className="state success">{notice}</p>}
      {loading ? <Loading /> : foods.length === 0 ? <Empty text="No food items found." /> : (
        <div className="grid">
          {foods.map((f) => (
            <article key={f.id} className="card">
              {(f.image || f.image_url) && <img className="food-img" src={f.image || f.image_url} alt={f.name} />}
              <h3>{f.name}</h3><p>{f.description}</p>
              <p className="muted">{f.category_name}</p>
              <p className="price">{money(f.price)}</p>
              <div className="row">
                <Link className="btn small ghost" to={`/foods/${f.id}`}>Details</Link>
                <button className="btn small" onClick={() => handleAdd(f)}>Add to Cart</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
