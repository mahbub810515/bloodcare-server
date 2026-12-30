import { z } from "zod";
import { BLOOD_GROUPS, DONATION_STATUSES } from "../../config/constants.js";

const donationDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() + 1 === month &&
      date.getUTCDate() === day
    );
  }, "Date must be a valid calendar date");

const donationTimeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be in HH:mm format");

const donationFields = {
  recipientName: z.string().trim().min(2).max(120),
  recipientDistrict: z.string().trim().min(2).max(80),
  recipientUpazila: z.string().trim().min(2).max(80),
  hospitalName: z.string().trim().min(2).max(160),
  address: z.string().trim().min(2).max(300),
  bloodGroup: z.enum(BLOOD_GROUPS),
  donationDate: donationDateSchema,
  donationTime: donationTimeSchema,
  message: z.string().trim().min(1).max(1000),
};

export const createDonationSchema = z.object(donationFields).strict();

export const updateDonationSchema = z
  .object({
    recipientName: donationFields.recipientName.optional(),
    recipientDistrict: donationFields.recipientDistrict.optional(),
    recipientUpazila: donationFields.recipientUpazila.optional(),
    hospitalName: donationFields.hospitalName.optional(),
    address: donationFields.address.optional(),
    bloodGroup: donationFields.bloodGroup.optional(),
    donationDate: donationFields.donationDate.optional(),
    donationTime: donationFields.donationTime.optional(),
    message: donationFields.message.optional(),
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
  sortBy: z
    .enum(["createdAt", "updatedAt", "donationDate"])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const myDonationsQuerySchema = z.object({
  status: z.enum(DONATION_STATUSES).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});
