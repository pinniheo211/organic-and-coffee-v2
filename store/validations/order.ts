import { z } from "zod";

export const slotFiltersSchema = z.object({
  service: z.enum(["collect", "delivery"]).optional(),
  zoneId: z.string().optional(),
});

export const checkoutQuoteInputSchema = z.object({
  contact: z.object({
    name: z.string().trim().min(1, "Name is required").max(120),
    email: z.email("Invalid email address").max(254),
    phone: z.string().trim().min(1, "Phone is required").max(32),
  }),
  fulfilment: z.enum(["collect", "delivery"]),
  slotId: z.string().uuid("Invalid slot ID"),
  paymentMethod: z.enum(["stripe", "manual"]),
  acceptedTerms: z.literal(true, "Accept the terms to continue"),
  termsVersion: z.string().min(1),
  note: z.string().max(1000).optional().nullable(),
  address: z
    .object({
      line1: z.string().trim().min(1).max(200),
      line2: z.string().trim().max(200).optional().nullable(),
      suburb: z.string().trim().min(1).max(100),
      state: z.string().trim().min(2).max(3),
      postcode: z.string().regex(/^\d{4}$/, "Postcode must be 4 digits"),
      country: z.literal("AU"),
    })
    .optional(),
}).superRefine((value, context) => {
  if (value.fulfilment === "delivery" && !value.address) {
    context.addIssue({ code: "custom", path: ["address"], message: "Delivery address is required" });
  }
});

export const submitOrderSchema = z.object({
  quoteId: z.string().uuid("Invalid quote ID"),
  idempotencyKey: z.string().min(8, "Idempotency key must be at least 8 characters"),
});

export const cancelOrderSchema = z.object({
  reason: z.string().default("Customer requested cancellation.").optional(),
});

export const claimOrderSchema = z.object({
  claimToken: z.string().min(1, "Claim token is required"),
});

export const enquirySchema = z.object({
  intent: z.enum(["supply", "general"]),
  name: z.string().min(1, "Name is required").max(120),
  business: z.string().max(200).optional().nullable(),
  email: z.string().email("Invalid email address").max(254),
  phone: z.string().max(32).optional().nullable(),
  message: z.string().min(10, "Message must be at least 10 characters").max(5000),
});

export type SlotFiltersData = z.infer<typeof slotFiltersSchema>;
export type CheckoutQuoteInputData = z.infer<typeof checkoutQuoteInputSchema>;
export type SubmitOrderFormData = z.infer<typeof submitOrderSchema>;
export type CancelOrderFormData = z.infer<typeof cancelOrderSchema>;
export type ClaimOrderFormData = z.infer<typeof claimOrderSchema>;
export type EnquiryFormData = z.infer<typeof enquirySchema>;
