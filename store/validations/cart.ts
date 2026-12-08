import { z } from "zod";

export const addCartLineSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  quantity: z
    .number()
    .int("Quantity must be an integer")
    .min(1, "Quantity must be at least 1")
    .max(99, "Quantity cannot exceed 99"),
  kind: z.literal("shop").default("shop"),
});

export const updateCartLineSchema = z.object({
  lineId: z.string().min(1, "Line ID is required"),
  quantity: z
    .number()
    .int("Quantity must be an integer")
    .min(1, "Quantity must be at least 1")
    .max(99, "Quantity cannot exceed 99"),
  version: z.number().int().optional(),
});

export type AddCartLineFormData = z.infer<typeof addCartLineSchema>;
export type UpdateCartLineFormData = z.infer<typeof updateCartLineSchema>;
