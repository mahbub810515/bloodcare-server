import { z } from "zod";

export const createCheckoutSessionSchema = z
  .object({
    amount: z.coerce.number().positive().max(1000000),
  })
  .strict();

export const fundingHistoryQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});
