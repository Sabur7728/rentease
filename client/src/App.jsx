import { useEffect, useState } from 'react';
import { api } from './api';
import Shop from './Shop.jsx';
import Rentals from './Rentals.jsx';
import Manage from './Manage.jsx';
import Cart from './Cart.jsx';
import Header from './Header.jsx';
import { Slider, Sections } from './Home.jsx';
import Account from './Account.jsx';

const read = key => { try { return JSON.parse((key === 're_user' ? sessionStorage : localStorage).getItem(key)); } catch { return null; } };

const PANELS = {
  user: { title: 'Customer panel', menu: ['shop', 'cart', 'my rentals', 'maintenance', 'account', 'wishlist', 'settings'] },
  vendor: { title: 'User panel', menu: ['dashboard', 'products', 'orders', 'maintenance', 'business'] },
  admin: { title: 'Admin panel', menu: ['dashboard', 'products', 'orders', 'maintenance', 'users', 'service areas'] }
};

export default function App() {
  const [user, setUser] = useState(() => { const u = read('re_user'); return PANELS[u?.role] ? u : null; });
  const [page, setPage] = useState(() => user ? PANELS[user.role].menu[0] : 'shop');
  const [cart, setCart] = useState(() => { const c = read('re_cart'); return Array.isArray(c) ? c : []; });
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState(''), [city, setCity] = useState(() => read('re_city') || '');
  const [wish, setWish] = useState(() => { const w = read('re_wish'); return Array.isArray(w) ? w : []; });
  useEffect(() => localStorage.setItem('re_wish', JSON.stringify(wish)), [wish]);
  useEffect(() => localStorage.setItem('re_city', JSON.stringify(city)), [city]);
  useEffect(() => localStorage.setItem('re_cart', JSON.stringify(cart)), [cart]);
  const run = async (fn, ok) => { try { await fn(); setMsg(ok || ''); return true; } catch (e) { setMsg(e.message); return false; } };
  const go = p => { setPage(p); setMsg(''); };
  const logout = () => { sessionStorage.removeItem('re_token'); sessionStorage.removeItem('re_user'); setUser(null); setCart([]); go('shop'); };
  const menu = user ? PANELS[user.role].menu : ['shop', 'login'];
  return <div className={!user || user.role === 'user' ? 'store' : 'panel ' + user.role}>
    {!user || user.role === 'user' ? <Header user={user} go={go} logout={logout} count={cart.length} q={q} setQ={v => { setQ(v); if (page !== 'shop') go('shop'); }} city={city} setCity={setCity} /> :
    <header><b>RentEase <small>{PANELS[user.role].title}</small></b><nav>
      {menu.map(t => <button key={t} className={page === t ? 'on' : ''} onClick={() => go(t)}>{t}</button>)}
      <button onClick={logout}>logout {user.name}</button>
    </nav></header>}
    <main>
      {msg && <p className="msg" role="status">{msg}</p>}
      {page === 'shop' && (!user || user.role === 'user') && <><Slider /><Shop user={user} cart={cart} setCart={setCart} setMsg={setMsg} q={q} wish={wish} setWish={setWish} /><Sections setQ={setQ} go={p => user ? go(p) : go('login')} /></>}
      {page === 'login' && <Login run={run} done={u => { setUser(u); go(PANELS[u.role].menu[0]); }} />}
      {page === 'cart' && <Cart cart={cart} setCart={setCart} run={run} city={city} />}
      {['account', 'wishlist', 'settings'].includes(page) && <Account page={page} user={user} go={go} wish={wish} setWish={setWish} city={city} setCity={setCity} />}
      {['my rentals', 'orders', 'maintenance'].includes(page) && <Rentals key={page} role={user.role} run={run} section={page} />}
      {['business', 'dashboard', 'products', 'users', 'service areas'].includes(page) && <Manage key={page} role={user.role} run={run} section={page} />}
    </main>
  </div>;
}

function Login({ run, done }) {
  const [reg, setReg] = useState(false), [show, setShow] = useState(false), [busy, setBusy] = useState(false);
  const send = async (path, body) => { setBusy(true); await run(async () => {
    const d = await api(path, 'POST', body);
    sessionStorage.setItem('re_token', d.token); sessionStorage.setItem('re_user', JSON.stringify(d.user)); done(d.user);
  }); setBusy(false); };
  const submit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); send(reg ? 'register' : 'login', { ...f, email: f.email.trim() }); };
  return <form className="box login" onSubmit={submit}>
    <h2>{reg ? 'Create account' : 'Login'}</h2>
    {reg && <><input name="name" placeholder="Name" required /><select name="role"><option value="user">Customer (I want to rent)</option><option value="vendor">User (I want to list products)</option></select></>}
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type={show ? 'text' : 'password'} placeholder="Password (6+ characters)" required />
    <label><input type="checkbox" onChange={e => setShow(e.target.checked)} /> Show password</label>
    <button className="primary" disabled={busy}>{busy ? 'Please wait' : reg ? 'Create account' : 'Login'}</button>
    <button type="button" onClick={() => setReg(!reg)}>{reg ? 'I have an account' : 'New here? Register'}</button>
    {!reg && <><small>Demo login, one click:</small><div className="filters">{['customer', 'user', 'admin'].map(n => <button type="button" key={n} disabled={busy} onClick={() => send('login', { email: n + '@rentease.com', password: '123456' })}>{n}</button>)}</div></>}
  </form>;
}
