import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";
import * as dashboardService from "./service.js";

export const getStats = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await dashboardService.getAdminStats();
  return sendSuccess(res, {
    message: "Dashboard statistics fetched successfully",
    data: stats,
  });
});

export const getDonorStats = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const stats = await dashboardService.getDonorStats(req.user._id);
    return sendSuccess(res, {
      message: "Donor statistics fetched successfully",
      data: stats,
    });
  },
);

export const getRecentDonations = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const donations = await dashboardService.getRecentDonations(req.user._id);
    return sendSuccess(res, {
      message: "Recent donation requests fetched successfully",
      data: donations,
    });
  },
);
