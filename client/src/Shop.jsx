import { useEffect, useState } from 'react';
import { api } from './api';

const LABELS = { bed: 'Beds', sofa: 'Sofas', wardrobe: 'Wardrobes', table: 'Tables', fridge: 'Refrigerators', washer: 'Washing Machines', tv: 'Televisions', ac: 'Air Conditioners', laptop: 'Laptops', microwave: 'Microwaves', purifier: 'Water Purifiers' };
const img = p => p.image || '/images/table.svg';
const type = p => LABELS[img(p).match(/(\w+)\.\w+$/)?.[1]] || p.category;

export default function Shop({ user, cart, setCart, setMsg, q, wish, setWish }) {
  const [items, setItems] = useState([]), [pickd, setPick] = useState(''), [all, setAll] = useState(false), [view, setView] = useState(null), [opt, setOpt] = useState({});
  useEffect(() => { api('products').then(setItems).catch(e => setMsg(e.message)); }, []);
  const types = [...new Set(items.map(type))];
  const shown = items.filter(p => (!pickd || type(p) === pickd || p.category === pickd) && p.name.toLowerCase().includes(q.toLowerCase()));
  const pick = t => { setPick(t); document.getElementById('list')?.scrollIntoView({ behavior: 'smooth' }); };
  const line = p => ({ ...p, tenure: opt[p._id]?.tenure || p.tenures[0], color: opt[p._id]?.color || p.options?.[0] });
  const add = (list, text) => { if (!user) return setMsg('Please login to add items'); setCart([...cart, ...list.map(line)]); setMsg(text); };
  const set = (p, k, v) => setOpt({ ...opt, [p._id]: { ...opt[p._id], [k]: v } });
  const saved = p => wish.some(w => w._id === p._id);
  return <>
    <section className="explore">
      <button className="promo" onClick={() => pick(types.includes('Water Purifiers') ? 'Water Purifiers' : '')}><img src="/images/purifier.svg" alt="" /><span><small>EXPLORE</small>WATER PURIFIERS ↗</span></button>
      <div><h1>Explore <em>our Top Categories</em></h1>
        <div className="cats">
          <button onClick={() => pick('')}><img src="/images/sofa.svg" alt="" />All Products</button>
          {(all ? types : types.slice(0, 9)).map(t => <button key={t} className={pickd === t ? 'sel' : ''} onClick={() => pick(t)}><img src={img(items.find(p => type(p) === t))} alt="" />{t}</button>)}
        </div>
        {types.length > 9 && <button className="more" onClick={() => setAll(!all)}>{all ? 'View fewer categories ↑' : 'View More categories ↓'}</button>}
      </div>
    </section>
    <div className="bundles"><b>Packages: 10% off monthly rent on 3 or more items</b>
      {['Furniture', 'Appliances', 'Kitchen'].map(c => <button key={c} onClick={() => { const s = items.filter(p => p.category === c && p.stock > 0).slice(0, 3); add(s, `${s.length} ${c} items added`); }}>{c} package</button>)}</div>
    <h2 id="list">{pickd || 'All products'}</h2>
    <div className="grid">{shown.map(p => <article key={p._id}>
      <img src={img(p)} alt={p.name} onClick={() => setView(p)} />
      <button className="heart" aria-label="Wishlist" aria-pressed={saved(p)} onClick={() => setWish(saved(p) ? wish.filter(w => w._id !== p._id) : [...wish, p])}>{saved(p) ? '♥' : '♡'}</button>
      <h3>{p.name}</h3><small>{p.brand} · {p.stock > 0 ? p.stock + ' available' : 'Out of stock'}</small>
      <p className="price">₹{p.rent}<small> /month</small></p>
      {p.options?.length > 0 && <select aria-label="Finish" onChange={e => set(p, 'color', e.target.value)}>{p.options.map(o => <option key={o}>{o}</option>)}</select>}
      <select aria-label="Tenure" onChange={e => set(p, 'tenure', +e.target.value)}>{p.tenures.map(t => <option key={t} value={t}>{t} months</option>)}</select>
      <button className="link" onClick={() => setView(p)}>View details</button>
      <button className="primary" disabled={p.stock < 1} onClick={() => add([p], p.name + ' added to cart')}>Add to cart</button>
    </article>)}</div>
    {!shown.length && <p>No products found.</p>}
    {view && <div className="overlay" onClick={() => setView(null)}><div className="modal" role="dialog" aria-label={view.name} onClick={e => e.stopPropagation()}>
      <img src={img(view)} alt={view.name} /><h2>{view.name}</h2><p>{view.description}</p><p>Security deposit ₹{view.deposit} (refundable)</p>
      {view.vendor?.name && <p>Sold by {view.vendor.name}. {view.vendor.services}</p>}
      <table><tbody>{view.tenures.map(t => <tr key={t}><td>{t} months</td><td>₹{t * view.rent} total rent</td></tr>)}</tbody></table>
      <button onClick={() => setView(null)}>Close</button></div></div>}
  </>;
}
