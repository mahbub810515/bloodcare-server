import express, { Router } from "express";
import * as fundingController from "./controller.js";
import { requireAuth } from "../../middlewares/auth.js";
import { requireRole } from "../../middlewares/role.js";
import { validateBody } from "../../middlewares/validate.js";
import {
  confirmCheckoutSessionSchema,
  createCheckoutSessionSchema,
} from "./validation.js";

export const fundingWebhookRouter = Router();
fundingWebhookRouter.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  fundingController.handleStripeWebhook,
);

const router = Router();

const adminOrVolunteer = [requireAuth, requireRole("admin", "volunteer")];

router.get("/stats", ...adminOrVolunteer, fundingController.getTotalFunding);
router.get("/total", ...adminOrVolunteer, fundingController.getTotalFunding);
router.post(
  ["/checkout", "/checkout-session"],
  requireAuth,
  validateBody(createCheckoutSessionSchema),
  fundingController.createCheckoutSession,
);
router.post(
  "/confirm",
  requireAuth,
  validateBody(confirmCheckoutSessionSchema),
  fundingController.confirmCheckoutSession,
);
router.get("/history", requireAuth, fundingController.getMyHistory);
router.get("/", requireAuth, fundingController.getFundingHistory);
router.get(
  "/all",
  ...adminOrVolunteer,
  fundingController.getAllFundingHistory,
);

export default router;
