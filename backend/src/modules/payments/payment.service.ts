/**
 * Payment logic (Paystack). See lib/paystack.ts for the overall flow.
 *
 * The golden rules we follow here:
 *   1. The PRICE always comes from our database, never from the browser.
 *   2. We only enroll after asking Paystack's API to VERIFY the transaction and
 *      checking the amount and currency match what we expected.
 *   3. Confirming the same payment twice (redirect + webhook) is harmless.
 */
import { randomBytes } from "node:crypto";
import { Course, Payment } from "../../models/index.js";
import { env } from "../../config/env.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { initializeTransaction, verifyTransaction } from "../../lib/paystack.js";
import { toObjectId, trusted } from "../../lib/query.js";
import { enrollUser, isEnrolled } from "../enrollments/enrollment.service.js";

/** Unique reference we give Paystack, e.g. "CL_lx8a2b_9f2c4e1a7b3d5e6f". */
function generateReference(): string {
  return `CL_${Date.now().toString(36)}_${randomBytes(8).toString("hex")}`;
}

/** Step 1: create a pending payment and get the Paystack checkout URL. */
export async function startCheckout(user: { id: string; email: string }, courseId: string) {
  const course = await Course.findOne({ _id: toObjectId(courseId), isPublished: true }).lean();
  if (!course) throw notFound("Course not found");
  if (course.price <= 0) throw badRequest("This course is free - enroll directly", "COURSE_IS_FREE");
  if (await isEnrolled(user.id, course._id)) throw conflict("You already own this course", "ALREADY_ENROLLED");

  const payment = await Payment.create({
    user: toObjectId(user.id),
    course: course._id,
    reference: generateReference(),
    amount: course.price, // rule #1: price from OUR database
    currency: course.currency,
    status: "pending",
  });

  const checkout = await initializeTransaction({
    email: user.email,
    amount: payment.amount,
    currency: payment.currency,
    reference: payment.reference,
    callbackUrl: new URL("/payments/callback", env.FRONTEND_URL).toString(),
    metadata: { paymentId: payment._id.toString(), courseId: course._id.toString(), userId: user.id },
  });

  return { authorizationUrl: checkout.authorization_url, reference: payment.reference };
}

/**
 * Step 2: verify with Paystack and, if paid, enroll. Called from the redirect
 * page AND from the webhook - whichever arrives first does the work.
 */
export async function confirmPayment(reference: string) {
  const payment = await Payment.findOne({ reference });
  if (!payment) throw notFound("Payment not found");

  const course = await Course.findById(payment.course).select("slug").lean();
  const result = (status: string) => ({ status, courseSlug: course?.slug ?? null, reference });

  // Already handled - nothing more to do.
  if (payment.status === "success") return result("success");

  const transaction = await verifyTransaction(reference);

  if (transaction.status === "success") {
    // Rule #2: make sure the learner paid what we asked for, in the right currency.
    const amountMatches = transaction.amount === payment.amount && transaction.currency === payment.currency;
    if (transaction.reference !== reference || !amountMatches) {
      logger.error(
        { reference, expected: payment.amount, received: transaction.amount, currency: transaction.currency },
        "Paystack amount/currency mismatch - NOT enrolling",
      );
      await Payment.updateOne({ _id: payment._id, status: "pending" }, { $set: { status: "failed" } });
      return result("failed");
    }

    // Rule #3: only one request can flip pending -> success.
    await Payment.updateOne(
      { _id: payment._id, status: trusted({ $ne: "success" }) },
      {
        $set: {
          status: "success",
          paystackTransactionId: transaction.id,
          channel: transaction.channel,
          paidAt: transaction.paid_at ? new Date(transaction.paid_at) : new Date(),
        },
      },
    );
    await enrollUser({ userId: payment.user.toString(), courseId: payment.course, source: "payment", paymentId: payment._id });
    logger.info({ reference }, "Payment confirmed and learner enrolled");
    return result("success");
  }

  if (["failed", "abandoned", "reversed"].includes(transaction.status)) {
    const status = transaction.status === "abandoned" ? "abandoned" : "failed";
    await Payment.updateOne({ _id: payment._id, status: "pending" }, { $set: { status } });
    return result(status);
  }

  // Still processing (e.g. bank transfer not confirmed yet).
  return result("pending");
}
