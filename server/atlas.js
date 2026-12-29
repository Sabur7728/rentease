// usage (from rentease folder): npm run atlas -- "cluster0.xxxxx.mongodb.net"   (or paste the whole Atlas string)
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

const envFile = fileURLToPath(new URL('.env', import.meta.url));
dotenv.config({ path: envFile });
const arg = (process.argv[2] || '').trim();
const host = arg.match(/@([^/?]+)/)?.[1] || arg.match(/[\w.-]+\.mongodb\.net/)?.[0];
const uri = arg.startsWith('mongodb://') ? arg : host &&
  `mongodb+srv://${encodeURIComponent(process.env.ATLAS_USER)}:${encodeURIComponent(process.env.ATLAS_PASS)}@${host}/rentease?retryWrites=true&w=majority`;
if (!uri) { console.log('Give your cluster address: npm run atlas -- "cluster0.xxxxx.mongodb.net"'); process.exit(1); }

try {
  const to = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 15000 }).asPromise();
  console.log('Connected to Atlas');
  const from = await mongoose.createConnection('mongodb://127.0.0.1:27017/rentease', { serverSelectionTimeoutMS: 5000 }).asPromise()
    .catch(() => console.log('Local MongoDB not running, nothing to copy'));
  if (from) {
    for (const { name } of await from.db.listCollections().toArray()) {
      const docs = await from.db.collection(name).find().toArray();
      if (docs.length) await to.db.collection(name).bulkWrite(docs.map(d => ({ replaceOne: { filter: { _id: d._id }, replacement: d, upsert: true } })));
      console.log(`Copied ${docs.length} ${name}`);
    }
    await from.close();
  }
  await to.close();
  const env = readFileSync(envFile, 'utf8').replace(/^MONGO_URI=.*$/m, () => 'MONGO_URI=' + uri);
  writeFileSync(envFile, env);
  console.log('Done. The app now uses Atlas. Run: npm run setup, then npm run dev');
} catch (e) {
  console.log('Failed: ' + e.message + '\nCheck the cluster address, password, and Atlas > Network Access.');
  process.exit(1);
}
