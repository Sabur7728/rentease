export default function Account({ page, user, go, wish, setWish, city }) {
  if (page === 'wishlist') return <><h2>My Wishlist</h2>{!wish.length && <p>No saved products. Tap the heart on a product.</p>}
    {wish.map(p => <div className="row" key={p._id}><span>{p.name}, ₹{p.rent}/month</span><span><button onClick={() => go('shop')}>Go to shop</button> <button onClick={() => setWish(wish.filter(w => w._id !== p._id))}>Remove</button></span></div>)}</>;
  if (page === 'settings') return <><h2>Settings</h2><p>Delivery city: {city || 'not selected'}. Change it from the top left.</p><button onClick={() => setWish([])}>Clear wishlist</button></>;
  return <><h2>My Account</h2><p>Name: {user.name}</p><p>Saved products: {wish.length}</p><button className="primary" onClick={() => go('my rentals')}>View my rentals</button></>;
}
