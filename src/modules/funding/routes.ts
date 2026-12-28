import express, { Router } from "express";
import * as fundingController from "./controller.js";
import { requireAuth } from "../../middlewares/auth.js";
import { requireRole } from "../../middlewares/role.js";
import { validateBody } from "../../middlewares/validate.js";
import { createCheckoutSessionSchema } from "./validation.js";

export const fundingWebhookRouter = Router();
fundingWebhookRouter.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  fundingController.handleStripeWebhook,
);

const router = Router();

router.get("/total", fundingController.getTotalFunding);
router.post(
  "/checkout-session",
  requireAuth,
  validateBody(createCheckoutSessionSchema),
  fundingController.createCheckoutSession,
);
router.get("/history", requireAuth, fundingController.getMyHistory);
router.get(
  "/",
  requireAuth,
  requireRole("admin"),
  fundingController.getAllFundingHistory,
);

export default router;
