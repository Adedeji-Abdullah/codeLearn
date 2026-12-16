/**
 * Payment = one attempt to buy a course through Paystack.
 * We create it as "pending" BEFORE sending the learner to Paystack, then mark it
 * "success"/"failed" after verifying with Paystack's API.
 */
import { Schema, model, type Types } from "mongoose";

export const PAYMENT_STATUSES = ["pending", "success", "failed", "abandoned"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface PaymentDoc {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  course: Types.ObjectId;
  /** Our unique reference for this transaction, shared with Paystack. */
  reference: string;
  /** Amount we EXPECT to receive, in kobo. Copied from the course price at checkout time. */
  amount: number;
  currency: "NGN";
  status: PaymentStatus;
  paystackTransactionId: number | null;
  channel: string | null;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<PaymentDoc>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    reference: { type: String, required: true, unique: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: ["NGN"], default: "NGN" },
    status: { type: String, enum: PAYMENT_STATUSES, default: "pending", index: true },
    paystackTransactionId: { type: Number, default: null },
    channel: { type: String, default: null },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const Payment = model<PaymentDoc>("Payment", paymentSchema);
