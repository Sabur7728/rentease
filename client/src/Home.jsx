import { useEffect, useRef, useState } from 'react';
import { api } from './api';

const jump = id => document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });
const SLIDES = [
  ['Move in without buying', 'Beds, sofas and wardrobes on monthly rent', 'sofa', '#fdeee4'],
  ['Stay cool, pay monthly', 'Air conditioners, fridges and washers', 'ac', '#e6f2ee'],
  ['Set up your study corner', 'Desks and laptops for work and college', 'laptop', '#eceafb'],
  ['10% off on packages', 'Rent 3 or more items together', 'wardrobe', '#fdeceb']];

export function Slider() {
  const [i, setI] = useState(0), [pause, setPause] = useState(false);
  const move = n => setI(x => (x + n + SLIDES.length) % SLIDES.length);
  useEffect(() => { if (pause) return; const t = setInterval(() => move(1), 4000); return () => clearInterval(t); }, [pause]);
  return <div className="slider" onMouseEnter={() => setPause(true)} onMouseLeave={() => setPause(false)}>
    <div className="track" style={{ transform: `translateX(-${i * 100}%)` }}>{SLIDES.map(([h, p, img, bg]) => <div className="slide" key={h} style={{ background: bg }}>
      <div><h2>{h}</h2><p>{p}</p><button className="primary" onClick={() => jump(img === 'wardrobe' ? '.bundles' : '#list')}>Rent now</button></div>
      <img src={`/images/${img}.svg`} alt="" /></div>)}</div>
    <button className="arrow left" aria-label="Previous slide" onClick={() => move(-1)}>‹</button>
    <button className="arrow right" aria-label="Next slide" onClick={() => move(1)}>›</button>
    <div className="dots">{SLIDES.map((s, n) => <button key={n} aria-label={'Slide ' + (n + 1)} className={n === i ? 'sel' : ''} onClick={() => setI(n)} />)}</div>
  </div>;
}

export function Sections({ go, setQ }) {
  const [items, setItems] = useState([]), row = useRef();
  useEffect(() => { api('products').then(setItems).catch(() => {}); }, []);
  const slide = d => row.current.scrollBy({ left: d * 300, behavior: 'smooth' });
  const min = items.length ? Math.min(...items.map(p => p.rent)) : null;
  return <>
    <h2 className="title">Latest & <em>Trending</em></h2>
    <div className="rail"><button className="arrow left" aria-label="Scroll left" onClick={() => slide(-1)}>‹</button>
      <div className="scroll" ref={row}>{items.slice().reverse().map(p => <button key={p._id} className="trend" onClick={() => { setQ(p.name); jump('#list'); }}>
        <img src={p.image || '/images/table.svg'} alt="" /><b>{p.name}</b><span>₹{p.rent}/mo</span></button>)}</div>
      <button className="arrow right" aria-label="Scroll right" onClick={() => slide(1)}>›</button></div>

    <div className="banner"><div><h2>Checkout <em>our Packages</em></h2>{min && <p>Items from ₹{min}/mo, 10% off on 3 or more</p>}<button className="primary" onClick={() => jump('.bundles')}>Rent packages now ↗</button></div>
      <div className="collage">{['wardrobe', 'sofa', 'washer', 'fridge'].map(n => <img key={n} src={`/images/${n}.svg`} alt="" />)}</div></div>

    <h2 className="title">Why <em>rent with RentEase</em></h2>
    <div className="compare"><table><thead><tr><th></th><th>Buying</th><th>EMI</th><th>RentEase</th></tr></thead><tbody>
      {[['No lump sum payment', 0, 1], ['Monthly payment', 0, 1], ['Maintenance requests', 0, 0], ['Easy return', 0, 0], ['Flexible tenure', 0, 0]].map(([t, a, b]) => <tr key={t}><td>{t}</td>{[a, b, 1].map((v, n) => <td key={n} className={v ? 'yes' : 'no'}>{v ? '✓' : '✗'}</td>)}</tr>)}</tbody></table></div>

    <div className="perks">{[['🛠️', 'Maintenance support'], ['📅', 'Flexible tenure'], ['🔄', 'Easy returns'], ['🚚', 'Scheduled delivery'], ['✅', 'Track your order']].map(([i, t]) => <div key={t}><span>{i}</span><b>{t}</b></div>)}</div>

    <div className="banner biz"><div><small>RENTEASE FOR BUSINESS</small><h2>One rental partner for <em>every space</em></h2><p>Furnish offices, hostels and flats.</p></div>
      <div className="collage">{['table', 'laptop', 'purifier', 'microwave'].map(n => <img key={n} src={`/images/${n}.svg`} alt="" />)}</div></div>

    <footer>
      <div><h3>RENTEASE</h3><button onClick={() => jump('.slider')}>Home</button><button onClick={() => jump('.explore')}>Categories</button><button onClick={() => jump('.bundles')}>Packages</button></div>
      <div><h3>MY ACCOUNT</h3><button onClick={() => go('my rentals')}>My rentals</button><button onClick={() => go('maintenance')}>Maintenance</button><button onClick={() => go('wishlist')}>Wishlist</button></div>
      <div><h3>POLICIES</h3><p>Deposit is refundable. Orders can be cancelled before they are on the way.</p></div>
      <small>© 2026 RentEase. Student project.</small>
    </footer>
    <button className="help" onClick={() => go('maintenance')}>💬 Need help?</button>
  </>;
}
