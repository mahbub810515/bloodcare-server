import type { NextFunction, Request, RequestHandler, Response } from "express";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertUserActive } from "../modules/auth/helpers.js";
import { extractBearerToken, resolveUserFromToken } from "../modules/auth/service.js";

export const requireAuth: RequestHandler = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      throw new ApiError(401, "Unauthorized");
    }
    const user = await resolveUserFromToken(token);
    assertUserActive(user);
    req.user = user;
    next();
  },
);

export const optionalAuth: RequestHandler = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      next();
      return;
    }
    try {
      const user = await resolveUserFromToken(token);
      if (user.status === "active") {
        req.user = user;
      }
    } catch {
      // Invalid/expired tokens are treated as anonymous on public routes.
    }
    next();
  },
);
