import { z } from "zod";
import {
  BLOOD_GROUPS,
  USER_ROLES,
  USER_STATUSES,
} from "../../config/constants.js";

export const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z
      .string()
      .trim()
      .email()
      .max(255)
      .transform((value) => value.toLowerCase()),
    image: z.string().trim().url().max(1000).optional().nullable(),
    bloodGroup: z.enum(BLOOD_GROUPS),
    district: z.string().trim().min(2).max(100),
    upazila: z.string().trim().min(2).max(100),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    image: z.string().trim().url().max(1000).optional().nullable(),
    bloodGroup: z.enum(BLOOD_GROUPS).optional(),
    district: z.string().trim().min(2).max(100).optional(),
    upazila: z.string().trim().min(2).max(100).optional(),
  })
  .strict();

export const listUsersQuerySchema = z.object({
  status: z.enum(USER_STATUSES).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export const searchDonorsQuerySchema = z.object({
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  district: z.string().trim().min(1).max(100).optional(),
  upazila: z.string().trim().min(1).max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export const updateUserStatusSchema = z
  .object({
    status: z.enum(USER_STATUSES),
  })
  .strict();

export const updateUserRoleSchema = z
  .object({
    role: z.enum(USER_ROLES),
  })
  .strict();
