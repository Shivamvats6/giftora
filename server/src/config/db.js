import mongoose from 'mongoose';
import dns from 'node:dns';
import { env } from './env.js';

export async function connectDB() {
  // MongoDB Atlas SRV lookups fail on some networks. Public DNS is applied only for mongodb+srv URIs
  // and can be changed or disabled (DNS_SERVERS=) from the environment.
  if (env.mongoUri?.startsWith('mongodb+srv') && env.dnsServers.length) dns.setServers(env.dnsServers);
  mongoose.set('strictQuery', true);
  console.log('Connecting to MongoDB...');
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 15000, connectTimeoutMS: 10000 });
  console.log(`MongoDB connected: ${mongoose.connection.name} @ ${mongoose.connection.host}`);
}
