import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/response.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiError } from "../../utils/ApiError.js";
import * as userService from "./service.js";
import {
  listUsersQuerySchema,
  searchDonorsQuerySchema,
} from "./validation.js";
import type { UserRole, UserStatus } from "./interface.js";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.registerUser(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Donor registered successfully",
    data: user,
  });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new ApiError(401, "Unauthorized");
  const user = await userService.getMe(req.user._id);
  return sendSuccess(res, { message: "Profile fetched successfully", data: user });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new ApiError(401, "Unauthorized");
  const user = await userService.updateProfile(req.user._id, req.body);
  return sendSuccess(res, { message: "Profile updated successfully", data: user });
});

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const query = listUsersQuerySchema.parse(req.query);
  const result = await userService.listUsers(query);
  return sendSuccess(res, {
    message: "Users fetched successfully",
    data: result.users,
    meta: result.meta,
  });
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.getUserById(String(req.params.id));
  return sendSuccess(res, { message: "User fetched successfully", data: user });
});

export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new ApiError(401, "Unauthorized");
  const user = await userService.updateUserStatus(
    req.user._id,
    String(req.params.id),
    req.body.status as UserStatus,
  );
  return sendSuccess(res, { message: "User status updated successfully", data: user });
});

export const updateRole = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new ApiError(401, "Unauthorized");
  const user = await userService.updateUserRole(
    req.user._id,
    String(req.params.id),
    req.body.role as UserRole,
  );
  return sendSuccess(res, { message: "User role updated successfully", data: user });
});

export const searchDonors = asyncHandler(async (req: Request, res: Response) => {
  const query = searchDonorsQuerySchema.parse(req.query);
  const result = await userService.searchDonors(query);
  return sendSuccess(res, {
    message: "Donors fetched successfully",
    data: result.donors,
    meta: result.meta,
  });
});
