import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../api';
import { Loading, ErrorBox } from '../components/States';

export default function Home() {
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([api('/foods/'), api('/categories/')])
      .then(([f, c]) => { setFoods(f.slice(0, 6)); setCategories(c); })
      .catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  return (
    <main>
      <section className="hero">
        <h1>Welcome to our Restaurant</h1>
        <p>Browse the menu, add items to your cart, place an order and track it live.</p>
        <Link className="btn" to="/menu">View Full Menu</Link>
      </section>
      <ErrorBox error={error} />
      {loading ? <Loading /> : (
        <>
          <h2>Categories</h2>
          <div className="chips">{categories.map((c) => <span key={c.id} className="chip">{c.name}</span>)}</div>
          <h2>Popular Items</h2>
          <div className="grid">
            {foods.map((f) => (
              <article key={f.id} className="card">
                <h3>{f.name}</h3><p>{f.description}</p>
                <p className="muted">{f.category_name}</p>
                <p className="price">{money(f.price)}</p>
                <Link className="btn small" to={`/foods/${f.id}`}>Details</Link>
              </article>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
