import { Router } from "express";
import * as authController from "./controller.js";
import { requireAuth } from "../../middlewares/auth.js";

const router = Router();

router.get("/verify", requireAuth, authController.verify);

export default router;
