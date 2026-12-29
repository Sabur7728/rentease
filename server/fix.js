import 'dotenv/config';
import mongoose from 'mongoose';
import { User, Product, Rental, Ticket } from './models.js';

await mongoose.connect(process.env.MONGO_URI);
const u = await User.findOne({ email: 'user@rentease.com' });
for (const M of [Product, Rental, Ticket]) await M.updateMany({}, { vendor: u._id });
console.log('Done');
await mongoose.disconnect();