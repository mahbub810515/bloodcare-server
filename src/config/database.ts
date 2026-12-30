import { MongoClient, Db } from "mongodb";
import { env } from "./env.js";

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectDB(): Promise<Db> {
  if (db) return db;
  client = new MongoClient(env.MONGODB_URI);
  await client.connect();
  db = client.db(env.DB_NAME);
  return db;
}

export function getDb(): Db {
  if (!db) {
    throw new Error("Database is not connected");
  }
  return db;
}

export async function closeDB(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

export async function ensureIndexes(): Promise<void> {
  const database = getDb();
  const users = database.collection("user");
  const donations = database.collection("donationRequests");
  const fundings = database.collection("funding");

  await Promise.all([
    users.createIndex(
      { email: 1 },
      { unique: true, name: "user_email_uidx" },
    ),
    users.createIndex({ role: 1 }),
    users.createIndex({ status: 1 }),
    users.createIndex({ bloodGroup: 1, district: 1, upazila: 1 }),
    donations.createIndex({ requesterId: 1 }),
    donations.createIndex({ donorId: 1 }),
    donations.createIndex({ status: 1 }),
    donations.createIndex({ donationDate: 1 }),
    donations.createIndex({ createdAt: -1 }),
    fundings.createIndex({ transactionId: 1 }, { unique: true }),
    fundings.createIndex({ userId: 1 }),
    fundings.createIndex({ paymentStatus: 1 }),
    fundings.createIndex({ createdAt: -1 }),
  ]);
}
