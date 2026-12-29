import { useEffect, useState } from 'react';
import { api } from './api';

export default function Manage({ role, run, section }) {
  const [d, setD] = useState({ items: [], report: {}, users: [], areas: [] }), [edit, setEdit] = useState(null);
  const admin = role === 'admin';
  const load = () => run(async () => setD({ items: await api('inventory'), report: await api('reports'), areas: await api('areas'), biz: await api('business'), users: admin ? await api('users') : [] }));
  useEffect(() => { load(); }, []);
  const act = async fn => { const ok = await run(fn, 'Saved'); if (ok) load(); return ok; };
  const send = async (e, path, method, map = f => f) => { e.preventDefault(); const form = e.target;
    const ok = await act(() => api(path, method, map(Object.fromEntries(new FormData(form))))); if (ok) { form.reset(); setEdit(null); } };
  const tenures = f => ({ ...f, tenures: f.tenures.split(',').map(Number).filter(n => n > 0), options: f.options.split(',').map(x => x.trim()).filter(Boolean) });

  if (section === 'dashboard') return <><h2>Reports and analytics</h2>
    <div className="grid">{Object.entries(d.report).map(([k, v]) => <article className="stat" key={k}><small>{k}</small><p className="price">{v}</p></article>)}</div></>;

  if (section === 'business') return <><h2>Business profile</h2>
    <form className="box" key={d.biz?.name} onSubmit={e => send(e, 'business', 'PUT')}>
      <label>Name<input name="name" defaultValue={d.biz?.name} required /></label>
      <label>Skill type<input name="skill" defaultValue={d.biz?.skill} /></label>
      <label>Services offered<textarea name="services" defaultValue={d.biz?.services} /></label>
      <button className="primary">Save profile</button></form>
    <h2>Product list and pricing</h2>{d.items.map(p => <div className="row" key={p._id}><span>{p.name}</span><span>₹{p.rent}/month, deposit ₹{p.deposit}</span></div>)}</>;

  if (section === 'service areas') return <><h2>Service areas</h2>
    <form className="filters" onSubmit={e => send(e, 'areas', 'POST')}><input name="city" placeholder="New city" required /><button className="primary">Add city</button></form>
    {d.areas.map(a => <div className="row" key={a._id}><span>{a.city}</span><button onClick={() => act(() => api('areas/' + a._id, 'DELETE'))}>Remove</button></div>)}</>;

  if (section === 'users') return <><h2>Accounts</h2>
    <form className="box" onSubmit={e => send(e, 'users', 'POST')}>
      <input name="name" placeholder="Name" required /><input name="email" type="email" placeholder="Email" required />
      <input name="password" type="password" placeholder="Password" required />
      <select name="role"><option value="user">Customer</option><option value="vendor">User (lists products)</option></select>
      <button className="primary">Add account</button></form>
    {d.users.map(u => <div className="row" key={u._id}><span>{u.name}, {u.email} <span className="tag">{{ user: 'Customer', vendor: 'User', admin: 'Admin' }[u.role]}</span></span>
      {u.role !== 'admin' && <span><button onClick={() => act(() => api('users/' + u._id, 'PATCH', { blocked: !u.blocked }))}>{u.blocked ? 'Unblock' : 'Block'}</button> <button onClick={() => act(() => api('users/' + u._id, 'DELETE'))}>Delete</button></span>}</div>)}</>;

  return <><h2>{edit ? 'Edit product' : 'List a product'}</h2>
    <form className="box" key={edit?._id || 'new'} onSubmit={e => send(e, edit ? 'products/' + edit._id : 'products', edit ? 'PUT' : 'POST', tenures)}>
      <input name="name" placeholder="Name" defaultValue={edit?.name} required />
      <select name="category" defaultValue={edit?.category}><option>Furniture</option><option>Appliances</option><option>Electronics</option><option>Kitchen</option></select>
      {['rent', 'deposit', 'stock'].map(k => <label key={k}>{k}<input name={k} type="number" min="0" defaultValue={edit?.[k]} required /></label>)}
      <label>Tenure months (comma separated)<input name="tenures" defaultValue={edit?.tenures.join(',') || '3,6,12'} required /></label>
      <input name="options" placeholder="Finishes, comma separated (Walnut,Teak)" defaultValue={edit?.options?.join(',')} />
      <input name="brand" placeholder="Brand" defaultValue={edit?.brand} />
      <textarea name="description" placeholder="Description" defaultValue={edit?.description} />
      <input name="image" placeholder="Image URL or /images/photo.jpg" defaultValue={edit?.image} />
      <button className="primary">Save product</button>
      {edit && <button type="button" onClick={() => setEdit(null)}>Cancel edit</button>}
    </form>
    <h2>{admin ? 'All products' : 'My products'}</h2>
    {d.items.map(p => <div className="row" key={p._id}><span>{p.name}, ₹{p.rent}, {p.stock} available <span className="tag">{p.approved === false ? 'Not approved' : 'Live'}</span></span><span>
      {admin && <button onClick={() => act(() => api(`products/${p._id}/approval`, 'PATCH', { approved: p.approved === false }))}>{p.approved === false ? 'Approve' : 'Hide'}</button>}{' '}
      <button onClick={() => setEdit(p)}>Edit</button> <button onClick={() => act(() => api('products/' + p._id, 'DELETE'))}>Delete</button></span></div>)}
  </>;
}
