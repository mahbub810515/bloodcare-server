import type { RequestHandler } from "express";
import { ApiError } from "../utils/ApiError.js";
import type { UserRole } from "../modules/auth/interface.js";

export function requireRole(...roles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Unauthorized"));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "Forbidden"));
    }
    return next();
  };
}
