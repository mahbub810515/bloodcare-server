import { z } from "zod";
import { BLOOD_GROUPS, DONATION_STATUSES } from "../../config/constants.js";

const donationDateSchema = z.coerce.date();
const donationTimeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be in HH:mm format");

const donationFields = {
  recipientName: z.string().trim().min(2).max(100),
  recipientDistrict: z.string().trim().min(2).max(100),
  recipientUpazila: z.string().trim().min(2).max(100),
  hospitalName: z.string().trim().min(2).max(200),
  fullAddress: z.string().trim().min(5).max(500),
  bloodGroup: z.enum(BLOOD_GROUPS),
  donationDate: donationDateSchema,
  donationTime: donationTimeSchema,
  requestMessage: z.string().trim().max(1000).optional(),
};

export const createDonationSchema = z.object(donationFields).strict();

export const updateDonationSchema = z
  .object({
    recipientName: donationFields.recipientName.optional(),
    recipientDistrict: donationFields.recipientDistrict.optional(),
    recipientUpazila: donationFields.recipientUpazila.optional(),
    hospitalName: donationFields.hospitalName.optional(),
    fullAddress: donationFields.fullAddress.optional(),
    bloodGroup: donationFields.bloodGroup.optional(),
    donationDate: donationFields.donationDate.optional(),
    donationTime: donationFields.donationTime.optional(),
    requestMessage: donationFields.requestMessage,
  })
  .strict();

export const updateDonationStatusSchema = z
  .object({
    status: z.enum(DONATION_STATUSES),
  })
  .strict();

export const listDonationsQuerySchema = z.object({
  status: z.enum(DONATION_STATUSES).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  sortBy: z.enum(["createdAt", "updatedAt", "donationDate"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const myDonationsQuerySchema = z.object({
  status: z.enum(DONATION_STATUSES).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});
