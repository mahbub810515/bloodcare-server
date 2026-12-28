import { Router } from "express";
import * as dashboardController from "./controller.js";
import { requireAuth } from "../../middlewares/auth.js";
import { requireRole } from "../../middlewares/role.js";

const router = Router();

router.get(
  "/stats",
  requireAuth,
  requireRole("admin", "volunteer"),
  dashboardController.getStats,
);
router.get(
  "/donor-stats",
  requireAuth,
  requireRole("donor"),
  dashboardController.getDonorStats,
);
router.get(
  "/recent-donations",
  requireAuth,
  requireRole("donor"),
  dashboardController.getRecentDonations,
);

export default router;
