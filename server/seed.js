import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Product, Area, Rental } from './models.js';
await mongoose.connect(process.env.MONGO_URI);
// safe to run again: adds what is missing and keeps your orders and products
const password = await bcrypt.hash('123456', 10);
const up = (M, q, u) => M.findOneAndUpdate(q, u, { upsert: true, new: true });
const [, v] = [];
const acc = {};
for (const [name, e, role] of [['Admin','admin','admin'],['User','user','vendor'],['Customer','customer','user']])
  acc[role] = await up(User, { email: e + '@rentease.com' }, { $set: { role, password, blocked: false }, $setOnInsert: { name } });
for (const [name, category, rent, deposit, img, brand, description] of [['Teakwood Queen Bed', 'Furniture', 899, 2000, 'bed', 'UrbanOak', 'Sheesham finish queen bed with headboard. 78 x 60 inch.'], ['3-Seater Fabric Sofa', 'Furniture', 749, 1500, 'sofa', 'CasaNest', 'High-density foam seats with washable covers.'], ['Work From Home Desk', 'Furniture', 299, 600, 'table', 'UrbanOak', '4 ft desk with drawer unit and cable space.'], ['2-Door Wardrobe', 'Furniture', 449, 1000, 'wardrobe', 'CasaNest', 'Hanging rail, four shelves and lockable doors.'], ['Double Door Refrigerator 253 L', 'Appliances', 699, 2000, 'fridge', 'CoolMax', 'Frost free, 3 star, toughened glass shelves.'], ['Front Load Washer 7 kg', 'Appliances', 649, 1800, 'washer', 'AquaSpin', '1200 RPM with quick wash. Installation included.'], ['43 inch Smart TV', 'Electronics', 799, 2500, 'tv', 'Visio', '4K display, streaming apps and two HDMI ports.'], ['1.5 Ton Inverter AC', 'Appliances', 1299, 3500, 'ac', 'CoolMax', '3 star split AC. Installation and one service included.'], ['Business Laptop 14 inch', 'Electronics', 1499, 4000, 'laptop', 'Visio', 'Core i5 laptop with 16 GB RAM and charger.'], ['Microwave Oven 25 L', 'Kitchen', 399, 900, 'microwave', 'CoolMax', 'Convection microwave with auto cook menus.'], ['RO Water Purifier', 'Kitchen', 349, 800, 'purifier', 'AquaSpin', 'RO and UV purifier. Filter service included.']])
  await up(Product, { name }, { $set: { category }, $setOnInsert: { rent, deposit, brand, description, image: `/images/${img}.svg`, tenures: [3,6,12], stock: 5, vendor: acc.vendor._id } });
for (const city of ['Pune','Mumbai','Latur','Nanded','Udgir']) await up(Area, { city }, { city });
await User.updateOne({ _id: acc.vendor._id, skill: null }, { skill: 'Furniture and appliance rental', services: 'Delivery, installation, maintenance, pickup' });
await Product.updateMany({ category: 'Furniture', 'options.0': { $exists: false } }, { options: ['Walnut', 'Teak', 'White'] });
await Product.updateMany({ vendor: { $nin: await User.find({ role: 'vendor' }).distinct('_id') } }, { vendor: acc.vendor._id });
for (const r of await Rental.find().populate('product')) if (r.product) await Rental.updateOne({ _id: r._id }, { vendor: r.product.vendor });
console.log('Seeded'); await mongoose.disconnect();
