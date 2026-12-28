import { Router } from "express";
import * as donationController from "./controller.js";
import { optionalAuth, requireAuth } from "../../middlewares/auth.js";
import { requireRole } from "../../middlewares/role.js";
import { validateBody } from "../../middlewares/validate.js";
import {
  createDonationSchema,
  updateDonationSchema,
  updateDonationStatusSchema,
} from "./validation.js";

const router = Router();

router.post(
  "/",
  requireAuth,
  requireRole("donor"),
  validateBody(createDonationSchema),
  donationController.createDonation,
);
router.get("/", optionalAuth, donationController.listDonations);
router.get(
  "/my",
  requireAuth,
  requireRole("donor"),
  donationController.listMyDonations,
);
router.get("/:id", requireAuth, donationController.getDonation);
router.patch(
  "/:id",
  requireAuth,
  validateBody(updateDonationSchema),
  donationController.updateDonation,
);
router.delete("/:id", requireAuth, donationController.deleteDonation);
router.patch(
  "/:id/donate",
  requireAuth,
  requireRole("donor"),
  donationController.acceptDonation,
);
router.patch(
  "/:id/status",
  requireAuth,
  requireRole("donor", "volunteer", "admin"),
  validateBody(updateDonationStatusSchema),
  donationController.updateStatus,
);

export default router;
