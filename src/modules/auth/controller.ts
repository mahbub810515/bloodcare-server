import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";

export const verify = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new ApiError(401, "Unauthorized");
  return sendSuccess(res, {
    message: "Token is valid",
    data: { valid: true, user: req.user },
  });
});
