import { Router } from "express";
import { z } from "zod";
import { currentUser, requireAuth } from "../../middleware/auth.js";
import { accessCodeLimiter } from "../../middleware/rate-limit.js";
import { parse } from "../../middleware/validate.js";
import { redeemAccessCode } from "./access-code.service.js";

export const accessCodeRouter = Router();

const redeemSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^CL-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/, "Enter a valid AL code"),
  })
  .strict();

accessCodeRouter.post("/redeem", requireAuth, accessCodeLimiter, async (req, res) => {
  const user = currentUser(req);
  const { code } = parse(redeemSchema, req.body);
  res.json(await redeemAccessCode(user.id, code));
});
