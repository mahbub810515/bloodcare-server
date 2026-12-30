import { z } from "zod";

export const createCheckoutSessionSchema = z
  .object({
    amount: z.coerce
      .number()
      .finite()
      .min(1, "Amount must be at least 1")
      .max(1_000_000, "Amount must be 1,000,000 or less")
      .refine(
        (value) => Math.abs(Math.round(value * 100) - value * 100) < 1e-6,
        "Amount can have at most 2 decimal places",
      ),
  })
  .strict();

export const confirmCheckoutSessionSchema = z
  .object({
    sessionId: z.string().trim().min(1).max(255),
  })
  .strict();

export const fundingHistoryQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  sortBy: z.enum(["createdAt", "amount"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type FundingHistoryQuery = z.infer<typeof fundingHistoryQuerySchema>;
