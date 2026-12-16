/**
 * Payment routes.
 *
 *   POST /api/payments/checkout            { courseId } -> { authorizationUrl, reference }
 *   GET  /api/payments/verify/:reference   called by the frontend after Paystack redirects back
 *   POST /api/payments/webhook             called by Paystack's servers (mounted separately in app.ts)
 *
 * Set your webhook URL in the Paystack dashboard to:
 *   https://<your-backend-domain>/api/payments/webhook
 */
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { Payment } from "../../models/index.js";
import { AppError, notFound } from "../../lib/errors.js";
import { logger } from "../../lib/logger.js";
import { isValidWebhookSignature } from "../../lib/paystack.js";
import { currentUser, requireAuth } from "../../middleware/auth.js";
import { paymentLimiter } from "../../middleware/rate-limit.js";
import { objectId, parse } from "../../middleware/validate.js";
import { confirmPayment, startCheckout } from "./payment.service.js";

export const paymentRouter = Router();

const referenceSchema = z.string().regex(/^CL_[a-z0-9]+_[a-f0-9]{16}$/, "Invalid payment reference");

paymentRouter.post("/checkout", requireAuth, paymentLimiter, async (req, res) => {
  const user = currentUser(req);
  const { courseId } = parse(z.object({ courseId: objectId }), req.body);
  res.status(201).json(await startCheckout(user, courseId));
});

paymentRouter.get("/verify/:reference", requireAuth, paymentLimiter, async (req, res) => {
  const user = currentUser(req);
  const { reference } = parse(z.object({ reference: referenceSchema }), req.params);

  // SECURITY: you can only check YOUR OWN payments. We answer "not found" rather than
  // "forbidden" so nobody can probe which references exist.
  const payment = await Payment.findOne({ reference }).select("user").lean();
  if (!payment || payment.user.toString() !== user.id) throw notFound("Payment not found");

  res.json(await confirmPayment(reference));
});

/**
 * Paystack webhook. This handler receives the RAW body (see app.ts) because the
 * signature is computed over the exact bytes Paystack sent.
 */
export async function paystackWebhookHandler(req: Request, res: Response) {
  const signature = req.headers["x-paystack-signature"];
  if (!req.rawBody || typeof signature !== "string" || !isValidWebhookSignature(req.rawBody, signature)) {
    logger.warn("Rejected Paystack webhook with invalid signature");
    return res.sendStatus(401);
  }

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(req.rawBody.toString("utf8"));
  } catch {
    return res.sendStatus(400);
  }

  if (event.event === "charge.success" && typeof event.data?.reference === "string") {
    const parsed = referenceSchema.safeParse(event.data.reference);
    if (parsed.success) {
      try {
        // We still call Paystack's verify API inside confirmPayment - we never
        // trust the webhook body alone.
        await confirmPayment(parsed.data);
      } catch (error) {
        // A reference we never created (e.g. a payment made from another app on the
        // same Paystack account). Nothing to do; 200 stops Paystack retrying.
        if (error instanceof AppError && error.statusCode === 404) return res.sendStatus(200);
        logger.error({ err: error, reference: parsed.data }, "Webhook payment confirmation failed");
        // 500 makes Paystack retry later.
        return res.sendStatus(500);
      }
    }
  }

  // Always answer 200 quickly for events we don't handle, so Paystack stops retrying.
  return res.sendStatus(200);
}
