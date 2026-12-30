import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";
import { fundingHistoryQuerySchema } from "./validation.js";
import * as fundingService from "./service.js";

export const createCheckoutSession = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const session = await fundingService.createCheckoutSession(
      req.user,
      req.body.amount as number,
    );
    return sendSuccess(res, {
      statusCode: 201,
      message: "Checkout session created successfully",
      data: session,
    });
  },
);

export const confirmCheckoutSession = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const session = await fundingService.confirmCheckoutSession(
      req.user,
      String(req.body.sessionId),
    );
    return sendSuccess(res, {
      message: "Checkout session verified successfully",
      data: session,
    });
  },
);

export const handleStripeWebhook = asyncHandler(
  async (req: Request, res: Response) => {
    const header = req.headers["stripe-signature"];
    const signature = Array.isArray(header) ? header[0] : header;
    const result = await fundingService.handleStripeWebhook(
      req.body as Buffer,
      signature,
    );
    return sendSuccess(res, {
      message: "Webhook processed successfully",
      data: result,
    });
  },
);

export const getFundingHistory = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const query = fundingHistoryQuerySchema.parse(req.query);
    const result = await fundingService.getFundingHistoryForUser(
      req.user,
      query,
    );
    return sendSuccess(res, {
      message: "Funding history fetched successfully",
      data: result.fundings,
      meta: result.meta,
    });
  },
);

export const getMyHistory = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new ApiError(401, "Unauthorized");
    const query = fundingHistoryQuerySchema.parse(req.query);
    const result = await fundingService.getMyFundingHistory(req.user, query);
    return sendSuccess(res, {
      message: "Funding history fetched successfully",
      data: result.fundings,
      meta: result.meta,
    });
  },
);

export const getAllFundingHistory = asyncHandler(
  async (req: Request, res: Response) => {
    const query = fundingHistoryQuerySchema.parse(req.query);
    const result = await fundingService.getFundingHistory(query);
    return sendSuccess(res, {
      message: "Funding history fetched successfully",
      data: result.fundings,
      meta: result.meta,
    });
  },
);

export const getTotalFunding = asyncHandler(
  async (_req: Request, res: Response) => {
    const result = await fundingService.getTotalFunding();
    return sendSuccess(res, {
      message: "Total funding fetched successfully",
      data: result,
    });
  },
);
