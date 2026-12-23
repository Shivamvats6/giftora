import dns from 'node:dns';
import mongoose from 'mongoose';
dns.setServers(['8.8.8.8', '1.1.1.1']);

const uri = process.env.ADMIN_URI;
if (!uri) throw new Error('ADMIN_URI set karo (shivamvats_db_user wali URI)');

const mode = process.argv[2] || 'inspect';
const client = new mongoose.mongo.MongoClient(uri);
await client.connect();
const src = client.db('test');     // yahan se sirf padhta hai
const dst = client.db('giftora');  // yahan likhta hai

if (mode === 'inspect') {
  const projection = { name: 1, title: 1, slug: 1, email: 1, role: 1, key: 1, type: 1, createdAt: 1 };
  for (const c of ['users', 'roles', 'pages', 'blogs', 'homesections', 'enquiries']) {
    console.log(`\n== ${c} ==`);
    for (const d of await src.collection(c).find({}, { projection }).limit(12).toArray()) {
      console.log(JSON.stringify(d));
    }
  }
} else if (mode === 'copy') {
  // Pakke Giftora ke collections + optional extra (node migrate.mjs copy roles,pages)
  const extra = process.argv[3] ? process.argv[3].split(',').map(s => s.trim()).filter(Boolean) : [];
  const names = ['categories', 'brands', 'products', 'banners', 'coupons', ...extra];

  for (const n of names) {
    const docs = await src.collection(n).find().toArray();
    await dst.collection(n).deleteMany({});
    if (docs.length) await dst.collection(n).insertMany(docs);
    console.log(`${n}: ${docs.length} copied`);
  }

  // settings: sirf branding (logo + colors)
  const b = await src.collection('settings').findOne({ key: 'branding' });
  if (b) {
    await dst.collection('settings').replaceOne({ key: 'branding' }, b, { upsert: true });
    console.log('settings: branding copied');
  }

  // users: sirf Giftora admin
  const u = await src.collection('users').findOne({ email: 'shivam.vats6@gmail.com' });
  if (u) {
    await dst.collection('users').replaceOne({ email: u.email }, u, { upsert: true });
    console.log('users: giftora admin copied');
  }

  // Check: giftora mein ab kitne docs hain
  console.log('\n-- giftora DB counts --');
  for (const c of await dst.listCollections().toArray()) {
    console.log(c.name, await dst.collection(c.name).countDocuments());
  }
} else {
  console.log('Use: node migrate.mjs inspect  |  node migrate.mjs copy [extra,collections]');
}

await client.close();