import 'dotenv/config';
import express from 'express';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Product, Area, Rental, Ticket } from './models.js';

const app = express();
app.use(cors(), express.json());
const h = fn => (req, res) => fn(req, res).catch(e => res.status(400).json({ error: e.message }));
const fail = msg => { throw new Error(msg); };
const auth = (...roles) => async (req, res, next) => {
  try {
    const { id } = jwt.verify((req.headers.authorization || '').split(' ')[1], process.env.JWT_SECRET);
    req.user = await User.findById(id);
    if (!req.user || req.user.blocked) return res.status(401).json({ error: 'Account not allowed' });
    if (roles.length && !roles.includes(req.user.role)) return res.status(403).json({ error: 'Access denied' });
    next();
  } catch { res.status(401).json({ error: 'Please login' }); }
};
const staff = auth('vendor','admin'), admin = auth('admin');
const own = u => u.role === 'admin' ? {} : { vendor: u._id };
const session = u => ({ token: jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' }), user: { name: u.name, role: u.role } });

app.post('/api/register', h(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!password || password.length < 6) fail('Password must be at least 6 characters');
  if (await User.findOne({ email: String(email).toLowerCase() })) fail('Email already registered');
  res.json(session(await User.create({ name, email, password: await bcrypt.hash(password, 10), role: role === 'vendor' ? 'vendor' : 'user' })));
}));
app.post('/api/login', h(async (req, res) => {
  const u = await User.findOne({ email: String(req.body.email).toLowerCase() });
  if (!u || u.blocked || !await bcrypt.compare(String(req.body.password), u.password)) fail('Invalid email or password');
  res.json(session(u));
}));

app.get('/api/products', h(async (req, res) => res.json(await Product.find({ approved: { $ne: false } }).sort('name').populate('vendor', 'name skill services'))));
app.get('/api/areas', h(async (req, res) => res.json(await Area.find())));
const fields = b => Object.fromEntries(['name','category','rent','deposit','tenures','stock','image','brand','description','options'].filter(k => b[k] !== undefined).map(k => [k, b[k]]));
app.get('/api/inventory', staff, h(async (req, res) => res.json(await Product.find(own(req.user)))));
app.post('/api/products', staff, h(async (req, res) => res.json(await Product.create({ ...fields(req.body), vendor: (req.user.role === 'admin' && (await User.findOne({ role: 'vendor' }))?._id) || req.user._id, approved: req.user.role === 'admin' }))));
app.put('/api/products/:id', staff, h(async (req, res) => res.json(await Product.findOneAndUpdate({ _id: req.params.id, ...own(req.user) }, { ...fields(req.body), ...(req.user.role !== 'admin' && { approved: false }) }, { new: true, runValidators: true }) || fail('Not found'))));
app.delete('/api/products/:id', staff, h(async (req, res) => res.json(await Product.findOneAndDelete({ _id: req.params.id, ...own(req.user) }) || fail('Not found'))));

app.post('/api/checkout', auth('user'), h(async (req, res) => {
  const { items, city, address, deliveryDate } = req.body;
  if (!items?.length || !address) fail('Cart and address are required');
  if (!await Area.findOne({ city })) fail('We do not serve this city yet');
  if (!(new Date(deliveryDate) > new Date())) fail('Choose a future delivery date');
  const made = [];
  try {
    for (const i of items) {
      // atomic decrement keeps inventory accurate
      const p = await Product.findOneAndUpdate({ _id: i.id, stock: { $gt: 0 }, approved: { $ne: false }, tenures: i.tenure }, { $inc: { stock: -1 } });
      if (!p) fail('An item is out of stock');
      const end = new Date(deliveryDate); end.setMonth(end.getMonth() + i.tenure);
      made.push(await Rental.create({ user: req.user._id, product: p._id, vendor: p.vendor, tenure: i.tenure, rent: Math.round(p.rent * (items.length >= 3 ? 0.9 : 1)), color: i.color, history: [{ status: 'booked', at: new Date() }], deposit: p.deposit, city, address, deliveryDate, pickupDate: end }));
    }
  } catch (e) {
    for (const r of made) { await Product.findByIdAndUpdate(r.product, { $inc: { stock: 1 } }); await r.deleteOne(); }
    throw e;
  }
  res.json(made);
}));
const list = (Model, q) => Model.find(q).sort('-createdAt').populate('user', 'name email').populate(Model === Rental ? 'product' : { path: 'rental', populate: 'product' });
app.get('/api/business', staff, (req, res) => res.json({ name: req.user.name, skill: req.user.skill, services: req.user.services }));
app.put('/api/business', staff, h(async (req, res) => { const { name, skill, services } = req.body; await req.user.set({ name, skill, services }).save(); res.json({ ok: true }); }));
async function renew() {
  for (const r of await Rental.find({ status: 'active', autoRenew: true, pickupDate: { $lt: new Date() } })) {
    const d = new Date(r.pickupDate); d.setMonth(d.getMonth() + 1); r.pickupDate = d; r.tenure += 1; await r.save();
  }
}
app.get('/api/rentals', auth(), h(async (req, res) => await renew() || res.json(await list(Rental, req.user.role === 'user' ? { user: req.user._id } : own(req.user)))));

app.patch('/api/rentals/:id', auth(), h(async (req, res) => {
  const { action, months, note, charge, date } = req.body, u = req.user, isUser = u.role === 'user';
  const r = await Rental.findOne({ _id: req.params.id, ...(isUser ? { user: u._id } : own(u)) }) || fail('Not found');
  const need = (...s) => s.includes(r.status) || fail('Not possible in current status');
  if (u.role === 'admin' && action !== 'resolve') fail('Orders are operated from the User panel');
  let restock = false;
  if (action === 'cancel') { need('booked','confirmed'); r.status = 'cancelled'; restock = true; }
  else if (action === 'extend') { need('active'); if (!(Number.isInteger(months) && months > 0 && months <= 24)) fail('Enter 1 to 24 months');
    const d = new Date(r.pickupDate); d.setMonth(d.getMonth() + months); r.pickupDate = d; r.tenure += months; }
  else if (action === 'return') { need('active'); if (!date) fail('Choose pickup date'); r.status = 'return requested'; r.pickupDate = date; }
  else if (action === 'dispute' && isUser) { if (r.claim !== 'raised') fail('No claim to dispute'); r.claim = 'disputed'; }
  else if (action === 'autorenew' && isUser) { need('active'); r.autoRenew = !r.autoRenew; }
  else if (action === 'pay' && isUser) { need('active'); if (r.payments.length >= r.tenure) fail('All months are paid'); r.payments.push({ amount: r.rent, at: new Date() }); }
  else if (isUser) fail('Access denied');
  else if (action === 'confirm') { need('booked'); r.status = 'confirmed'; }
  else if (action === 'ship') { need('confirmed'); r.status = 'on the way'; }
  else if (action === 'deliver') { need('on the way'); r.status = 'active'; r.payment = 'paid'; }
  else if (action === 'schedule') { need('booked','confirmed','on the way','active','return requested'); r[['booked','confirmed','on the way'].includes(r.status) ? 'deliveryDate' : 'pickupDate'] = date || fail('Choose a date'); }
  else if (action === 'pickup') { need('active','return requested'); r.status = 'returned'; restock = true; }
  else if (action === 'damage') { need('returned'); r.damageNote = note; r.damageCharge = Number(charge) || 0; r.claim = 'raised'; }
  else if (action === 'resolve' && u.role === 'admin') r.claim = 'resolved';
  else fail('Unknown action');
  if (r.isModified('status')) r.history.push({ status: r.status, at: new Date() });
  r.increment(); await r.save(); // version check stops double restock
  if (restock) await Product.findByIdAndUpdate(r.product, { $inc: { stock: 1 } });
  res.json(r);
}));

app.get('/api/tickets', auth(), h(async (req, res) => res.json(await list(Ticket, req.user.role === 'user' ? { user: req.user._id } : own(req.user)))));
app.post('/api/tickets', auth('user'), h(async (req, res) => {
  const r = await Rental.findOne({ _id: req.body.rental, user: req.user._id, status: 'active' }) || fail('Active rental not found');
  res.json(await Ticket.create({ rental: r._id, user: req.user._id, vendor: r.vendor, issue: req.body.issue }));
}));
app.patch('/api/tickets/:id', staff, h(async (req, res) => res.json(await Ticket.findOneAndUpdate({ _id: req.params.id, ...own(req.user) }, { status: 'resolved' }) || fail('Not found'))));

app.get('/api/users', admin, h(async (req, res) => res.json(await User.find().select('-password'))));
app.patch('/api/users/:id', admin, h(async (req, res) => {
  if (req.params.id === String(req.user._id)) fail('You cannot block yourself');
  res.json(await User.findByIdAndUpdate(req.params.id, { blocked: !!req.body.blocked }).select('-password'));
}));
app.patch('/api/products/:id/approval', admin, h(async (req, res) => res.json(await Product.findByIdAndUpdate(req.params.id, { approved: !!req.body.approved }))));
app.post('/api/users', admin, h(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!password || password.length < 6) fail('Password must be at least 6 characters');
  await User.create({ name, email, role, password: await bcrypt.hash(password, 10) }); res.json({ ok: true });
}));
app.delete('/api/users/:id', admin, h(async (req, res) => {
  const id = req.params.id;
  if (id === String(req.user._id)) fail('You cannot delete yourself');
  if (await Rental.exists({ $or: [{ user: id }, { vendor: id }] }) || await Product.exists({ vendor: id })) fail('This account has products or rentals. Block it instead.');
  res.json(await User.findByIdAndDelete(id));
}));
app.post('/api/areas', admin, h(async (req, res) => res.json(await Area.create({ city: req.body.city }))));
app.delete('/api/areas/:id', admin, h(async (req, res) => res.json(await Area.findByIdAndDelete(req.params.id))));
app.get('/api/reports', staff, h(async (req, res) => {
  const all = await Rental.find(own(req.user)).populate('product', 'name');
  const live = all.filter(r => r.status === 'active'), top = {};
  all.forEach(r => { const n = r.product?.name || 'Removed'; top[n] = (top[n] || 0) + 1; });
  res.json({ 'Total orders': all.length, 'Active rentals': live.length, 'Monthly revenue (₹)': live.reduce((s, r) => s + r.rent, 0),
    Returned: all.filter(r => r.status === 'returned').length, 'Damage claims': all.filter(r => r.claim).length,
    'Deposit held (₹)': live.reduce((s, r) => s + r.deposit, 0),
    'Average tenure (months)': all.length ? Math.round(all.reduce((s, r) => s + r.tenure, 0) / all.length) : 0,
    'Payments collected (₹)': all.flatMap(r => r.payments).reduce((s, p) => s + p.amount, 0),
    'Most rented': Object.entries(top).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None' });
}));

const dist = fileURLToPath(new URL('../client/dist', import.meta.url));
if (existsSync(dist)) app.use(express.static(dist));
mongoose.connect(process.env.MONGO_URI).then(() => app.listen(process.env.PORT, () => console.log('API on port ' + process.env.PORT)))
  .catch(e => { console.error(e.message); process.exit(1); });
