import { z } from "zod";

export const productFiltersSchema = z.object({
  q: z.string().trim().optional(),
  category: z.string().trim().optional(),
  page: z.coerce.number().int().positive().default(1).optional(),
  pageSize: z.coerce.number().int().positive().max(100).default(24).optional(),
});

export type ProductFiltersData = z.infer<typeof productFiltersSchema>;
