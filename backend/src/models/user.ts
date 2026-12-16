/**
 * READ-MOSTLY view of the `user` collection.
 *
 * better-auth owns this collection: it creates users, hashes passwords and so on.
 * We define a small Mongoose model over it ONLY so we can:
 *   - show learner names (e.g. on certificates and the admin students list)
 *   - change a user's role from the `make-admin` script
 *
 * Never create users or touch passwords through this model - use better-auth.
 */
import { Schema, model, type Types } from "mongoose";
import type { UserRole } from "../lib/auth.js";

export interface UserDoc {
  _id: Types.ObjectId;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role?: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDoc>(
  {
    name: String,
    email: String,
    emailVerified: Boolean,
    image: String,
    role: { type: String, enum: ["user", "admin"], default: "user" },
    createdAt: Date,
    updatedAt: Date,
  },
  // `collection: "user"` points this model at better-auth's collection.
  // `strict: false` keeps any extra fields better-auth stores untouched.
  { collection: "user", strict: false, versionKey: false },
);

export const User = model<UserDoc>("User", userSchema);
