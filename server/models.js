import m from 'mongoose';
const id = ref => ({ type: m.Schema.Types.ObjectId, ref });
const make = (n, s) => m.model(n, new m.Schema(s, { timestamps: true }));
export const User = make('User', { name: { type: String, required: true }, email: { type: String, required: true, unique: true, lowercase: true },
  password: String, skill: String, services: String, role: { type: String, enum: ['user','vendor','admin'], default: 'user' }, blocked: Boolean });
export const Product = make('Product', { name: { type: String, required: true }, category: { type: String, enum: ['Furniture','Appliances','Electronics','Kitchen'], required: true },
  rent: { type: Number, required: true, min: 0 }, deposit: { type: Number, required: true, min: 0 }, tenures: [Number],
  stock: { type: Number, default: 1, min: 0 }, image: String, brand: String, description: String, approved: Boolean, options: [String], vendor: id('User') });
export const Area = make('Area', { city: { type: String, required: true, unique: true } });
export const Rental = make('Rental', { user: id('User'), product: id('Product'), vendor: id('User'), tenure: Number, rent: Number, deposit: Number,
  city: String, address: String, deliveryDate: Date, pickupDate: Date, status: { type: String, default: 'booked' },
  payment: { type: String, default: 'pay on delivery' }, color: String, autoRenew: Boolean, payments: [{ amount: Number, at: Date }], history: [{ status: String, at: Date }], damageNote: String, damageCharge: Number, claim: String });
export const Ticket = make('Ticket', { rental: id('Rental'), user: id('User'), vendor: id('User'), issue: String, status: { type: String, default: 'open' } });
