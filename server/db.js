import mongoose from 'mongoose';
import { User } from './models.js';

const SEED_USERS = [
  { _id: 'priya', name: 'Priya', email: 'priya@example.com' },
  { _id: 'rahul', name: 'Rahul', email: 'rahul@example.com' },
  { _id: 'neha', name: 'Neha', email: 'neha@example.com' },
];

export async function connectDb(uri = process.env.MONGODB_URI) {
  if (!uri) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI is required in production');
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server-core');
    console.warn(
      'MONGODB_URI is not set: using a temporary in-memory MongoDB. Data is lost on restart.\n' +
        '(The first run downloads a MongoDB binary, which can take a few minutes.)',
    );
    uri = (await MongoMemoryServer.create()).getUri('docs-lite');
  }
  await mongoose.connect(uri);
  await User.bulkWrite(
    SEED_USERS.map(({ _id, ...fields }) => ({
      updateOne: { filter: { _id }, update: { $set: fields }, upsert: true },
    })),
  );
}
