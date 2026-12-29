import { useEffect, useState } from 'react';
import { api } from './api';

export default function Cart({ cart, setCart, run, city }) {
  const [areas, setAreas] = useState([]);
  useEffect(() => { run(async () => setAreas(await api('areas'))); }, []);
  const off = cart.length >= 3 ? 0.9 : 1, rent = cart.reduce((s, c) => s + Math.round(c.rent * off), 0), dep = cart.reduce((s, c) => s + c.deposit, 0);
  const submit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
    if (await run(() => api('checkout', 'POST', { ...f, items: cart.map(c => ({ id: c._id, tenure: c.tenure, color: c.color })) }), 'Order placed. See My rentals.')) setCart([]); };
  if (!cart.length) return <p>Your cart is empty. Add items from the shop.</p>;
  return <>
    {cart.map((c, i) => <div className="row" key={i}><span>{c.name} {c.color}, {c.tenure} months, ₹{c.rent}/month</span><button onClick={() => setCart(cart.filter((_, x) => x !== i))}>Remove</button></div>)}
    <p><b>Monthly rent ₹{rent}, refundable deposit ₹{dep}{off < 1 && ' (10% bundle discount applied)'}</b></p>
    <form className="box" onSubmit={submit}>
      <select name="city" key={areas.length} defaultValue={city || undefined}>{areas.map(a => <option key={a._id}>{a.city}</option>)}</select>
      <textarea name="address" placeholder="Delivery address" required />
      <label>Delivery date<input type="date" name="deliveryDate" required /></label>
      <button className="primary">Place order (pay on delivery)</button>
    </form>
  </>;
}
