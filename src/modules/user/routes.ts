import { Router } from "express";
import * as userController from "./controller.js";
import { requireAuth } from "../../middlewares/auth.js";
import { requireRole } from "../../middlewares/role.js";
import { validateBody } from "../../middlewares/validate.js";
import {
  registerSchema,
  updateProfileSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from "./validation.js";

const router = Router();

router.post("/register", validateBody(registerSchema), userController.register);
router.get("/search", userController.searchDonors);

router.get("/me", requireAuth, userController.me);
router.patch(
  "/profile",
  requireAuth,
  validateBody(updateProfileSchema),
  userController.updateProfile,
);

router.get("/", requireAuth, requireRole("admin"), userController.listUsers);
router.get("/:id", requireAuth, requireRole("admin"), userController.getUser);
router.patch(
  "/:id/status",
  requireAuth,
  requireRole("admin"),
  validateBody(updateUserStatusSchema),
  userController.updateStatus,
);
router.patch(
  "/:id/role",
  requireAuth,
  requireRole("admin"),
  validateBody(updateUserRoleSchema),
  userController.updateRole,
);

export default router;
