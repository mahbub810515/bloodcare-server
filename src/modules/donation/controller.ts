import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";
import * as donationService from "./service.js";
import {
  listDonationsQuerySchema,
  myDonationsQuerySchema,
} from "./validation.js";
import type { DonationStatus } from "./interface.js";

export const createDonation = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const donation = await donationService.createDonation(req.user, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: "Donation request created successfully",
      data: donation,
    });
  },
);

export const listDonations = asyncHandler(
  async (req: Request, res: Response) => {
    const query = listDonationsQuerySchema.parse(req.query);
    const result = await donationService.listDonations(query, req.user);
    return sendSuccess(res, {
      message: "Donation requests fetched successfully",
      data: result.donations,
      meta: result.meta,
    });
  },
);

export const listMyDonations = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const query = myDonationsQuerySchema.parse(req.query);
    const result = await donationService.listMyDonations(req.user, query);
    return sendSuccess(res, {
      message: "Your donation requests fetched successfully",
      data: result.donations,
      meta: result.meta,
    });
  },
);

export const getDonation = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new ApiError(401, "Unauthorized");
  const donation = await donationService.getDonationById(
    String(req.params.id),
    req.user,
  );
  return sendSuccess(res, {
    message: "Donation request fetched successfully",
    data: donation,
  });
});

export const updateDonation = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const donation = await donationService.updateDonation(
      String(req.params.id),
      req.user,
      req.body,
    );
    return sendSuccess(res, {
      message: "Donation request updated successfully",
      data: donation,
    });
  },
);

export const deleteDonation = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const result = await donationService.deleteDonation(
      String(req.params.id),
      req.user,
    );
    return sendSuccess(res, {
      message: "Donation request deleted successfully",
      data: result,
    });
  },
);

export const acceptDonation = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const donation = await donationService.acceptDonation(
      String(req.params.id),
      req.user,
    );
    return sendSuccess(res, {
      message: "Donation request accepted successfully",
      data: donation,
    });
  },
);

export const updateStatus = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const donation = await donationService.updateDonationStatus(
      String(req.params.id),
      req.user,
      req.body.status as DonationStatus,
    );
    return sendSuccess(res, {
      message: "Donation status updated successfully",
      data: donation,
    });
  },
);
