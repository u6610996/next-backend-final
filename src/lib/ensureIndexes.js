import { getClientPromise } from "@/lib/mongodb";
import bcrypt from "bcrypt";

const DB_NAME = "library_db";

export async function ensureIndexes() {
  const client = await getClientPromise();
  const db = client.db(DB_NAME);

  const userCollection = db.collection("users");
  await userCollection.createIndex({ username: 1 }, { unique: true });
  await userCollection.createIndex({ email: 1 }, { unique: true });

  const testUsers = [
    { email: "admin@test.com", password: "admin123", username: "admin", role: "ADMIN" },
    { email: "user@test.com",  password: "user123",  username: "user",  role: "USER"  },
  ];

  for (const u of testUsers) {
    const exists = await userCollection.findOne({ email: u.email });
    if (!exists) {
      await userCollection.insertOne({
        username: u.username,
        email: u.email,
        password: await bcrypt.hash(u.password, 10),
        role: u.role,
        status: "ACTIVE",
      });
    }
  }
}