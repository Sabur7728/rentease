import { useEffect, useState } from 'react';
import { api, day } from './api';
import { ask as prompted } from './ask';

export default function Rentals({ role, run, section }) {
  const [rentals, setRentals] = useState([]), [tickets, setTickets] = useState([]);
  const load = () => run(async () => { setRentals(await api('rentals')); setTickets(await api('tickets')); });
  useEffect(() => { load();
    const t = setInterval(() => api('rentals').then(setRentals).catch(() => {}), 5000); // live order status
    return () => clearInterval(t);
  }, []);
  const act = async (fn) => { if (await run(fn, 'Saved')) load(); };
  const patch = (r, body) => act(() => api('rentals/' + r._id, 'PATCH', body));
  const ask = async (text, fn, type) => { const v = await prompted(text, type); if (v) fn(v); };
  const isUser = role === 'user', lister = role === 'vendor';
  return <>
    {section !== 'maintenance' && <>
    <h2>{isUser ? 'Active rentals and history' : 'Orders, deliveries and returns'}</h2>
    {!rentals.length && <p>No rentals yet.</p>}
    {rentals.map(r => <div className="box wide" key={r._id}>
      <b>{r.product?.name || 'Removed product'}</b> <span className="tag">{{ booked: 'order placed', confirmed: 'order confirmed', active: 'delivered' }[r.status] || r.status}</span>
      {r.status !== 'cancelled' && <ol className="steps">{['booked', 'confirmed', 'on the way', 'active', 'return requested', 'returned'].map((x, i, a) => <li key={x} className={i <= a.indexOf(r.status) ? 'done' : ''}>{['Ordered', 'Confirmed', 'On the way', 'Delivered', 'Return', 'Closed'][i]}</li>)}</ol>}
      <p>₹{r.rent}/month, {r.tenure} months. Delivery {day(r.deliveryDate)}, pickup {day(r.pickupDate)}. Payment: {r.payment}</p>
      <p>{!isUser && r.user?.name + ': '}{r.address}, {r.city}</p>
      {r.color && <p>Finish: {r.color}</p>}
      <p><small>Tracking: {r.history?.map(x => `${x.status} ${day(x.at)}`).join(' → ')}</small></p>
      {r.status === 'active' && <p>Paid {r.payments?.length || 0} of {r.tenure} months. Auto-renew {r.autoRenew ? 'on' : 'off'}.
        {r.product?.category !== 'Furniture' && ` Device status (simulated): ${tickets.some(t => t.rental?._id === r._id && t.status === 'open') ? 'needs service' : 'healthy'}`}</p>}
      {isUser && r.status === 'active' && <div className="filters">
        <button className="primary" onClick={() => patch(r, { action: 'pay' })}>Pay this month (demo)</button>
        <button onClick={() => patch(r, { action: 'autorenew' })}>Turn auto-renew {r.autoRenew ? 'off' : 'on'}</button></div>}
      {r.claim && <p>Damage: {r.damageNote}, ₹{r.damageCharge} ({r.claim})</p>}
      <div className="filters">
        {role !== 'admin' && ['booked', 'confirmed'].includes(r.status) && <button onClick={() => patch(r, { action: 'cancel' })}>Cancel</button>}
        {role !== 'admin' && r.status === 'active' && <>
          <button onClick={() => ask('Extend by how many months?', v => patch(r, { action: 'extend', months: +v }), 'number')}>Extend</button>
          <button onClick={() => ask('Pickup date', date => patch(r, { action: 'return', date }), 'date')}>Schedule return</button>
          {isUser && <button onClick={() => ask('Describe the problem', issue => act(() => api('tickets', 'POST', { rental: r._id, issue })))}>Request maintenance</button>}
        </>}
        {isUser && r.claim === 'raised' && <button onClick={() => patch(r, { action: 'dispute' })}>Dispute charge</button>}
        {role === 'admin' && ['raised', 'disputed'].includes(r.claim) && <button onClick={() => patch(r, { action: 'resolve' })}>Resolve claim</button>}
        {lister && <>
          {r.status === 'booked' && <button className="primary" onClick={() => patch(r, { action: 'confirm' })}>Confirm order</button>}
          {r.status === 'confirmed' && <button className="primary" onClick={() => patch(r, { action: 'ship' })}>Mark on the way</button>}
          {r.status === 'on the way' && <button className="primary" onClick={() => patch(r, { action: 'deliver' })}>Mark delivered</button>}
          {['booked', 'confirmed', 'on the way', 'active', 'return requested'].includes(r.status) && <button onClick={() => ask('New date', date => patch(r, { action: 'schedule', date }), 'date')}>Reschedule</button>}
          {['active', 'return requested'].includes(r.status) && <button onClick={() => patch(r, { action: 'pickup' })}>Mark picked up</button>}
          {r.status === 'returned' && !r.claim && <button onClick={() => ask('Damage details', note => ask('Charge in ₹', charge => patch(r, { action: 'damage', note, charge })))}>Report damage</button>}
        </>}
      </div>
    </div>)}
    </>}
    {section === 'maintenance' && <>
    <h2>Maintenance requests</h2>
    {!tickets.length && <p>No requests.</p>}
    {tickets.map(t => <div className="row" key={t._id}><span>{t.rental?.product?.name}: {t.issue} ({t.status})</span>
      {!isUser && t.status === 'open' && <button onClick={() => act(() => api('tickets/' + t._id, 'PATCH'))}>Resolve</button>}</div>)}
    </>}
  </>;
}
