import { Router } from "express";
import authRoutes from "../modules/auth/routes.js";
import userRoutes from "../modules/user/routes.js";
import donationRoutes from "../modules/donation/routes.js";
import dashboardRoutes from "../modules/dashboard/routes.js";
import fundingRoutes from "../modules/funding/routes.js";
import { sendSuccess } from "../utils/response.js";

const router = Router();

router.get("/health", (_req, res) =>
  sendSuccess(res, {
    message: "Server is healthy",
    data: {
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    },
  }),
);

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/donations", donationRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/funding", fundingRoutes);

export default router;
