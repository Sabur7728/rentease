import { useEffect, useState } from 'react';
import { api } from './api';

export default function Header({ user, go, logout, count, q, setQ, city, setCity }) {
  const [areas, setAreas] = useState([]), [open, setOpen] = useState(false);
  useEffect(() => { api('areas').then(setAreas).catch(() => {}); }, []);
  const to = p => { setOpen(false); go(p); };
  return <header className="top">
    <div className="brand"><button className="logo" onClick={() => to('shop')}><i>R</i>RentEase</button>
      <select aria-label="City" value={city} onChange={e => setCity(e.target.value)}><option value="">Select city</option>{areas.map(a => <option key={a._id}>{a.city}</option>)}</select></div>
    <input className="search" aria-label="Search" placeholder="Search beds, sofas, fridges" value={q} onChange={e => setQ(e.target.value)} />
    {user ? <div className="menu"><button className="account" aria-expanded={open} onClick={() => setOpen(!open)}>👤 {user.name} ▾</button>
      {open && <div className="drop">
        {[['account', 'My Account'], ['my rentals', 'My Rentals'], ['maintenance', 'Maintenance'], ['wishlist', 'My Wishlist'], ['settings', 'Settings']].map(([p, t]) => <button key={p} onClick={() => to(p)}>{t}</button>)}
        <button onClick={() => { setOpen(false); logout(); }}>Logout</button></div>}</div>
      : <button className="account" onClick={() => to('login')}>Login</button>}
    <button className="cart" aria-label="Cart" onClick={() => to(user ? 'cart' : 'login')}>🛒<b>{count}</b></button>
  </header>;
}
