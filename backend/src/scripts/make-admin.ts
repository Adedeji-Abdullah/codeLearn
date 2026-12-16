/**
 * Promotes a user to admin (or back to a normal user).
 *
 *   npm run make-admin -- someone@example.com
 *   npm run make-admin -- someone@example.com --revoke
 *
 * The person must have signed up first. Admins can create and edit courses.
 */
import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { User } from "../models/index.js";

async function run() {
  const email = process.argv[2]?.trim().toLowerCase();
  const revoke = process.argv.includes("--revoke");
  if (!email || !email.includes("@")) {
    console.error("Usage: npm run make-admin -- <email> [--revoke]");
    process.exit(1);
  }

  await connectDatabase(env.MONGO_URL);
  const result = await User.updateOne({ email }, { $set: { role: revoke ? "user" : "admin" } });

  if (result.matchedCount === 0) {
    console.error(`No user found with email ${email}. Sign up first, then run this again.`);
  } else {
    console.log(`✅ ${email} is now ${revoke ? "a regular user" : "an admin"}. They may need to sign out and in again.`);
  }
  await disconnectDatabase();
}

run().catch(async (error) => {
  console.error(error);
  await disconnectDatabase();
  process.exit(1);
});
